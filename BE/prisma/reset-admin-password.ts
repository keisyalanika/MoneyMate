import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/prisma';

/**
 * Reset kata sandi akun admin langsung di database.
 *
 * Berbeda dengan seed (yang sengaja tidak mengubah password akun yang sudah
 * ada), script ini memaksa password diganti. Berguna saat password admin
 * terlupa atau setelah SEED_ADMIN_PASSWORD diubah tetapi akun sudah terlanjur
 * dibuat.
 *
 * Pemakaian:
 *   npm run admin:reset-password -- <email> <password-baru>
 *
 * Bila argumen tidak diisi, dipakai SEED_ADMIN_EMAIL & SEED_ADMIN_PASSWORD.
 * Untuk mengubah database hosted (Neon), isi DATABASE_URL dulu, misalnya:
 *   DATABASE_URL="postgresql://...neon.tech/moneymate?sslmode=require" \
 *     npm run admin:reset-password -- admin@moneymate.com "PasswordBaru123"
 */
async function main() {
  const email = (process.argv[2] || process.env.SEED_ADMIN_EMAIL || 'admin@moneymate.com')
    .trim()
    .toLowerCase();
  const password = (process.argv[3] || process.env.SEED_ADMIN_PASSWORD || '').trim();
  const name = process.env.SEED_ADMIN_NAME?.trim() || 'Admin MoneyMate';

  if (!email) {
    console.error('✖ Email admin wajib diisi.');
    process.exit(1);
  }

  if (!password) {
    console.error(
      '✖ Kata sandi baru wajib diisi.\n' +
        '  Contoh: npm run admin:reset-password -- admin@moneymate.com "PasswordBaru123"'
    );
    process.exit(1);
  }

  if (password.length < 6) {
    console.error('✖ Kata sandi minimal 6 karakter.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (!existing) {
    const created = await prisma.user.create({
      data: {
        name,
        email,
        password: passwordHash,
        role: 'admin',
        isActive: true,
      },
    });
    console.log(`✔ Akun admin ${email} dibuat dengan kata sandi baru (id ${created.id}).`);
    return;
  }

  await prisma.user.update({
    where: { email },
    data: { password: passwordHash, role: 'admin', isActive: true },
  });
  console.log(`✔ Kata sandi admin ${email} berhasil diperbarui (id ${existing.id}).`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('Reset password gagal:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
