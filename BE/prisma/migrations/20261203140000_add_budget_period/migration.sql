-- Dukungan periode anggaran: bulanan, mingguan, dan custom (rentang tanggal).
ALTER TABLE `budgets`
    ADD COLUMN `period_type` VARCHAR(20) NOT NULL DEFAULT 'monthly' AFTER `year`,
    ADD COLUMN `start_date` DATE NULL AFTER `period_type`,
    ADD COLUMN `end_date` DATE NULL AFTER `start_date`;

-- Backfill anggaran lama agar memiliki rentang tanggal bulan penuh.
UPDATE `budgets`
SET `start_date` = DATE(CONCAT(`year`, '-', LPAD(`month`, 2, '0'), '-01')),
    `end_date` = LAST_DAY(DATE(CONCAT(`year`, '-', LPAD(`month`, 2, '0'), '-01')))
WHERE `start_date` IS NULL;

-- Unik per periode (bukan lagi per bulan) supaya mingguan/custom bisa dibuat.
-- Index baru dibuat lebih dulu karena index lama dipakai foreign key category_id.
CREATE UNIQUE INDEX `unique_budget_period`
    ON `budgets`(`user_id`, `category_id`, `period_type`, `start_date`);

DROP INDEX `unique_budget` ON `budgets`;
