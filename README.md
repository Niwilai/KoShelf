> **About this fork:** [Niwilai/KoShelf](https://github.com/Niwilai/KoShelf) builds on [paviro/KoShelf](https://github.com/paviro/KoShelf), adding a personal reading dashboard, daily highlight review, sync controls, collections, a Goodreads rating on book pages, and library improvements. See [Differences from upstream](#differences-from-upstream) below.

<div align="center">

# KoShelf

<p>
  <a href="https://github.com/paviro/koshelf/stargazers">
    <img src="https://img.shields.io/github/stars/paviro/koshelf?style=social" alt="Stars" />
  </a>
  <a href="https://github.com/paviro/koshelf/releases/latest">
    <img src="https://img.shields.io/github/v/release/paviro/koshelf?label=upstream%20release" alt="Latest Upstream Release" />
  </a>
  <a href="https://github.com/paviro/koshelf/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/paviro/koshelf" alt="License" />
  </a>
</p>

![Statistics dashboard](https://github.com/user-attachments/assets/94a094d2-298b-412c-80b3-b3b2e2cfc6de)

###### A reading companion powered by KOReader metadata — browse your library, highlights, annotations, and reading statistics from a web dashboard.

</div>

## Differences from upstream

The following additions and behavior changes are relative to upstream **2026.10.1** ([`5b74f61`](https://github.com/paviro/KoShelf/commit/5b74f61)). The core upstream features remain available.

| Area | What this fork adds | Availability |
|------|---------------------|--------------|
| **Reading dashboard** | A new home page with current and longest reading streaks, activity over the last seven reading days, and the time read on the current reading day. | Server |
| **Reading hours** | A weekday-by-hour heatmap of recorded reading time, using your configured timezone and reading-day boundary. Explore the last 30, 90, or 365 days, or all time. | Server |
| **Reading taste** | Reading-time breakdowns by author, genre, language, and series for the same selected period. Shared authors and genres split time evenly; missing metadata remains visible. | Server |
| **Quote of the day** | A daily selection from your own highlights, with the book’s cover, title, author, chapter, and a link back to the book. The selection is saved on the server and shared across browsers and restarts. | Server |
| **Highlight review** | A daily goal of five highlights, with **Show tomorrow**, **Remembered**, **Hide**, and restore actions. Review progress persists across library rescans. | Server |
| **Sync overview** | **Send to Kindle** for queued sidecar edits and **Pull from Kindle** for books and reading data, with live status, command output, and the last three runs. | Server |
| **Library-wide Notes** | Browse highlights, notes, and bookmarks together; filter by annotation type and one or more books; search text, comments, titles, authors, and chapters; jump to the source book. | Server and static export |
| **KOReader collections** | Import your existing shelves from `collection.lua`, preserving collection and book ordering, including matched metadata-only library entries. | Server and static export |
| **Automatic collections** | Built-in shelves for books to pick up again, finished books with highlights, and books with up to two estimated hours remaining. | Server and static export |
| **Library sorting** | Switch between last-opened and alphabetical ordering, with most recently opened books first by default. | Server and static export |
| **Time left to read** | An estimate on in-progress book details using page coverage and reading speed, with progress- and recorded-time-based fallbacks. | Server and static export |
| **Goodreads rating** | The community average on a book’s detail page, linked to that Goodreads book. The number of ratings shows when you hover the score. | Server |
| **Yearly reading goal** | A dashboard tile for how many books to finish in the current year. Progress counts books finished from 1 January through today. The number is stored in `koshelf.sqlite` and shared across browsers. | Server |
| **Live sidecar** | Status, progress, and highlights follow the sidecar beside the book. When that file is gone and the book remains, KoShelf clears the saved reading data and does not write a sidecar back. An invalid or conflicting sidecar keeps the last accepted data. Books that were never opened stay off the shelf unless `--include-unread` is set. | Server and static export |
| **Completion and streak handling** | Recognize KOReader's explicit **Complete** status when no completion was detected from page history. Streaks count positive reading time and exclude future-dated activity. | Server and static export |
| **Highlight appearance** | Render KOReader underline, strikeout, and invert styles in annotation cards. Book-cover highlight badges use a consistent blue across reading statuses. | Server and static export |
| **Typography and branding** | System sans-serif typography, a custom book-page K logo and matching app icons, and a narrower desktop sidebar with aligned content. | Server and static export |
| **Command-line conveniences** | `serve --open` launches the browser, on the sync tab when `--sync` is also set. `--sync-command` pulls from the device and `--send-command` uploads queued sidecar edits. `--rebuild` deletes the shelf cache and saved book copies, then builds again from the current files. Existing relative book-file symlinks are resolved before replacement. | CLI; sync and rebuild described below |

### Daily dashboard and review

Reading streaks use KOReader's reading statistics, while quotes and review use your imported highlights. A streak that ended yesterday stays active while you still have today to read. The configured timezone and reading-day start apply to streaks, daily quotes, and review.

The first dashboard visit each reading day saves that day's quote selection. KoShelf avoids yesterday's quote when another eligible highlight exists; a deleted highlight or one hidden from review is replaced. Only the highlight reference is stored, so the text continues to come from your library. The quote card shows that book’s cover, and a separate tile shows how long you have read on the current reading day. A yearly goal sits beside that tile. It asks how many books to finish in the dashboard's current year, then counts completions from 1 January through today. The goal is one number in `koshelf.sqlite`, shared by every browser using this server, and it carries into later years until edited.

In review, **Show tomorrow** schedules a highlight for the next reading day. **Remembered** starts with a seven-day interval and doubles it on subsequent reviews, up to 90 days. **Hide** removes it from review and quote selection without deleting the original annotation; hidden highlights can be restored.

Quote selections, the yearly reading goal, review history, and sync history live in `koshelf.sqlite` under `--data-path`, separately from the rebuildable `library.sqlite` cache. Keep that application database when moving or backing up the server. These features require a running KoShelf server and are not included in static exports.

### Collections

Pass `--collections-path /path/to/collection.lua` to import KOReader collections. If omitted, KoShelf looks for `collection.lua` beside the statistics database. Collection members are matched by filename, so duplicate filenames can be ambiguous; collections without matched library items are omitted.

Three automatic collections appear above the imported shelves:

- **Pick up again:** currently reading books last opened at least 30 days ago, oldest first.
- **Finished with highlights:** completed books containing highlights, rather than only bookmarks.
- **Finish in two hours:** currently reading books with a positive estimate of at most two hours left, shortest first. This shelf uses recorded reading time and progress; entries without a usable estimate are excluded.

These are built-in rules. Imported and automatic shelves use the same collapsible shelf, and which shelves are open is remembered. Collections also work in static exports, using the exported library data.

### Goodreads rating

A book’s detail page can show the community rating from Goodreads, separate from your own KOReader stars. Comics are not looked up, and there is no Goodreads API key: the official developer API was shut down, so KoShelf reads the public rating.

It tries the strongest identifier already on the book and stops at the first rated match: a stored Goodreads id, then the ISBN, then the ASIN, then the title together with the author, and only then the title alone. A stored id is read from the book page. The other queries use Goodreads’ public autocomplete. A title has to be the same book, or that title plus a subtitle. When the book has an author, a candidate by someone else is rejected, so a short title does not attach to a more popular book that merely shares a word. Study guides are skipped.

A match is cached for seven days and a real miss for twelve hours in `koshelf.sqlite`. If Goodreads answers with a bot check, nothing is stored and the next visit tries again. The rating count is on the tile’s hover text, and the tile links to the Goodreads book.

### Configurable sync

Sync uses your own shell commands; there is no hardcoded device or rsync path. `--sync-command` (`KOSHELF_SYNC_COMMAND`) enables **Pull from Kindle**. `--send-command` (`KOSHELF_SEND_COMMAND`) enables **Send to Kindle**, which uploads sidecar files edited in KoShelf and does not pull afterwards. While those edits are still queued in `koshelf.sqlite`, pull stays off so a Kindle-to-Mac copy cannot replace them. Adding `--sync` starts a tracked pull after the local library initializes in server mode, or runs the pull command before processing a static export. In server mode that start also opens on the sync overview, and `--open` launches the browser there. Without `--sync`, startup uses the existing local data and the dashboard remains the home page. Edits are queued only when the server is started with `--enable-writeback`. **BookOrbit progress** on the same page exchanges the reading position only for the books you choose, using the KOReader sync login in `bookorbit.toml` in the data folder. A newer BookOrbit position is written into the sidecar and queued for Send to Kindle.

`--rebuild` deletes `library.sqlite`, its WAL files, and the saved copies under `<data-path>/library`, then the same command builds the shelf from the files now in the library. `koshelf.sqlite` and the ebook folders stay. Put the flag before the subcommand or after `serve` / `export`, use it once, and leave it off ordinary starts. On `serve`, a startup sync still begins after that rebuild.

The server remains available during sync. The overview tracks transfers started through KoShelf and keeps the last three of those runs. External transfers are still picked up by the file watcher but do not appear in sync history. Commands execute on the server via `sh -c` and must return a nonzero exit code when a transfer fails. See [Personal reading tools](docs/configuration.md#personal-reading-tools-fork) for persistence, sync phases, and failure handling, and the [API reference](docs/API.md) for the additional endpoints.

## Core features from upstream

- 📚 **Library Overview (Books + Comics)**: Browse currently reading, completed, and unread books, comics, and other documents
- 🗂️ **Metadata Entries**: Browse KOReader reading data even without the original document, including PDF and DjVu sidecars; edit metadata, covers, and annotations when writeback is enabled
- 🗄️ **Library Archives**: Preserve reading data and covers after both the document and sidecar disappear; returning sources restore the entry automatically ([details](docs/configuration.md#library-preservation))
- 🎨 **Modern UI**: Clean design powered by Tailwind CSS with readable typography and responsive layout
- 📖 **In-App Reader (EPUB/FB2/MOBI/CBZ)**: Open supported files directly in KoShelf with keyboard navigation, progress scrubber controls, and inline highlight notes
- 📝 **Annotations, Highlights & Ratings**: KOReader highlights, notes, ratings, and review notes together on each item’s details page, including page-numbered PDF annotations
- ✏️ **Metadata Writeback**: Edit annotations, review notes, ratings, reading status, custom metadata, and covers in KoShelf, with revision checks to prevent overwriting external changes and support for recoverable KOReader backups (serve mode, opt-in)
- 📊 **Reading Statistics**: Track your reading habits with detailed statistics including reading time, pages read, customizable activity heatmaps, and weekly breakdowns
- 📅 **Reading Calendar**: Monthly calendar view showing your reading activity with items read on each day and monthly statistics
- 🎉 **Yearly Recap**: Celebrate your reading year with a timeline of completions, monthly summaries (finished items, hours read), and rich per-item details
- 📈 **Per-Item Statistics**: Detailed statistics for each item including session count, average session duration, reading speed, last read date, and a page-level reading activity heatmap
- 🔍 **Search & Filter**: Search through your library by title, author, or series, with filters for reading status
- ⬇️ **Original File Downloads**: Download documents that are present, including formats KoShelf cannot parse or render; static exports support downloads with `--include-files`
- 🔐 **Optional Authentication**: Use password authentication with session management, or delegate authentication to explicitly trusted reverse proxies such as Home Assistant ingress or an SSO gateway ([setup](docs/authentication.md))
- 🚀 **Static Site**: Generates a complete static website you can host anywhere
- 🖥️ **Server Mode**: Built-in web server with live file watching, configurable bind address, and sub-path hosting through a trusted reverse proxy
- 📱 **Responsive**: Optimized for desktop, tablet, and mobile with adaptive grid layouts

## Screenshots

These upstream screenshots illustrate the core views; they predate this fork's dashboard, branding, and layout changes.

![Library overview](https://github.com/user-attachments/assets/ad096bc9-c53a-40eb-9de9-06085e854a26)
![Book details](https://github.com/user-attachments/assets/44113be0-aa19-4018-b864-135ddb067a9d)
![Reading calendar](https://github.com/user-attachments/assets/a4ac51f1-927e-463d-b2d6-72c29fdc4323)
![Recap](https://github.com/user-attachments/assets/9558eea9-dee1-4b0a-adac-1bc0157f0181)

## Quick Start

### Install

To get the features above, build **this fork**. Install the [source-build prerequisites](docs/installation.md#prerequisites), then run:

```bash
git clone https://github.com/Niwilai/KoShelf.git
cd KoShelf
cargo build --release --locked
```

The executable is `target/release/koshelf` (`koshelf.exe` on Windows). Install it on your `PATH` to use the commands below, or invoke it by its full path. The build embeds the frontend in the executable.

The distribution options below are for **upstream KoShelf** and do not include this fork's additions:

**Home Assistant** — [One-click install](https://my.home-assistant.io/redirect/supervisor_addon/?addon=5d189d71_koshelf&repository_url=https%3A%2F%2Fgithub.com%2Fpaviro%2Fhome-assistant-addons)

[![Open your Home Assistant instance and show the dashboard of an add-on.](https://my.home-assistant.io/badges/supervisor_addon.svg)](https://my.home-assistant.io/redirect/supervisor_addon/?addon=5d189d71_koshelf&repository_url=https%3A%2F%2Fgithub.com%2Fpaviro%2Fhome-assistant-addons)

**Docker Compose** — Community-maintained image via [koshelf-docker](https://github.com/DevTigro/koshelf-docker). See the [Installation Guide](docs/installation.md) for a sample `docker-compose.yml`.

**Prebuilt binaries** — Download from the [releases page](https://github.com/paviro/koshelf/releases) (Linux GNU/musl, Windows MSVC, and macOS for x86_64 and ARM64).

For detailed installation instructions (building from source, first-time CLI guide, Windows Defender notes), see the [Installation Guide](docs/installation.md).

### Usage

```bash
# Start a web server (live file watching, requires --data-path)
koshelf serve -i ~/Library --data-path ~/koshelf-data

# Generate a static site
koshelf export ~/my-reading-site -i ~/Library

# Generate a static site with downloadable original files
koshelf export ~/my-reading-site -i ~/Library --include-files
```

For all subcommands, options, environment variables, and examples, see the [Configuration Guide](docs/configuration.md).

To enable the dashboard's reading activity, imported collections, and the sync button, point the fork at your local copies of the KOReader data and your own sync script:

```bash
koshelf serve --library-path ./library/books --data-path ./_data \
  --statistics-db ./library/statistics.sqlite3 \
  --collections-path ./library/collection.lua \
  --sync-command '/absolute/path/to/your-pull-script.sh' \
  --send-command '/absolute/path/to/your-send-script.sh' --open
```

Replace the example paths with your own. The library should include KOReader metadata containing your highlights; reading activity comes from `statistics.sqlite3`. Omit `--collections-path`, `--sync-command`, or `--send-command` if you do not use them, and omit `--open` on a headless server. Add `--sync` if you also want a pull on startup. Add `--enable-writeback` so status and note edits are queued for send. Add `--rebuild` only for a one-time shelf reset after the library files are already current:

```bash
koshelf --rebuild serve --library-path ./library/books --data-path ./_data \
  --statistics-db ./library/statistics.sqlite3 \
  --collections-path ./library/collection.lua \
  --sync-command '/absolute/path/to/your-sync-script.sh'
```

## Documentation

| Guide | Description |
|-------|-------------|
| [Installation](docs/installation.md) | Home Assistant, Docker, prebuilt binaries, building from source |
| [Configuration](docs/configuration.md) | Subcommands, CLI options, environment variables, config file, examples |
| [KoReader Setup](docs/koreader-setup.md) | Metadata storage options (sdr/hashdocsettings/docsettings), deployment setup, reading statistics from multiple devices |
| [Authentication](docs/authentication.md) | Password and trusted-proxy authentication, sub-path hosting, write protection |
| [Supported Data](docs/supported-data.md) | Supported formats and extracted metadata fields |
| [Stable Page Metadata](docs/stable-page-metadata.md) | KOReader stable page metadata & synthetic page scaling |
| [Static Export](docs/static-export.md) | Generated site directory structure |
| [API Reference](docs/API.md) | REST API endpoints, parameters, and response schemas |
| [Releasing](docs/RELEASING.md) | Release tags, artifacts, signing, notarization, checksums, and attestations |
| [Syncthing Setups](docs/syncthing_setups/README.md) | Community-contributed device sync guides |

## Development

Enable the repository's Git hooks after cloning:

```bash
git config core.hooksPath .githooks
```

Commit messages must use the `type(scope): description` format, for example
`feat(reader): add keyboard navigation`. Add `!` after the scope for a breaking
change, for example `feat(api)!: remove deprecated endpoint`.

## Credits

This fork is based on [KoShelf by paviro and contributors](https://github.com/paviro/KoShelf). The core library, reader, statistics, and export functionality come from upstream.

Design and feature inspiration comes from [KoInsight](https://github.com/GeorgeSG/KoInsight), an excellent alternative that focuses on reading statistics and can also act as a KOReader sync server.

The calendar view is powered by [EventCalendar](https://github.com/vkurko/calendar), a lightweight JavaScript event calendar library.

## Disclaimer

This was built for personal use and relies heavily on AI-generated code. While I've tested everything and use it daily, I take no responsibility for any issues you might encounter. Use at your own risk.
