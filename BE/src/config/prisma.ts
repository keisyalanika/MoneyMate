import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/**
 * PostgreSQL connection string. Mendukung dua gaya konfigurasi:
 * 1. DATABASE_URL (umum dipakai hosting/serverless, mis. Neon/Supabase/Railway).
 * 2. DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME (backward compatible lokal).
 */
function resolveConnectionString(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (url) return url;

  const host = process.env.DB_HOST || 'localhost';
  const port = process.env.DB_PORT || '5432';
  const user = encodeURIComponent(process.env.DB_USER || 'postgres');
  const password = process.env.DB_PASSWORD
    ? `:${encodeURIComponent(process.env.DB_PASSWORD)}`
    : '';
  const database = process.env.DB_NAME || 'moneymate_db';

  return `postgresql://${user}${password}@${host}:${port}/${database}`;
}

const connectionString = resolveConnectionString();
const sslEnabled =
  process.env.DB_SSL === 'true' || /sslmode=require/i.test(connectionString);

const adapter = new PrismaPg({
  connectionString,
  // Serverless: jaga pool tetap kecil agar koneksi database tidak habis.
  max: Number(process.env.DB_POOL_SIZE) || 5,
  // Hosting PostgreSQL (Neon/Supabase/Railway) umumnya memakai TLS.
  ...(sslEnabled ? { ssl: { rejectUnauthorized: false } } : {}),
});

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

// Simpan singleton di global agar hot-reload (dev) dan reuse instance (serverless)
// tidak membuat koneksi baru terus-menerus.
globalForPrisma.prisma = prisma;

export default prisma;
