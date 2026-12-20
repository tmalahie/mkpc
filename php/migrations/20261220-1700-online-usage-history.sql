CREATE TABLE IF NOT EXISTS `mkonlineraceplayers` (
  `race` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  PRIMARY KEY (`race`,`player`),
  KEY `player` (`player`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `mkonlineraces` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `course` int(10) unsigned NOT NULL,
  `cup` int(10) unsigned NOT NULL,
  `mode` tinyint(1) NOT NULL,
  `link` int(10) unsigned NOT NULL,
  `players` tinyint(3) unsigned NOT NULL,
  `started_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `started_at` (`started_at`),
  KEY `link` (`link`,`started_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `mkonlinesearches` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `player` int(11) NOT NULL,
  `cup` int(10) unsigned NOT NULL,
  `mode` tinyint(1) NOT NULL,
  `link` int(10) unsigned NOT NULL,
  `started_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `last_poll_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `polls` smallint(5) unsigned NOT NULL DEFAULT 1,
  `found_at` timestamp NULL DEFAULT NULL,
  `course` int(10) unsigned DEFAULT NULL,
  `spectator` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `player` (`player`,`found_at`,`last_poll_at`),
  KEY `started_at` (`started_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
