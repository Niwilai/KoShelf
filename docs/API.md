# KoShelf API Reference

All endpoints are served under `/api/` when running in web server mode.

Requests other than `GET`, `HEAD` and `OPTIONS` must include the header `X-KoShelf-Request: 1`; otherwise they are rejected with `403 Forbidden`. Browser requests whose `Sec-Fetch-Site` is not `same-origin` are rejected as well. See [Write Request Protection](authentication.md#write-request-protection).

## Response Envelope

Every successful response is wrapped in an `ApiResponse<T>` envelope:

```json
{
  "data": { ... },
  "meta": {
    "version": "0.1.0",
    "generated_at": "2026-03-14T12:00:00Z"
  }
}
```

For readability, endpoint examples below show the inner `data` payload unless stated otherwise.

Error responses use a separate shape:

```json
{
  "error": {
    "code": "invalid_query",
    "message": "Human-readable description"
  }
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `invalid_query` | 400 | Invalid or missing query parameter |
| `invalid_week_key` | 400 | Week key is not a valid Monday date |
| `invalid_month_key` | 400 | Month key is not in YYYY-MM format |
| `invalid_year` | 400 | Year is not a valid 4-digit number |
| `invalid_credentials` | 400 or 401 | Invalid login password or current password |
| `password_too_short` | 400 | New password does not meet minimum length |
| `unauthorized` | 401 | Missing, invalid, or expired session |
| `rate_limited` | 429 | Too many authentication attempts |
| `conflict` | 409 | Metadata file was modified externally; re-fetch and retry |
| `not_found` | 404 | Requested resource does not exist |
| `internal_server_error` | 500 | Server-side error |

---

## Common Parameters

Several parameters are shared across multiple endpoints:

### `scope`

Filters results by content type.

| Value | Description |
|-------|-------------|
| `all` | All content types (default) |
| `books` | Books only |
| `comics` | Comics only |

### `from` / `to`

Date range filter. Both must be provided together or both omitted. Format: `YYYY-MM-DD`. `to` must be >= `from`.

### `tz`

IANA timezone name (e.g. `America/New_York`, `Europe/Berlin`). Controls how date boundaries and period calculations are applied. Defaults to UTC if omitted.

---

## Endpoints

### `GET /api/site`

Returns site metadata and capabilities.

**Parameters:** None

**Response:**

```json
{
  "title": "KoShelf",
  "language": "en_US",
  "capabilities": {
    "has_books": true,
    "has_comics": false,
    "has_reading_data": true,
    "has_files": false,
    "auth_enabled": true,
    "has_writeback": false,
    "has_archive": true,
    "has_library_management": false
  },
  "auth": {
    "authenticated": true,
    "method": "password",
    "password_policy": { "min_chars": 8 }
  }
}
```

`auth` is present only when authentication is enabled. `method` is `"proxy"` when the request was authenticated by a trusted reverse proxy (see [Reverse-Proxy Authentication](authentication.md#reverse-proxy-authentication)) and `"password"` otherwise.

Capability flags:

| Field | Type | Description |
|-------|------|-------------|
| `has_books` | boolean | At least one book is available |
| `has_comics` | boolean | At least one comic is available |
| `has_reading_data` | boolean | Reading statistics data is available |
| `has_files` | boolean | Original item files are available at `/assets/files/{id}.{format}` |
| `auth_enabled` | boolean | Serve-mode authentication is enabled |
| `has_writeback` | boolean | Metadata writeback is enabled (`--enable-writeback`) |
| `has_archive` | boolean | Archive preservation is active (enabled and backed by persistent storage); controls availability filters |
| `has_library_management` | boolean | Archived items can be removed (`--enable-library-management`) |

---

### `GET /api/genre-links`

Returns the most common genres in the library and the books that carry two of those genres together. The statistics page draws this as a circle of genres with a ribbon for each shared pair.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `scope` | string | No | `all` | Content type filter: `all`, `books`, `comics` |

**Response:**

```json
{
  "genres": [{ "name": "Fiction", "books": 3 }],
  "links": [{ "source": "Fiction", "target": "Classics", "books": 2 }],
  "book_count": 36,
  "books_with_genres": 23,
  "books_without_genres": 13,
  "genre_total": 56
}
```

`genres` keeps the ten genres with the most books. `links` keeps the strongest shared pairs among those genres.

---

### `GET /api/items`

Returns all library items with optional filtering and sorting.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `scope` | string | No | `all` | Content type filter: `all`, `books`, `comics` |
| `sort` | string | No | `title` | Sort field (see below) |
| `order` | string | No | varies | `asc` or `desc` (default depends on sort field) |

**Sort fields and default order:**

| Sort Value | Default Order | Description |
|------------|---------------|-------------|
| `title` | `asc` | Alphabetical by title |
| `author` | `asc` | Alphabetical by first author |
| `status` | `asc` | By reading status |
| `progress` | `desc` | By progress percentage |
| `rating` | `desc` | By user rating |
| `annotations` | `desc` | By annotation count |
| `last_open_at` | `desc` | By last opened date |

**Response:**

```json
{
  "items": [
    {
      "id": "abc123",
      "title": "Example Book",
      "authors": ["Author Name"],
      "series": { "name": "Series Name", "index": "1" },
      "status": "reading",
      "progress_percentage": 45.2,
      "rating": 4,
      "annotation_count": 12,
      "cover_url": "/assets/covers/abc123.webp",
      "content_type": "book"
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique item identifier |
| `title` | string | Item title |
| `authors` | string[] | List of authors |
| `series` | object? | Series info with `name` (string) and optional `index` (string) |
| `status` | string | One of: `reading`, `complete`, `abandoned`, `dnf`, `unknown`. `abandoned` is On Hold. `dnf` is Did not finish. |
| `progress_percentage` | number? | Reading progress 0–100 |
| `rating` | number? | User rating (typically 0–5) |
| `annotation_count` | number | Number of annotations |
| `cover_url` | string | Path to cover image |
| `content_type` | string | `book` or `comic` |
| `availability` | string | `available` (document present), `metadata` (KOReader sidecar only), or `archived` (saved capture only) |

---

### `GET /api/items/{id}`

Returns detailed information for a single library item.

**Path Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `id` | string | Yes | Library item ID |

**Query Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `include` | string | No | (none) | Comma-separated list of extra data to include |

**Include tokens:**

| Token | Description |
|-------|-------------|
| `highlights` | Include highlight annotations |
| `bookmarks` | Include bookmark annotations |
| `statistics` | Include reading statistics |
| `completions` | Include completion history |
| `reader_presentation` | Include KOReader presentation settings (font, margins, etc.) |
| `chapters` | Include table of contents entries |
| `all` | Include everything (supersedes other tokens) |

Unknown tokens return a 400 error. Duplicates and extra whitespace are ignored.

**Response:**

The `item` object extends the list item with additional fields:

| Field | Type | Description |
|-------|------|-------------|
| `language` | string? | Content language |
| `publisher` | string? | Publisher name |
| `description` | string? | Book description (sanitized HTML) |
| `review_note` | string? | User's review / summary note |
| `format` | string | Source file format (e.g. `epub`, `cbz`) |
| `pages` | number? | Total page count |
| `last_xpointer` | string? | EPUB reading position from the current sidecar. Omitted when the sidecar has no string position, including page-based books |
| `search_base_path` | string | Base path for external search links |
| `subjects` | string[] | Genres / subjects |
| `identifiers` | object[] | External identifiers (see below) |
| `has_metadata` | boolean | Whether a KOReader sidecar file exists for this item |
| `archive_retention` | number \| `"forever"` ? | Retention applied if this item is removed (`0` = immediate). Server mode with a persistent data path only |

Each identifier:

| Field | Type | Description |
|-------|------|-------------|
| `scheme` | string | Identifier type (e.g. `isbn`, `asin`) |
| `value` | string | The identifier value |
| `display_scheme` | string | Human-readable scheme name |
| `url` | string? | Link to external catalog |

**Optional includes:**

`highlights` / `bookmarks` — arrays of annotations:

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Annotation identifier |
| `chapter` | string? | Chapter title |
| `datetime` | string? | Creation timestamp |
| `datetime_updated` | string? | Last modification timestamp |
| `pageno` | number? | Page number |
| `text` | string? | Highlighted text |
| `note` | string? | User note |
| `pos0` | string? | Start position (CFI or XPointer) |
| `pos1` | string? | End position (CFI or XPointer) |
| `color` | string? | Highlight color name |
| `drawer` | string? | Highlight style (e.g. `lighten`, `underscore`, `strikeout`, `invert`) |

`statistics`:

| Field | Type | Description |
|-------|------|-------------|
| `item_stats.notes` | number? | Note count |
| `item_stats.last_open_at` | string? | ISO 8601 timestamp |
| `item_stats.highlights` | number? | Highlight count |
| `item_stats.pages` | number? | Page count |
| `item_stats.read_pages` | number? | Distinct pages actually read (page coverage) |
| `item_stats.total_reading_time_sec` | number? | Total reading time in seconds |
| `session_stats.session_count` | number | Number of reading sessions |
| `session_stats.average_session_duration_sec` | number? | Average session length |
| `session_stats.longest_session_duration_sec` | number? | Longest session length |
| `session_stats.last_read_date` | string? | ISO 8601 date |
| `session_stats.reading_speed` | number? | Pages per hour |

`reader_presentation`:

| Field | Type | Description |
|-------|------|-------------|
| `font_face` | string? | Font name |
| `font_size_pt` | number? | Font size in points |
| `line_spacing_percentage` | number? | Line spacing percentage |
| `horizontal_margins` | number[]? | Left and right margins `[left, right]` |
| `top_margin` | number? | Top margin |
| `bottom_margin` | number? | Bottom margin |
| `embedded_fonts` | boolean? | Whether embedded fonts are used |
| `hyphenation` | boolean? | Whether hyphenation is enabled |
| `floating_punctuation` | boolean? | Whether floating punctuation is enabled |
| `word_spacing` | number[]? | Word spacing range `[min, max]` |

`completions`:

| Field | Type | Description |
|-------|------|-------------|
| `entries` | object[] | Completion records |
| `entries[].start_date` | string | ISO 8601 date |
| `entries[].end_date` | string | ISO 8601 date |
| `entries[].reading_time_sec` | number | Time spent reading |
| `entries[].session_count` | number | Number of sessions |
| `entries[].pages_read` | number | Pages read |
| `total_completions` | number | Total times completed |
| `last_completion_date` | string? | ISO 8601 date |

`chapters`:

| Field | Type | Description |
|-------|------|-------------|
| `title` | string | Chapter title |
| `position` | number | Fractional position within the book (0.0–1.0) |

**Status Codes:** 200, 400 (invalid include), 404 (item not found)

---

### Metadata revisions and write conflicts

Item details include `metadata_revision` (an opaque string, or null without a captured source) and `metadata_source` (`"primary"`, `"backup"`, or null). `has_metadata` indicates whether the accepted reading state has a valid source available for editing, including a recoverable backup. Cached reading data can remain visible while this is false.

Writeback endpoints require the `X-Metadata-Revision` header with the revision from the item details used to prepare the edit. Missing headers return 400. Stale revisions, source changes, and unavailable current sources return 409. Refetch the item and let the user review it before another edit; do not automatically retry the mutation. This also applies to annotation creation and deletion. Older clients must be updated to send the header.

When `metadata_source` is `"backup"`, a successful explicit edit writes the edited backup contents to the corresponding primary path. It never modifies the selected `.old` file. The revision includes the primary's observed state: a newly appearing or changed primary requires a new review. Clients must pin the revision when an edit or confirmation opens, preserve drafts across background refreshes, and prevent stale submissions. They must not substitute a newer revision onto an existing draft.

KoShelf resolves current configured sources under its metadata lock before editing and rechecks source selection and the captured file before writing. Its lock coordinates KoShelf operations; it cannot exclude concurrent writes by KOReader or external synchronization tools.

If an edit was written but KoShelf couldn't update its saved copy, these endpoints return `200 OK` with `{"backup_pending": true}` instead of `204`. Treat this as a successful edit with a warning; don't roll back or resend. KoShelf retries the backup automatically.

### `PATCH /api/items/{id}`

Update item metadata. Only available when writeback is enabled (`--enable-writeback`).

**Path Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `id` | string | Yes | Library item ID |

**Request Body:**

All fields use three-state patch semantics: omit the field to leave it unchanged, set it to a value to update, or set it to `null` to clear.

```json
{
  "review_note": "A thoughtful exploration of ...",
  "rating": 4,
  "status": "complete"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `review_note` | string? | User review / summary note. `null` clears it |
| `rating` | number? | Rating 0–5. `0` or `null` clears the rating |
| `status` | string? | One of: `reading`, `complete`, `abandoned`, `dnf` |

**Response:** 204 No Content

**Status Codes:** 204, 400 (invalid rating or status), 404 (item not found), 405 (writeback not enabled), 409 (metadata file modified externally — re-fetch and retry)

---

### `POST /api/items/{id}/annotations`

Create a highlight in a reflowable book. Only available when writeback is enabled (`--enable-writeback`). The new sidecar record uses KOReader xpointers, the default yellow color and lighten style unless those fields are sent, and the current local time.

**Path Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `id` | string | Yes | Library item ID |

**Request Body:**

```json
{
  "text": "Highlighted passage",
  "pos0": "/body/DocFragment[1]/body/p[1]/text().0",
  "pos1": "/body/DocFragment[1]/body/p[1]/text().18",
  "chapter": "One",
  "note": "Optional note"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `text` | string | Highlighted passage |
| `pos0` | string | Start xpointer of the highlighted passage |
| `pos1` | string | End xpointer of the highlighted passage |
| `chapter` | string? | Chapter label stored with the highlight |
| `note` | string? | Optional note. A non-empty note stores the highlight as a KOReader note |
| `color` | string? | One of: `red`, `orange`, `yellow`, `green`, `olive`, `cyan`, `blue`, `purple`, `gray`. Defaults to `yellow` |
| `drawer` | string? | One of: `lighten`, `underscore`, `strikeout`, `invert`. Defaults to `lighten` |

`pos0` and `pos1` must be KOReader xpointers in the same chapter. Paged documents are rejected and left unchanged.

**Response:** 204 No Content

**Status Codes:** 204, 400 (invalid color, drawer, passage, or paged document), 404 (item not found, or writeback not enabled — empty body), 409 (metadata file modified externally — re-fetch and retry)

---

### `PATCH /api/items/{id}/annotations/{annotation_id}`

Update an annotation's note, color, highlight style, or EPUB highlight passage. Only available when writeback is enabled (`--enable-writeback`).

**Path Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `id` | string | Yes | Library item ID |
| `annotation_id` | string | Yes | Annotation identifier |

**Request Body:**

The `note` field uses three-state patch semantics (omit / value / `null` to clear). `color` and `drawer` are plain optional fields (omit to leave unchanged). A passage change sends `text`, `pos0`, and `pos1` together. `pos0` and `pos1` are KOReader xpointers in the same chapter. `chapter` may be sent with that passage.

```json
{
  "note": "Updated note text",
  "color": "blue",
  "drawer": "lighten"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `note` | string? | Note text. `null` clears the note |
| `color` | string? | One of: `red`, `orange`, `yellow`, `green`, `olive`, `cyan`, `blue`, `purple`, `gray` |
| `drawer` | string? | One of: `lighten`, `underscore`, `strikeout`, `invert` |
| `text` | string? | Highlighted passage. Required together with `pos0` and `pos1` |
| `pos0` | string? | Start xpointer of the highlighted passage |
| `pos1` | string? | End xpointer of the highlighted passage |
| `chapter` | string? | Chapter label stored with a passage change |

**Response:** 204 No Content

**Status Codes:** 204, 400 (invalid color, drawer, or passage), 404 (annotation or item not found, or writeback not enabled — empty body), 409 (metadata file modified externally — re-fetch and retry)

---

### `DELETE /api/items/{id}/annotations/{annotation_id}`

Delete an annotation. Only available when writeback is enabled (`--enable-writeback`).

**Path Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `id` | string | Yes | Library item ID |
| `annotation_id` | string | Yes | Annotation identifier |

**Response:** 204 No Content

**Status Codes:** 204, 404 (annotation or item not found, or writeback not enabled — empty body), 409 (metadata file modified externally — re-fetch and retry)

---

### `DELETE /api/items/{id}`

Remove an archived item from the library. Only available when archive mode and library management are enabled (`--archive-enabled true --enable-library-management`). Original ebooks and sidecars are never modified; saved files are deleted according to the [retention setting](configuration.md#removal-retention).

**Path Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `id` | string | Yes | Library item ID |

**Response:** 204 No Content

**Status Codes:** 204, 404 (item not found), 405 (library management not enabled), 409 (item is not archived — its ebook is available — or has a conflicting identity)

---

### `GET /api/items/{id}/page-activity`

Returns page-level reading heatmap data for a single library item.

**Path Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `id` | string | Yes | Library item ID |

**Query Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `completion` | string | No | `all` | Filter by completion. `all` aggregates all readings; `0`, `1`, etc. filter by completion index |

**Response:**

| Field | Type | Description |
|-------|------|-------------|
| `total_pages` | number | Total page count of the book |
| `pages` | object[] | Per-page aggregated reading data |
| `pages[].page` | number | Page number |
| `pages[].total_duration` | number | Total reading time on this page (seconds) |
| `pages[].read_count` | number | Number of times this page was visited |
| `annotations` | object[] | Annotations with page numbers |
| `annotations[].page` | number | Page number |
| `annotations[].kind` | string | One of: `highlight`, `bookmark`, `note` |
| `days` | object[] | One entry per reading day with recorded time |
| `days[].day` | string | Reading day (`YYYY-MM-DD`) |
| `days[].reading_time_sec` | number | Seconds read that day |
| `days[].page` | number | Furthest page reached by the end of that day |
| `sittings` | object[] | Reading sessions split by a five-minute gap |
| `sittings[].day` | string | Reading day the sitting started |
| `sittings[].start_time` | number | Unix start time |
| `sittings[].duration_sec` | number | Seconds recorded in the sitting |
| `sittings[].start_page` | number | Lowest page in the sitting |
| `sittings[].end_page` | number | Highest page in the sitting |

**Status Codes:** 200, 400 (invalid completion param), 404 (item not found or no reading data)

---

Reading displays count a sitting only when it lasted longer than 3 minutes. A sitting is the page history for one book, split when the gap between page reads exceeds five minutes. Shorter sittings stay in `statistics.sqlite3` and are left out of Your Week, the calendar, streaks, statistics, and the book page.

### `GET /api/reading/summary`

Returns aggregate reading statistics for a time period.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `scope` | string | No | `all` | Content type filter |
| `from` | string | No | — | Start date (YYYY-MM-DD), requires `to` |
| `to` | string | No | — | End date (YYYY-MM-DD), requires `from` |
| `tz` | string | No | UTC | IANA timezone |

**Response:**

```json
{
  "range": {
    "from": "2025-01-01T00:00:00Z",
    "to": "2025-12-31T23:59:59Z",
    "tz": "UTC"
  },
  "overview": {
    "reading_time_sec": 360000,
    "pages_read": 5000,
    "sessions": 200,
    "completions": 15,
    "items_completed": 12,
    "longest_reading_time_in_day_sec": 7200,
    "most_pages_in_day": 120,
    "average_session_duration_sec": 1800,
    "longest_session_duration_sec": 5400
  },
  "streaks": {
    "current": { "days": 5, "start_date": "2025-12-27", "end_date": "2025-12-31" },
    "longest": { "days": 30, "start_date": "2025-03-01", "end_date": "2025-03-30" }
  },
  "heatmap_config": {
    "max_scale_sec": 7200
  }
}
```

---

### `GET /api/reading/metrics`

Returns time-series reading data points grouped by period.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `metric` | string | **Yes** | — | Comma-separated metric names (see below) |
| `group_by` | string | **Yes** | — | Grouping period (see below) |
| `scope` | string | No | `all` | Content type filter |
| `from` | string | No | — | Start date (YYYY-MM-DD), requires `to` |
| `to` | string | No | — | End date (YYYY-MM-DD), requires `from` |
| `tz` | string | No | UTC | IANA timezone |

**Available metrics:**

| Metric | Description |
|--------|-------------|
| `reading_time_sec` | Total reading time in seconds |
| `pages_read` | Total pages read |
| `sessions` | Number of reading sessions |
| `completions` | Number of books completed |
| `average_session_duration_sec` | Average session length |
| `longest_session_duration_sec` | Longest session length |

**Group-by values:**

| Value | Key Format | Description |
|-------|------------|-------------|
| `total` | `all-time` | Single aggregate point |
| `day` | `YYYY-MM-DD` | Daily breakdown |
| `week` | `YYYY-MM-DD` | Weekly (key = Monday date) |
| `month` | `YYYY-MM` | Monthly breakdown |
| `year` | `YYYY` | Yearly breakdown |

**Response:**

```json
{
  "metrics": ["reading_time_sec", "pages_read"],
  "group_by": "day",
  "scope": "all",
  "points": [
    { "key": "2025-12-01", "reading_time_sec": 3600, "pages_read": 50 },
    { "key": "2025-12-02", "reading_time_sec": 1800, "pages_read": 25 }
  ]
}
```

Metric values are flattened directly into each point object.

---

### `GET /api/reading/available-periods`

Returns available time periods that have reading data, useful for building period selectors.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `source` | string | **Yes** | — | Data source: `reading_data` or `completions` |
| `group_by` | string | **Yes** | — | Grouping: `week`, `month`, or `year` |
| `scope` | string | No | `all` | Content type filter |
| `from` | string | No | — | Start date (YYYY-MM-DD), requires `to` |
| `to` | string | No | — | End date (YYYY-MM-DD), requires `from` |
| `tz` | string | No | UTC | IANA timezone |

**Source/group_by constraints:**

- `source=completions` does **not** support `group_by=week`
- All other combinations are valid

**Response:**

```json
{
  "source": "reading_data",
  "group_by": "month",
  "periods": [
    {
      "key": "2025-12",
      "start_date": "2025-12-01T00:00:00Z",
      "end_date": "2025-12-31T23:59:59Z",
      "reading_time_sec": 36000,
      "pages_read": 500
    }
  ],
  "latest_key": "2025-12"
}
```

When `source=completions`, periods contain `completions` (number) instead of `reading_time_sec` / `pages_read`.

---

### `GET /api/reading/calendar`

Returns reading events and statistics for a calendar month.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `month` | string | **Yes** | — | Month in `YYYY-MM` format |
| `scope` | string | No | `all` | Content type filter |
| `tz` | string | No | UTC | IANA timezone |

**Response:**

```json
{
  "month": "2025-12",
  "events": [
    {
      "item_ref": "ref-1",
      "start": "2025-12-01T20:00:00Z",
      "end": "2025-12-01T21:00:00Z",
      "reading_time_sec": 3600,
      "pages_read": 45
    }
  ],
  "items": {
    "ref-1": {
      "title": "Example Book",
      "authors": ["Author Name"],
      "content_type": "book",
      "item_id": "abc123",
      "item_cover": "/assets/covers/abc123.webp"
    }
  },
  "stats_by_scope": {
    "all": { "items_read": 3, "pages_read": 500, "reading_time_sec": 36000, "active_days_percentage": 65.0 },
    "books": { "items_read": 2, "pages_read": 400, "reading_time_sec": 30000, "active_days_percentage": 55.0 },
    "comics": { "items_read": 1, "pages_read": 100, "reading_time_sec": 6000, "active_days_percentage": 20.0 }
  }
}
```

The `items` map is keyed by `item_ref` values used in the `events` array. `item_id` and `item_cover` are present only if the item exists in the library catalog.

---

### `GET /api/reading/completions`

Returns books completed in a time period with detailed per-item statistics.

**Parameters:**

| Name | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `scope` | string | No | `all` | Content type filter |
| `year` | string | No | latest | 4-digit year (mutually exclusive with `from`/`to`) |
| `from` | string | No | — | Start date (YYYY-MM-DD), mutually exclusive with `year` |
| `to` | string | No | — | End date (YYYY-MM-DD), mutually exclusive with `year` |
| `group_by` | string | No | `month` | Grouping: `month` or `none` |
| `include` | string | No | (none) | Comma-separated: `summary`, `share_assets` |
| `tz` | string | No | UTC | IANA timezone |

If neither `year` nor `from`/`to` is provided, defaults to the latest year with completions.

**Response (group_by=month):**

```json
{
  "groups": [
    {
      "key": "2025-03",
      "items_finished": 2,
      "reading_time_sec": 72000,
      "items": [ ... ]
    }
  ]
}
```

**Response (group_by=none):**

```json
{
  "items": [ ... ]
}
```

Each completion item:

| Field | Type | Description |
|-------|------|-------------|
| `title` | string | Item title |
| `authors` | string[] | Authors |
| `start_date` | string | ISO 8601 date |
| `end_date` | string | ISO 8601 date |
| `reading_time_sec` | number | Total reading time |
| `session_count` | number | Number of sessions |
| `pages_read` | number | Pages read |
| `calendar_length_days` | number? | Days between start and end |
| `average_speed` | number? | Pages per hour |
| `average_session_duration_sec` | number? | Average session length |
| `rating` | number? | User rating |
| `review_note` | string? | User review |
| `series` | string? | Series name |
| `item_id` | string? | Library item ID (if in catalog) |
| `item_cover` | string? | Cover URL (if in catalog) |
| `content_type` | string? | `book` or `comic` |

**Optional include: `summary`**

| Field | Type | Description |
|-------|------|-------------|
| `total_items` | number | Items completed |
| `total_reading_time_sec` | number | Total reading time |
| `longest_session_duration_sec` | number | Longest single session |
| `average_session_duration_sec` | number | Average session length |
| `active_days` | number | Days with reading activity |
| `active_days_percentage` | number | Percentage of days active (0–100) |
| `longest_streak_days` | number | Longest consecutive reading streak |
| `best_month` | string? | Month with most completions (YYYY-MM) |

**Optional include: `share_assets`**

| Field | Type | Description |
|-------|------|-------------|
| `story_url` | string | URL to story-format share image |
| `square_url` | string | URL to square-format share image |
| `banner_url` | string | URL to banner-format share image |

---

### `POST /api/auth/login`

Auth endpoints are available only when authentication is enabled in serve mode (`--enable-auth`).

Authenticate and receive a session cookie. Not protected by auth middleware.

**Request Body:**

```json
{
  "password": "string"
}
```

**Response:**

```json
{
  "ok": true
}
```

Sets a `koshelf_session` cookie (HttpOnly, SameSite=Strict, 30-day TTL). The `Secure` flag is set when served over HTTPS.

**Status Codes:** 200, 401 (wrong password), 404 (auth not configured), 429 (rate limited — includes `Retry-After` header)

---

### `POST /api/auth/logout`

End the current session and clear the session cookie. Requires authentication.

**Request Body:** None

**Response:**

```json
{
  "ok": true
}
```

**Status Codes:** 200, 401 (not authenticated), 404 (auth not configured)

---

### `PUT /api/auth/password`

Change the authentication password. Requires authentication. Rate limited.

**Request Body:**

```json
{
  "current_password": "string",
  "new_password": "string"
}
```

`new_password` must be 8–1024 characters.

**Response:**

```json
{
  "ok": true
}
```

Revokes all other sessions on success — only the current session is preserved.

**Status Codes:** 200, 400 (wrong current password or invalid new password), 401, 429 (rate limited — includes `Retry-After` header)

---

### `GET /api/auth/sessions`

List all active (non-expired) sessions. Requires authentication.

**Response:**

```json
[
  {
    "id": "uuid-v7",
    "user_agent": "Mozilla/5.0 ...",
    "browser": "Firefox 128",
    "os": "Linux",
    "last_seen_ip": "192.168.1.1",
    "created_at": "2026-03-01T10:00:00Z",
    "last_seen_at": "2026-03-18T14:30:00Z",
    "is_current": true
  }
]
```

Ordered by `last_seen_at` descending. `browser` and `os` are parsed from the user agent string.

**Status Codes:** 200, 401, 404 (auth not configured)

---

### `DELETE /api/auth/sessions/{session_id}`

Revoke a specific session. Cannot revoke the current session (use logout instead). Requires authentication.

**Response:**

```json
{
  "ok": true
}
```

**Status Codes:** 200, 400 (cannot revoke current session), 401, 404 (session not found or auth not configured)

---

### `GET /api/events/stream`

Server-Sent Events (SSE) stream for real-time data change notifications.

**Parameters:** None

**Behavior:**
- Content-Type: `text/event-stream`
- Event type: `data_changed`
- Keep-alive sent every 15 seconds
- Clients should reconnect on disconnect and reload relevant data when a `data_changed` event is received

## Custom metadata and covers

Custom edits require `--enable-writeback`. They also work for imported ebooks that
have never been opened in KOReader. Archived entries remain read-only.

Item detail responses include `custom_edit` with `base`, `overrides`,
`has_custom_cover`, `issues`, and separate `metadata` and `cover` capabilities.
Each capability has `available`, `reasons`, and `revision`. Base values and
overrides use KOReader's field names, plus `identifiers`. A description override is plain
text, including literal markup and line breaks; ebook descriptions keep
sanitized rich-text rendering. `has_custom_cover` is true while a custom cover
file exists, i.e. when resetting the cover has an effect.

Each mutation requires `X-Edit-Revision` with the matching capability's
`revision` (`none` when the file doesn't exist yet). Missing revisions return
400; stale revisions or blocked operations return 409. Metadata and cover have
independent revisions, so saving one doesn't invalidate the other. Existing
reading and annotation routes continue to use `X-Metadata-Revision`.

KoShelf finds custom files like KOReader: it checks the `.sdr` locations in the
order of `document_metadata_folder` (default `doc`) and uses the first file
found. `custom_metadata.lua` is shared by ebooks with the same name in the same
folder (e.g. `Book.epub` and `Book.pdf`), as in KOReader.

### PATCH `/api/items/{id}/metadata`

Accepts a JSON object with any of `title`, `authors`, `series`, `series_index`,
`language`, `keywords`, `description`, and `identifiers`. Each value is a string
or null. Omitted fields remain unchanged; null, whitespace-only, and values
equal to the ebook's reset an override. Authors, keywords, and identifiers
contain one value per line. An identifier is `scheme:value`, such as
`isbn:9781234567890`. A line without a colon stays in the edited text and is
left off the book page.
`series_index` is a string holding a number (e.g. `"2"` or `"2.5"`); it is
stored as a Lua number like KOReader does, and other values return 400. Invalid
JSON types and unknown fields return 400. Existing Lua fields and original
`doc_props` are preserved; newly created files contain the ebook's original
metadata, omitting missing values as KOReader does.
Removing the last override deletes the file.

### PUT `/api/items/{id}/cover`

Accepts a raw JPEG, PNG, GIF, or WebP image body (20 MiB maximum); the format
is detected from the bytes. KOReader receives the original bytes when they fit
within 1600 × 2560 pixels (after EXIF orientation); larger images are
downscaled into that box and written as JPEG, or PNG when they have
transparency. Any other `cover.*` in the folder is removed. Browsers receive
WebP.

### DELETE `/api/items/{id}/cover`

Removes the custom cover files and restores the ebook's cover, or the
placeholder when it has none.

Successful mutations return 204. If the files were written but refreshing the
library record failed, the response is 200 with `backup_pending: true`;
ingestion retries the refresh.

Unreadable or malformed custom files keep the last accepted overrides, are
reported in `issues`, and block edits until fixed. A custom cover that can't be
decoded falls back to the ebook's cover. Cover URLs include `?v=<digest>` of the
custom cover in use.

With writeback disabled, the custom `/metadata` and `/cover` routes are not
registered (404); PATCH on the existing `/api/items/{id}` GET route returns 405.
Annotation mutation-only routes are also unregistered (404).

KOReader's CoverBrowser may continue displaying cached metadata in mosaic/list
views after external edits. Use **Refresh cached book information** for the book.
Book information, reader, and history views read the updated custom files.

### Document availability

List and detail responses include `availability`. A `metadata` entry retains
reading data, custom metadata, and covers from a KOReader sidecar even when the
document is absent. Metadata, cover, and annotation editing remain available
when writeback is enabled and the source is writable. Document download and
reader actions are disabled; archive deletion is not allowed while a sidecar
remains. A returning document enriches the same identity.

Unparsed formats such as PDF, DjVu, XPS, and comic archives can be tracked and
downloaded when present. The in-app reader still supports only EPUB, FB2, MOBI,
and CBZ. Paged annotations expose text, note, page number, and styling;
PDF geometry is preserved during edits but is not exposed or rendered.
An incomplete scan or unreachable root preserves the last known availability.

Storage remains bundle version 1 with an additive `document_state` field
(`present`, `missing`, `never`). Older bundles default to `present`. Older
KoShelf binaries do not understand Metadata entries and may archive them;
use a current binary when rebuilding a cache containing these entries.

## Personal tools (serve mode only)

These endpoints return their JSON object directly and have no static-export
counterpart. They use the server's normal authentication and write protection;
POST and PUT requests require `X-KoShelf-Request: 1`.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/review` | Today's queue, `reviewed_today`, `daily_goal`, `hidden_count`, `total_due` |
| `GET /api/review?hidden=true` | Hidden highlights, with the same counters |
| `POST /api/review/{annotation_id}` | JSON `{"action":"again"}`, `remembered`, `hide`, or `restore`; returns 204 |
| `GET /api/sync` | `configured`, `send_configured`, `bookorbit_configured`, `bookorbit_books` (`id`, `title`, `authors`), `pending_sends`, live phase/output, last successful sync, local statistics modification time, and recent history. History rows include `direction` (`pull`, `send`, or `bookorbit`) |
| `POST /api/sync` | Starts the pull command; returns 202, or 409 if unconfigured, already running, or unsent sidecar edits are queued |
| `POST /api/sync/send` | Starts the send command for queued sidecar edits and does not refresh the library; returns 202, or 409 if unconfigured or already running |
| `POST /api/sync/bookorbit` | JSON `{ "item_ids": ["…"] }`. Exchanges reading positions for those books only (no highlights). Returns 202, 400 if `item_ids` is empty or none of them have a position, or 409 if BookOrbit is not configured or a sync is already running. A BookOrbit run may queue sidecar writes; it does not wait for the send queue to be empty |
| `GET /api/reading-goal` | `{ "target": 12 }` or `{ "target": null }` when no goal is set |
| `PUT /api/reading-goal` | JSON `{ "target": 12 }`, an integer from 1 to 999. Returns the saved goal. Other values return 400 |
| `GET /api/related-books` | `{ "books": [ ... ], "page": 1, "pages": 3 }` of titles similar to finished books and books at least halfway. Each book has `title`, `authors`, `cover_url`, `url`, `asin`, and `reasons` (`id`, `title`, `kind` of `finished` or `progress`). `url` is the Goodreads book page, or a Goodreads search when no match is found. `asin` is the Audible id used for the cover. `cover_url` is `/assets/related-covers/{asin}` when Audible has a cover. Owned titles are omitted. The ranked list is cached in `koshelf.sqlite` for seven days. `GET /api/related-books?page=2` returns that page, including a return to page 1 |
| `POST /api/related-books` | Returns the next nine related books from the ranked list, and the same shape as `GET /api/related-books` |
| `GET /assets/related-covers/{asin}` | The related-book cover image. KoShelf fetches it from Audible and caches the bytes in `koshelf.sqlite` |

The reading goal is a single row in `koshelf.sqlite`. It is not tied to a year, so the same number is used until it is replaced. Replacing `library.sqlite` does not remove it.

Review mutations take the current library annotation ID, then resolve a durable
identity from the book, location and creation time so library re-ingestion does
not reset the schedule. Repeated review submissions on the same logical day are
idempotent. Restore never consumes another review. The sync endpoints never
accept a command from the HTTP request. Sidecar edits made with writeback are
queued in `sidecar_sends` (`relative_path`, `base_md5`, `edited_md5`). Pull
returns 409 while that queue is not empty.

Library list and collection items additionally expose `highlight_count` and
nullable `estimated_remaining_seconds` for automatic collections.

`GET /api/dashboard` (serve mode) returns the logical `day`, `has_reading_data`,
`streaks` (current/longest), seven `week` entries, `previous_week_reading_time_sec`,
and a nullable `quote` using the all-annotations item shape. Each week entry has
`day`, `reading_time_sec`, and `books`: the library books read that day, most read
first, at most three, each with `id`, `title`, `cover_url`, and `content_type`.
`previous_week_reading_time_sec` is the reading time in the seven days before that
week. `time_to_read` lists books a sitting can move: books marked reading,
most recently opened first, then unread books, each with `id`, `title`,
`cover_url`, `content_type`, `progress` from 0 to 100, and `seconds_left`. The
remaining time for a started book follows the bookmark and the time already spent, the same way BookOrbit estimates it. The
first request of a day persists the selected highlight reference in the
application DB.

`GET /api/related-books` (serve mode) looks up similar titles from Audible. Seeds
are finished books, most recently opened first, then unfinished books whose
progress is at least 50%, including books on hold and books marked did not finish. At most 12 seeds are used,
with one work, at most two books by the same author, and one book from a series.
A seed is matched by title and author, then that product's similar list is
ranked. A title already on the shelf is left out. At most 27 suggestions are
kept, as three pages of nine for the dashboard's three-by-three shelf. Each
response returns one page, with `page` and `pages`. `GET /api/related-books?page=1`
returns the first page again. Each suggestion names the seed
book and whether that seed was finished or still in progress. The suggestion
itself is then matched on Goodreads by title and author, and `url` opens that
Goodreads book. If Goodreads has no match, `url` is a Goodreads search for the
title and author. The Audible id is kept only for the cover. Covers are served
from KoShelf at `/assets/related-covers/{asin}`, because the page only loads
images from this server. `POST /api/related-books`
returns the next nine suggestions, and starts that list again after the last page.

`GET /api/reading-insights?range=90` (serve mode) returns reading-time distributions.
`range` accepts `30`, `90` (default), `365`, or `all`; other values return HTTP 400.
Like the other companion endpoints, the response is a direct JSON object:

- `from_day` (null for all time), `to_day`: inclusive logical reading dates.
- `timezone`, `day_start`: timezone label and logical day start (`HH:MM`).
- `total_reading_time_sec`, `books_read`: recorded seconds and distinct statistics
  book IDs with positive time in the selected period.
- `hours`: seven arrays, Monday first, each with 24 integer second totals for
  actual local clock hours. Time spanning boundaries is split; future time is excluded.
- `authors`, `genres`, `languages`, `series`: arrays sorted by descending time,
  each containing `{ "label": "…", "reading_time_sec": 123.5 }`. A null label
  denotes missing metadata. Time is split equally across distinct, nonempty authors
  or genre tags. All categories are returned; each dimension sums to the total.

These are derived from the current library and imported reading statistics; no
additional database migration or persistent history is required.
