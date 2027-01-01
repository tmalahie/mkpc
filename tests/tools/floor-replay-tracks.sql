-- The tracks of the CT Lounge pool (the multicup of the current season), for tests/tools/floor-replay.spec.ts.
-- To replay other complete tracks, add their ids to the last IN list.
SELECT d.id, JSON_VALUE(c.img_data, '$.w') AS w, JSON_VALUE(c.img_data, '$.h') AS h, TO_BASE64(d.data) AS data
FROM circuits_data d
INNER JOIN circuits c ON c.id = d.id
WHERE d.id IN (
	SELECT circuit FROM (
		SELECT cup.circuit0 AS circuit, t.mcup FROM mkmcups_tracks t INNER JOIN mkcups cup ON cup.id = t.cup WHERE cup.mode = 1
		UNION SELECT cup.circuit1, t.mcup FROM mkmcups_tracks t INNER JOIN mkcups cup ON cup.id = t.cup WHERE cup.mode = 1
		UNION SELECT cup.circuit2, t.mcup FROM mkmcups_tracks t INNER JOIN mkcups cup ON cup.id = t.cup WHERE cup.mode = 1
		UNION SELECT cup.circuit3, t.mcup FROM mkmcups_tracks t INNER JOIN mkcups cup ON cup.id = t.cup WHERE cup.mode = 1
	) pool
	WHERE pool.mcup = (SELECT multicup_id FROM mklounge_seasons ORDER BY id DESC LIMIT 1)
) OR d.id IN (0)
ORDER BY d.id;
