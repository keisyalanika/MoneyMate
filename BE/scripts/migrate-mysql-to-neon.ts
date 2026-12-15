/**
 * Migrasi data satu kali dari MySQL/MariaDB lokal ke PostgreSQL (Neon).
 *
 * Langkah:
 *   1. Skema Postgres sudah dibuat: `prisma migrate deploy`
 *   2. Jalankan script ini:
 *        SOURCE_MYSQL_URL="mysql://root:@localhost:3306/moneymate_db" \
 *        TARGET_DATABASE_URL="postgresql://...neon.tech/moneymate?sslmode=require" \
 *        npx tsx scripts/migrate-mysql-to-neon.ts
 *
 * Opsi:
 *   - FORCE_TRUNCATE=true  → kosongkan tabel tujuan dulu (hati-hati, hanya untuk DB baru)
 *
 * Script idempotent: baris dengan ID yang sama akan dilewati (ON CONFLICT DO NOTHING).
 */
import mysql from 'mysql2/promise';
import { Client } from 'pg';

const SOURCE_URL =
  process.env.SOURCE_MYSQL_URL || 'mysql://root:@localhost:3306/moneymate_db';
const TARGET_URL =
  process.env.TARGET_DATABASE_URL || process.env.DATABASE_URL || '';

// Urutan insert menghormati foreign key.
const TABLES = [
  'users',
  'categories',
  'income_sources',
  'wallets',
  'notification_campaigns',
  'transactions',
  'budgets',
  'goals',
  'goal_funds',
  'ai_insights',
  'notifications',
  'reports',
  'user_settings',
  'audit_logs',
  'ai_conversations',
  'ai_messages',
  'ai_action_proposals',
  'ai_usage_logs',
  'device_tokens',
  'user_devices',
];

interface SourceConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

interface ColumnMeta {
  name: string;
  dataType: string;
  udtName: string;
}

function parseMysqlUrl(url: string): SourceConfig {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 3306,
    user: decodeURIComponent(parsed.username || 'root'),
    password: decodeURIComponent(parsed.password || ''),
    database: parsed.pathname.replace(/^\//, ''),
  };
}

function toBoolean(value: unknown): boolean | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    return ['1', 'true', 'yes'].includes(value.toLowerCase());
  }
  return Boolean(value);
}

function toDateOnly(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function toJson(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value));
    } catch {
      return value;
    }
  }
  return JSON.stringify(value);
}

function convertValue(meta: ColumnMeta, value: unknown): unknown {
  if (value === undefined) return null;

  if (meta.dataType === 'boolean') return toBoolean(value);
  if (meta.dataType === 'date') return toDateOnly(value);
  if (meta.dataType === 'jsonb' || meta.dataType === 'json') return toJson(value);

  return value;
}

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

async function main() {
  if (!TARGET_URL) {
    throw new Error('TARGET_DATABASE_URL (atau DATABASE_URL) wajib diisi.');
  }

  const sourceConfig = parseMysqlUrl(SOURCE_URL);
  console.log(`[migrate] Sumber : mysql://${sourceConfig.host}:${sourceConfig.port}/${sourceConfig.database}`);

  const targetHost = (() => {
    try {
      return new URL(TARGET_URL).host;
    } catch {
      return '(unknown)';
    }
  })();
  console.log(`[migrate] Tujuan : postgresql://${targetHost}`);

  const source = await mysql.createConnection({
    ...sourceConfig,
    timezone: 'Z',
    dateStrings: ['DATE'],
    multipleStatements: false,
  });
  const target = new Client({ connectionString: TARGET_URL });

  await target.connect();

  try {
    const existing = await target.query('SELECT COUNT(*)::int AS count FROM "users"');
    const existingUsers = Number(existing.rows[0]?.count ?? 0);

    if (existingUsers > 0) {
      if (process.env.FORCE_TRUNCATE !== 'true') {
        throw new Error(
          `Tabel tujuan sudah berisi ${existingUsers} user. Hentikan agar data tidak ganda. ` +
            'Set FORCE_TRUNCATE=true hanya jika yakin ingin mengosongkan DB tujuan.'
        );
      }
      console.warn('[migrate] FORCE_TRUNCATE=true → mengosongkan tabel tujuan...');
      const reversed = [...TABLES].reverse().map((table) => `"${table}"`).join(', ');
      await target.query(`TRUNCATE TABLE ${reversed} RESTART IDENTITY CASCADE;`);
    }

    const columnResult = await target.query<{
      table_name: string;
      column_name: string;
      data_type: string;
      udt_name: string;
      ordinal_position: number;
    }>(
      `SELECT table_name, column_name, data_type, udt_name, ordinal_position
       FROM information_schema.columns
       WHERE table_schema = 'public'
       ORDER BY table_name, ordinal_position`
    );

    const columnsByTable = new Map<string, ColumnMeta[]>();
    for (const row of columnResult.rows) {
      const list = columnsByTable.get(row.table_name) ?? [];
      list.push({
        name: row.column_name,
        dataType: row.data_type.toLowerCase(),
        udtName: row.udt_name,
      });
      columnsByTable.set(row.table_name, list);
    }

    const summary: Array<{ table: string; source: number; inserted: number }> = [];

    for (const table of TABLES) {
      const targetColumns = columnsByTable.get(table);
      if (!targetColumns || targetColumns.length === 0) {
        console.warn(`[migrate] Tabel target "${table}" tidak ditemukan, dilewati.`);
        continue;
      }

      const [sourceColumnRows] = await source.query(`SHOW COLUMNS FROM \`${table}\``);
      const sourceColumns = new Set(
        (sourceColumnRows as Array<{ Field: string }>).map((row) => row.Field)
      );

      const columns = targetColumns.filter((column) => sourceColumns.has(column.name));
      if (columns.length === 0) {
        console.warn(`[migrate] Tidak ada kolom cocok untuk "${table}", dilewati.`);
        continue;
      }

      const [rows] = await source.query(`SELECT * FROM \`${table}\``);
      const sourceRows = rows as Array<Record<string, unknown>>;
      const columnList = columns.map((column) => `"${column.name}"`).join(', ');
      const conflictTarget = 'ON CONFLICT DO NOTHING';

      let inserted = 0;
      for (const batch of chunk(sourceRows, 250)) {
        const placeholders: string[] = [];
        const values: unknown[] = [];

        batch.forEach((row, rowIndex) => {
          const rowPlaceholders = columns.map((column, columnIndex) => {
            values.push(convertValue(column, row[column.name]));
            return `$${rowIndex * columns.length + columnIndex + 1}`;
          });
          placeholders.push(`(${rowPlaceholders.join(', ')})`);
        });

        const result = await target.query(
          `INSERT INTO "${table}" (${columnList}) VALUES ${placeholders.join(', ')} ${conflictTarget}`,
          values
        );
        inserted += result.rowCount ?? 0;
      }

      summary.push({ table, source: sourceRows.length, inserted });
      console.log(
        `[migrate] ${table.padEnd(22)} sumber=${String(sourceRows.length).padStart(5)} inserted=${String(inserted).padStart(5)}`
      );
    }

    console.log('[migrate] Reset sequence id...');
    for (const table of TABLES) {
      if (!columnsByTable.has(table)) continue;
      const maxResult = await target.query<{ max: number | null }>(
        `SELECT MAX("id")::int AS max FROM "${table}"`
      );
      const maxId = Number(maxResult.rows[0]?.max ?? 0);
      await target.query('SELECT setval(pg_get_serial_sequence($1, $2), $3, $4)', [
        table,
        'id',
        maxId > 0 ? maxId : 1,
        maxId > 0,
      ]);
    }

    console.log('\n[migrate] Ringkasan:');
    for (const item of summary) {
      const status = item.inserted === item.source ? 'OK' : 'CEK';
      console.log(
        `  ${status} ${item.table.padEnd(22)} ${item.inserted}/${item.source}`
      );
    }
    console.log('\n[migrate] Selesai. Jalankan `npm run db:reconcile` lalu verifikasi data.');
  } finally {
    await source.end().catch(() => undefined);
    await target.end().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error('[migrate] Gagal:', error);
  process.exit(1);
});
