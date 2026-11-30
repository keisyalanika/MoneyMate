-- Simpan nickname pengguna agar dapat disinkronkan antar perangkat
ALTER TABLE `users` ADD COLUMN `nickname` VARCHAR(100) NULL AFTER `name`;
