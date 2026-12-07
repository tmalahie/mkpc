ALTER TABLE `mklounge_match_players` ADD COLUMN IF NOT EXISTS `arrived_at` timestamp NULL DEFAULT NULL AFTER `strike_reason`;
