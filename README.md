This repository contains the source code of MKPC website: https://mkpc.malahieude.net.

This project has historically only been maintained by one developer (@tmalahie, known on the site as Wargor), however if you want to contribute you're welcome :)

# Installation
## Using Docker
The easiest way to install MKPC website is by using a [Docker](https://www.docker.com/) image. Just run the command:
```
docker compose up --build
```
And Docker will set up everything for you. The site should be reachable at http://localhost:8080.

You're not completely done yet though. You'll have to feed the database structure and data (+ setup some data folders like the ones containing custom track upload images).
To do this, run the following command:
```
docker exec -it mkpc_web /root/scripts/setup.sh
```
Which will create everything you need. The database is reachable at `127.0.0.1:8306` using credentials `mkpc_user` and `mkpc_pwd` (db name `mkpc`).

You can now start developing!


## Dockerless
If you don't want to use a Docker image, it's a little more complex but still doable.

First install [PHP](https://www.php.net/manual/en/install.php) >= 8, [MariaDB](https://mariadb.com/kb/en/getting-installing-and-upgrading-mariadb/) and [Apache](https://httpd.apache.org/docs/current/install.html).
For PHP you'll need the following packages:
```
php-curl php-gd php-dev php-mbstring php-mcrypt php-mysql php-xdebug php-xml
```

If you're on Windows, you'll probably be faster by just installing [Wamp](https://www.wampserver.com/) which comes with all the base packages out of the box.

Then create a MySQL database with the name `mkpc`.
Feed the database structure and data by importing the SQL script in `docker/php/scripts/setup.sql`.

Then copy some placeholder config files in the root config folder:
```
cp docker/php/config/* config
```
And edit the file `config/db.php` to put the right credentials.

If everything is set up correctly, the site should be reachable at http://localhost/mkpc/ (or whatever the URL you configure in your Apache config).

You can now start developing!

# Game code

The game itself is written in `scripts/mk/`. Its files are joined, in the order of `scripts/mk/files.json`, into one script: `scripts/mk.php` does it on the fly in development, and releases are a minified version of the same thing (`scripts/mk.vNNN.js`, built at deploy time, so don't edit or add one).

Apart from `globals.js` and `youtube-api.js`, the files are all pieces of a single function, `MarioKart()`, so they share its variables and don't import anything from each other. A new file has to be added to `files.json`.

If your branch still edits the former `scripts/mk.js`, the comment at the top of `php/tools/split-mk.php` lists the commands to bring it up to date.

# Database changes

A schema change goes in two places, in the same commit:

- `docker/php/scripts/setup.sql`, the full current schema, which new databases are built from;
- a migration in `php/migrations/`, which brings existing databases (production, your own) up to date.

A migration is a file named `YYYYMMDD-HHMM-description.sql` (or `.php`). Migrations run once each, in name order, and the `mkmigrations` table records which ones a database has run:

```
php php/migrations/migrate.php                       Applies the pending migrations.
php php/migrations/migrate.php --status              Lists applied and pending migrations.
php php/migrations/migrate.php --check               Compares the database with setup.sql.
php php/migrations/migrate.php --mark-applied NAME   Records a migration applied by hand.
```

With Docker, run them in the container: `docker exec mkpc_web php php/migrations/migrate.php`.

A few rules keep them painless:

- **Add the migration's row to `setup.sql`** (`INSERT INTO mkmigrations SET name="…";` at the end). A database built from `setup.sql` already has the change, and the row stops the migration from running again on it.
- **Make each statement safe to run twice**: `CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `DROP COLUMN IF EXISTS`. MySQL commits schema changes immediately, so a migration that fails halfway has done part of its work, and running it again after the fix should just finish it.
- **Keep the previous code working**: the deploy pulls the code a few seconds before the migrations run. Add before you remove, and remove a column only once no deployed code reads it.
- **Use a `.php` migration for data changes that need logic**. It runs with the site's database connection (`$dbh`, `mysql_query()`), and any error stops it.
- **Never edit a migration that has been deployed**: write a new one.
- **Delete migrations once production has run them**, along with their `mkmigrations` rows in `setup.sql`. Production is the only long-lived database (the test server shares it), and `setup.sql` already holds the end state. If your local database is older than the migrations removed, rebuild it from `setup.sql`, or run them from git history.

# Translations

The site's text lives in one JSON file per language, `lang/en.json` and `lang/fr.json`, which map a key to the message:

```json
"forum.my_profile": "My profile",
"home.many_more": "And <a href=\"{url}\">many more</a>!",
"common.message_count": "{count, plural, one {# message} other {# messages}}"
```

PHP displays a message with `t()`, passing its placeholders as named arguments:

```php
<?= t('home.many_more', url: 'credits.php') ?>
```

Editing a JSON file takes effect on the next page load: there is nothing to compile and no server to restart. A key missing from a language falls back to English.

Messages use the [ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/) syntax: `{name}` is a placeholder, `{count, plural, one {…} other {…}}` picks the plural form the language needs (in a plural, `#` stands for the number). Quotes are plain text, and braces are always placeholders.

To add a language, add `lang/<code>.json` with the keys translated; untranslated keys show in English.

```
npm run lint:translations
  Checks the catalogs and the code: invalid JSON or ICU syntax, keys the code uses but lang/en.json lacks,
  unused keys, placeholders that differ from English, leftover gettext calls. It runs in CI on every pull request.
```

Older code still writes bilingual strings inline as `$language ? 'English':'Français'` (PHP) or `language ? "English":"Français"` (JS). New PHP code uses `t()`.

# Deploying

On the production server, `./deploy.sh` pulls the current branch, applies the pending migrations, then checks the database against `setup.sql`. From your machine:

```
ssh ovh /var/www/malahieude.net/mkpc/deploy.sh
```

# Tests

A small test suite is provided with the project.

```
npx playwright test
  Runs the end-to-end tests.

npx playwright test --ui
  Starts the interactive UI mode.

npx playwright test --project=chromium
  Runs the tests only on Desktop Chrome.

npx playwright test example
  Runs the tests in a specific file.

npx playwright test --debug
  Runs the tests in debug mode.

npx playwright codegen
  Auto generate tests with Codegen.
```

The tests create real data (tracks, cups, forum topics) and delete it again afterwards,
which needs a direct connection to the database as well as to the site. Both default to
the addresses `docker-compose.yml` publishes, and are overridable:

```
BASE_URL          site under test        (default http://127.0.0.1:8080)
MKPC_DB_HOST      database host          (default 127.0.0.1)
MKPC_DB_PORT      database port          (default 8306)
MKPC_DB_USER      database user          (default mkpc_user)
MKPC_DB_PASSWORD  database password      (default mkpc_pwd)
MKPC_DB_NAME      database name          (default mkpc)
```

Cleanup runs once before the suite and once after it (`tests/global-cleanup.ts`), and
removes everything in scope from previous runs as well as the current one, so a run that
was interrupted is repaired by the next one. A new test needs nothing registered there: it
only has to name its creations `e2e-*`. Because the scope is a name prefix and not a
checkout, run only one copy of the suite against a given database at a time.
