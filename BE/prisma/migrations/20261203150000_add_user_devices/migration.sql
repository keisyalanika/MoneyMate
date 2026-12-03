-- Deteksi login dari perangkat berbeda.
CREATE TABLE `user_devices` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `device_id` VARCHAR(128) NOT NULL,
    `device_name` VARCHAR(120) NULL,
    `platform` VARCHAR(20) NOT NULL DEFAULT 'android',
    `ip_address` VARCHAR(64) NULL,
    `last_login_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `uniq_user_device`(`user_id`, `device_id`),
    INDEX `idx_user_devices_user`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `user_devices`
    ADD CONSTRAINT `user_devices_user_id_fkey`
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
