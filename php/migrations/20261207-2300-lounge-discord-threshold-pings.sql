ALTER TABLE `mklounge_queues` ADD COLUMN IF NOT EXISTS `discord_ping_players` tinyint(3) unsigned DEFAULT NULL AFTER `discord_here_at`;
UPDATE `mklounge_queues` q SET q.discord_ping_players=(
	SELECT COUNT(*) FROM `mklounge_queue_members` m WHERE m.queue=q.id AND m.dropped_at IS NULL
) WHERE q.status IN ('open','locked','voting','drafting') AND q.discord_ping_players IS NULL;
