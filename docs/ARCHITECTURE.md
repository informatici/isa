# I.S.A. Technical Architecture

This document describes the current architecture of I.S.A. (I Speak Again) for
software designers and maintainers. It describes the implemented system, which
is a legacy procedural PHP application, rather than a target framework design.

## 1. System overview

I.S.A. is a server-rendered assistive communication application. A browser
renders large communication boards, speaks selected text with the browser's Web
Speech API, and calls a small set of PHP endpoints for word suggestions,
history, and optional hardware actions.

```text
                           ┌──────────────────────────────┐
                           │            Browser           │
                           │  HTML/CSS/JS + Web Speech API │
                           └──────────────┬───────────────┘
                                          HTTPS/HTTP
                           ┌──────────────▼───────────────┐
                           │ public/                       │
                           │ PHP pages, AJAX, CSS, JS,     │
                           │ images, cursors               │
                           └──────────────┬───────────────┘
                                          require/include
                  ┌──────────────────────▼──────────────────────┐
                  │ app/                                         │
                  │ bootstrap.php · functions.php · menu.php     │
                  └──────────────┬───────────────────────────────┘
                                 PDO                 configuration
                  ┌──────────────▼────────────┐  ┌────▼───────────┐
                  │ MySQL / MariaDB            │  │ config/        │
                  │ dictionaries and history   │  │ or environment │
                  └────────────────────────────┘  └────────────────┘

  Optional, disabled-by-default hardware boundary:
  public/ajax_domotic.php and public/ajax_echair_api.php → configured executables
```

The web server must expose only `public/`. All other directories are private
application, deployment, configuration, data, or runtime assets.

## 2. Repository and runtime boundaries

| Area | Responsibility | Web accessible? | Writable by web user? |
| --- | --- | --- | --- |
| `public/` | PHP entry points and browser assets | Yes | No |
| `app/` | Bootstrap, shared helpers, navigation markup | No | No |
| `config/` | Secret-free example and ignored local configuration | No | No |
| `database/` | Legacy SQL import and migrations | No | No |
| `deploy/` | Dockerfile, Compose overlays, container configuration | No | No |
| `resources/domotic/` | Vendor hardware material | No | No |
| `storage/tmp/` | Runtime log output | No | Yes |

This separation is a security boundary, not just an organizational convention.
For example, a web-server configuration pointing at the repository root would
make SQL, deployment, and local configuration files easier to expose by
mistake.

## 3. PHP application model

### Bootstrap and configuration

Every public PHP entry point loads `app/bootstrap.php`, then
`app/functions.php`. The bootstrap:

1. Loads `config/config.php` when present.
2. Lets `ISA_*` environment variables override matching local settings.
3. Sets the application timezone from `TZ`, defaulting to `Europe/Rome`.
4. Creates a PDO connection to MySQL/MariaDB using UTF-8 and native prepared
   statements.
5. Defines request-scoped globals used by pages: selected language, feature
   flags, board vocabulary, image-board phrases, and software descriptions.

The effective precedence is:

```text
ISA_* environment variable  →  config/config.php  →  application default
```

`config/config.php` is intentionally ignored by Git. `config/config.php.example`
contains the supported shape without credentials.

### Pages and shared markup

The application does not use a router or controller layer. The filename is the
public route:

| Route | Responsibility |
| --- | --- |
| `/` and `/index.php` | Home screen |
| `/speechboard_base.php` | Simplified virtual keyboard |
| `/speechboard.php` | Full virtual keyboard |
| `/wordboard.php` | Predefined-word board |
| `/imageboard.php` | Image-based requests and emotions |
| `/software.php` | Recommended external accessibility software |
| `/domotic.php` | Optional domotics board |
| `/echair.php` | Optional e-chair board |

`app/menu.php` renders the shared navigation and conditionally exposes
hardware pages only when their feature flags are enabled.

## 4. Browser architecture

`public/scripts/grid.js` calculates responsive dimensions at load and resize
time. It derives element sizes from the viewport and the desired board aspect
ratio, preserving large predictable targets for assistive use.

`public/scripts/utils.js` contains the client interaction model:

- writes and edits text in the speech boards;
- requests XT9-style suggestions;
- sends selected text to browser speech synthesis;
- stores and reads speech history;
- binds image-board icons to their spoken title;
- invokes optional domotics and e-chair endpoints where enabled.

Speech is browser-local. `SpeechSynthesisUtterance` is created in JavaScript;
the PHP server does not synthesize or stream audio.

### Main speech-board flow

```text
User input
   │
   ▼
utils.js updates #isa_writtentext
   │
   ├── GET ajax_api.php?function=xt9_query  ──► dictionary query
   │                                             │
   │◄── HTML suggestion buttons + next letters ──┘
   │
   └── TTS button
         ├── browser SpeechSynthesisUtterance.speak()
         └── GET ajax_api.php?function=writtentext_history_write
                └── INSERT writtentext_history
```

The AJAX endpoint returns legacy HTML fragments rather than JSON. Any endpoint
redesign must migrate the browser callers together.

## 5. Database model and lifecycle

The application uses MySQL or MariaDB through PDO. The main runtime tables are:

| Data | Purpose |
| --- | --- |
| `xt9_dictionary_it` | Italian word suggestions and usage hits |
| `xt9_dictionary_en` | English word suggestions and usage hits |
| `writtentext_history` | Previously spoken text |

`database/dump.sql` is a legacy complete import, not an incremental migration
set. It should be imported only into a new dedicated database. The current
Docker initialization process removes a small number of incompatible legacy
restore directives and applies
`database/migrations/20260725_normalize_xt9_encoding.sql` to repair known
double-encoded Italian dictionary entries.

Database initialization occurs only when the MariaDB data volume is empty.
Existing volumes are not reseeded automatically.

## 6. Hardware integration boundary

Domotics and e-chair support is environment-specific and safety-sensitive.

- `ISA_DOMOTIC_ENABLED` and `ISA_IMA_ENABLED` default to `false`.
- The related endpoints return `404` while disabled or incomplete.
- Executable paths and serial-port values come from deployment configuration,
  not tracked source code.
- `resources/domotic/` is reference/vendor material; it is not served or
  mounted by the standard container image.

The current hardware endpoints are legacy GET-based interfaces that execute
configured host commands. Treat them as a high-risk boundary: do not expose
them publicly, do not test them against real equipment without authorization,
and preserve their disabled-by-default deployment posture. A future redesign
should use authenticated POST operations and a strict action allowlist.

## 7. Deployment architecture

### Conventional server or XAMPP

The server document root is `<repository>/public`. PHP reads private shared
code from `../app` and local configuration from `../config`; the web-server
account needs write access only to `storage/tmp`.

### Docker Compose

The Compose files are in `deploy/compose/`:

```text
docker-compose.yml           base services and private isanet network
docker-compose.direct.yml    direct host-port exposure for local/test use
docker-compose.traefik.yml   optional Traefik network and labels
```

```text
              ┌─────────────────────┐
              │ web (Apache + PHP)  │
              │ /var/www/html       │ ← public/
              │ /var/www/app        │ ← app/
              └──────────┬──────────┘
                         │ isanet (internal)
              ┌──────────▼──────────┐
              │ db (MariaDB)        │
              │ named data volume   │
              └─────────────────────┘

Optional production path:
Traefik ── traefiknet ──► web
```

The base Compose file has no published web port. The direct overlay adds a
non-internal `isadirect` bridge network to the web service so Docker can publish
the selected host port; MariaDB remains only on `isanet`. Use exactly one
exposure overlay:

- `docker-compose.direct.yml` for direct HTTP access in local or test setups;
- `docker-compose.traefik.yml` in production with an existing Traefik network.

The Traefik overlay explicitly sets `traefik.docker.network`, preventing
Traefik from selecting the private `isanet` address when the web container has
two networks.

For exact commands and configuration variables, see [INSTALL.md](INSTALL.md).

## 8. Security and operational considerations

The present architecture includes useful baseline controls:

- `public/` limits the HTTP attack surface structurally.
- PDO is configured with UTF-8 and native prepared statements.
- Docker keeps MariaDB on the internal `isanet` network.
- Apache sends `X-Content-Type-Options: nosniff` and a restrictive referrer
  policy, and denies several sensitive file extensions.
- Configuration and runtime data are excluded from the container image and Git.

Important legacy limitations remain:

- There is no authentication, authorization, or user session model.
- Several state-changing AJAX operations use GET.
- The XT9 fallback search builds a SQL fragment from request-derived text.
- The hardware endpoints build shell command strings.
- There is no automated test suite or dependency-management manifest.

These are known modernization priorities, not patterns for new code. See
`TODO.md` when it is available locally and [AGENTS.md](../AGENTS.md) for
maintenance constraints.

## 9. Change design guidance

When designing a change, keep these invariants in mind:

1. Preserve direct page URLs and existing DOM IDs/classes unless browser code
   is migrated at the same time.
2. Preserve keyboard, dwell/hover, eye-tracking, focus, and large-target
   workflows; accessibility is release-critical.
3. Keep private files outside `public/` and make new runtime paths explicit.
4. Prefer environment variables or ignored local configuration over tracked
   machine-specific values.
5. Keep hardware integrations disabled unless the deployment has a reviewed
   safety boundary.
6. Make database changes through small reviewed migrations; do not regenerate
   `database/dump.sql` as an incidental application change.

## 10. Verification expectations

No automated test suite is currently configured. A proportionate change review
normally includes:

- `git diff --check` and a review of `git status --short`;
- PHP linting of `public/*.php` and `app/*.php` when PHP is available;
- `docker compose config` for changed Compose files when Docker is available;
- browser checks of the affected board in normal and eye-tracking modes;
- dry-run or mocked verification only for hardware-related code.
