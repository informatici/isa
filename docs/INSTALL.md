# Installing I.S.A. (I Speak Again)

I.S.A. can run on a conventional PHP web server, XAMPP, or Docker Compose. The
same runtime settings are used for all three methods: environment variables have
priority; a local `config/config.php` is the fallback for non-container installs.

## Security and deployment notes

- Configure the web server's document root as the repository's `public/`
  directory. Application code, configuration, database assets, deployment
  files, hardware resources, and runtime storage stay outside that directory.
- Never put credentials or machine-specific paths in tracked files. Copy
  `config/config.php.example` to `config/config.php` for a conventional server,
  or copy `.env.example` to `.env` for Docker Compose. Both local files are
  ignored by Git.
- The SQL dump drops and recreates tables and contains example speech history.
  Import it only into a new dedicated database. Never use it to overwrite a
  production database without a backup and review.
- Domotics and e-chair require Windows executables and are disabled by default.
  They are not available in the standard macOS/Linux/Docker deployment. Do not
  expose them to an untrusted network.

## Requirements

- A supported PHP release with `PDO` and `pdo_mysql`.
- Apache with PHP, or Nginx/Caddy plus PHP-FPM; use HTTPS for network access.
- MySQL or MariaDB with UTF-8 support.
- A modern browser; speech output needs the Web Speech API.
- Web-server write access to `storage/tmp/` only. Application source, SQL dumps, and
  configuration must not be writable by the web-server user.

## Runtime settings

The application accepts these environment variables. In Docker Compose they are
read from `.env`; on a conventional server they may be set by the web server or
stored in the local PHP configuration file.

| Variable | Required | Meaning |
| --- | --- | --- |
| `ISA_DB_HOST` | Yes | Database hostname. Use `db` in Docker Compose. |
| `ISA_DB_PORT` | No | Database port; default is `3306`. |
| `ISA_DB_NAME` | Yes | Database name. |
| `ISA_DB_USER` | Yes | Least-privileged application user. |
| `ISA_DB_PASSWORD` | Yes | Application-user password. |
| `TZ` | No | IANA timezone; default `Europe/Rome`. |
| `ISA_HTTP_PORT` | No | Host port for Docker direct access; default `8080`. |
| `ISA_DEFAULT_LANGUAGE` | No | `it` or `en`; default `it`. |
| `ISA_MULTI_LANGUAGE` | No | `true` or `false`; default `true`. |
| `ISA_EYETRACKING` | No | `true` or `false`; default `false`. |
| `ISA_DOMOTIC_ENABLED` | No | Must stay `false` unless a secured adapter exists. |
| `ISA_DOMOTIC_BIN_PATH` | No | Host-specific domotics executable path. |
| `ISA_IMA_ENABLED` | No | Must stay `false` unless a secured adapter exists. |
| `ISA_IMA_BIN_PATH` | No | Host-specific e-chair executable path. |
| `ISA_IMA_COMPORT` | No | Serial-port number expected by the e-chair adapter. |
| `TRAEFIK_HOST` | Only with Traefik | Public DNS name for the Traefik router. |
| `TRAEFIK_NETWORK` | Only with Traefik | Existing Docker network shared with Traefik; default `traefiknet`. |
| `TRAEFIK_ROUTER` | Only with Traefik | Router/service name; default `isa`. |
| `TRAEFIK_ENTRYPOINT` | Only with Traefik | HTTPS entry point; default `websecure`. |
| `TRAEFIK_CERTRESOLVER` | Only with Traefik | Name of an existing Traefik TLS certificate resolver. |

## Database setup

Create a database and a dedicated application user as a MySQL/MariaDB
administrator. Replace the password with a unique secret and replace `isa` if
you choose a different database name.

```sql
CREATE DATABASE `isa` CHARACTER SET utf8 COLLATE utf8_general_ci;
CREATE USER 'isa'@'localhost' IDENTIFIED BY 'replace-with-a-long-random-secret';
GRANT SELECT, INSERT, UPDATE, DELETE ON `isa`.* TO 'isa'@'localhost';
FLUSH PRIVILEGES;
```

The legacy dump has a fixed `USE` statement. For a conventional import into a
database other than its historical name, remove only the first line before
importing, or import a prepared copy:

```sh
sed '1{/^USE /d;}' database/dump.sql | mysql -u root -p isa
```

On Windows, perform the equivalent operation in a SQL client or create a copy
of the dump without the first `USE` line, then run:

```bat
mysql -u root -p isa < db\dump-without-use.sql
```

Verify that `xt9_dictionary_en`, `xt9_dictionary_it`, and
`writtentext_history` exist after import.

## 1. Self-managed web server and MySQL/MariaDB

### Configure the application

Copy the secret-free template and edit the new local file:

```sh
cp config/config.php.example config/config.php
```

On Windows, copy the file in Explorer or use PowerShell:

```powershell
Copy-Item config\config.php.example config\config.php
```

Set the database values in `config/config.php`. Keep domotics and e-chair set
to `false` unless this is the approved Windows hardware host. Environment
variables, when configured by the web server, override the local file.

### Install and serve

Install PHP and your chosen web server, then verify the PHP instance used by the
web server includes the required driver:

```sh
php -m
```

The output must include `PDO` and `pdo_mysql`. Deploy a clean checkout, for
example to `C:\web\isa` on Windows or `/srv/www/isa` on macOS/Linux. On
macOS/Linux, grant the web-server account write access only to `storage/tmp/`:

```sh
# Replace www-data with the account used by your web server.
chown -R root:www-data /srv/www/isa
find /srv/www/isa -type d -exec chmod 755 {} \;
find /srv/www/isa -type f -exec chmod 644 {} \;
chown www-data:www-data /srv/www/isa/storage/tmp
chmod 775 /srv/www/isa/storage/tmp
```

With Apache, configure a virtual host using the `public/` directory:

```apache
<VirtualHost *:80>
    ServerName isa.local
    DocumentRoot /srv/www/isa/public
    <Directory /srv/www/isa/public>
        Options -Indexes +FollowSymLinks
        AllowOverride None
        Require all granted
    </Directory>
</VirtualHost>
```

For Nginx/Caddy, use the same root and configure PHP-FPM to execute only
existing `.php` files. Prevent `.sql`, `.git`, backup, and editor files from
being served. Use TLS and limit access to trusted users.

## 2. XAMPP on Windows, macOS, or Linux

Install XAMPP, start Apache and MySQL from its control panel, then copy the
repository to `<xampp-web-root>/isa`. Typical roots are:

| Operating system | Typical XAMPP web root |
| --- | --- |
| Windows | `C:\xampp\htdocs` |
| macOS | `/Applications/XAMPP/xamppfiles/htdocs` |
| Linux | `/opt/lampp/htdocs` |

Use the path shown by your XAMPP control panel. Verify its bundled PHP driver:

```bat
:: Windows Command Prompt
C:\xampp\php\php.exe -m | findstr /I pdo_mysql
```

```sh
# macOS/Linux; adjust the path if necessary.
/Applications/XAMPP/xamppfiles/bin/php -m | grep -i pdo_mysql
```

If it is missing, enable the matching extension in XAMPP's `php.ini` and
restart Apache. Do not install a different system PHP to fix XAMPP.

Create `config/config.php` from its example, complete [Database setup](#database-setup)
through phpMyAdmin or the XAMPP `mysql` client, and ensure Apache can write the
`storage/tmp` directory. Configure an Apache virtual host or alias whose
document root is `<xampp-web-root>/isa/public`; without that configuration, use
`http://localhost/isa/public/` temporarily (include Apache's port if needed).
Do not expose XAMPP administration tools publicly.

## 3. Docker Compose

Docker assets are included in `deploy/`: `deploy/Dockerfile`, the Compose files
under `deploy/compose/`, and the Docker runtime configuration under
`deploy/docker/`. The base Compose file exposes no host ports: it keeps the web
service and MariaDB on the private `isanet` network. The direct-access overlay
adds a non-internal bridge network only to the web service, allowing Docker to
publish the selected host port while MariaDB remains isolated.
Choose exactly one exposure overlay. The web image uses Apache/PHP with
`pdo_mysql`; MariaDB initializes the legacy dump into the database name
supplied by the environment. Initialization removes only legacy dump directives
incompatible with current MariaDB, then repairs known double-encoded Italian
dictionary entries. It runs only while the database volume is empty.

### Start the stack

1. Install Docker Desktop on Windows/macOS, or Docker Engine plus the Compose
   plugin on Linux.
2. Create the local environment file and replace every `CHANGEME` value:

   ```sh
   cp .env.example .env
   ```

3. Keep `ISA_DOMOTIC_ENABLED=false` and `ISA_IMA_ENABLED=false` unless a
   separately secured host-side adapter has been deployed.
4. Build and start the services with direct HTTP access:

   ```sh
   docker compose --project-directory . \
     -f deploy/compose/docker-compose.yml \
     -f deploy/compose/docker-compose.direct.yml up --build
   ```

5. Open `http://localhost:8080/`, or the port configured by `ISA_HTTP_PORT`.

Useful diagnostics:

```sh
docker compose --project-directory . -f deploy/compose/docker-compose.yml exec web php -m
docker compose --project-directory . -f deploy/compose/docker-compose.yml logs db
```

Stop services while retaining data:

```sh
docker compose --project-directory . \
  -f deploy/compose/docker-compose.yml \
  -f deploy/compose/docker-compose.direct.yml down
```

To destroy a local test database and re-run initialization:

```sh
docker compose --project-directory . \
  -f deploy/compose/docker-compose.yml \
  -f deploy/compose/docker-compose.direct.yml down --volumes
docker compose --project-directory . \
  -f deploy/compose/docker-compose.yml \
  -f deploy/compose/docker-compose.direct.yml up --build
```

This permanently deletes the named database and temporary-data volumes. Do not
use it for data that must be retained.

The `.dockerignore` file keeps `.env`, the local PHP configuration, runtime
data, and Git metadata out of the image. Do not mount Windows executables or
serial devices into the standard container as a shortcut for hardware support.

### Docker Compose behind Traefik

Use this mode only when an existing Traefik container is attached to an
external Docker network. The application joins that network only through its
web service; MariaDB remains exclusively on the internal `isanet` network.

1. Set these additional values in the ignored `.env` file:

   ```dotenv
   TRAEFIK_HOST=isa.example.org
   TRAEFIK_NETWORK=traefiknet
   TRAEFIK_ROUTER=isa
   TRAEFIK_ENTRYPOINT=websecure
   TRAEFIK_CERTRESOLVER=letsencrypt
   ```

   `TRAEFIK_NETWORK` must be the exact external Docker-network name shown by
   `docker network ls`. The certificate-resolver name must exist in Traefik's
   own configuration.

2. Start the production stack without the direct-access overlay:

   ```sh
   docker compose --project-directory . \
     -f deploy/compose/docker-compose.yml \
     -f deploy/compose/docker-compose.traefik.yml up -d --build
   ```

3. Confirm that both Traefik and the web container are on the shared network:

   ```sh
   docker network inspect traefiknet
   ```

   Replace `traefiknet` with the value configured for `TRAEFIK_NETWORK` when
   you use a different network name.

The Traefik overlay explicitly sets `traefik.docker.network`. This is required
because the web container belongs to two networks; without it Traefik may select
the private address on `isanet`, which it cannot reach. The overlay deliberately
does not publish `ports:`, so Apache cannot bypass Traefik from the network.

Configure site-independent controls such as HTTP-to-HTTPS redirect, security
headers, access logs, IP allowlists, rate limiting, and default TLS policy in
Traefik itself. If a site needs extra labels such as a pre-existing middleware,
place them in an ignored local Compose override rather than editing the tracked
files.

### Repair an existing Docker database

New database volumes apply the encoding repair during initialization. For a
database created before this migration was added, run this idempotent command
once after updating the repository:

```sh
docker compose --project-directory . -f deploy/compose/docker-compose.yml exec -T db sh -lc \
  'mariadb -u"$MARIADB_USER" -p"$MARIADB_PASSWORD" "$MARIADB_DATABASE"' \
  < database/migrations/20260725_normalize_xt9_encoding.sql
```

It updates only entries matching the known double-encoding byte signature and
does not require deleting the database volume.

## Post-install verification

1. Load the home page and the basic speech board.
2. Type text and verify that XT9 suggestions load.
3. Verify there are no browser-console or server-log errors.
4. Confirm `storage/tmp/log.txt` can be written when logging is used.
5. Confirm that hardware menu entries are absent when their feature flags are
   disabled.

## Repository layout

```text
.
├── app/                        # Bootstrap and shared PHP components
├── config/                     # Local configuration template and ignored values
├── database/                   # Legacy schema/dictionary import and migrations
├── deploy/                     # Dockerfile, Compose overlays and Docker runtime config
├── public/                     # Only directory served by the web server
├── resources/domotic/          # Hardware vendor resources, not web-accessible
└── storage/tmp/                # Runtime output; writable by the web server
```

The next structural step should split `database/dump.sql` into schema, dictionary
seeds, and versioned migrations, moving runtime logs outside the document root.

## Upstream documentation

- [Docker Compose installation](https://docs.docker.com/compose/install/)
- [Official PHP Docker image](https://hub.docker.com/_/php)
- [PHP supported versions](https://www.php.net/supported-versions.php)
