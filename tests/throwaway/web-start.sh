#!/bin/sh
# Prepares the web container of a test run, then starts Apache. Everything written here goes to
# the container: these folders are tmpfs mounts (see compose.yml).
set -e
cd /var/www/html

cp docker/php/config/*.php php/includes/config/
# Over the developer's own discord.php, if there is one: it holds the token of the real bot
cp tests/throwaway/discord.php php/includes/config/discord.php

cp docker/php/images/uploads/overload.* images/uploads/
mkdir -p images/creation_icons/uploads
chmod 777 images/avatars images/uploads images/sprites/uploads images/creation_icons images/creation_icons/uploads

# Tells the tests which run this site belongs to
echo "$MKPC_E2E_RUN" > /var/www/mkpc-e2e-run
cat > /etc/apache2/conf-enabled/mkpc-e2e.conf <<'CONF'
Alias /mkpc-e2e-run /var/www/mkpc-e2e-run
CONF

exec apache2-foreground
