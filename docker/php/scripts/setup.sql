DROP DATABASE IF EXISTS mkpc;
CREATE DATABASE mkpc;
USE mkpc;
/*M!999999\- enable the sandbox mode */ 
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `arenes` (
  `ID` int(11) NOT NULL AUTO_INCREMENT,
  `publication_date` timestamp NULL DEFAULT NULL,
  `nom` varchar(255) DEFAULT NULL,
  `auteur` varchar(255) NOT NULL DEFAULT '',
  `img_data` text NOT NULL DEFAULT '{}',
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `note` float NOT NULL DEFAULT 0,
  `nbnotes` int(11) NOT NULL DEFAULT 0,
  `pscore` float NOT NULL DEFAULT 0,
  `tscore` float NOT NULL DEFAULT 0,
  `nbcomments` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`ID`),
  KEY `publication_date` (`publication_date`),
  KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`),
  KEY `pscore` (`pscore`),
  KEY `tscore` (`tscore`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `arenes_data` (
  `id` int(10) NOT NULL,
  `data` mediumblob NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `circuits` (
  `ID` int(10) NOT NULL AUTO_INCREMENT,
  `publication_date` timestamp NULL DEFAULT NULL,
  `nom` varchar(255) DEFAULT NULL,
  `auteur` varchar(255) NOT NULL DEFAULT '',
  `img_data` text NOT NULL DEFAULT '{}',
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `note` float NOT NULL DEFAULT 0,
  `nbnotes` int(11) NOT NULL DEFAULT 0,
  `pscore` float NOT NULL DEFAULT 0,
  `tscore` float NOT NULL DEFAULT 0,
  `nbcomments` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`ID`),
  KEY `publication_date` (`publication_date`),
  KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`),
  KEY `pscore` (`pscore`),
  KEY `tscore` (`tscore`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `circuits_data` (
  `id` int(10) NOT NULL,
  `data` mediumblob NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ip_bans` (
  `player` int(11) NOT NULL,
  `ip1` int(10) unsigned NOT NULL,
  `ip2` int(10) unsigned NOT NULL,
  `ip3` int(10) unsigned NOT NULL,
  `ip4` int(10) unsigned NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp() INVISIBLE,
  PRIMARY KEY (`player`,`ip1`,`ip2`,`ip3`,`ip4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `course` int(11) NOT NULL,
  `type` tinyint(4) NOT NULL,
  `holder` int(11) NOT NULL,
  `updated_at` bigint(20) unsigned NOT NULL,
  `updated_by` int(11) NOT NULL,
  `data` varbinary(252) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `course` (`course`)
) ENGINE=MEMORY DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mariokart` (
  `id` int(10) NOT NULL AUTO_INCREMENT,
  `map` tinyint(2) NOT NULL,
  `time` bigint(13) NOT NULL,
  `cup` int(10) unsigned NOT NULL,
  `mode` tinyint(1) NOT NULL,
  `link` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `time` (`time`),
  KEY `map` (`map`,`time`)
) ENGINE=MEMORY DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `marks` (
  `circuit` int(11) NOT NULL,
  `identifiant` int(11) unsigned NOT NULL,
  `identifiant2` int(11) unsigned NOT NULL,
  `identifiant3` int(11) unsigned NOT NULL,
  `identifiant4` int(11) unsigned NOT NULL,
  `note` float NOT NULL,
  KEY `arene` (`circuit`,`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `metaitem` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `settings` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mka` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkadvent` (
  `year` smallint(6) NOT NULL,
  `user` int(11) NOT NULL,
  `day` tinyint(4) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`year`,`user`,`day`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkanalytics` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `event` varchar(255) NOT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`metadata`)),
  PRIMARY KEY (`id`),
  KEY `event` (`event`,`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkavis` (
  `circuit` int(11) NOT NULL,
  `identifiant` int(11) unsigned NOT NULL,
  `identifiant2` int(11) unsigned NOT NULL,
  `identifiant3` int(11) unsigned NOT NULL,
  `identifiant4` int(11) unsigned NOT NULL,
  `note` float NOT NULL,
  PRIMARY KEY (`circuit`,`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkawarded` (
  `user` int(11) NOT NULL,
  `award` int(11) NOT NULL,
  `value` varchar(255) NOT NULL,
  PRIMARY KEY (`user`,`award`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkawards` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ordering` int(11) NOT NULL,
  `link` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `notif_msg_en` varchar(255) NOT NULL DEFAULT '',
  `notif_msg_fr` varchar(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkb` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkbadmsglog` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `player` int(11) NOT NULL,
  `course` int(11) NOT NULL,
  `chat` int(11) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `message` varchar(255) NOT NULL,
  `code` tinyint(4) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkbadnicks` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `word` varchar(255) NOT NULL,
  `ignore_separators` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `word` (`word`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkbadwords` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `word` varchar(255) NOT NULL,
  `action` enum('none','block','mute') NOT NULL DEFAULT 'none',
  `ignore_separators` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `word` (`word`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkbans` (
  `player` int(11) NOT NULL,
  `msg` text NOT NULL,
  `ban_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `end_date` date DEFAULT NULL,
  PRIMARY KEY (`player`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkbglayers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `bg` int(11) NOT NULL,
  `ordering` int(11) NOT NULL,
  `filename` varchar(255) NOT NULL,
  `url` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkbgs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL DEFAULT '',
  `creation_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `identifiant` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkbrowsers` (
  `player` int(11) NOT NULL,
  `browser` varchar(255) CHARACTER SET latin1 COLLATE latin1_general_ci NOT NULL,
  PRIMARY KEY (`player`,`browser`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkc` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcategories` (
  `id` int(11) NOT NULL,
  `nom` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` varchar(255) NOT NULL,
  `summary` varchar(255) NOT NULL,
  `ordre` int(11) NOT NULL,
  `ordering` int(11) NOT NULL,
  `adminonly` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcats` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name1` varchar(255) NOT NULL,
  `name0` varchar(255) NOT NULL,
  `color` varchar(7) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkchallenges` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `clist` int(11) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `name` varchar(255) NOT NULL DEFAULT '',
  `difficulty` tinyint(1) NOT NULL,
  `data` text NOT NULL,
  `avgrating` float NOT NULL DEFAULT 0,
  `nbratings` int(11) NOT NULL DEFAULT 0,
  `status` enum('pending_completion','pending_publication','pending_moderation','active','deleted') CHARACTER SET utf8 COLLATE utf8_general_ci NOT NULL,
  `validation` text NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `clist` (`clist`),
  KEY `date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkchallenges_d` AS SELECT
 1 AS `day`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkchallenges_m` AS SELECT
 1 AS `y`,
  1 AS `m`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkchars` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(30) NOT NULL DEFAULT '',
  `author` varchar(250) DEFAULT NULL,
  `publication_date` timestamp NULL DEFAULT NULL,
  `identifiant` int(11) unsigned NOT NULL,
  `identifiant2` int(11) unsigned NOT NULL,
  `identifiant3` int(11) unsigned NOT NULL,
  `identifiant4` int(11) unsigned NOT NULL,
  `sprites` varchar(250) NOT NULL DEFAULT '',
  `speed` float NOT NULL DEFAULT 0,
  `acceleration` float NOT NULL DEFAULT 0,
  `handling` float NOT NULL DEFAULT 0,
  `mass` float NOT NULL DEFAULT 0,
  `music` varchar(255) CHARACTER SET utf8 COLLATE utf8_general_ci DEFAULT NULL,
  `avgrating` float NOT NULL DEFAULT 0,
  `nbratings` int(11) NOT NULL DEFAULT 0,
  `playcount` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sprites` (`sprites`),
  KEY `publication_date` (`publication_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkchat` (
  `id` int(10) NOT NULL AUTO_INCREMENT,
  `course` int(10) NOT NULL,
  `auteur` int(10) NOT NULL,
  `message` text NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `course` (`course`),
  KEY `auteur` (`auteur`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkchats` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `sender` int(10) unsigned NOT NULL,
  `receiver` int(10) unsigned NOT NULL,
  `message` text NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `seen` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `date` (`date`),
  KEY `unseen` (`receiver`,`seen`),
  KEY `sender` (`sender`,`receiver`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkchats_d` AS SELECT
 1 AS `day`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkchats_m` AS SELECT
 1 AS `y`,
  1 AS `m`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkchatvoc` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `course` int(11) NOT NULL,
  `player` int(11) NOT NULL,
  `muted` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `player` (`course`,`player`)
) ENGINE=MEMORY DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci ROW_FORMAT=COMPACT;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkchatvocpeer` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `sender` int(11) NOT NULL,
  `receiver` int(11) NOT NULL,
  `signal_data` varchar(8192) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sender` (`sender`),
  KEY `receiver` (`receiver`)
) ENGINE=MEMORY DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci ROW_FORMAT=COMPACT;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkchisto` (
  `id` int(11) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `list` enum('all','unlocked','collab') NOT NULL DEFAULT 'all',
  `acceleration` float NOT NULL,
  `speed` float NOT NULL,
  `handling` float NOT NULL,
  `mass` float NOT NULL,
  `date` timestamp NOT NULL DEFAULT '0000-00-00 00:00:00',
  `rating` tinyint(1) unsigned NOT NULL,
  PRIMARY KEY (`id`,`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`),
  KEY `date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcircuits` (
  `id` int(10) NOT NULL AUTO_INCREMENT,
  `publication_date` timestamp NULL DEFAULT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `note` float NOT NULL DEFAULT 0,
  `nbnotes` int(11) NOT NULL,
  `pscore` float NOT NULL DEFAULT 0,
  `tscore` float NOT NULL DEFAULT 0,
  `nbcomments` int(11) NOT NULL,
  `type` bit(1) NOT NULL,
  `map` tinyint(2) NOT NULL,
  `laps` tinyint(4) NOT NULL,
  `nom` varchar(255) NOT NULL,
  `auteur` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `publication_date` (`publication_date`),
  KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`),
  KEY `pscore` (`pscore`),
  KEY `tscore` (`tscore`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclbans` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `identifiant` int(10) unsigned NOT NULL,
  `link` varchar(255) DEFAULT NULL,
  `username` varchar(255) DEFAULT NULL,
  `msg` text DEFAULT NULL,
  `ban_until_date` date DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclorder` (
  `clist` int(11) NOT NULL,
  `challenge` int(11) NOT NULL,
  `position` int(11) NOT NULL,
  PRIMARY KEY (`clist`,`challenge`,`position`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclrace` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('','arenes','circuits','mkcircuits','mkcups','mkmcups') CHARACTER SET utf8 COLLATE utf8_general_ci NOT NULL DEFAULT '',
  `circuit` int(11) DEFAULT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `type` (`type`,`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclrecheck` (
  `id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclrewardchs` (
  `reward` int(11) NOT NULL,
  `challenge` int(11) NOT NULL,
  PRIMARY KEY (`reward`,`challenge`),
  KEY `challenge` (`challenge`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclrewarded` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `player` int(11) NOT NULL,
  `reward` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `player` (`player`,`reward`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclrewards` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `clist` int(11) NOT NULL,
  `charid` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcltry` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `player` int(11) NOT NULL,
  `challenge` int(11) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclvalidations` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `challenge` int(11) NOT NULL,
  `validator` int(11) NOT NULL,
  `accepted` tinyint(1) NOT NULL,
  `validation` text NOT NULL,
  PRIMARY KEY (`id`),
  KEY `challenge` (`challenge`,`accepted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkclwin` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `challenge` int(11) NOT NULL,
  `player` int(11) NOT NULL,
  `creator` tinyint(1) NOT NULL DEFAULT 0,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `rating` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `challenge` (`challenge`,`player`),
  KEY `player` (`player`),
  KEY `date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcollablinks` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `creation_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `type` enum('arenes','circuits','mkcircuits','mkcups','mkmcups','mkchars','mkdecors','mkbgs') NOT NULL,
  `creation_id` int(11) NOT NULL,
  `secret` char(24) NOT NULL,
  `rights` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `secret` (`secret`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcomments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `circuit` int(11) NOT NULL,
  `type` enum('arenes','circuits','mkcircuits','mkcups','mkmcups') CHARACTER SET latin1 COLLATE latin1_general_ci NOT NULL,
  `auteur` int(11) NOT NULL,
  `message` text NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `circuit` (`circuit`,`type`),
  KEY `auteur` (`auteur`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkconnectes` (
  `id` int(10) NOT NULL,
  `connecte` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkconvs` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `sender` int(10) unsigned NOT NULL,
  `receiver` int(10) unsigned NOT NULL,
  `writting` timestamp NULL DEFAULT NULL,
  `reduced` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sender` (`sender`,`receiver`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcooldownhist` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `player` int(11) NOT NULL,
  `identifiant` int(11) unsigned NOT NULL,
  `type` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `player` (`player`),
  KEY `identifiant` (`identifiant`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcountries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `code` varchar(2) NOT NULL,
  `name_fr` varchar(255) NOT NULL,
  `name_en` varchar(255) NOT NULL,
  `ordering` smallint(5) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkcups` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `publication_date` timestamp NULL DEFAULT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `note` float NOT NULL DEFAULT 0,
  `nbnotes` int(11) NOT NULL,
  `pscore` float NOT NULL DEFAULT 0,
  `tscore` float NOT NULL DEFAULT 0,
  `nbcomments` int(11) NOT NULL,
  `mode` tinyint(1) NOT NULL,
  `circuit0` int(10) unsigned NOT NULL,
  `circuit1` int(10) unsigned NOT NULL,
  `circuit2` int(10) unsigned NOT NULL,
  `circuit3` int(10) unsigned NOT NULL,
  `nom` tinytext NOT NULL,
  `auteur` tinytext NOT NULL,
  `options` text NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `publication_date` (`publication_date`),
  KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`),
  KEY `pscore` (`pscore`),
  KEY `tscore` (`tscore`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkd` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkdecors` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL DEFAULT '',
  `creation_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `identifiant` int(10) unsigned NOT NULL,
  `sprites` varchar(255) NOT NULL DEFAULT '',
  `img_data` text NOT NULL DEFAULT '',
  `type` varchar(255) NOT NULL,
  `extra_parent_id` int(11) DEFAULT NULL,
  `options` text NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `extra_parent_id` (`extra_parent_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mke` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkf` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkfollowers` (
  `user` int(11) NOT NULL,
  `topic` int(11) NOT NULL,
  PRIMARY KEY (`user`,`topic`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkfollowusers` (
  `follower` int(11) NOT NULL,
  `followed` int(11) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`followed`,`follower`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkg` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgamecpu` (
  `course` int(11) NOT NULL,
  `min_id` int(11) NOT NULL,
  `max_id` int(11) NOT NULL,
  PRIMARY KEY (`course`),
  UNIQUE KEY `min_id` (`min_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgamecrash` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `player` int(11) NOT NULL,
  `identifiant` int(11) unsigned NOT NULL,
  `stack` text NOT NULL,
  `referrer` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkgamecrash_d` AS SELECT
 1 AS `day`,
  1 AS `nb`,
  1 AS `nb_distinct` */;
SET character_set_client = @saved_cs_client;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgamedata` (
  `game` int(11) NOT NULL,
  `aRaceCount` int(11) NOT NULL,
  `raceCount` int(11) NOT NULL,
  `tracks` varchar(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`game`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgameoptions` (
  `id` int(11) unsigned NOT NULL,
  `rules` text NOT NULL,
  `public` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `public` (`public`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgamerank` (
  `game` int(11) NOT NULL,
  `player` int(11) NOT NULL,
  `pts` int(11) NOT NULL,
  PRIMARY KEY (`game`,`player`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgamestates` (
  `id` int(11) NOT NULL,
  `extra` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgametime` (
  `player` int(11) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `time` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`player`,`identifiant`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkgametime_d` AS SELECT
 1 AS `day`,
  1 AS `gametime` */;
SET character_set_client = @saved_cs_client;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgametimehist` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `player` int(11) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `time` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `player` (`player`,`identifiant`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkghosts` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  `class` tinyint(3) unsigned NOT NULL DEFAULT 150,
  `type` enum('circuits','mkcircuits','') NOT NULL DEFAULT '',
  `circuit` int(11) NOT NULL,
  `perso` varchar(255) NOT NULL,
  `time` int(11) NOT NULL,
  `lap_times` varchar(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`,`class`,`type`,`circuit`) USING BTREE,
  KEY `perso` (`perso`(191)),
  KEY `type` (`class`,`type`,`circuit`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkghostsdata` (
  `id` int(11) NOT NULL,
  `data` mediumblob NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkgoodwords` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `word` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `word` (`word`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkh` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mki` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkidentifiants` (
  `identifiant` int(10) unsigned NOT NULL,
  `file_quota` int(11) DEFAULT NULL,
  `tt_quota` int(11) DEFAULT NULL,
  `upload_size` int(11) DEFAULT NULL,
  `external_size` int(11) DEFAULT NULL,
  `message_size` int(11) DEFAULT NULL,
  `disable_cooldown` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`identifiant`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkignores` (
  `ignorer` int(10) unsigned NOT NULL,
  `ignored` int(10) unsigned NOT NULL,
  PRIMARY KEY (`ignorer`,`ignored`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkinvitations` (
  `demandeur` int(10) NOT NULL,
  `receveur` int(10) NOT NULL,
  `reponse` tinyint(1) NOT NULL,
  `connecte` int(10) unsigned NOT NULL,
  `message` text NOT NULL,
  `battle` tinyint(1) NOT NULL,
  PRIMARY KEY (`demandeur`,`receveur`,`battle`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkipcountry` (
  `ip` varchar(250) NOT NULL,
  `country` varchar(255) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`ip`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkips` (
  `player` int(10) unsigned NOT NULL,
  `ip1` int(10) unsigned NOT NULL,
  `ip2` int(10) unsigned NOT NULL,
  `ip3` int(10) unsigned NOT NULL,
  `ip4` int(10) unsigned NOT NULL,
  PRIMARY KEY (`player`,`ip1`,`ip2`,`ip3`,`ip4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkj` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkjoueurs` (
  `id` int(10) NOT NULL AUTO_INCREMENT,
  `course` int(10) NOT NULL,
  `nom` tinytext NOT NULL,
  `code` tinytext NOT NULL,
  `joueur` varchar(255) NOT NULL,
  `choice_map` tinyint(2) NOT NULL,
  `choice_rand` tinyint(1) NOT NULL,
  `pts_vs` int(11) NOT NULL,
  `pts_battle` int(11) NOT NULL,
  `pts_challenge` int(11) NOT NULL,
  `online` tinyint(1) NOT NULL,
  `banned` tinyint(1) NOT NULL DEFAULT 0,
  `deleted` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nom` (`nom`(30)),
  KEY `pts` (`pts_vs`),
  KEY `course` (`course`),
  KEY `joueur` (`joueur`(250)),
  KEY `pts_battle` (`pts_battle`),
  KEY `pts_challenge` (`pts_challenge`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklogs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `auteur` int(11) NOT NULL,
  `log` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `log` (`log`(250))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklogsnapshots` (
  `log` int(11) NOT NULL,
  `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`data`)),
  PRIMARY KEY (`log`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_discord_log` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `channel` varchar(32) NOT NULL,
  `content` text NOT NULL,
  `message_id` varchar(32) NOT NULL DEFAULT '',
  `action` varchar(8) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_events` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `created_at` timestamp(3) NOT NULL DEFAULT current_timestamp(3),
  `event` varchar(32) NOT NULL,
  `request` char(8) NOT NULL,
  `source` varchar(48) NOT NULL,
  `actor` int(10) unsigned DEFAULT NULL,
  `player` int(10) unsigned DEFAULT NULL,
  `queue` int(10) unsigned DEFAULT NULL,
  `privgame_key` int(10) unsigned DEFAULT NULL,
  `data` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `created_at` (`created_at`),
  KEY `player` (`player`,`id`),
  KEY `queue` (`queue`,`id`),
  KEY `privgame_key` (`privgame_key`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_match_players` (
  `match` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  `perso` varchar(250) DEFAULT NULL,
  `team` tinyint(3) unsigned DEFAULT NULL,
  `final_score` int(11) DEFAULT NULL,
  `final_position` tinyint(3) unsigned DEFAULT NULL,
  `gp_scores` varchar(255) DEFAULT NULL,
  `mmr_before` double DEFAULT NULL,
  `mmr_after` double DEFAULT NULL,
  `mmr_delta` double DEFAULT NULL,
  `mmr_penalty` double DEFAULT NULL,
  `mmr_adjust` double DEFAULT NULL,
  `races_played` smallint(5) unsigned NOT NULL DEFAULT 0,
  `last_race` smallint(5) unsigned NOT NULL DEFAULT 0,
  `place_before` smallint(5) unsigned DEFAULT NULL,
  `place_after` smallint(5) unsigned DEFAULT NULL,
  `strike_reason` varchar(32) DEFAULT NULL,
  `arrived_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`match`,`player`),
  KEY `player` (`player`,`match`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_matches` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `queue` int(10) unsigned NOT NULL,
  `season` int(10) unsigned NOT NULL,
  `tier` int(10) unsigned NOT NULL,
  `privgame_key` int(10) unsigned NOT NULL,
  `mode` varchar(8) NOT NULL,
  `mmr_mult` double NOT NULL DEFAULT 1,
  `started_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `ended_at` timestamp NULL DEFAULT NULL,
  `cancelled_reason` varchar(64) DEFAULT NULL,
  `disconnect_grace_ended_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `queue` (`queue`),
  KEY `season_started` (`season`,`started_at`),
  KEY `privgame_key` (`privgame_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_players` (
  `player` int(11) NOT NULL,
  `season` int(10) unsigned NOT NULL,
  `mmr` double NOT NULL DEFAULT 600,
  `peak_mmr` double NOT NULL DEFAULT 600,
  `placement` double DEFAULT NULL,
  `games` int(11) NOT NULL DEFAULT 0,
  `wins` int(11) NOT NULL DEFAULT 0,
  `total_score` int(11) NOT NULL DEFAULT 0,
  `strikes` int(11) NOT NULL DEFAULT 0,
  `banned_until` datetime NULL DEFAULT NULL,
  `rules_accepted_at` timestamp NULL DEFAULT NULL,
  `unlock_dismissed_at` timestamp NULL DEFAULT NULL,
  `placed` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`player`,`season`),
  KEY `season_mmr` (`season`,`mmr`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_queue_members` (
  `queue` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `last_heartbeat` timestamp NOT NULL DEFAULT current_timestamp(),
  `confirmed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `perso` varchar(250) DEFAULT NULL,
  `voted_mode` varchar(8) DEFAULT NULL,
  `team` tinyint(4) DEFAULT NULL,
  `dropped_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`queue`,`player`),
  KEY `player_active` (`player`,`dropped_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_queues` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `season` int(10) unsigned NOT NULL,
  `tier` int(10) unsigned NOT NULL,
  `status` enum('open','locked','voting','drafting','launching','launched','finished','cancelled') NOT NULL DEFAULT 'open',
  `opened_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `locked_at` timestamp NULL DEFAULT NULL,
  `ready_at` timestamp NULL DEFAULT NULL,
  `launched_at` timestamp NULL DEFAULT NULL,
  `discord_here_at` timestamp NULL DEFAULT NULL,
  `discord_ping_players` tinyint(3) unsigned DEFAULT NULL,
  `mode` varchar(8) DEFAULT NULL,
  `draft_turn_at` timestamp NULL DEFAULT NULL,
  `privgame_key` int(10) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `season_tier_status` (`season`,`tier`,`status`),
  KEY `status` (`status`),
  KEY `privgame_key` (`privgame_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_ranks` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(16) NOT NULL,
  `label` varchar(32) NOT NULL,
  `min_mmr` int(11) NOT NULL DEFAULT 0,
  `color` varchar(7) NOT NULL DEFAULT '#ffffff',
  `ordering` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `min_mmr` (`min_mmr`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_seasons` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(64) NOT NULL,
  `multicup_id` int(10) unsigned NOT NULL DEFAULT 0,
  `started_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `ended_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ended_at` (`ended_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_settings` (
  `name` varchar(48) NOT NULL,
  `value` int(11) NOT NULL,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_state` (
  `name` varchar(48) NOT NULL,
  `value` varchar(255) NOT NULL,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_strikes` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `player` int(11) NOT NULL,
  `season` int(10) unsigned NOT NULL,
  `reason` varchar(32) NOT NULL,
  `match` int(10) unsigned DEFAULT NULL,
  `queue` int(10) unsigned DEFAULT NULL,
  `added_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `cleared_at` timestamp NULL DEFAULT NULL,
  `cleared_reason` varchar(16) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `player` (`player`,`season`,`cleared_at`,`created_at`),
  KEY `match` (`match`,`player`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mklounge_tiers` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(8) NOT NULL,
  `label` varchar(32) NOT NULL,
  `min_mmr` int(11) NOT NULL DEFAULT 0,
  `max_mmr` int(11) DEFAULT NULL,
  `min_players` tinyint(3) unsigned NOT NULL DEFAULT 4,
  `ordering` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkmatches` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `player` int(11) NOT NULL,
  `course` int(11) NOT NULL,
  `link` int(10) unsigned NOT NULL DEFAULT 0,
  `race` smallint(5) unsigned NOT NULL DEFAULT 0,
  `rank` tinyint(4) NOT NULL,
  `pts_before` int(11) DEFAULT NULL,
  `pts_inc` smallint(6) DEFAULT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `date` (`date`),
  KEY `player` (`player`),
  KEY `course` (`course`),
  KEY `link` (`link`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkmatches_d` AS SELECT
 1 AS `day`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkmatches_m` AS SELECT
 1 AS `y`,
  1 AS `m`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkmcups` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `publication_date` timestamp NULL DEFAULT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `note` float NOT NULL DEFAULT 0,
  `nbnotes` int(11) NOT NULL,
  `pscore` float NOT NULL DEFAULT 0,
  `tscore` float NOT NULL DEFAULT 0,
  `nbcomments` int(11) NOT NULL,
  `mode` int(11) NOT NULL,
  `nom` varchar(255) NOT NULL,
  `auteur` varchar(255) NOT NULL,
  `options` text NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `publication_date` (`publication_date`),
  KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`),
  KEY `pscore` (`pscore`),
  KEY `tscore` (`tscore`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkmcups_tracks` (
  `mcup` int(11) NOT NULL,
  `ordering` tinyint(4) NOT NULL,
  `cup` int(11) NOT NULL,
  PRIMARY KEY (`mcup`,`ordering`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkmessages` (
  `id` int(10) NOT NULL,
  `topic` int(10) NOT NULL,
  `auteur` int(10) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `message` mediumtext NOT NULL,
  PRIMARY KEY (`topic`,`id`),
  KEY `date` (`date`),
  KEY `topic_date` (`topic`,`date`,`id`),
  KEY `auteur_date` (`auteur`,`date`),
  FULLTEXT KEY `message` (`message`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkmessages_d` AS SELECT
 1 AS `day`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkmessages_m` AS SELECT
 1 AS `y`,
  1 AS `m`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkmigrations` (
  `name` varchar(255) NOT NULL,
  `applied_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkmmlogs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `ctx` varchar(255) NOT NULL,
  `player` int(11) NOT NULL,
  `message` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkmuted` (
  `player` int(11) NOT NULL,
  `identifiant` int(10) unsigned DEFAULT NULL,
  `end_date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`player`),
  KEY `identifiant` (`identifiant`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mknewnicks` (
  `oldnick` varchar(248) NOT NULL,
  `id` int(11) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`oldnick`,`id`,`date`),
  KEY `id` (`id`),
  KEY `date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mknews` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `category` int(11) NOT NULL,
  `author` int(11) NOT NULL,
  `creation_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `publication_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `content` text NOT NULL,
  `status` enum('pending','accepted','rejected') CHARACTER SET utf8 COLLATE utf8_general_ci NOT NULL,
  `reject_reason` text NOT NULL DEFAULT '',
  `nbcomments` int(11) NOT NULL DEFAULT 0,
  `locked` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `publication_date` (`status`,`publication_date`) USING BTREE,
  KEY `author` (`author`,`status`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mknewscoms` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `news` int(11) NOT NULL,
  `author` int(11) NOT NULL,
  `message` text NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `news` (`news`),
  KEY `author` (`author`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mknewsdraft` (
  `author` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `category` int(11) NOT NULL,
  `message` text NOT NULL,
  PRIMARY KEY (`author`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mknewsread` (
  `user` int(11) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mknotes` (
  `circuit` int(10) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `note` tinyint(1) NOT NULL,
  PRIMARY KEY (`circuit`,`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mknotifmute` (
  `user` int(11) NOT NULL,
  `type` enum('answer_comment','answer_forum','circuit_comment','news_moderated','news_comment','answer_newscom','forum_mention','forum_quote','follower_topic','follower_circuit','follower_news','follower_perso','new_followtopic','new_followuser','currently_online','challenge_moderated','follower_challenge','new_record','reaction_topic','reaction_newscom','reaction_news','reaction_trackcom','admin_report','award','lounge_queue') CHARACTER SET utf8 COLLATE utf8_general_ci NOT NULL,
  PRIMARY KEY (`user`,`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mknotifs` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `type` enum('answer_comment','answer_forum','circuit_comment','news_moderated','news_comment','answer_newscom','forum_mention','forum_quote','follower_topic','follower_circuit','follower_news','follower_perso','new_followtopic','new_followuser','currently_online','challenge_moderated','follower_challenge','new_record','new_reaction','admin_report','award','ranked_match_ready','lounge_queue') CHARACTER SET latin1 COLLATE latin1_swedish_ci NOT NULL,
  `user` int(10) unsigned DEFAULT NULL,
  `identifiant` int(10) unsigned DEFAULT NULL,
  `identifiant2` int(10) unsigned DEFAULT NULL,
  `identifiant3` int(10) unsigned DEFAULT NULL,
  `identifiant4` int(10) unsigned DEFAULT NULL,
  `link` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `user` (`user`,`type`),
  KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`,`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mko` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkofficialmsgread` (
  `player` int(11) NOT NULL,
  `message` varchar(255) NOT NULL,
  `read_date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`player`,`message`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkoffroads` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL DEFAULT '',
  `creation_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `identifiant` int(10) unsigned NOT NULL,
  `profile` text NOT NULL DEFAULT '{}',
  PRIMARY KEY (`id`),
  KEY `identifiant` (`identifiant`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkonlineraceplayers` (
  `race` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  PRIMARY KEY (`race`,`player`),
  KEY `player` (`player`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkonlineraces` (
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
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkonlinesearches` (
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
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkp` (
  `id` tinyint(2) NOT NULL,
  `circuit` int(10) NOT NULL,
  `piece` tinyint(2) NOT NULL,
  PRIMARY KEY (`circuit`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkpassrecovery` (
  `token` varchar(255) NOT NULL,
  `player` int(11) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `expiry_date` datetime NOT NULL,
  PRIMARY KEY (`token`),
  KEY `expiry_date` (`expiry_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkpersos_bkp` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `map` tinyint(2) NOT NULL,
  `perso` varchar(255) NOT NULL,
  `temps` smallint(5) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`,`map`),
  KEY `perso` (`perso`(250)),
  KEY `map` (`map`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkpersosel` (
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `perso1` int(11) NOT NULL,
  `perso2` int(11) NOT NULL,
  PRIMARY KEY (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkplayers` (
  `id` int(10) NOT NULL,
  `course` int(10) NOT NULL DEFAULT 0,
  `team` tinyint(1) NOT NULL DEFAULT -1,
  `controller` int(11) NOT NULL DEFAULT 0,
  `x` double NOT NULL DEFAULT 0,
  `y` double NOT NULL DEFAULT 0,
  `z` double NOT NULL DEFAULT 0,
  `speed` double NOT NULL DEFAULT 0,
  `speedinc` double NOT NULL DEFAULT 0,
  `heightinc` double NOT NULL DEFAULT 0,
  `rotation` double NOT NULL DEFAULT 0,
  `rotincdir` double NOT NULL DEFAULT 0,
  `rotinc` double NOT NULL DEFAULT 0,
  `drift` tinyint(4) NOT NULL DEFAULT 0,
  `driftinc` tinyint(4) NOT NULL DEFAULT 0,
  `driftcpt` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `size` double NOT NULL DEFAULT 1,
  `tourne` tinyint(2) NOT NULL DEFAULT 0,
  `tombe` tinyint(2) NOT NULL DEFAULT 0,
  `arme` varchar(15) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT '',
  `stash` varchar(15) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT '',
  `tours` tinyint(1) NOT NULL DEFAULT 0,
  `demitours` tinyint(1) DEFAULT 0,
  `ballons` tinyint(3) NOT NULL DEFAULT 1,
  `reserve` tinyint(3) NOT NULL DEFAULT 4,
  `champi` tinyint(2) NOT NULL DEFAULT 0,
  `etoile` tinyint(2) NOT NULL DEFAULT 0,
  `megachampi` tinyint(2) NOT NULL DEFAULT 0,
  `billball` tinyint(2) NOT NULL DEFAULT 0,
  `eclair` tinyint(3) NOT NULL DEFAULT 0,
  `place` tinyint(1) NOT NULL DEFAULT 0,
  `aipoint` smallint(6) NOT NULL DEFAULT 0,
  `aPts` int(11) NOT NULL DEFAULT 0,
  `connecte` bigint(11) NOT NULL DEFAULT 0,
  `finaltime` int(11) NOT NULL,
  `finalts` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`) USING HASH,
  KEY `course` (`course`) USING HASH
) ENGINE=MEMORY DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkpollres` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `poll` int(11) NOT NULL,
  `answer` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `poll` (`poll`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkpolls` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title_fr` varchar(255) NOT NULL,
  `question_fr` varchar(255) NOT NULL,
  `title_en` varchar(255) NOT NULL,
  `question_en` varchar(255) NOT NULL,
  `type` enum('radio','checkbox') CHARACTER SET latin1 COLLATE latin1_swedish_ci NOT NULL,
  `over` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkprivgame` (
  `id` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  `creation_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `last_used_date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkprofiles` (
  `id` int(10) unsigned NOT NULL,
  `identifiant` int(10) unsigned DEFAULT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `avatar` varchar(255) NOT NULL,
  `nick_color` text NOT NULL,
  `nbmessages` int(10) unsigned NOT NULL,
  `email` varchar(255) NOT NULL,
  `country` int(11) NOT NULL,
  `birthdate` date DEFAULT NULL,
  `sub_date` timestamp NULL DEFAULT NULL,
  `last_connect` timestamp NOT NULL DEFAULT current_timestamp(),
  `description` text NOT NULL,
  PRIMARY KEY (`id`),
  KEY `birthdate` (`birthdate`),
  KEY `nbmessages` (`nbmessages`),
  KEY `country` (`country`),
  KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkprofiles_d` AS SELECT
 1 AS `day`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8mb4;
/*!50001 CREATE VIEW `mkprofiles_m` AS SELECT
 1 AS `y`,
  1 AS `m`,
  1 AS `nb` */;
SET character_set_client = @saved_cs_client;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkpublishers` (
  `type` enum('arenes','circuits','mkcircuits','mkcups','mkmcups','mkchars','mkchallenges') NOT NULL,
  `creation_id` int(11) NOT NULL,
  `publisher` int(11) NOT NULL,
  `last_editor` int(11) NOT NULL,
  `published_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`type`,`creation_id`),
  KEY `publisher` (`publisher`),
  KEY `last_editor` (`last_editor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkr` (
  `id` int(10) NOT NULL,
  `circuit` int(10) NOT NULL,
  `s` tinyint(2) NOT NULL,
  `r` tinyint(1) NOT NULL,
  PRIMARY KEY (`circuit`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkracehist` (
  `id` int(10) NOT NULL,
  `map` tinyint(2) NOT NULL,
  `time` bigint(13) NOT NULL,
  `cup` int(10) unsigned NOT NULL,
  `mode` tinyint(1) NOT NULL,
  `link` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `time` (`time`),
  KEY `map` (`map`,`time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkratingoptions` (
  `rating` int(11) NOT NULL,
  `tscore` float NOT NULL,
  PRIMARY KEY (`rating`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkratings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('arenes','circuits','mkcircuits','mkcups','mkmcups') NOT NULL,
  `circuit` int(11) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `rating` tinyint(4) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `type` (`type`,`circuit`,`identifiant`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkreactions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('topic','news','newscom','trackcom') NOT NULL,
  `link` varchar(255) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `member` int(11) NOT NULL,
  `reaction` varchar(30) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `type` (`type`,`link`,`member`,`reaction`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkrecords` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `name` varchar(30) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  `perso` varchar(255) NOT NULL,
  `class` tinyint(3) unsigned NOT NULL DEFAULT 150,
  `type` enum('circuits','mkcircuits','') NOT NULL,
  `circuit` int(11) NOT NULL,
  `time` int(11) NOT NULL,
  `best` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `perso` (`perso`(191)),
  KEY `type` (`class`,`type`,`circuit`) USING BTREE,
  KEY `identifiant` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`,`class`,`type`,`circuit`) USING BTREE,
  KEY `player` (`player`,`type`,`class`,`circuit`) USING BTREE,
  KEY `type_2` (`class`,`type`,`best`,`circuit`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkrecords_bkp` (
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `nom` varchar(20) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  `perso` varchar(255) NOT NULL,
  `type` enum('circuits','mkcircuits') CHARACTER SET latin1 COLLATE latin1_general_ci NOT NULL,
  `circuit` int(10) NOT NULL,
  `temps` smallint(6) unsigned NOT NULL,
  PRIMARY KEY (`nom`,`type`,`circuit`),
  KEY `date` (`date`),
  KEY `perso` (`perso`(250))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkreports` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('topic','circuits','mkcircuits','arenes','mkcups','mkmcups') NOT NULL,
  `link` varchar(255) NOT NULL,
  `count` int(11) NOT NULL,
  `first_reported` timestamp NOT NULL DEFAULT current_timestamp(),
  `last_reported` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `state` enum('pending','acknowledged','archived') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `type` (`type`,`link`),
  KEY `count` (`type`,`state`,`count`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkreportshist` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('topic') NOT NULL,
  `link` varchar(255) NOT NULL,
  `reporter` int(11) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `type` (`type`,`link`,`reporter`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkrights` (
  `player` int(11) NOT NULL,
  `privilege` enum('admin','moderator','organizer','publisher','clvalidator','lounge') CHARACTER SET utf8 COLLATE utf8_general_ci NOT NULL,
  PRIMARY KEY (`player`,`privilege`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mksaves` (
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `scores` varchar(14) NOT NULL,
  PRIMARY KEY (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mksanctions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `player` int(11) NOT NULL,
  `moderator` int(11) DEFAULT NULL,
  `type` enum('warn','tempban','ban') NOT NULL,
  `reason` text DEFAULT NULL,
  `sanction_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `end_date` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `player` (`player`,`sanction_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mksessionstorage` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `player` int(11) NOT NULL,
  `param` varchar(255) NOT NULL,
  `value` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `player` (`player`,`param`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkspectators` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `course` int(11) NOT NULL,
  `player` int(11) NOT NULL,
  `join_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `refresh_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `state` enum('joined','pending','queuing') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `course` (`course`,`player`)
) ENGINE=MEMORY DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkt` (
  `circuit` int(10) NOT NULL,
  `x` smallint(3) NOT NULL,
  `y` smallint(3) NOT NULL,
  `t` tinyint(4) NOT NULL DEFAULT 0,
  KEY `circuit` (`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkteststats` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `perso` varchar(191) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `acceleration` tinyint(4) DEFAULT NULL,
  `speed` tinyint(4) DEFAULT NULL,
  `handling` tinyint(4) DEFAULT NULL,
  `mass` tinyint(4) DEFAULT NULL,
  `offroad` tinyint(4) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `perso` (`perso`,`identifiant`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mktopics` (
  `id` int(10) NOT NULL AUTO_INCREMENT,
  `titre` tinytext NOT NULL,
  `category` tinyint(3) NOT NULL,
  `language` bit(1) NOT NULL,
  `private` tinyint(1) NOT NULL,
  `locked` tinyint(1) NOT NULL,
  `nbmsgs` int(11) NOT NULL,
  `dernier` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `dernier` (`dernier`),
  KEY `category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mktrackbin` (
  `type` enum('arenes','circuits','mkcircuits','mkcups','mkmcups') NOT NULL,
  `circuit` int(11) NOT NULL,
  `delete_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`type`,`circuit`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mktracksettings` (
  `circuit` int(11) NOT NULL,
  `type` enum('arenes','circuits','mkcircuits','mkcups','mkmcups') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `description` text DEFAULT NULL,
  `name_en` varchar(255) DEFAULT NULL,
  `name_fr` varchar(255) DEFAULT NULL,
  `prefix` varchar(255) DEFAULT NULL,
  `thumbnail` varchar(255) DEFAULT NULL,
  `lock_comments` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`circuit`,`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mktrackthemes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `creation_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `identifiant` int(10) unsigned NOT NULL,
  `type` tinyint(1) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `identifiant` (`identifiant`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mktthacker` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` timestamp NOT NULL DEFAULT current_timestamp(),
  `identifiant` int(10) unsigned NOT NULL,
  `body` varchar(255) NOT NULL,
  `hash` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkttranking` (
  `player` int(11) NOT NULL,
  `class` tinyint(3) unsigned NOT NULL DEFAULT 150,
  `score` int(11) NOT NULL,
  PRIMARY KEY (`player`,`class`) USING BTREE,
  KEY `score` (`class`,`score`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkvisites` (
  `ip1` tinyint(11) unsigned NOT NULL,
  `ip2` tinyint(11) unsigned NOT NULL,
  `ip3` tinyint(11) unsigned NOT NULL,
  `ip4` tinyint(11) unsigned NOT NULL,
  `page` enum('mariokart','index') CHARACTER SET latin1 COLLATE latin1_general_ci NOT NULL,
  PRIMARY KEY (`ip1`,`ip2`,`ip3`,`ip4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkvotes` (
  `user` int(11) NOT NULL,
  `answer` int(11) NOT NULL,
  UNIQUE KEY `user` (`user`,`answer`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkwarns` (
  `player` int(11) NOT NULL AUTO_INCREMENT,
  `msg` text NOT NULL,
  `warn_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `end_date` date DEFAULT NULL,
  `seen` tinyint(1) NOT NULL,
  PRIMARY KEY (`player`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkwcbets` (
  `console` char(4) NOT NULL,
  `player` int(11) NOT NULL,
  `vote` char(3) NOT NULL,
  `date` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`console`,`player`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkwins` (
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `cup` int(10) unsigned NOT NULL,
  `score` tinyint(1) unsigned NOT NULL,
  PRIMARY KEY (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`,`cup`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mkwrongtz` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tz` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `tz` (`tz`(191))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `notes` (
  `circuit` int(10) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `note` float NOT NULL,
  PRIMARY KEY (`circuit`,`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `previouspages` (
  `url` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ratings` (
  `circuit` int(10) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `note` tinyint(1) NOT NULL,
  PRIMARY KEY (`circuit`,`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `records_bkp` (
  `nom` varchar(20) NOT NULL,
  `identifiant` int(10) unsigned NOT NULL,
  `identifiant2` int(10) unsigned NOT NULL,
  `identifiant3` int(10) unsigned NOT NULL,
  `identifiant4` int(10) unsigned NOT NULL,
  `player` int(11) NOT NULL,
  `perso` varchar(255) NOT NULL,
  `circuit` enum('Circuit Mario 1','Plaine Donut 1','Plage Koopa 1','Île Choco 1','Lac Vanille 1','Vallée Fantôme 1','Circuit Mario 2','Château de Bowser 1','Plaine Donut 2','Château de Bowser 2','Île Choco 2','Circuit Mario 3','Plage Koopa 2','Lac Vanille 2','Vallée Fantôme 2','Plaine Donut 3','Vallée Fantôme 3','Circuit Mario 4','Château de Bowser 3','Route Arc-en-Ciel','Circuit Peach','Plage Maskass','Bord du Fleuve','Château de Bowser I','Circuit Mario','Lac Boo','Pays Fromage','Château de Bowser II','Circuit Luigi','Jardin volant','Île Cheep-Cheep','Pays Crépuscule','Royaume Sorbet','Route Ruban','Désert Yoshi','Château de Bowser III','Bord du Lac','Jetée cassée','Château de Bowser IV','Route  Arc-en-Ciel') CHARACTER SET latin1 COLLATE latin1_general_ci NOT NULL,
  `temps` smallint(6) unsigned NOT NULL,
  PRIMARY KEY (`nom`,`circuit`) USING BTREE,
  KEY `perso` (`perso`(250)),
  KEY `circuit` (`circuit`,`temps`),
  KEY `ip` (`identifiant`,`identifiant2`,`identifiant3`,`identifiant4`),
  KEY `player` (`player`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50001 DROP VIEW IF EXISTS `mkchallenges_d`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkchallenges_d` AS select cast(`mkpc`.`mkchallenges`.`date` as date) AS `day`,count(0) AS `nb` from `mkchallenges` group by cast(`mkpc`.`mkchallenges`.`date` as date) order by cast(`mkpc`.`mkchallenges`.`date` as date) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkchallenges_m`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkchallenges_m` AS select year(`mkpc`.`mkchallenges`.`date`) AS `y`,month(`mkpc`.`mkchallenges`.`date`) AS `m`,count(0) AS `nb` from `mkchallenges` group by year(`mkpc`.`mkchallenges`.`date`),month(`mkpc`.`mkchallenges`.`date`) order by year(`mkpc`.`mkchallenges`.`date`) desc,month(`mkpc`.`mkchallenges`.`date`) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkchats_d`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkchats_d` AS select cast(`mkchats`.`date` as date) AS `day`,count(0) AS `nb` from `mkchats` where `mkchats`.`date` >= current_timestamp() - interval 3 month group by cast(`mkchats`.`date` as date) order by cast(`mkchats`.`date` as date) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkchats_m`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkchats_m` AS select year(`mkpc`.`mkchats`.`date`) AS `y`,month(`mkpc`.`mkchats`.`date`) AS `m`,count(0) AS `nb` from `mkchats` group by year(`mkpc`.`mkchats`.`date`),month(`mkpc`.`mkchats`.`date`) order by year(`mkpc`.`mkchats`.`date`) desc,month(`mkpc`.`mkchats`.`date`) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkgamecrash_d`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkgamecrash_d` AS select cast(`mkpc`.`mkgamecrash`.`date` as date) AS `day`,count(0) AS `nb`,count(distinct `mkpc`.`mkgamecrash`.`identifiant`) AS `nb_distinct` from `mkgamecrash` group by cast(`mkpc`.`mkgamecrash`.`date` as date) order by cast(`mkpc`.`mkgamecrash`.`date` as date) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkgametime_d`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkgametime_d` AS select cast(`mkpc`.`mkgametimehist`.`date` as date) AS `day`,sum(`mkpc`.`mkgametimehist`.`time`) / 3600000 AS `gametime` from `mkgametimehist` group by cast(`mkpc`.`mkgametimehist`.`date` as date) order by cast(`mkpc`.`mkgametimehist`.`date` as date) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkmatches_d`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkmatches_d` AS select cast(`mkmatches`.`date` as date) AS `day`,count(0) AS `nb` from `mkmatches` where `mkmatches`.`date` >= current_timestamp() - interval 3 month group by cast(`mkmatches`.`date` as date) order by cast(`mkmatches`.`date` as date) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkmatches_m`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkmatches_m` AS select year(`mkpc`.`mkmatches`.`date`) AS `y`,month(`mkpc`.`mkmatches`.`date`) AS `m`,count(0) AS `nb` from `mkmatches` group by year(`mkpc`.`mkmatches`.`date`),month(`mkpc`.`mkmatches`.`date`) order by year(`mkpc`.`mkmatches`.`date`) desc,month(`mkpc`.`mkmatches`.`date`) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkmessages_d`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkmessages_d` AS select cast(`mkpc`.`mkmessages`.`date` as date) AS `day`,count(0) AS `nb` from `mkmessages` group by cast(`mkpc`.`mkmessages`.`date` as date) order by cast(`mkpc`.`mkmessages`.`date` as date) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkmessages_m`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkmessages_m` AS select year(`mkpc`.`mkmessages`.`date`) AS `y`,month(`mkpc`.`mkmessages`.`date`) AS `m`,count(0) AS `nb` from `mkmessages` group by year(`mkpc`.`mkmessages`.`date`),month(`mkpc`.`mkmessages`.`date`) order by year(`mkpc`.`mkmessages`.`date`) desc,month(`mkpc`.`mkmessages`.`date`) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkprofiles_d`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkprofiles_d` AS select cast(`mkpc`.`mkprofiles`.`sub_date` as date) AS `day`,count(0) AS `nb` from `mkprofiles` group by cast(`mkpc`.`mkprofiles`.`sub_date` as date) order by cast(`mkpc`.`mkprofiles`.`sub_date` as date) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!50001 DROP VIEW IF EXISTS `mkprofiles_m`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`c0timothe`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `mkprofiles_m` AS select year(`mkpc`.`mkprofiles`.`sub_date`) AS `y`,month(`mkpc`.`mkprofiles`.`sub_date`) AS `m`,count(0) AS `nb` from `mkprofiles` group by year(`mkpc`.`mkprofiles`.`sub_date`),month(`mkpc`.`mkprofiles`.`sub_date`) order by year(`mkpc`.`mkprofiles`.`sub_date`) desc,month(`mkpc`.`mkprofiles`.`sub_date`) desc */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*M!999999\- enable the sandbox mode */ 
INSERT INTO `mkcategories` VALUES
(0,'Topics officiels','Official topics','Dans cette catégorie, vous trouverez toutes les annonces et informations officielles de Mario Kart PC. Il est obligatoire de lire ces topics avant de poster un message sur le forum.','In this section you will find all the official information of Mario Kart PC. Read these topics before posting any message on the forum.',0,1,1),
(1,'Annonces et présentations','Announcements and presentations','Dans cette catégorie, postez toutes les annonces en rapport ou non avec le site : news, événements, présentations, absences et retours.','In this section, you can put announcements directly related (or not) to MKPC: such as news, events, self-presentations, departures or returns',1,2,0),
(2,'Le jeu','The game','Ici, parlez de tout ce qui a un rapport avec MKPC : organisez des tournois, présentez vos créations de circuits, donnez des suggestions d\'amélioration...','This section concerns everything exclusively related to MKPC, such as tournaments, new creations, and suggestions for improvements.',2,3,0),
(3,'Blabla divers','Various discussions','Section libre. Discutez de tout ce que vous voulez qui n\'a pas de rapport direct avec le site. Mini-fics, jeux vidéos, énigmes... Tout est permis !','Here, you can talk about what you want that has no direct relation to MKPC. Minifics, video games, puzzles ... Anything is possible!',3,4,0),
(4,'Blabla international','International forum','Cette catégorie a pour but de permettre l\'échange avec les membres non-francophones du site. Vous pouvez y parler de tout, une seule règle : écrivez en anglais !','The current forum is mainly used by French people. So if you are not French, this category is for you: its aim is to allow communication between people from every country. You can talk about everything on it, the only rule is: write in English!',4,0,0);
INSERT INTO `mkcats` VALUES
(1,'MKPC','MKPC','#00A433'),
(2,'Switch','Switch','#CC002B'),
(3,'3DS','3DS','#9100FF'),
(4,'Mobile','Portable','#0000FF'),
(5,'PC','PC','#444444'),
(6,'Various','Divers','#CC5900');
INSERT INTO `mkcountries` VALUES
(1,'af','Afghanistan','Afghanistan',32767),
(2,'al','Albanie','Albania',32767),
(3,'aq','Antarctique','Antarctica',32767),
(4,'dz','Algérie','Algeria',32767),
(5,'as','Samoa Américaines','American Samoa',32767),
(6,'ad','Andorre','Andorra',32767),
(7,'ao','Angola','Angola',32767),
(8,'ag','Antigua-et-Barbuda','Antigua and Barbuda',32767),
(9,'az','Azerbaïdjan','Azerbaijan',32767),
(10,'ar','Argentine','Argentina',32767),
(11,'au','Australie','Australia',4),
(12,'at','Autriche','Austria',32767),
(13,'bs','Bahamas','Bahamas',32767),
(14,'bh','Bahreïn','Bahrain',32767),
(15,'bd','Bangladesh','Bangladesh',32767),
(16,'am','Arménie','Armenia',32767),
(17,'bb','Barbade','Barbados',32767),
(18,'be','Belgique','Belgium',32767),
(19,'bm','Bermudes','Bermuda',32767),
(20,'bt','Bhoutan','Bhutan',32767),
(21,'bo','Bolivie','Bolivia',32767),
(22,'ba','Bosnie-Herzégovine','Bosnia and Herzegovina',32767),
(23,'bw','Botswana','Botswana',32767),
(24,'bv','Île Bouvet','Bouvet Island',32767),
(25,'br','Brésil','Brazil',9),
(26,'bz','Belize','Belize',32767),
(27,'io','Océan Indien','Indian Ocean',32767),
(28,'sb','Îles Salomon','Solomon Islands',32767),
(29,'vg','Îles Vierges','Virgin Islands',32767),
(30,'bn','Brunéi Darussalam','Brunei Darussalam',32767),
(31,'bg','Bulgarie','Bulgaria',32767),
(32,'mm','Myanmar','Myanmar',32767),
(33,'bi','Burundi','Burundi',32767),
(34,'by','Bélarus','Belarus',32767),
(35,'kh','Cambodge','Cambodia',32767),
(36,'cm','Cameroun','Cameroon',32767),
(37,'ca','Canada','Canada',5),
(38,'cv','Cap-vert','Cape Verde',32767),
(39,'ky','Îles Caïmanes','Cayman Islands',32767),
(40,'cf','République Centrafricaine','Central African',32767),
(41,'lk','Sri Lanka','Sri Lanka',32767),
(42,'td','Tchad','Chad',32767),
(43,'cl','Chili','Chile',32767),
(44,'cn','Chine','China',32767),
(45,'tw','Taïwan','Taiwan',32767),
(46,'cx','Île Christmas','Christmas Island',32767),
(47,'cc','Îles Cocos','Cocos Islands',32767),
(48,'co','Colombie','Colombia',32767),
(49,'km','Comores','Comoros',32767),
(50,'yt','Mayotte','Mayotte',32767),
(51,'cd','République démocratique du Congo','Democratic Republic of the Congo',32767),
(52,'cg','République du Congo','Republic of the Congo',32767),
(53,'ck','Îles Cook','Cook Islands',32767),
(54,'cr','Costa Rica','Costa Rica',32767),
(55,'hr','Croatie','Croatia',32767),
(56,'cw','Curaçao','Curaçao',32767),
(57,'cu','Cuba','Cuba',32767),
(58,'cy','Chypre','Cyprus',32767),
(59,'cz','République Tchèque','Czech Republic',32767),
(60,'bj','Bénin','Benin',32767),
(61,'dk','Danemark','Denmark',32767),
(62,'dm','Dominique','Dominica',32767),
(63,'do','République Dominicaine','Dominican Republic',32767),
(64,'ec','Équateur','Ecuador',32767),
(65,'sv','El Salvador','El Salvador',32767),
(66,'gq','Guinée Équatoriale','Equatorial Guinea',32767),
(67,'et','Éthiopie','Ethiopia',32767),
(68,'er','Érythrée','Eritrea',32767),
(69,'ee','Estonie','Estonia',32767),
(70,'fo','Îles Féroé','Faroe Islands',32767),
(71,'fk','Îles Falkland','Falkland Islands',32767),
(72,'gs','Géorgie du Sud','South Georgia',32767),
(73,'fj','Fidji','Fiji',32767),
(74,'fi','Finlande','Finland',32767),
(75,'ax','Îles Åland','Åland Islands',32767),
(76,'fr','France','France',2),
(77,'gf','Guyane Française','French Guiana',32767),
(78,'pf','Polynésie','Polynesia',32767),
(79,'tf','Terres Australes Françaises','French Southern Territories',32767),
(80,'dj','Djibouti','Djibouti',32767),
(81,'ga','Gabon','Gabon',32767),
(82,'ge','Géorgie','Georgia',32767),
(83,'gm','Gambie','Gambia',32767),
(84,'ps','Palestine','Palestine',32767),
(85,'de','Allemagne','Germany',7),
(86,'gh','Ghana','Ghana',32767),
(87,'gi','Gibraltar','Gibraltar',32767),
(88,'ki','Kiribati','Kiribati',32767),
(89,'gr','Grèce','Greece',32767),
(90,'gl','Groenland','Greenland',32767),
(91,'gd','Grenade','Grenada',32767),
(92,'gp','Guadeloupe','Guadeloupe',32767),
(93,'gu','Guam','Guam',32767),
(94,'gt','Guatemala','Guatemala',32767),
(95,'gg','Guernsey','Guernsey',32767),
(96,'gn','Guinée','Guinea',32767),
(97,'gy','Guyana','Guyana',32767),
(98,'ht','Haïti','Haiti',32767),
(99,'hm','Îles Heard','Heard Island',32767),
(100,'va','Vatican','Vatican',32767),
(101,'hn','Honduras','Honduras',32767),
(102,'hk','Hong-Kong','Hong Kong',32767),
(103,'hu','Hongrie','Hungary',32767),
(104,'is','Islande','Iceland',32767),
(105,'in','Inde','India',32767),
(106,'id','Indonésie','Indonesia',32767),
(107,'ir','Iran','Iran',32767),
(108,'iq','Iraq','Iraq',32767),
(109,'ie','Irlande','Ireland',32767),
(110,'il','Israël','Israel',32767),
(111,'it','Italie','Italy',32767),
(112,'ci','Côte d\'Ivoire','Côte d\'Ivoire',32767),
(113,'jm','Jamaïque','Jamaica',32767),
(114,'jp','Japon','Japan',32767),
(115,'je','Jersey','Jersey',32767),
(116,'kz','Kazakhstan','Kazakhstan',32767),
(117,'jo','Jordanie','Jordan',32767),
(118,'ke','Kenya','Kenya',32767),
(119,'kp','Corée du Nord','North Korea',32767),
(120,'kr','Corée du Sud','South Korea',32767),
(121,'kw','Koweït','Kuwait',32767),
(122,'kg','Kirghizistan','Kyrgyzstan',32767),
(123,'la','Laos','Laos',32767),
(124,'lb','Liban','Lebanon',32767),
(125,'ls','Lesotho','Lesotho',32767),
(126,'lv','Lettonie','Latvia',32767),
(127,'lr','Libéria','Liberia',32767),
(128,'ly','Libie','Libya',32767),
(129,'li','Liechtenstein','Liechtenstein',32767),
(130,'lt','Lituanie','Lithuania',32767),
(131,'lu','Luxembourg','Luxembourg',32767),
(132,'mo','Macao','Macao',32767),
(133,'mk','Macédoine','Macedonia',32767),
(134,'mg','Madagascar','Madagascar',32767),
(135,'mw','Malawi','Malawi',32767),
(136,'my','Malaisie','Malaysia',32767),
(137,'mv','Maldives','Maldives',32767),
(138,'ml','Mali','Mali',32767),
(139,'mt','Malte','Malta',32767),
(140,'mq','Martinique','Martinique',32767),
(141,'mr','Mauritanie','Mauritania',32767),
(142,'mu','Maurice','Mauritius',32767),
(143,'mx','Mexique','Mexico',32767),
(144,'mc','Monaco','Monaco',32767),
(145,'me','Monténegro','Montenegro',32767),
(146,'mn','Mongolie','Mongolia',32767),
(147,'md','Moldova','Moldova',32767),
(148,'ms','Montserrat','Montserrat',32767),
(149,'ma','Maroc','Morocco',32767),
(150,'mz','Mozambique','Mozambique',32767),
(151,'om','Oman','Oman',32767),
(152,'na','Namibie','Namibia',32767),
(153,'nr','Nauru','Nauru',32767),
(154,'np','Népal','Nepal',32767),
(155,'nl','Pays-Bas','Netherlands',8),
(156,'an','Antilles Néerlandaises','Netherlands Antilles',32767),
(157,'aw','Aruba','Aruba',32767),
(158,'nc','Nouvelle-Calédonie','New Caledonia',32767),
(159,'vu','Vanuatu','Vanuatu',32767),
(160,'nz','Nouvelle-Zélande','New Zealand',32767),
(161,'ni','Nicaragua','Nicaragua',32767),
(162,'ne','Niger','Niger',32767),
(163,'ng','Nigéria','Nigeria',32767),
(164,'nu','Niué','Niue',32767),
(165,'nf','Île Norfolk','Norfolk Island',32767),
(166,'no','Norvège','Norway',32767),
(167,'mp','Îles Mariannes du Nord','Northern Mariana Islands',32767),
(168,'fm','Micronésie','Micronesia',32767),
(169,'mh','Îles Marshall','Marshall Islands',32767),
(170,'pw','Palaos','Palau',32767),
(171,'pk','Pakistan','Pakistan',32767),
(172,'pa','Panama','Panama',32767),
(173,'pg','Papouasie-Nouvelle-Guinée','Papua New Guinea',32767),
(174,'py','Paraguay','Paraguay',32767),
(175,'pe','Pérou','Peru',32767),
(176,'ph','Philippines','Philippines',32767),
(177,'pn','Pitcairn','Pitcairn',32767),
(178,'pl','Pologne','Poland',32767),
(179,'pt','Portugal','Portugal',32767),
(180,'gw','Guinée-Bissau','Guinea-Bissau',32767),
(181,'tl','Timor-Leste','Timor-Leste',32767),
(182,'pr','Porto Rico','Puerto Rico',32767),
(183,'qa','Qatar','Qatar',32767),
(184,'re','Réunion','Réunion',32767),
(185,'ro','Roumanie','Romania',32767),
(186,'ru','Russie','Russia',32767),
(187,'rw','Rwanda','Rwanda',32767),
(188,'bl','Saint Barthélemy','Saint Barthélemy',32767),
(189,'sh','Sainte-Hélène','Saint Helena',32767),
(190,'kn','Saint-Kitts-et-Nevis','Saint Kitts and Nevis',32767),
(191,'ai','Anguilla','Anguilla',32767),
(192,'lc','Sainte-Lucie','Saint Lucia',32767),
(193,'pm','Saint-Pierre-et-Miquelon','Saint-Pierre and Miquelon',32767),
(194,'vc','Saint-Vincent-et-les Grenadines','Saint Vincent and the Grenadines',32767),
(195,'sm','Saint-Marin','San Marino',32767),
(196,'st','Sao Tomé-et-Principe','Sao Tome and Principe',32767),
(197,'sa','Arabie Saoudite','Saudi Arabia',32767),
(198,'sn','Sénégal','Senegal',32767),
(199,'sc','Seychelles','Seychelles',32767),
(200,'sl','Sierra Leone','Sierra Leone',32767),
(201,'sg','Singapour','Singapore',32767),
(202,'sx','Saint Martin','Sint Maarten',32767),
(203,'sk','Slovaquie','Slovakia',32767),
(204,'vn','Viet Nam','Vietnam',32767),
(205,'si','Slovénie','Slovenia',32767),
(206,'so','Somalie','Somalia',32767),
(207,'za','Afrique du Sud','South Africa',32767),
(208,'zw','Zimbabwe','Zimbabwe',32767),
(209,'es','Espagne','Spain',6),
(210,'eh','Sahara Occidental','Western Sahara',32767),
(211,'sd','Soudan','Sudan',32767),
(212,'ss','Soudan du Sud','South Sudan',32767),
(213,'sr','Suriname','Suriname',32767),
(214,'sj','Svalbard etÎle Jan Mayen','Svalbard and Jan Mayen',32767),
(215,'sz','Swaziland','Swaziland',32767),
(216,'se','Suède','Sweden',32767),
(217,'ch','Suisse','Switzerland',32767),
(218,'sy','Syrie','Syria',32767),
(219,'tj','Tadjikistan','Tajikistan',32767),
(220,'th','Thaïlande','Thailand',32767),
(221,'tg','Togo','Togo',32767),
(222,'tk','Tokelau','Tokelau',32767),
(223,'to','Tonga','Tonga',32767),
(224,'tt','Trinité-et-Tobago','Trinidad and Tobago',32767),
(225,'ae','Émirats Arabes Unis','United Arab Emirates',32767),
(226,'tn','Tunisie','Tunisia',32767),
(227,'tr','Turquie','Turkey',32767),
(228,'tm','Turkménistan','Turkmenistan',32767),
(229,'tc','Îles Turks et Caïques','Turks and Caicos Islands',32767),
(230,'tv','Tuvalu','Tuvalu',32767),
(231,'ug','Ouganda','Uganda',32767),
(232,'ua','Ukraine','Ukraine',32767),
(233,'eg','Égypte','Egypt',32767),
(234,'gb','Royaume-Uni','United Kingdom',3),
(235,'im','Île de Man','Isle of Man',32767),
(236,'tz','Tanzanie','Tanzania',32767),
(237,'us','États-Unis','United States',1),
(238,'bf','Burkina Faso','Burkina Faso',32767),
(239,'uy','Uruguay','Uruguay',32767),
(240,'uz','Ouzbékistan','Uzbekistan',32767),
(241,'ve','Venezuela','Venezuela',32767),
(242,'wf','Wallis et Futuna','Wallis and Futuna',32767),
(243,'ws','Samoa','Samoa',32767),
(244,'ye','Yémen','Yemen',32767),
(245,'rs','Serbie','Serbia',32767),
(246,'zm','Zambie','Zambia',32767);
INSERT INTO `mklounge_ranks` VALUES (1,'iron1','Iron 1',0,'#655d5d',0),(2,'iron2','Iron 2',200,'#796f6f',1),(3,'bronze1','Bronze 1',400,'#bb742d',2),(4,'bronze2','Bronze 2',650,'#cd7f32',3),(5,'silver1','Silver 1',900,'#99a3a3',4),(6,'silver2','Silver 2',1050,'#a7b4b4',5),(7,'gold1','Gold 1',1200,'#e9d11c',6),(8,'gold2','Gold 2',1350,'#f4d80b',7),(9,'platinum','Platinum',1500,'#9aabc6',8),(10,'emerald','Emerald',1800,'#27dd6a',9),(11,'amethyst','Amethyst',2100,'#bd46ff',10),(12,'diamond','Diamond',2400,'#31f4ff',11),(13,'master','Master',2700,'#000000',12),(14,'gm','GM',3000,'#a32937',13);
INSERT INTO `mklounge_tiers` VALUES (1,'all','Tier All',0,NULL,4,0),(3,'B','Tier B',0,1199,4,2),(4,'A','Tier A',1050,NULL,4,3),(5,'X','Tier X',2100,NULL,4,4);
INSERT INTO mkjoueurs SET id=1,course=0,nom="Wargor",code="$2y$10$DHPgMFxb56xU.ohu3ildtuhfHcFUcqwz0HilUn6p9UMnSM/tqGwnO",joueur="mario",choice_map=0,choice_rand=0,pts_vs=5000,pts_battle=5000,pts_challenge=0,online=0,deleted=0;
INSERT INTO mkprofiles SET id=1,identifiant=0,identifiant2=0,identifiant3=0,identifiant4=0,avatar="",nick_color="Wargor",nbmessages=0,email="",country=76,description="";
INSERT INTO mkratingoptions VALUES(1,1),(2,2),(3,3),(4,4),(5,5);
INSERT INTO mkgamecpu VALUES(0,0,1000000000);
INSERT INTO mkrights VALUES(1, "admin");
INSERT INTO mkidentifiants SET identifiant=0,disable_cooldown=1;
INSERT INTO mklounge_seasons SET id=1,name="Season 1",multicup_id=10813;
INSERT INTO mkmigrations SET name="20261219-2300-lounge-strikes.php";
INSERT INTO mkmigrations SET name="20261220-1200-lounge-ban-datetime.sql";
INSERT INTO mkmigrations SET name="20261220-1700-online-usage-history.sql";
