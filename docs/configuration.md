# Configuration

## Quick Start

```bash
# Start a web server (live file watching, requires --data-path)
koshelf serve -i ~/Library --data-path ~/koshelf-data

# Generate a static site
koshelf export ~/my-reading-site -i ~/Library
```

## Subcommands

KoShelf uses explicit subcommands — run `koshelf <command> --help` for full flag details.

### `koshelf serve`

Start the web server. Serves the embedded React app at `/` with API endpoints under `/api/**`, and automatically refreshes data on library changes.

**Serve-specific options:**

- `-p, --port`: Port for web server (default: 3000)
- `--bind-address`: Address to listen on (default: `0.0.0.0`). Use `127.0.0.1` when KoShelf is only reached through a reverse proxy on the same host
- `--enable-auth`: Enable password authentication
- `--enable-writeback`: Enable metadata writeback — allows creating highlights and editing annotations, highlight passages, review notes, ratings, and reading status from the UI, with changes written back to KOReader sidecar files
- `--enable-library-management`: Enable library management — allows removing archived books from the library via the UI. Ebooks and KOReader sidecars are never modified
- `--trusted-proxies`: Comma-separated or repeated trusted reverse proxy IP/CIDR entries for forwarded client IP/proto resolution
- `--auth-proxy-peers`: Comma-separated or repeated IP/CIDR entries of reverse proxies allowed to authenticate users via `X-KoShelf-User` and serve KoShelf under a sub-path via `X-Forwarded-Prefix`. Requires `--enable-auth`. See [Reverse-Proxy Authentication](authentication.md#reverse-proxy-authentication)

Requires `--data-path` for persistent data storage.

### `koshelf export <output-dir>`

Generate a static site to the given directory.

**Export-specific options:**

- `--include-files`: Copy original item files into `assets/files/` (default: `false`)
- `-w, --watch`: Re-export on library changes

The output directory can also be provided via the `KOSHELF_OUTPUT` env var or `[output].path` in the TOML config.

> **Note:** `--include-files` is useful for static hosting when you want direct downloads, but it can significantly increase export size because full source files are copied. In `serve` mode, file assets are served from runtime media storage; with auth enabled, `/assets/**` (including `/assets/files/**`) requires login. Static exports have no built-in authentication, so protect hosted exports with your web server/CDN auth layer when file downloads should not be public.

### `koshelf set-password`

Set or rotate the serve-mode authentication password.

```
koshelf set-password [--data-path <PATH>] [--password <VALUE> | --random] [--overwrite]
```

For full password workflow details and examples, see [Authentication](authentication.md#set-password-command).

### `koshelf list-languages`

Print all supported UI locales and exit.

### `koshelf licenses [dependency]`

Print third-party dependency licenses. Without arguments, lists all dependencies grouped by SPDX license identifier. Pass a dependency name to view its full license text (supports exact and substring matching).

```bash
# List all dependencies and their licenses
koshelf licenses

# View the full license text for a specific dependency
koshelf licenses serde
```

### `koshelf github`

Print the repository URL and exit.

## Common Options

These flags are shared by both `serve` and `export`:

**Global (before subcommand):**

- `-c, --config`: Path to a TOML configuration file (`koshelf.toml` is auto-loaded when present)
- `--rebuild`: Delete the shelf cache and saved book copies, then build them again from the current files. See [Rebuilding the shelf](#rebuilding-the-shelf).

**Library source:**

- `-i, --library-path`: Path(s) to folders containing ebooks (EPUB, FB2, MOBI) and/or comics (CBZ, CBR) with KoReader metadata. Can be specified multiple times. (optional if `--statistics-db` is provided)
- `--docsettings-path`: Path to KOReader's `docsettings` folder for users who store metadata separately (requires `--library-path`, may be combined with `--hashdocsettings-path`)
- `--hashdocsettings-path`: Path to KOReader's `hashdocsettings` folder for users who store metadata by content hash (requires `--library-path`, may be combined with `--docsettings-path`)
- `--document-metadata-folder <doc|dir|hash>`: KOReader's "Book metadata location" setting (`document_metadata_folder`), used to find and create custom metadata and covers. Default: `doc`. See [Custom Metadata and Covers](koreader-setup.md#custom-metadata-and-covers).
- `-s, --statistics-db`: Path to the `statistics.sqlite3` file for additional reading stats (optional if `--library-path` is provided). Can be specified multiple times to merge stats from several devices that don't sync their statistics database — see [Reading Statistics from Multiple Devices](koreader-setup.md#reading-statistics-from-multiple-devices). The `KOSHELF_STATISTICS_DB` environment variable accepts a single path only; use repeated flags or the config file for multiple databases.
- `--kobo-db`: Path to Kobo's `KoboReader.sqlite` database. Used to discover matched extensionless kepub files and parse them as EPUBs. Requires `--library-path`.
- `--include-unread`: Include unread items (files without KoReader metadata)

**Data:**

- `--data-path`: Persistent runtime data directory. Required for `serve`, optional for `export` (uses a temp dir when omitted).
- `--rebuild`: Delete `library.sqlite` (including its WAL and shared-memory files) and the saved copies in `<data-path>/library`, then build the shelf from the current files. `koshelf.sqlite` and the ebook folders are left in place. Requires `--data-path`. See [Rebuilding the shelf](#rebuilding-the-shelf).
- `--archive-enabled <true|false>`: Enable archive preservation with persistent storage (default: `true`). Also set via `KOSHELF_ARCHIVE_ENABLED` or `[library] archive_enabled`. Restart after changing this setting.
- `--archive-retention-days`: How long to keep files of removed archived books: a number of days, `0` for immediate deletion, or `forever` (default: `30`). See [Library preservation](#library-preservation).

**Site display:**

- `-t, --title`: Site title (default: "KoShelf")
- `-l, --language`: Default server language for UI translations. Frontend language/region settings can override this per browser. Use full locale code (e.g., `en_US`, `de_DE`, `pt_BR`) for correct date formatting. Default: `en_US`
- `--timezone`: Timezone to interpret timestamps (IANA name, e.g., `Australia/Sydney`); defaults to system local

**Statistics tuning:**

- `--heatmap-scale-max`: Maximum value for heatmap color intensity scaling (e.g., "auto", "1h", "1h30m", "45min"). Values above this will still be shown but use the highest color intensity. Default is `2h` (pass `auto` for automatic scaling)
- `--day-start-time`: Logical day start time as `HH:MM` (default: `00:00`)
- `--min-pages-per-day`: Minimum pages read per book per day to be counted in statistics (optional)
- `--min-time-per-day`: Minimum reading time per book per day to be counted in statistics (e.g., "30s", "15m", "1h", `off`). Default is `30s`.
- Reading displays, including Your Week, the calendar, streaks, and statistics, count a sitting only when it lasted longer than 3 minutes. The statistics database is left unchanged.
    > **Note:** If both `--min-pages-per-day` and `--min-time-per-day` are provided, a book's data for a day is counted if **either** condition is met for that book on that day. These filters apply **per book per day**, meaning each book must individually meet the threshold for each day to be included in statistics. Since `--min-time-per-day` defaults to `30s`, it is active unless explicitly overridden. Use `--min-time-per-day off` to disable this filter.
- `--include-all-stats`: By default, statistics are filtered to only include books present in your `--library-path` directories. This prevents deleted books or external files (like Wallabag articles) from skewing your recap and statistics. Use this flag to include statistics for all books in the database, regardless of whether they exist in your library.
- `--ignore-stable-page-metadata`: Ignore KOReader stable page metadata for page totals and page-based stats scaling. By default, stable metadata is used when available. See [Stable Page Metadata](stable-page-metadata.md) for details.

## Configuration Sources & Precedence

Settings are merged in this order (highest priority first):

1. CLI arguments
2. Environment variables
3. Config file (`--config` or default `koshelf.toml`)
4. Built-in defaults

### Environment Variables

Common environment variables:

- `KOSHELF_LIBRARY_PATH`
- `KOSHELF_STATISTICS_DB`
- `KOSHELF_KOBO_DB`
- `KOSHELF_DOCUMENT_METADATA_FOLDER`
- `KOSHELF_OUTPUT`
- `KOSHELF_INCLUDE_FILES`
- `KOSHELF_DATA_PATH`
- `KOSHELF_ARCHIVE_RETENTION_DAYS`
- `KOSHELF_ENABLE_AUTH`
- `KOSHELF_ENABLE_WRITEBACK`
- `KOSHELF_ENABLE_LIBRARY_MANAGEMENT`
- `KOSHELF_TRUSTED_PROXIES`
- `KOSHELF_BIND_ADDRESS`
- `KOSHELF_AUTH_PROXY_PEERS`
- `KOSHELF_TITLE`
- `KOSHELF_LANGUAGE`

Run `koshelf serve --help` or `koshelf export --help` to see the full env mapping for every option.

For `set-password`, data path resolution is: `--data-path` > `KOSHELF_DATA_PATH` > config file.

### TOML Config File

KoShelf auto-loads `koshelf.toml` from the current directory when present. See [`koshelf.example.toml`](../koshelf.example.toml) for the full template.

## Examples

```bash
# ── Serve mode ────────────────────────────────────────────────

# Start web server with live file watching and statistics
koshelf serve -i ~/Library -s ~/KOReaderSettings/statistics.sqlite3 --data-path ~/koshelf-data -p 8080

# Start web server with authentication enabled (password generated on first run)
koshelf serve -i ~/Library -s ~/KOReaderSettings/statistics.sqlite3 --data-path ~/koshelf-data --enable-auth

# Start web server with writeback enabled (edit annotations and metadata from the UI)
koshelf serve -i ~/Library -s ~/KOReaderSettings/statistics.sqlite3 --data-path ~/koshelf-data --enable-writeback

# ── Export mode ───────────────────────────────────────────────

# Generate site from a library folder
koshelf export ~/my-reading-site -i ~/Library -t "My Reading Journey"

# Generate site from multiple folders (e.g., books + comics)
koshelf export ~/my-reading-site -i ~/Books -i ~/Comics

# Generate site with statistics and unread items included
koshelf export ~/my-reading-site -i ~/Library -s ~/KOReaderSettings/statistics.sqlite3 --include-unread

# Generate static site with file watching and statistics
koshelf export ~/my-reading-site -i ~/Library -s ~/KOReaderSettings/statistics.sqlite3 --watch

# Generate site with custom heatmap color scaling (3 hours = highest intensity)
koshelf export ~/my-reading-site -i ~/Library -s ~/KOReaderSettings/statistics.sqlite3 --heatmap-scale-max 3h

# Generate site with explicit timezone and non-midnight day start (good for night owls)
koshelf export ~/my-reading-site -i ~/Library -s ~/KOReaderSettings/statistics.sqlite3 --timezone Australia/Sydney --day-start-time 03:00

# Using hashdocsettings (metadata stored by content hash)
koshelf export ~/my-reading-site -i ~/Books --hashdocsettings-path ~/KOReaderSettings/hashdocsettings

# Using docsettings (metadata stored in central folder by path)
koshelf export ~/my-reading-site -i ~/Books --docsettings-path ~/KOReaderSettings/docsettings

# Include extensionless Kobo kepubs from a mounted Kobo device/library
koshelf export ~/my-reading-site -i /Volumes/KOBOeReader --kobo-db /Volumes/KOBOeReader/.kobo/KoboReader.sqlite --include-unread

# Generate site with German UI language
koshelf export ~/my-reading-site -i ~/Library --language de_DE

# Generate site with downloadable original item files
koshelf export ~/my-reading-site -i ~/Library --include-files

# Ignore stable metadata page totals and synthetic scaling
koshelf export ~/my-reading-site -i ~/Library -s ~/KOReaderSettings/statistics.sqlite3 --ignore-stable-page-metadata

# ── Password management ──────────────────────────────────────

# Set/rotate auth password explicitly
koshelf set-password --data-path ~/koshelf-data --overwrite

# Rotate to a generated random password
koshelf set-password --data-path ~/koshelf-data --overwrite --random
```

### Migrating KOReader metadata locations

KOReader supports three metadata locations: adjacent `.sdr` folders, `docsettings`, and `hashdocsettings`. It changes locations gradually as books are saved. KoShelf always considers adjacent sidecars, plus whichever central directories you explicitly configure. To support migration among all three locations:

```sh
koshelf serve --library-path ~/Books \
  --docsettings-path ~/KOReaderSettings/docsettings \
  --hashdocsettings-path ~/KOReaderSettings/hashdocsettings \
  --data-path ~/koshelf-data
```

The same settings can be supplied through `KOSHELF_DOCSETTINGS_PATH` and `KOSHELF_HASHDOCSETTINGS_PATH`, or together in TOML:

```toml
[library]
paths = ["/home/me/Books"]
docsettings_path = "/home/me/KOReaderSettings/docsettings"
hashdocsettings_path = "/home/me/KOReaderSettings/hashdocsettings"
```

Each setting retains its normal CLI/environment/TOML precedence. KoShelf always searches adjacent `.sdr` folders and only searches central directories that you explicitly configure; it never infers an unconfigured central directory. Without either central setting, discovery remains adjacent-only. Restart with the changed configuration to switch configured directories.

Modern sidecar selection is checked against [KOReader v2026.07.1](https://github.com/koreader/koreader/blob/v2026.07.1/frontend/docsettings.lua). KoShelf intentionally preserves invalid files and old metadata locations rather than deleting or migrating them as KOReader can on open/save. Legacy sidecars, history files, and `.kpdfview` files are outside this compatibility scope.

For each ebook, KoShelf considers valid primary files and their `.old` backups using KOReader's ordering. Candidates sort newest first using whole-second timestamps, matching KOReader’s LuaFileSystem; ties prefer adjacent primary/backup, then docsettings primary/backup, then hashdocsettings primary/backup. If a backup is newer than its primary, the primary receives the backup's ranking timestamp so it is tried first. Invalid or empty candidates are skipped without deleting them. Hash lookup uses the ebook's calculated checksum and expected metadata filename. Ambiguous associations and conflicting identities block editing rather than choosing arbitrarily. Legacy history files and `.kpdfview` files are not imported.

When the selected file disappears or becomes invalid, KoShelf accepts the next valid candidate, including an older primary or backup. Valid metadata without annotations clears previous annotations. When the book is still present and no sidecar remains, KoShelf clears the saved status, progress, and highlights and does not create a replacement sidecar. An invalid, unstable, ambiguous, or conflicting sidecar keeps the last accepted data, with editing disabled. When both the document and the sidecar are gone, the saved entry can remain archived (see [Library preservation](#library-preservation)).

Reading a backup does not restore or modify files. The editor identifies backup-derived data; an explicit edit restores the primary in the same directory using the backup's contents plus the requested change. The backup remains untouched. A changed source, backup, or destination causes a conflict and requires reviewing refreshed data before another edit. Open editors preserve drafts and prevent saving against a revision that changed in the background. Backup file events trigger reevaluation just like primary file events.

Unavailable central directories do not stop library watching. KoShelf watches the nearest available ancestor and retries central watch registration every five seconds; restored directories trigger reconciliation.


## Library preservation

Archive mode is enabled by default when a persistent data path is configured. To disable it, set `archive_enabled = false` under `[library]`, use `KOSHELF_ARCHIVE_ENABLED=false`, or pass `--archive-enabled false`. CLI values override environment variables, which override TOML values.

While disabled, entries with neither a document nor a sidecar are removed from the visible library, archive filters and removal controls are hidden, and no saved bundles are loaded, updated, recovered, or expired. Existing saved files remain untouched; startup logs an informational message with their location when any exist. Library management is unavailable even when explicitly enabled. Configured library roots must exist at startup.

Restart to apply the setting. Re-enabling restores saved archives and resumes normal reconciliation and retention cleanup, including cleanup of retired files that became due while disabled. Persistent storage still uses an exclusive writer lock in either mode. Exports accept the same setting; without persistent storage, archiving is always inactive.

With a persistent `--data-path` (always the case for `serve`), KoShelf saves each document's KOReader metadata and cover under `<data-path>/library/`. When the document disappears but its sidecar remains, the entry shows a **Metadata** badge. Reading and document downloads are unavailable, but metadata, cover, and annotation editing remain available when writeback is enabled. Qualifying sidecars can also create entries without a document, including PDF and DjVu reading data.

When neither document nor sidecar remains, a saved entry becomes **Archived**. Its status, annotations, statistics, and cover remain available, but editing and document actions are disabled. Returning sources restore the matching state automatically. An incomplete scan or unreachable root keeps the last known availability.

Missing or inaccessible library roots do not prevent startup when persistent archives are enabled. Warnings identify the affected path and filesystem error, with guidance to reconnect the drive or check permissions. In watch mode, KoShelf retries automatically, suppresses repeated identical watch warnings, and logs when access is restored. A path that is confirmed to be a file instead of a directory remains a configuration error.

- The saved copy mirrors the current KOReader metadata; it is not a version history.
- A missing sidecar while the book file remains clears that book's saved status, progress, and highlights. The snapshot does not keep the old sidecar, so deleting only `library.sqlite` does not bring that reading data back.
- Archived books never expire on their own. You can remove them from the book's page (requires `--enable-library-management`). Original ebooks and sidecars are never touched.
- A removed book reappears if its ebook shows up again.
- Exports without `--data-path` are ephemeral and preserve nothing.

### Removal retention

`--archive-retention-days` (`KOSHELF_ARCHIVE_RETENTION_DAYS`, `[library] archive_retention_days`) controls how long saved files are kept after you remove an archived book:

| Value | After removal |
|---|---|
| Positive number (default `30`) | Files are kept for that many days, then deleted |
| `0` | Files are deleted immediately |
| `forever` | Files are kept indefinitely |

Removed books disappear from the library immediately regardless of this setting.

### Recovering metadata manually

Each book is stored in its own directory, `<data-path>/library/{snapshots,archived,retired}/<id>/`, containing the original KOReader metadata file (e.g. `metadata.epub.lua`) and `cover.webp`. To restore, copy the metadata file back into the book's `.sdr` folder (or its docsettings/hashdocsettings location). Don't modify these directories otherwise, and only run one KoShelf process per data path.

### Rebuilding the shelf

`--rebuild` removes `library.sqlite`, `library.sqlite-wal`, `library.sqlite-shm`, and the saved copies under `<data-path>/library`, then the command reads the current library files. `koshelf.sqlite` and the ebook folders stay. Books that still have a sidecar come back from that file. A book with no sidecar is left off the shelf unless `--include-unread` is set. Reading time is loaded again from the statistics database.

Place the flag before the subcommand or after `serve` / `export`:

```sh
koshelf --rebuild serve --library-path ~/Books --data-path ~/koshelf-data
```

Stop any other KoShelf process that is using the same data path first. Leave `--rebuild` off ordinary starts. On `serve`, `--sync` still starts after this rebuild, so a transfer that should happen first needs to finish before a rebuild start.

## Personal reading tools (fork)

**Yearly reading goal** is a dashboard tile. The number of books to finish is one row in `koshelf.sqlite`, shared by browsers using this server, and it carries into later years until edited. A goal saved by an older build in the browser is copied to the server on the next dashboard visit, then removed from the browser. Progress counts completions from 1 January of the dashboard's current day through that day.

**Books left for your life** sits beside that goal. It multiplies the books finished in the last 365 days by the years from the saved age to the saved end age, then draws a grid with one mark for each remaining book. The ages default to 40 and 80 and stay in the browser.

**Related books** is a dashboard shelf of nine titles, in three columns, similar to books you finished and books you are at least halfway through, including books on hold and books marked did not finish. KoShelf looks those titles up on Audible, drops books already on the shelf, and caches the ranked list in `koshelf.sqlite` for seven days. Each suggestion opens its Goodreads page. The shelf keeps three pages of nine, and the page numbers return to an earlier page. The round arrow on the shelf shows the next nine suggestions. Cover images are fetched by KoShelf and served from `/assets/related-covers/`.

**Highlight review** offers five highlights each day in serve mode. “Show tomorrow”
reschedules one day later; “Remembered” starts at seven days and doubles up to 90
days; “Hide” removes the highlight from review until restored. Hiding does not
remove the original highlight. Review days use the configured timezone and day
start. History lives in `koshelf.sqlite`, survives library-cache rebuilds, and is
shared by browsers using this server. Back up the application DB with your data.

**Automatic collections** appear above KOReader collections: currently reading
items last opened at least 30 days ago, completed items with highlights, and
currently reading items with up to two estimated hours remaining. The estimate
uses recorded reading time and progress; missing or invalid estimates are excluded.
These shelves update with library data and also work in static exports.

**Sync overview** is available in serve mode. **Pull from Kindle** uses `--sync-command`. **Send to Kindle** uses `--send-command` and uploads only sidecar files edited while writeback is on. Send does not pull, and pull waits while any of those edits are still queued in `koshelf.sqlite`.

```sh
koshelf serve --library-path ./library/books --data-path ./_data \
  --statistics-db ./library/statistics.sqlite3 \
  --collections-path ./library/collection.lua \
  --sync-command "$HOME/.sync-from-kindle.sh" \
  --send-command "$HOME/.sync-to-kindle.sh" \
  --enable-writeback
```

**BookOrbit progress** has its own tab on that page. Choose one or more books in the dropdown; only those are compared with BookOrbit. Leaving the dropdown empty does not sync the library. Highlights are not synced. Pull from the Kindle first, so KoShelf is looking at the current Mac copies. A newer BookOrbit position is written into the sidecar and queued for Send to Kindle; you still press Send yourself. Leave the BookOrbit KOReader plugin and KOReader's built-in Progress sync off, so they are not writing progress at the same time.

Put the address and the KOReader sync login in `bookorbit.toml` inside the KoShelf data folder (`--data-path`):

```toml
url = "http://127.0.0.1:18383"
user = "koreader-user"
password = "koreader-password"
```

`KOSHELF_BOOKORBIT_URL`, `KOSHELF_BOOKORBIT_USER`, and `KOSHELF_BOOKORBIT_PASSWORD` override those fields. A URL copied from the plugin may end in `/api/v1`; KoShelf strips that.

Add `--sync` to start a tracked sync after the local library initializes. That
server process opens on the sync overview, and `--open` launches the browser
there. The web interface stays available during the transfer and refresh. Export
mode still runs its sync before exporting. Commands run on the server via `sh -c`, inherit
its environment and working directory, and receive `KOSHELF_MANAGED_SYNC=1`.
Commands must exit nonzero when a device is unreachable or a transfer fails; a
command that silently skips work and exits zero cannot be distinguished from success.

The overview shows the latest successful run, local statistics modification time,
transfer/refresh phases, recent outcomes, added/updated/removed items, new highlights,
and the last 16 KiB of command output. A send run records that the queued sidecars
were handed to the send command. KoShelf sets `KOSHELF_LIBRARY_PATH` and `KOSHELF_DB`
for that command. Only syncs started through KoShelf are tracked;
external transfers are still picked up by the file watcher. The history is shared
by all authenticated users of the server (or all visitors when auth is disabled).
A failed attempt keeps the previous successful timestamp. Interrupted runs are
marked failed on the next start. A transfer can partially update local files even
when it fails; it is not an atomic rollback of the library.

### Dashboard

Serve mode opens on Dashboard, with the current and longest reading streak, the
last seven reading days, and a quote of the day. Your Week stacks the covers of
the books read on each of those days, most read on top, and compares that week's
reading time with the seven days before it. Time to Read shows how far a sitting
of 15 minutes, 30 minutes, an hour, or two hours would take the books marked
reading, most recently opened first, and then unread books, and remembers the
sitting you chose. Related books lists nine titles in three columns, similar to finished books and to
books at least halfway through, and each suggestion opens on Goodreads. The shelf
keeps three pages, and the page numbers return to an earlier page. Streaks count a day when a sitting lasted longer
than 3 minutes; a streak ending yesterday remains active until today ends.
The configured timezone and day-start setting define the reading day. New activity
appears after syncing the device.

On the first dashboard visit each reading day, KoShelf saves a stable highlight
reference in `daily_quotes` in the local `koshelf.sqlite` application database.
Every browser uses that day's selection, including after restarts and library
rescans. Quote text is read from the current library; it isn't duplicated into
this table or sent to an external service. Yesterday's quote is avoided when
another highlight is available. If today's highlight is deleted or hidden from
review, another eligible highlight replaces it. The page refreshes its data every
minute and after library updates, including when a new reading day begins.

Below the dashboard cards, **Reading hours** and **Reading taste** share a period
selector: the last 30, 90 (default), or 365 reading days, including today, or all
time. They use the same imported statistics and library filters as the statistics
page. No additional device files or external services are needed.

Reading hours distributes recorded durations across a Monday–Sunday × 00–23
heatmap. Sessions crossing hours or reading days are split at the boundaries;
future time and zero-duration events are excluded. Hours use the configured local
clock, while weekdays follow `--day-start-time`. For example, with a 04:00 start,
Tuesday at 02:00 belongs to Monday's reading day, in the 02:00 column. Repeated
daylight-saving hours combine into the same cell. Hover or tap a cell to inspect
its total.

Reading taste ranks authors, genres, languages, or series by recorded reading
time. Multiple authors and genre tags share a book's time equally, so every
breakdown totals the recorded time for the period. Genres use the book's subject
tags; missing metadata remains visible as Unknown (or No series / unknown).
Statistics-only books can use their recorded author field as a fallback; other
missing metadata stays unknown. The top seven categories are shown individually,
with the remainder grouped as Other. These insights refresh after library updates
and every minute, and are available only in serve mode.

The statistics page draws the library’s main genres around a circle. A ribbon
joins two genres that appear on the same books. Static exports include the same
genre counts.
