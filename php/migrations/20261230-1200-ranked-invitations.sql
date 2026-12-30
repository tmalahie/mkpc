ALTER TABLE `mkinvitations` ADD COLUMN IF NOT EXISTS `tier` int(10) unsigned NOT NULL DEFAULT 0 INVISIBLE, DROP PRIMARY KEY, ADD PRIMARY KEY (`demandeur`,`receveur`,`battle`,`tier`);
