-- mkanalytics held the ad clicks of 2023 and nothing has written to it since; it becomes the
-- generic analytics table described in .claude/docs/analytics.md.
ALTER TABLE `mkanalytics` CHANGE COLUMN IF EXISTS `date` `created_at` timestamp(3) NOT NULL DEFAULT current_timestamp(3);
ALTER TABLE `mkanalytics` CHANGE COLUMN IF EXISTS `metadata` `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`data`));
ALTER TABLE `mkanalytics` MODIFY `id` int(10) unsigned NOT NULL AUTO_INCREMENT, MODIFY `event` varchar(64) NOT NULL;
ALTER TABLE `mkanalytics` ADD COLUMN IF NOT EXISTS `player` int(11) DEFAULT NULL AFTER `event`, ADD COLUMN IF NOT EXISTS `identifiant` int(10) unsigned DEFAULT NULL AFTER `player`;
ALTER TABLE `mkanalytics` DROP INDEX IF EXISTS `event`;
ALTER TABLE `mkanalytics` ADD INDEX IF NOT EXISTS `event` (`event`,`created_at`), ADD INDEX IF NOT EXISTS `player` (`player`,`event`,`created_at`), ADD INDEX IF NOT EXISTS `created_at` (`created_at`);
