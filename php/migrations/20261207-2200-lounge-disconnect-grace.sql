ALTER TABLE `mklounge_matches` ADD COLUMN IF NOT EXISTS `disconnect_grace_ended_at` timestamp NULL DEFAULT NULL AFTER `cancelled_reason`;
