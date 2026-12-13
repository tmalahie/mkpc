ALTER TABLE `mkmessages` ADD KEY IF NOT EXISTS `topic_date` (`topic`,`date`,`id`), ADD KEY IF NOT EXISTS `auteur_date` (`auteur`,`date`), DROP KEY IF EXISTS `auteur`;
