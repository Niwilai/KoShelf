> **About this fork:** [Niwilai/KoShelf](https://github.com/Niwilai/KoShelf) builds on [paviro/KoShelf](https://github.com/paviro/KoShelf). This page describes only what the fork changes. Upstream features are in the [upstream README](https://github.com/paviro/KoShelf/blob/main/README.md#features).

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

###### Personal reading tools on top of paviro/KoShelf.

</div>

## Differences from upstream

The following additions and behavior changes are relative to upstream **2026.10.1** ([`5b74f61`](https://github.com/paviro/KoShelf/commit/5b74f61)).

| Area | What this fork adds | Availability |
|------|---------------------|--------------|
| **Reading dashboard** | A new home page with current and longest reading streaks. How long you have read today sits in the streak panel. The yearly goal sits beside a tile for how many books the years ahead can still hold, at the pace of books finished in the last year. The tile draws a grid with one mark for each of those books. Ages default to 40 and 80 and can be edited. A week of stacked covers shows the books read each day and is set against the seven days before it. Time to Read shows how far 15 minutes, half an hour, an hour, or two hours would take the books marked reading, then unread books. Related books shows nine titles in three columns, similar to books you finished and books you are at least halfway through, and each suggestion opens on Goodreads. The shelf keeps three pages of those suggestions, and the page numbers return to an earlier page. A round arrow on that shelf shows the next nine suggestions. Tiles sit two to a row from a medium screen. | Server |
| **Reading hours** | A weekday-by-hour heatmap of recorded reading time, using your configured timezone and reading-day boundary. Explore the last 30, 90, or 365 days, or all time. | Server |
| **Reading taste** | Reading-time breakdowns by author, genre, language, and series for the same selected period. Shared authors and genres split time evenly; missing metadata remains visible. | Server |
| **Genre connections** | The statistics page draws the library’s main genres around a circle. A ribbon joins two genres that appear on the same books. | Server and static export |
| **Where you stop** | The statistics page funnels started books through 25%, 50%, 75%, and finished, then lists the books on hold and the books marked did not finish in each progress band. | Server and static export |
| **Quote of the day** | A daily selection from your own highlights, with the book’s cover, title, author, chapter, and a link back to the book. The selection is saved on the server and shared across browsers and restarts. | Server |
| **Highlight review** | A daily goal of five highlights, with **Show tomorrow**, **Remembered**, **Hide**, and restore actions. Review progress persists across library rescans. | Server |
| **Sync overview** | **Send to Kindle** for queued sidecar edits and **Pull from Kindle** for books and reading data, with live status, command output, and the last three runs. | Server |
| **Library-wide Notes** | Browse highlights, notes, and bookmarks together; filter by annotation type and one or more books; search text, comments, titles, authors, and chapters; jump to the source book. | Server and static export |
| **KOReader collections** | Import your existing shelves from `collection.lua`, preserving collection and book ordering, including matched metadata-only library entries. | Server and static export |
| **Automatic collections** | Built-in shelves for books to pick up again, finished books with highlights, and books with up to two estimated hours remaining. | Server and static export |
| **Library sorting** | Switch between last-opened and alphabetical ordering, with most recently opened books first by default. On the server, books can also sort by Goodreads community rating, highest first, with unrated books last. That sort shows a star and the score on each cover; the other sorts do not. Comics stay on the two original orders. | Last opened and A–Z in server and static export; Goodreads sort on the server |
| **Shelf layout** | Books and collections show smaller covers. On a large screen the statistics sections stay within a maximum width. | Server and static export |
| **Time left to read** | An estimate on in-progress book details using page coverage and reading speed, with progress- and recorded-time-based fallbacks. | Server and static export |
| **Reading curve** | The book page keeps the page-activity bars and adds daily reading minutes, a line for the furthest page reached, and the page range of recent sittings. | Server and static export |
| **Goodreads rating** | The community average on a book’s detail page, linked to that Goodreads book. The number of ratings shows when you hover the score. | Server |
| **Yearly reading goal** | A dashboard tile for how many books to finish in the current year. Progress counts books finished from 1 January through today. The number is stored in `koshelf.sqlite` and shared across browsers. | Server |
| **Live sidecar** | Status, progress, and highlights follow the sidecar beside the book. KOReader status `abandoned` is shown as On Hold, and `dnf` is shown as Did not finish. When that file is gone and the book remains, KoShelf clears the saved reading data and does not write a sidecar back. An invalid or conflicting sidecar keeps the last accepted data. Books that were never opened stay off the shelf unless `--include-unread` is set. | Server and static export |
| **Reader position** | The book reader opens at the KOReader position in the sidecar and highlights that sentence in blue for the visit. An EPUB xpointer is used when it maps into the file; otherwise the saved progress is used. The mark is not saved. A link to a highlight or bookmark still opens that annotation. | Server and static export |
| **Completion and streak handling** | Recognize KOReader's explicit **Complete** status when no completion was detected from page history. Streaks count a day when a sitting lasted longer than 3 minutes, and exclude future-dated activity. | Server and static export |
| **Highlight appearance** | Render KOReader underline, strikeout, and invert styles in annotation cards. Each book card shows the annotation count and reading percentage under the cover, so the artwork stays uncovered. | Server and static export |
| **Highlight editing** | With writeback on, select text in the reader to create a highlight, with an optional note. Edit an existing highlight’s note in the reader, on the book page, and on Notes. Change the highlighted passage by selecting a new range in the reader. On the book page and in Notes, changing the passage and adding or editing the note are icon buttons; Cancel and Save stay labeled while a note is open. The save is refused unless the KOReader positions resolve back to that quote. | Server |
| **Typography and branding** | System sans-serif typography, a custom book-page K logo and matching app icons, and a narrower desktop sidebar with aligned content. | Server and static export |
| **Command-line conveniences** | `serve --open` launches the browser, on the sync tab when `--sync` is also set. `--sync-command` pulls from the device and `--send-command` uploads queued sidecar edits. `--rebuild` deletes the shelf cache and saved book copies, then builds again from the current files. Existing relative book-file symlinks are resolved before replacement. | CLI; sync and rebuild described below |

### Daily dashboard and review

Reading streaks use KOReader's reading statistics, while quotes and review use your imported highlights. A sitting counts in Your Week, the calendar, streaks, statistics, and the other reading displays only when it lasted longer than 3 minutes. A streak that ended yesterday stays active while you still have today to read. The configured timezone and reading-day start apply to streaks, daily quotes, and review.

The first dashboard visit each reading day saves that day's quote selection. KoShelf avoids yesterday's quote when another eligible highlight exists; a deleted highlight or one hidden from review is replaced. Only the highlight reference is stored, so the text continues to come from your library. The quote card shows that book’s cover, and the streak panel shows how long you have read on the current reading day. Your Week stacks the covers of the books read on each of the last seven days, with the most-read book on top, and compares that week’s reading time with the week before. Time to Read lists the books a chosen sitting would finish or move along, starting with books marked reading and then unread books, and estimates the time left from the bookmark and the time already spent. A yearly goal sits beside Books left for your life. The goal asks how many books to finish in the dashboard's current year, then counts completions from 1 January through today. The goal is one number in `koshelf.sqlite`, shared by every browser using this server, and it carries into later years until edited. Books left multiplies the books finished in the last 365 days by the years from the saved age to the saved end age, and draws one mark for each of those books. Those ages default to 40 and 80. Related books asks Audible for titles similar to finished books and to books at least halfway through, leaves out books already on the shelf, shows nine of them in three columns, and keeps that list for a week. Each suggestion opens on Goodreads. The shelf keeps three pages, and the page numbers return to an earlier page. A round arrow on the shelf shows the next nine suggestions. KoShelf fetches the cover images and serves them itself.

In review, **Show tomorrow** schedules a highlight for the next reading day. **Remembered** starts with a seven-day interval and doubles it on subsequent reviews, up to 90 days. **Hide** removes it from review and quote selection without deleting the original annotation; hidden highlights can be restored.

Quote selections, the yearly reading goal, related-book lookups, review history, and sync history live in `koshelf.sqlite` under `--data-path`, separately from the rebuildable `library.sqlite` cache. Keep that application database when moving or backing up the server. These features require a running KoShelf server and are not included in static exports.

### Collections

Pass `--collections-path /path/to/collection.lua` to import KOReader collections. If omitted, KoShelf looks for `collection.lua` beside the statistics database. Collection members are matched by filename, so duplicate filenames can be ambiguous; collections without matched library items are omitted.

Three automatic collections appear above the imported shelves:

- **Pick up again:** currently reading books last opened at least 30 days ago, oldest first.
- **Finished with highlights:** completed books containing highlights, rather than only bookmarks.
- **Finish in two hours:** currently reading books with a positive estimate of at most two hours left, shortest first. This shelf uses recorded reading time and progress; entries without a usable estimate are excluded.

These are built-in rules. Imported and automatic shelves use the same collapsible shelf, and which shelves are open is remembered. Collections also work in static exports, using the exported library data.

### Goodreads rating

A book’s detail page can show the community rating from Goodreads, separate from your own KOReader stars. On the books shelf, **Sort: Goodreads** orders each section by that rating, highest first, and leaves unrated books at the end. While that sort is selected, each cover shows a star and the score; the number of ratings stays on the hover text. Comics are not looked up and keep the other two sort orders. There is no Goodreads API key: the official developer API was shut down, so KoShelf reads the public rating.

It tries the strongest identifier already on the book and stops at the first rated match: a stored Goodreads id, then the ISBN, then the ASIN, then the title together with the author, and only then the title alone. A stored id is read from the book page. The other queries use Goodreads’ public autocomplete. A title matches when it is the same book, that title plus a subtitle, or a phrase of at least two words from the shelf title sitting inside the Goodreads title. A leading ellipsis is ignored. A single shared word is not enough. When the book has an author, a candidate by someone else is rejected. Study guides are skipped.

A match is cached for seven days and a real miss for twelve hours in `koshelf.sqlite`. If Goodreads answers with a bot check, nothing is stored and the next visit tries again. The rating count is on the tile’s hover text, and the tile links to the Goodreads book.

### Configurable sync

Sync uses your own shell commands; there is no hardcoded device or rsync path. `--sync-command` (`KOSHELF_SYNC_COMMAND`) enables **Pull from Kindle**. `--send-command` (`KOSHELF_SEND_COMMAND`) enables **Send to Kindle**, which uploads sidecar files edited in KoShelf and does not pull afterwards. While those edits are still queued in `koshelf.sqlite`, pull stays off so a Kindle-to-Mac copy cannot replace them. Adding `--sync` starts a tracked pull after the local library initializes in server mode, or runs the pull command before processing a static export. In server mode that start also opens on the sync overview, and `--open` launches the browser there. Without `--sync`, startup uses the existing local data and the dashboard remains the home page. Edits are queued only when the server is started with `--enable-writeback`. **BookOrbit progress** has its own tab on the sync page and exchanges the reading position only for the books you choose, using the KOReader sync login in `bookorbit.toml` in the data folder. A newer BookOrbit position is written into the sidecar and queued for Send to Kindle.

`--rebuild` deletes `library.sqlite`, its WAL files, and the saved copies under `<data-path>/library`, then the same command builds the shelf from the files now in the library. `koshelf.sqlite` and the ebook folders stay. Put the flag before the subcommand or after `serve` / `export`, use it once, and leave it off ordinary starts. On `serve`, a startup sync still begins after that rebuild.

The server remains available during sync. The overview tracks transfers started through KoShelf and keeps the last three of those runs. External transfers are still picked up by the file watcher but do not appear in sync history. Commands execute on the server via `sh -c` and must return a nonzero exit code when a transfer fails. See [Personal reading tools](docs/configuration.md#personal-reading-tools-fork) for persistence, sync phases, and failure handling, and the [API reference](docs/API.md) for the additional endpoints.

## Quick Start

### Install

To get the features above, build **this fork**. Install the [source-build prerequisites](docs/installation.md#prerequisites), then run:

```bash
git clone https://github.com/Niwilai/KoShelf.git
cd KoShelf
cargo build --release --locked
```

The executable is `target/release/koshelf` (`koshelf.exe` on Windows). Install it on your `PATH` to use the commands below, or invoke it by its full path. The build embeds the frontend in the executable.

Upstream Home Assistant, Docker, and prebuilt binaries do not include these changes. Their install steps and screenshots are in the [upstream README](https://github.com/paviro/KoShelf/blob/main/README.md#quick-start). Building from source is also covered in the [Installation Guide](docs/installation.md).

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

The calendar view is powered by [EventCalendar](https://github.com/vkurko/calendar), a lightweight JavaScript event calendar library. Charts are drawn with [ECharts](https://echarts.apache.org/).

## Disclaimer

This was built for personal use and relies heavily on AI-generated code. While I've tested everything and use it daily, I take no responsibility for any issues you might encounter. Use at your own risk.
