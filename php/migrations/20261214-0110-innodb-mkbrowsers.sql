SET SESSION lock_wait_timeout=10;
ALTER TABLE IF EXISTS `mkbrowsers` DROP INDEX IF EXISTS `id`, ADD PRIMARY KEY IF NOT EXISTS (`player`,`browser`), ENGINE=InnoDB;
