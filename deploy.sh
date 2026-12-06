#!/bin/sh
# Deploys on the production server: pulls the current branch, then applies the new migrations.
set -e
cd "$(dirname "$0")"
case "$(hostname)" in
	vps-*) ;;
	*)
		echo "Not the production server, exit" >&2
		exit 1
		;;
esac
before=$(git rev-parse HEAD)
git pull --ff-only
git log --oneline "$before..HEAD"
php php/migrations/migrate.php
php php/migrations/migrate.php --check || echo 'Warning: the database differs from docker/php/scripts/setup.sql, a migration is probably missing.'
# The crontab runs jobs from the production checkout, so only that checkout installs it: a
# test checkout deploying another branch must not rewrite production's schedule.
if [ "$(pwd -P)" = /var/www/malahieude.net/mkpc ] && ! cmp -s php/cron/mkpc.crontab /etc/cron.d/mkpc; then
	install -m 644 -o root -g root php/cron/mkpc.crontab /etc/cron.d/mkpc
	echo 'Installed php/cron/mkpc.crontab as /etc/cron.d/mkpc'
fi
