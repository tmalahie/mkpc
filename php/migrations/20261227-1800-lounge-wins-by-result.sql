-- A lounge win is now a mogi whose own result raised the rating, as on Lorenzi: a penalty or a
-- staff adjustment charged on top no longer turns a win into a loss, or a loss into a win.
-- A rating stopped by the floor cannot be split, so it keeps the move it made.
UPDATE `mklounge_players` p
SET p.wins = (
	SELECT COUNT(*) FROM `mklounge_match_players` mp
	INNER JOIN `mklounge_matches` m ON m.id=mp.`match` AND m.season=p.season
	WHERE mp.player=p.player AND m.cancelled_reason IS NULL
		AND mp.final_score IS NOT NULL AND mp.mmr_after IS NOT NULL
		AND ROUND(IF(mp.mmr_after <= COALESCE((SELECT s.value FROM `mklounge_settings` s WHERE s.name='mmr_min'), 0), mp.mmr_after - mp.mmr_before,
			mp.mmr_after - mp.mmr_before - COALESCE(mp.mmr_penalty, 0) - COALESCE(mp.mmr_adjust, 0)), 6) > 0
);
