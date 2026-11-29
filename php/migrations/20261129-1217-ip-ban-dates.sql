ALTER TABLE `ip_bans` ADD COLUMN IF NOT EXISTS `created_at` timestamp NOT NULL DEFAULT current_timestamp() INVISIBLE;

UPDATE `ip_bans` i
INNER JOIN `mkbans` b ON b.player=i.player
SET i.created_at=b.ban_date
WHERE i.created_at>b.ban_date;

UPDATE `ip_bans` i
INNER JOIN (SELECT player, MAX(sanction_date) AS sanction_date FROM `mksanctions` WHERE type IN ('tempban','ban') GROUP BY player) s ON s.player=i.player
LEFT JOIN `mkbans` b ON b.player=i.player
SET i.created_at=s.sanction_date
WHERE b.player IS NULL AND i.created_at>s.sanction_date;
