-- Tambahkan kolom snapshot undo & status undo pada audit_logs
ALTER TABLE `audit_logs`
  ADD COLUMN `undo_payload` JSON NULL AFTER `description`,
  ADD COLUMN `undone_at` TIMESTAMP(0) NULL AFTER `undo_payload`,
  ADD COLUMN `undone_by` INT NULL AFTER `undone_at`;
