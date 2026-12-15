import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/prisma';

/**
 * Seed idempotent: aman dijalankan berulang kali.
 * Kategori bawaan selalu disiapkan. Akun admin diambil dari environment:
 *   SEED_ADMIN_EMAIL, SEED_ADMIN_NAME, SEED_ADMIN_PASSWORD
 * Jika admin sudah ada, password TIDAK diubah (aman untuk data hasil migrasi).
 */
const defaultCategories = [
  { name: 'Gaji Bulanan', type: 'income' as const, icon: 'wallet' },
  { name: 'Freelance', type: 'income' as const, icon: 'laptop' },
  { name: 'Beasiswa', type: 'income' as const, icon: 'award' },
  { name: 'Transfer Orang Tua', type: 'income' as const, icon: 'heart' },
  { name: 'Investasi', type: 'income' as const, icon: 'trending-up' },
  { name: 'Lainnya (Pemasukan)', type: 'income' as const, icon: 'plus-circle' },
  { name: 'Tambah Saldo', type: 'income' as const, icon: 'plus-circle' },
  { name: 'Makanan & Minuman', type: 'expense' as const, icon: 'utensils' },
  { name: 'Transportasi', type: 'expense' as const, icon: 'bus' },
  { name: 'Belanja', type: 'expense' as const, icon: 'shopping-cart' },
  { name: 'Tagihan & Utilitas', type: 'expense' as const, icon: 'file-text' },
  { name: 'Pendidikan', type: 'expense' as const, icon: 'book' },
  { name: 'Hiburan', type: 'expense' as const, icon: 'music' },
  { name: 'Kesehatan', type: 'expense' as const, icon: 'activity' },
  { name: 'Lainnya (Pengeluaran)', type: 'expense' as const, icon: 'minus-circle' },
  { name: 'Kurangi Saldo', type: 'expense' as const, icon: 'minus-circle' },
];

async function seedAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@moneymate.com')
    .trim()
    .toLowerCase();
  const name = process.env.SEED_ADMIN_NAME?.trim() || 'Admin MoneyMate';
  const password = process.env.SEED_ADMIN_PASSWORD?.trim();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({
      where: { email },
      data: { role: 'admin', isActive: true },
    });
    console.log(`✔ Admin ${email} sudah ada (password tidak diubah)`);
    return;
  }

  if (!password) {
    console.warn(
      `⚠ Admin ${email} belum ada dan SEED_ADMIN_PASSWORD kosong; pembuatan admin dilewati.`
    );
    return;
  }

  await prisma.user.create({
    data: {
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: 'admin',
    },
  });
  console.log(`✔ Admin ${email} dibuat`);
}

async function main() {
  for (const category of defaultCategories) {
    const existing = await prisma.category.findFirst({
      where: { name: category.name, type: category.type },
    });

    if (existing) {
      await prisma.category.update({
        where: { id: existing.id },
        data: { icon: category.icon },
      });
    } else {
      await prisma.category.create({ data: category });
    }
  }
  console.log(`✔ ${defaultCategories.length} kategori siap`);

  await seedAdmin();
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('Seed gagal:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
