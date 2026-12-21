# PERMEN

PERMEN is a personal productivity workspace available as a web app and a native desktop app. It runs locally with SQLite, so your data stays on your machine.

## Features

- **Dashboard** — overview of goals, projects, todos, habits, and upcoming agenda
- **Calendar & scheduling** — schedules with recurrence rules, exceptions, events, and todos
- **Inbox** — capture items and convert them into todos or notes
- **Execution** — todos, projects, opportunities, goals, habits, and journal entries
- **Knowledge** — notes, resources, learning items, and question banks
- **Personal** — transactions, people, and contacts
- **Global search** and due-date reminders

## Download & Install

Grab the latest packages from the [GitHub Releases](https://github.com/hanep77/permen/releases) page.

### Windows

Download `PERMEN-<version>-setup.exe` and run the installer.

### Linux

| Format      | Use it on                  |
| ----------- | -------------------------- |
| `.rpm`      | Fedora, RHEL, openSUSE     |
| `.deb`      | Debian, Ubuntu, Linux Mint |
| `.AppImage` | Any distribution           |

```bash
# Fedora / RHEL
sudo dnf install ./permen-<version>.x86_64.rpm

# Debian / Ubuntu
sudo apt install ./permen_<version>_amd64.deb

# AppImage
chmod +x PERMEN-<version>.AppImage
./PERMEN-<version>.AppImage
```

The AppImage requires FUSE 2 (`libfuse.so.2`). If it is not installed, run:

```bash
APPIMAGE_EXTRACT_AND_RUN=1 ./PERMEN-<version>.AppImage
```

## Data

The desktop app stores its data locally in a SQLite database inside your user profile:

- Linux: `~/.config/permen/database/database.sqlite`
- Windows: `%APPDATA%\permen\database\database.sqlite`

On first launch the app creates the database, runs migrations, creates a local user, and signs in automatically. New installations start with no user data.

## Development

Requirements:

- PHP 8.3+ (8.4 recommended) with `pdo_sqlite`, `zip`, `mbstring`, `intl`, `openssl`, `curl`, `fileinfo`
- Node.js 22+
- Composer 2

```bash
composer setup
```

### Web development

```bash
composer run dev
```

### Desktop development

```bash
composer native:dev
```

This starts the NativePHP Electron app together with the Vite dev server. In desktop development the database lives at `database/nativephp.sqlite`; after changing migrations refresh it with:

```bash
php artisan native:migrate
```

### Tests and checks

```bash
php artisan test
vendor/bin/pint --test
npm run types:check
```

## Building Desktop Packages

```bash
php artisan native:build linux x64
php artisan native:build win x64
```

Build artifacts are written to `nativephp/electron/dist/`.

- Building Linux packages requires `rpm` tooling for RPM output.
- The Windows NSIS installer should be built on Windows (the release workflow does this on `windows-latest`).
- The desktop version and metadata are configured in `config/nativephp.php` and `nativephp/electron/electron-builder.mjs`.

## Releasing

Releases are built and published automatically by GitHub Actions when a version tag is pushed:

```bash
git tag v1.0.0
git push origin v1.0.0
```

The workflow (`.github/workflows/release.yml`) builds the Linux RPM/DEB/AppImage and the Windows installer and attaches them to a GitHub Release. The app version is derived from the tag (`v1.0.0` → `1.0.0`).

## Tech Stack

- Laravel 13, Inertia.js v3, React 19, Tailwind CSS v4
- NativePHP for Desktop 2 (Electron + bundled PHP)
- SQLite

## License

PERMEN is licensed under the GNU General Public License v3.0 only (`GPL-3.0-only`). See [LICENSE](LICENSE) for the full text.
