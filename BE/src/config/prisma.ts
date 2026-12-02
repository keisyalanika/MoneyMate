import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client';

interface DbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

/**
 * Mendukung dua gaya konfigurasi:
 * 1. DATABASE_URL (umum dipakai hosting/serverless, mis. Aiven/Railway/TiDB).
 * 2. DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME (backward compatible lokal).
 */
function resolveDbConfig(): DbConfig {
  const url = process.env.DATABASE_URL?.trim();
  if (url) {
    try {
      const parsed = new URL(url);
      const database = parsed.pathname.replace(/^\//, '');
      if (parsed.hostname && database) {
        return {
          host: parsed.hostname,
          port: Number(parsed.port) || 3306,
          user: decodeURIComponent(parsed.username || 'root'),
          password: decodeURIComponent(parsed.password || ''),
          database,
        };
      }
    } catch {
      // URL tidak valid -> fallback ke DB_* di bawah.
    }
  }

  return {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'moneymate_db',
  };
}

const adapter = new PrismaMariaDb({
  ...resolveDbConfig(),
  // Serverless: jaga pool tetap kecil agar koneksi database tidak habis.
  connectionLimit: Number(process.env.DB_POOL_SIZE) || 5,
  ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
});

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
