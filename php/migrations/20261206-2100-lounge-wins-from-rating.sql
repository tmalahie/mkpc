-- A win is a mogi the player's rating went up in, as on Lorenzi, not a mogi they topped on points.
UPDATE `mklounge_players` p
SET p.wins = (
	SELECT COUNT(*) FROM `mklounge_match_players` mp
	INNER JOIN `mklounge_matches` m ON m.id = mp.`match`
	WHERE mp.player = p.player AND m.season = p.season AND m.ended_at IS NOT NULL
		AND m.cancelled_reason IS NULL AND mp.final_score IS NOT NULL AND mp.mmr_after > mp.mmr_before
);
