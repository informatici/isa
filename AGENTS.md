# AGENTS.md — I.S.A. (I Speak Again)

## Project overview

I.S.A. is a small, server-rendered assistive communication application. It
provides virtual keyboard, word, image, speech, domotics, and e-chair screens
for users with speech or mobility impairments.

The repository is a legacy PHP application, not a framework project:

- **Backend:** procedural PHP with PDO and MySQL/MariaDB.
- **Frontend:** static HTML, CSS, and JavaScript; jQuery **3.6.4** is vendored
  in `public/scripts/jquery.min.js`.
- **Browser capabilities:** Web Speech API (`speechSynthesis`) is the current
  text-to-speech implementation.
- **Hardware integration:** `ajax_domotic.php` and `ajax_echair_api.php` invoke
  locally installed Windows executables. Treat these endpoints as safety
  critical.
- **Database:** `database/dump.sql` is a database dump, not application source.

There is no `composer.json`, `package.json`, test suite, linter configuration,
or build pipeline. Do not introduce a toolchain or framework as incidental
work; propose it separately with a migration plan.

## Layout and responsibilities

| Location | Purpose |
| --- | --- |
| `public/*.php` | Page entry points and AJAX endpoints; this is the web-server document root. |
| `app/bootstrap.php` | Runtime settings, database connection, feature flags, and content data. |
| `app/functions.php` | Shared PHP helpers. |
| `app/menu.php` | Shared navigation fragment; it depends on variables from `app/bootstrap.php`. |
| `public/scripts/utils.js` | Shared UI behaviour, Web Speech, and AJAX calls. |
| `public/scripts/grid.js` | Keyboard/grid interaction support. |
| `public/css/general.css` | Main visual layout and interaction styling. |
| `public/css/eyetracking.css` | Eye-tracking cursor overrides; load only when `$eyetracking` is enabled. |
| `public/images/`, `public/cursors/` | UI assets referenced by relative paths. |
| `resources/domotic/` | Vendor installers/configuration and hardware-related assets; do not alter casually. |
| `storage/tmp/` | Runtime output. Do not commit logs or generated files. |
| `database/`, `deploy/`, `config/` | Database, deployment, and configuration assets; never expose them via HTTP. |

## Working safely

1. Inspect `git status --short` before editing. Preserve unrelated user
   changes; do not reset, checkout, or reformat the whole repository.
2. Keep changes small and localized. The pages share globals from
   `app/bootstrap.php`, `app/menu.php`, and `public/scripts/utils.js`; test each affected board,
   not just the edited page.
3. Preserve public URLs, query parameter names, DOM IDs/classes, image paths,
   and AJAX response formats unless the task explicitly includes a compatible
   migration.
4. Do not modify vendored/minified libraries (`public/scripts/jquery.min.js`) by hand.
   If an upgrade is requested, replace it from an official release and record
   the exact version and verification performed.
5. Do not regenerate or mass-edit `database/dump.sql` for application changes. Use a
   small, reviewed migration file only when the repository adopts a migration
   convention; otherwise obtain explicit approval before changing the dump.
6. Keep text files LF-terminated. `.gitattributes` already normalizes text;
   avoid line-ending-only diffs.

## PHP conventions

- Target the PHP version deployed by the user. It is **not documented** and no
  PHP executable is available in the current workspace, so do not assume PHP
  8+ features are safe. Keep compatibility-oriented procedural PHP unless a
  runtime upgrade is explicitly in scope.
- Retain the project licence header in PHP files. For PHP-only files, omit the
  closing `?>`; for mixed templates, follow the surrounding file carefully to
  avoid stray output before headers.
- Use 4 spaces for new PHP. Existing code has tabs and older conventions: do
  not reformat unrelated blocks merely for style.
- Use `require_once`/`include_once` only when an inclusion can otherwise happen
  twice; changing existing includes can alter behaviour, so make it deliberate.
- All database values must use prepared PDO statements. Whitelist identifiers
  that cannot be parameters (for example, the language-derived dictionary
  table); never concatenate request data into SQL.
- Validate request method, presence, type, range, and allowed values before
  use. Return an explicit HTTP status and a stable response. Escape output with
  `htmlspecialchars(..., ENT_QUOTES, 'UTF-8')` when inserting untrusted values
  in HTML.
- Never expose stack traces, PDO error messages, credentials, or command lines
  in HTTP responses. Log operational detail only where appropriate.

## Security and hardware boundaries

- `app/bootstrap.php` loads environment-specific values from environment
  variables or the ignored `config/config.php`. Do not copy credentials or
  absolute Windows paths to documentation, tests, logs, or commits. For new
  configuration, prefer documented environment variables and secret-free local
  templates.
- AJAX calls currently use GET, including state-changing operations. For new or
  redesigned endpoints, use POST for mutations, CSRF protections where a user
  session exists, and JSON/form bodies instead of string-built URLs. Preserve
  legacy behaviour until callers are migrated together.
- Never pass request input directly to `exec`, `shell_exec`, `system`, or a
  command string. For domotics and e-chair actions, use a strict allowlist that
  maps known actions to fixed command arguments; validate receiver numbers and
  use `escapeshellarg` for any unavoidable variable argument.
- Do not test real domotics or e-chair commands against hardware unless the
  user expressly authorizes it and supplies a safe test environment. Prefer a
  dry-run or injected command runner when implementing changes there.

## Frontend and accessibility

- This is assistive software: accessibility and predictable input behaviour
  are release-critical. Preserve keyboard, dwell/hover, eye-tracking, focus,
  large-target, and speech workflows.
- Keep semantic HTML, meaningful `alt` text, visible focus treatment, keyboard
  operation, and adequate contrast in new UI. Do not rely only on hover,
  mouse, colour, or audio to activate or communicate an action.
- Use `text()` or DOM APIs for untrusted text; avoid constructing HTML strings
  or inline event handlers in new JavaScript. When touching legacy code, make
  compatible incremental improvements rather than broad rewrites.
- Use `encodeURIComponent` or `$.ajax({ data: ... })` for request data. Do not
  concatenate user text into query strings.
- Web Speech API availability and voice loading differ by browser. Feature
  detect it, fail gracefully, and never make speech synthesis a prerequisite
  for keyboard input.
- Keep the existing CSS asset-relative paths and cursor/eye-tracking rules.
  Check both normal and `$eyetracking` modes after relevant CSS/markup edits.

## Verification

Before handing off a change, run the checks that are available and report any
you could not run:

```sh
git diff --check
git status --short
```

When PHP is available, lint every root PHP entry point:

```sh
for file in public/*.php app/*.php; do php -l "$file" || exit 1; done
```

For UI or endpoint changes, manually exercise the affected page in a browser:

- page loads without PHP/JavaScript console errors;
- language links and the shared menu still work;
- keyboard input, suggestions, history, and speech work where applicable;
- normal keyboard/mouse and eye-tracking modes remain usable;
- hardware endpoints are mocked/dry-run only unless real-device testing is
  explicitly authorized.

Do not claim a build or automated test passed: none is configured in this
repository. State the exact validation performed and environmental limits.

## Modernization guidance

Prioritize changes in this order: user safety and accessibility, security,
correctness, regression prevention, then maintainability. Favor incremental,
backward-compatible work. Suggested larger improvements—such as secret
externalization, CSRF/authentication, endpoint redesign, a supported PHP
baseline, Composer, automated tests, or CSS/JS modularization—require an
explicit proposal with rollout and rollback steps before implementation.
