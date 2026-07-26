# I.S.A. — I Speak Again

I.S.A. is a web-based assistive communication application for people with
speech or mobility impairments, including people living with ALS. It provides
large, predictable interaction boards that can be used from a standard browser
with mouse, keyboard, or compatible eye/head-tracking software.

## Features

- SpeechBoard and SpeechBoard Base virtual keyboards.
- WordBoard with predefined words and dictionary suggestions.
- ImageBoard for common requests, emotions, and wishes.
- Browser text-to-speech through the Web Speech API (`speechSynthesis`).
- Italian and English interface content.
- Optional domotics and e-chair integrations. They are disabled by default and
  require a separately secured, Windows-specific setup.

## Technology

This is a legacy, server-rendered PHP application:

- Procedural PHP with PDO and MySQL/MariaDB.
- Static HTML, CSS, and JavaScript; jQuery is vendored under
  `public/scripts/`.
- No Composer, Node.js package manifest, build pipeline, or automated test
  suite is currently included.

## Installation

Detailed instructions for a self-managed web server, XAMPP, Docker Compose,
and Docker Compose behind Traefik are in [docs/INSTALL.md](docs/INSTALL.md).
For component interactions, data flow, and deployment boundaries, see the
[technical architecture guide](docs/ARCHITECTURE.md).

The web server **must** use [`public/`](public/) as its document root. Do not
serve the repository root.

## Repository layout

```text
app/              Shared PHP bootstrap, helpers, and menu fragment
config/           Local configuration template; real configuration is ignored
database/          Legacy SQL dump and migrations
deploy/            Dockerfile, Compose files, and Docker runtime configuration
public/            Web-server document root: PHP entry points and static assets
resources/domotic/ Hardware vendor resources, never exposed by the web server
storage/tmp/       Runtime output; the only directory writable by the web user
```

## Contributing

This application is assistive software, so accessibility and predictable input
behaviour are release-critical. Keep existing public URLs, DOM identifiers,
keyboard and eye-tracking workflows, and speech behaviour compatible unless a
change is explicitly planned and verified.

Read [AGENTS.md](AGENTS.md) before making changes. In particular:

- keep credentials, machine paths, and local configuration out of Git;
- use prepared PDO statements and validate request input;
- do not run or alter hardware-control integrations without an approved safe
  environment;
- avoid introducing a framework or new build toolchain as an incidental change.

Please report defects through the [project issue tracker](https://github.com/informatici/isa/issues), including reproduction steps and the relevant PHP, database, browser, and operating-system versions.

## License

I.S.A. is released under the GNU General Public License, version 3 or later.
See [COPYING](COPYING) and [LICENSE.md](LICENSE.md) for the licence text and
project notices.
