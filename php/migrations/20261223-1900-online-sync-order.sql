-- A player can have several race updates in flight (scripts/mk/online-sync-window.js): sync_seq keeps
-- an older one from overwriting a newer one, client_key keeps a resent item from being created twice.
ALTER TABLE `mkplayers` ADD COLUMN IF NOT EXISTS `sync_seq` bigint(20) unsigned NOT NULL DEFAULT 0;
ALTER TABLE `items` ADD COLUMN IF NOT EXISTS `created_by` int(11) NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS `client_key` bigint(20) unsigned DEFAULT NULL, ADD COLUMN IF NOT EXISTS `sync_seq` bigint(20) unsigned NOT NULL DEFAULT 0;
ALTER TABLE `items` ADD UNIQUE INDEX IF NOT EXISTS `client_key` (`course`,`created_by`,`client_key`);
