# ===========================================
#      English (en) — Base Language File
# ===========================================
# This is the base translation file for English, using US English vocabulary.
# Regional variants (e.g., en_GB.ftl) should only override keys that differ.
#
# LOCALE HIERARCHY:
#   1. Regional variant (e.g., en_GB.ftl) — sparse, only differences
#   2. Base language (this file) — complete translations
#   3. English fallback (en.ftl) — ultimate fallback for all languages
#
# NEW KEYS: Always add new translation keys to en.ftl first, then other bases.

# Machine-readable metadata (used by --list-languages)
-lang-code = en
-lang-name = English (United States)
-lang-dialect = en_US

# -----------------------------------
#           Navigation & Shared
# -----------------------------------
books = Books
comics = Comics
statistics = Statistics
calendar = Calendar
recap = Recap
collections = Collections
collections-empty = No collections yet
settings = Settings
github = GitHub
reading-companion = Reading Companion
# Used in footer/sidebar for update time
last-updated = Last updated
view-details = View Details

# -----------------------------------
#             Settings
# -----------------------------------
appearance-setting = Appearance
theme-setting = Theme
    .description = Choose how KoShelf looks. Automatic follows your system preference.
    .option-auto = Automatic
    .option-light = Light
    .option-dark = Dark
prefetch-setting = Link prefetch
    .description = Preload pages when you hover, focus, or tap links to make navigation feel faster.
    .option-enabled = Enabled
    .option-disabled = Disabled
    .connection-note = Note: Prefetch is still skipped automatically when your connection is constrained (for example Data Saver or slower mobile networks).
language-setting = Language
    .hint = Sets the language used for all translations in the interface.
region-setting = Region
    .hint = Affects how dates and numbers are formatted.
    .preview-date = Preview Date
    .preview-number = Preview Number
    .majority-group = Majority-speaking regions
    .all-group = All Supported Regions

# -----------------------------------
#         Authentication
# -----------------------------------
login = Log In
    .title = Sign in to { $site }
    .password = Password
    .submit = Sign In
    .error = Invalid password
    .rate-limited = Too many attempts. Please try again shortly.
change-password = Change Password
    .setting = Password
    .current = Current Password
    .new = New Password
    .confirm = Confirm Password
    .changed = Password changed successfully
    .too-short = Password must be at least { $min } characters
    .mismatch = Passwords do not match
    .incorrect = Incorrect current password
    .current-placeholder = Enter current password
    .new-placeholder = Min. 8 characters
    .new-hint = Must be at least 8 characters
    .confirm-placeholder = Re-enter new password
session-management =
    .setting = Sessions
    .current = Current Session
    .this-device = This device
    .last-active = Last active
    .revoke = Revoke
    .revoke-confirm = Revoke this session?
    .revoked = Session revoked
    .device-info = { $browser } on { $os }
    .logout = Log Out

# -----------------------------------
#        Book List & Library
# -----------------------------------
search-placeholder = Search book, author, series...
filter =
    .aria-label = Filter books
    .all = All
    .all-aria = { filter.aria-label } - Current: { filter.all }
    .reading = { status.reading }
    .reading-aria = { filter.aria-label } - Current: { filter.reading }
    .completed = { status.completed }
    .completed-aria = { filter.aria-label } - Current: { filter.completed }
    .unread = { status.unread }
    .unread-aria = { filter.aria-label } - Current: { filter.unread }
    .on-hold = { status.on-hold }
    .on-hold-aria = { filter.aria-label } - Current: { filter.on-hold }
    .did-not-finish = { status.did-not-finish }
    .did-not-finish-aria = { filter.aria-label } - Current: { filter.did-not-finish }
no-books-found = No Books Found
no-books-match = No books match your current search or filter criteria.
try-adjusting = Try adjusting your search or filter criteria
status =
    .reading = Currently Reading
    .reading-short = Reading
    .on-hold = On Hold
    .did-not-finish = Did not finish
    .completed = Completed
    .completed-short = Complete
    .unread = Unread
book-label = { $count ->
    [one] Book
   *[other] Books
}
comic-label = { $count ->
    [one] Comic
   *[other] Comics
}
books-finished = { $count ->
    [one] { book-label } Finished
   *[other] { book-label } Finished
}
comics-finished = { $count ->
    [one] { comic-label } Finished
   *[other] { comic-label } Finished
}
unknown-book = Unknown Book
unknown-author = Unknown Author
by = by
book-overview = Book Overview
comic-overview = Comic Overview

# -----------------------------------
#            Book Details
# -----------------------------------
description = Description
publisher = Publisher
series = Series
genres = Genres
language = Language
goodreads-rating = Goodreads
goodreads-ratings-count = { $count ->
    [one] { $count } rating
   *[other] { $count } ratings
}
book-identifiers = Book Identifiers
my-review = My Review
my-note = My Note
highlights = Highlights
highlights-label = { $count ->
    [one] Highlight
   *[other] Highlights
}
notes-label = { $count ->
    [one] Note
   *[other] Notes
}
bookmarks = Bookmarks
page-bookmark = Page Bookmark
highlights-quotes = Highlights & Quotes
additional-information = Additional Information
reading-progress = Reading Progress
library-card-annotations = { $count ->
    [one] { $count } annotation
   *[other] { $count } annotations
}
library-card-progress = { $percent }%
page-number = Page { $count }
last-read = Last Read
pages = { $count ->
    [one] { $count } page
   *[other] { $count } pages
}
pages-label = { $count ->
    [one] Page
   *[other] Pages
}

# -----------------------------------
#       Statistics & Progress
# -----------------------------------
reading-statistics = Reading Statistics
overall-statistics = Overall Statistics
weekly-statistics = Weekly Statistics
genre-links = Genres
genre-links-description = A ribbon joins two genres found on the same books. Hover a genre to see its partners.
genre-links-chart = Genre connections
genre-links-empty = No genres in this library yet. Genres come from book metadata.
genre-links-loading = Loading genres
genre-links-error = Couldn't load genres.
genre-links-books = { $count ->
    [one] { $count } book
   *[other] { $count } books
}
genre-links-pair = { $count ->
    [one] { $count } book carries both
   *[other] { $count } books carry both
}
where-you-stop = Where you stop
where-you-stop-description = How far started books have come, and where the books you set down were left.
where-you-stop-chart = Reading progress funnel
where-you-stop-started = Started
where-you-stop-quarter = Reached 25%
where-you-stop-half = Reached 50%
where-you-stop-three-quarters = Reached 75%
where-you-stop-finished = Finished
where-you-stop-stopped = Books set down
where-you-stop-before-quarter = Before 25%
where-you-stop-quarter-half = 25% to 50%
where-you-stop-half-three-quarters = 50% to 75%
where-you-stop-after-three-quarters = After 75%
where-you-stop-empty = No started books in this library yet.
where-you-stop-loading = Loading reading progress
where-you-stop-error = Couldn't load reading progress.
where-you-stop-none-stopped = No books are set down.
where-you-stop-progress = { $percent }%
yearly-statistics = Yearly Statistics
total-read-time = Total Read Time
total-pages-read = Total Pages Read
pages-per-hour = Pages/Hour
# Abbreviation for Pages Per Hour
pph-abbreviation = pph
# Estimated time remaining to finish an in-progress book
estimated-time-left = Est. Time Left
reading-sessions-label = { $count ->
    [one] Reading Session
   *[other] Reading Sessions
}
session =
    .longest = Longest Session
    .average = Average Session
# Suffix for average session duration (e.g. '/avg session')
avg-session-suffix = /avg session
streak =
    .current = Current Streak
    .longest = Longest Streak
reading-streak = Reading Streak
average-time-day = Average Time/Day
average-pages-day = Average Pages/Day
most-pages-in-day = Most Pages in a Day
longest-daily-reading = Longest Daily Reading
reading-completions = Reading Completions
completed-books = Completed Books
statistics-from-koreader = Statistics from KoReader reading sessions.
reading-time = Reading Time
pages-read = Pages Read
units-days = { $count ->
    [one] { $count } day
   *[other] { $count } days
}
units-sessions = { $count ->
    [one] { $count } session
   *[other] { $count } sessions
}

# -----------------------------------
#               Recap
# -----------------------------------
my-reading-recap = My KoShelf Reading Recap
share = Share
    .recap-label = Share Recap Image
download = Download
    .recap-label = Download Recap Image
recap-story = Story
    .details = 1260 x 2240 — Vertical 9:16
recap-square = Square
    .details = 1500 x 1500 — Square 1:1
recap-banner = Banner
    .details = 2400 x 1260 — Horizontal 2:1
best-month = Best Month
active-days = { $count ->
    [one] Active Day
   *[other] Active Days
}
active-days-tooltip = { $count ->
    [one] active day
   *[other] active days
}
toggle =
    .hide = Hide
    .show = Show
less = Less
more = More
period = Period
sessions = Sessions
yearly-summary = Yearly Summary { $count }
recap-empty =
    .nothing-here = Nothing here yet
    .try-switching = Try switching scope or year above.
    .finish-reading = Finish reading in KoReader to see your recap.
    .info-question = Why isn't my recap showing up?
    .info-answer = KoShelf uses reading statistics to detect book and comic completions, which allows tracking re-reads. Simply marking a book as "finished" without reading data will not make it appear here.
stats-empty =
    .nothing-here = Nothing here yet
    .start-reading = Start reading with KoReader to see your statistics here.
    .info-question = How does reading tracking work?
    .info-answer = KoReader automatically tracks your reading sessions, including time spent and pages read. Sync your statistics database to KoShelf to see your activity visualized here.
error-state =
    .title = Something went wrong
    .description =
        The data could not be loaded.
        Please try again.
    .not-found-title = Not found
    .not-found-description = The page you're looking for doesn't exist or may have been removed.
    .connection-title = Connection failed
    .connection-description =
        Could not reach the server.
        Check your connection and try again.
    .file-unavailable-title = Book file unavailable
    .file-unavailable-description = The book details were found, but the book file is missing.
    .retry = Try again
    .go-to-list = Go to {$collection}
    .crash-title = Something went wrong
    .crash-description = An unexpected error occurred while rendering this page.
    .crash-report = Report issue

# Navigation and sorting
library-sort =
    .last-opened = Sort: Last Opened
    .alphabetical = Sort: A–Z
    .goodreads = Sort: Goodreads
sort-order =
    .aria-label-toggle = Toggle sort order
    .newest-first = { sort-order.aria-label-toggle } - Current: Newest First
    .oldest-first = { sort-order.aria-label-toggle } - Current: Oldest First
    .page-ascending = { sort-order.aria-label-toggle } - Current: Page Number Ascending
    .page-descending = { sort-order.aria-label-toggle } - Current: Page Number Descending
previous-month =
    .aria-label = Previous month
next-month =
    .aria-label = Next month
search =
    .aria-label = Search
close-search =
    .aria-label = Close search
go-back =
    .aria-label = Go back

# -----------------------------------
#              Reader
# -----------------------------------
reader =
    .title = Reader
    .loading = Loading book...
    .previous-page = Previous page
    .next-page = Next page
    .contents = Contents
open-at-annotation = Open at annotation
open-in-reader = Open
    .aria-label = Open in reader
reader-settings =
    .label = Settings
    .aria-label = Display settings
    .typography = Typography
    .margins = Margins
reader-font-size = Font size
    .decrease-aria = Decrease font size
    .increase-aria = Increase font size
reader-line-spacing = Line spacing
    .decrease-aria = Decrease line spacing
    .increase-aria = Increase line spacing
reader-word-spacing = Word spacing
    .decrease-aria = Decrease word spacing
    .increase-aria = Increase word spacing
reader-hyphenation = Hyphenation
reader-floating-punctuation = Floating punctuation
reader-embedded-fonts = Embedded fonts
reader-left-margin = Left margin
    .decrease-aria = Decrease left margin
    .increase-aria = Increase left margin
reader-right-margin = Right margin
    .decrease-aria = Decrease right margin
    .increase-aria = Increase right margin
reader-top-margin = Top margin
    .decrease-aria = Decrease top margin
    .increase-aria = Increase top margin
reader-bottom-margin = Bottom margin
    .decrease-aria = Decrease bottom margin
    .increase-aria = Increase bottom margin
reader-mode =
    .auto = Book
    .on = On
    .off = Off
reader-reset =
    .book = Use book settings
    .book-aria = Reset to the book's synced display settings
    .defaults = Reset to defaults
    .defaults-aria = Reset reader display settings to defaults
reader-drawer =
    .label = Navigation
    .aria-label = Book navigation panel
reader-no-toc = No table of contents available
    .description = This file does not include chapter markers.
reader-no-highlights = No highlights yet
    .description = Highlights you add in KoReader will show up here.
reader-no-bookmarks = No bookmarks yet
    .description = Bookmarks you add in KoReader will show up here.
select-month = Select Month

# -----------------------------------
#           Time & Dates
# -----------------------------------
weekday =
    .mon = Mon
    .tue = Tue
    .wed = Wed
    .thu = Thu
    .fri = Fri
    .sat = Sat
    .sun = Sun

units =
    .w = w
    .d = d
    .h = h
    .m = m
    .s = s
today = Today
of-the-year = of the year
of = of
last = Last

# Time unit labels (standalone word forms for displaying after numbers)
days_label = { $count ->
    [one] day
   *[other] days
}
hours_label = { $count ->
    [one] hour
   *[other] hours
}
minutes_label = { $count ->
    [one] minute
   *[other] minutes
}

# -----------------------------------
#         Writeback / Editing
# -----------------------------------
edit-warning =
    .title = Before you edit
    .body = Make sure the book is closed in KoReader and has been closed long enough for any file sync (e.g. Syncthing) to complete. KoReader overwrites the metadata file when a book is open. If you save changes here while the book is still open (or before the latest sidecar file has synced) your changes will be lost.
    .dismiss = Don't show this warning again
    .understood = Understood
edit =
    .aria-label = Edit
save = Save
cancel = Cancel
delete = Delete
no-review-available = No review available
    .hint-edit = Use the edit button to add your review and rating.
    .hint-readonly = Reviews can be added directly in KoReader.
add-review = Add review
delete-review = Delete review
add-note = Add note
edit-note = Edit note
edit-highlight = Edit highlight
change-passage = Change passage
change-passage-hint = Select the new passage in the book, then save.
save-passage = Save passage
passage-select = Select the passage to highlight.
passage-mismatch = This passage could not be matched to the book. The highlight was left unchanged.
create-highlight-hint = Add an optional note, then save this highlight.
save-highlight = Save highlight
toast-create-annotation-error = Failed to create highlight
delete-note = Delete note
delete-highlight = Delete highlight
delete-highlight-and-note = Delete highlight and note
delete-bookmark = Delete bookmark
highlight-color =
    .aria-label = Color
highlight-drawer =
    .aria-label = Style
    .lighten = Highlight
    .underscore = Underline
    .strikeout = Strikeout
    .invert = Invert

# -----------------------------------
#         Toast notifications
# -----------------------------------
toast-dismiss-label = Dismiss
toast-update-item-error = Failed to save changes
    .subtitle = Your edits have been reverted.
toast-update-annotation-error = Failed to update annotation
    .subtitle = Your changes have been reverted.
toast-delete-annotation-error = Failed to delete annotation
    .subtitle = It has been restored.

# -----------------------------------
#            Page Activity
# -----------------------------------
# -----------------------------------
#          All Notes Page
# -----------------------------------
all-notes = Notes
notes-search-placeholder = Search highlights, notes, books...
notes-book-filter = Filter by book
notes-book-search-placeholder = Search books…
notes-empty = No annotations found
notes-empty-hint = Highlights and notes you add in KoReader will appear here.

# -----------------------------------
#            Page Activity
# -----------------------------------
page-activity = Page Activity
    .select-reading = Select reading
    .page = Page { $page }
    .unread = unread
    .visits = { $count ->
        [one] { $count } visit
       *[other] { $count } visits
    }
    .highlights = { $count ->
        [one] { $count } highlight
       *[other] { $count } highlights
    }
    .bookmarks = { $count ->
        [one] { $count } bookmark
       *[other] { $count } bookmarks
    }
    .notes = { $count ->
        [one] { $count } note
       *[other] { $count } notes
    }
    .of = of { $total }
    .pages-read = pages read
    .no-data = No page-level reading data available for this item.
    .legend-bookmark = Bookmark
    .legend-chapter = Chapter
    .info = Page numbers are affected by the current formatting options of the document. Unlike other parts of KoShelf, this view does not support synthetic page scaling.
    .curve = Reading curve
    .curve-description = Daily minutes, and the furthest page reached by the end of each reading day.
    .curve-minutes = Minutes
    .curve-progress = Page
    .sittings = Sittings
    .sittings-description = The page range each recent sitting covered.
    .sitting-range = Pages { $start }–{ $end }

metadata-edit-stale = Metadata changed while editing. Your draft is preserved. Close this editor and review the latest data before editing again.
metadata-backup-edit = This data was recovered from a KOReader backup. Saving an edit will restore the primary metadata file.

library-archived = Archived
library-available = Available
library-all = All
library-availability = Availability
library-remove = Remove archive
library-remove-book-body = This book will no longer appear in your library.
library-remove-comic-body = This comic will no longer appear in your library.
library-remove-immediate = KoShelf will delete the archive immediately.
library-remove-forever = KoShelf will keep the archive in its data folder indefinitely.
library-remove-days = { $days ->
    [one] KoShelf will keep the archive in its data folder for one day before deleting it.
   *[other] KoShelf will keep the archive in its data folder for { $days } days before deleting it.
}
library-remove-error = Could not remove it from your library. Refresh and try again.
library-backup-pending = Changes saved to the original. Backup is pending and will be retried.

library-reading-status = Reading status

# Custom metadata and covers
custom-edit-title = Edit details
custom-tab-status = Status
custom-metadata = Metadata
custom-cover = Cover
custom-override = Override
custom-reset = Reset
custom-reset-original = Restore original
custom-metadata-reset-pending = Original metadata will be restored when you save.
custom-cover-reset-pending = The original cover will be restored when you save.
custom-cover-choose = Drop an image here or click to choose
koreader-cache-notice =
    .title = Changes may not appear right away
    .body = KOReader and some of its plugins cache book details, so your change may not show on your device right away.
    .step-refresh = In KOReader's file browser, long-press the book and choose “Refresh cached book information”.
    .step-bookshelf = Using the Bookshelf plugin? Long-press the cover, open the “Edit” tab and choose “Refresh metadata”.
    .step-restart = If it still doesn't appear, restart KOReader.
    .step-repeat = Still not there? Repeat these steps a few more times; KOReader and its plugins sometimes need several tries to pick up the change.
    .dismiss = Don't show this again
    .ok = Got it
custom-issues = Source details
custom-cover-preview = Cover preview
custom-series-index-invalid = Series index must be a number, like 2 or 2.5.
custom-lists-help = Enter one author, keyword, or identifier per line. An identifier looks like isbn:9781234567890.
custom-edit-stale = The source changed. Cancel and reopen the editor.
custom-edit-unavailable = Editing is unavailable
custom-field-title = Title
custom-field-authors = Authors
custom-field-series = Series
custom-field-series_index = Series index
custom-field-language = Language
custom-field-keywords = Keywords
custom-field-identifiers = Identifiers
custom-field-description = Description
custom-reason-writeback_disabled = Writeback is disabled
custom-reason-archived = Archived item
custom-reason-inaccessible_custom_files = Cannot read custom files
custom-saving = Saving…


library-metadata = Metadata

# Personal reading tools
highlight-review = Highlight review
review-description = Revisit five highlights a day, starting with your oldest. Your review history stays saved across devices using this KoShelf server.
review-progress = { $count } / { $goal } reviewed today
review-hidden = Hidden ({ $count })
review-back = Back to today's review
review-no-hidden = No hidden highlights.
review-restore = Restore to review
review-again = Show tomorrow
review-remembered = Remembered
review-hide = Hide
review-scheduling = Remembered highlights return in 7 days, then at longer intervals up to 90 days. Hidden highlights can be restored at any time.
review-complete = Today's review is complete
review-empty = No highlights due right now
review-return = Come back tomorrow. Highlights from your next sync will join the review queue automatically.
companion-serve-only = This feature is available when running KoShelf in serve mode.
companion-action-failed = Couldn't save this action. Please try again.
sync-overview = Sync overview
sync-now = Pull from Kindle
sync-send = Send to Kindle
sync-running = Pulling…
sync-send-running = Sending…
sync-ready = Library sync
sync-description = Pull books and reading data from the Kindle, or send sidecar edits back.
sync-pending = { $count } edited sidecars are waiting to be sent. Pull stays off until they are sent.
sync-send-not-configured = Configure --send-command or KOSHELF_SEND_COMMAND to enable sending edits to the Kindle.
sync-sent = Sent to Kindle
sync-bookorbit = BookOrbit progress
sync-bookorbit-running = Updating BookOrbit…
sync-bookorbit-description = Each chosen book is compared with BookOrbit. A newer BookOrbit position is written here and queued for Send to Kindle.
sync-bookorbit-choose = Choose books
sync-bookorbit-search = Search books
sync-bookorbit-selected = { $count } books
sync-bookorbit-not-configured = Put the BookOrbit address and KOReader sync login in bookorbit.toml in the KoShelf data folder.
sync-bookorbit-result = Sent { $sent } to BookOrbit · wrote { $written } into sidecars · { $skipped } unmatched
sync-transferring = Transferring from your device…
sync-indexing = Refreshing your library…
sync-transferring-description = You can keep browsing while the transfer runs. Open the transfer log for details.
sync-indexing-description = The transfer finished. KoShelf is updating books, highlights, collections and reading statistics.
sync-last-success = Last successful sync
sync-local-statistics = Local statistics last changed
sync-never = Not recorded
sync-log = Transfer log
sync-not-configured = Configure --sync-command or KOSHELF_SYNC_COMMAND to enable syncing here.
sync-stale = These local statistics haven't changed in over 24 hours. Reading progress may be behind your device; sync to check for updates.
sync-history = Recent syncs
sync-no-history = No syncs recorded yet. Only syncs started through KoShelf are tracked here.
sync-status-running = In progress
sync-status-succeeded = Completed
sync-status-failed = Failed
sync-changes = { $added } added · { $updated } updated · { $removed } removed · { $highlights } new highlights
automatic-collections = Automatic collections
automatic-collections-description = These shelves update from your reading activity. Your KOReader collections remain below.
manual-collections = KOReader collections
manual-collections-description = Collections saved in your KOReader library.
auto-paused = Pick up again
auto-paused-description = Currently reading, but last opened at least 30 days ago. Oldest first.
auto-finished-highlights = Finished with highlights
auto-finished-highlights-description = Completed books and comics with highlights to revisit.
auto-quick-finish = Finish in two hours
auto-quick-finish-description = Currently reading with up to two hours remaining, estimated from recorded reading time and progress. Books without enough data are excluded.
auto-empty = No books match this collection yet.

# Reading dashboard
dashboard = Dashboard
dashboard-welcome = A little reading, every day.
dashboard-synced-history = Based on your synced reading history
dashboard-no-history = Your streak will appear here once you sync some reading history.
dashboard-read-today = You've read today. Keep that rhythm going.
dashboard-read-today-label = Read today
dashboard-keep-streak = You read yesterday. Read today and sync to keep your streak going.
dashboard-start-streak = A new streak starts with your next reading session.
dashboard-week = Reading activity over the last seven days
dashboard-day-time = { $minutes } min read
dashboard-your-week = Your Week
dashboard-your-week-more = { $total }, { $difference } more than last
dashboard-your-week-more-short = { $total }, up { $difference }
dashboard-your-week-less = { $total }, { $difference } less than last
dashboard-your-week-less-short = { $total }, down { $difference }
dashboard-your-week-same = { $total }, same as last
dashboard-your-week-same-short = { $total }, same as last
dashboard-your-week-today = Today
dashboard-your-week-day = { $day }: { $time }, { $titles }
dashboard-your-week-day-time = { $day }: { $time }
dashboard-your-week-day-none = { $day }: no reading
dashboard-time-to-read = Time to Read
dashboard-time-to-read-sitting = Time you have
dashboard-time-to-read-finish = Finish it
dashboard-time-to-read-to-the-end = { $time } to the end
dashboard-time-to-read-left-after = { $time } left after
dashboard-time-to-read-empty = Open a book to see how far each sitting takes it.
dashboard-best-streak = Best streak
dashboard-all-statistics = All reading statistics
dashboard-quote = Quote of the day
dashboard-no-quotes = Your words of the day are waiting.
dashboard-no-quotes-help = Highlight a passage in KOReader and sync it here. A quote from your highlights will appear each day.
dashboard-quote-refresh = From your highlights · Refreshes each reading day
dashboard-yearly-goal = { $year } reading goal
dashboard-yearly-goal-prompt = How many books do you want to finish in { $year }?
dashboard-yearly-goal-set = Set goal
dashboard-yearly-goal-edit = Edit goal
dashboard-yearly-goal-progress = { $done } of { $goal }
dashboard-yearly-goal-reached = You've reached this year's goal.
dashboard-books-left = Books left for your life
dashboard-books-left-count = { $count ->
    [one] { $count } book
   *[other] { $count } books
}
dashboard-books-left-pace = { $count ->
    [one] { $count } book finished in the last year
   *[other] { $count } books finished in the last year
}
dashboard-books-left-years = { $years } years left, from { $age } to { $until }
dashboard-books-left-empty = Finish a book this year to see how many are still ahead.
dashboard-books-left-help = At this year's pace, that is how many books the years ahead can still hold.
dashboard-books-left-edit = Edit ages
dashboard-books-left-age = Your age
dashboard-books-left-until = Read until
dashboard-books-left-save = Save ages
dashboard-books-left-grid = Each mark is one book still ahead.
dashboard-books-left-grid-grouped = { $count ->
    [one] Each mark stands for { $count } book.
   *[other] Each mark stands for { $count } books.
}

dashboard-related = Related books
dashboard-related-help = Suggestions from books you finished and books you are at least halfway through.
dashboard-related-loading = Looking for related books…
dashboard-related-error = Related books could not be loaded just now.
dashboard-related-refresh = Refresh related books
dashboard-related-pages = Related book pages
dashboard-related-page = Page { $page }
dashboard-related-finished = Because you finished { $title }
dashboard-related-progress = Because you are reading { $title }

# Reading hours and taste
insights-heading = Your reading habits
insights-hours = Reading hours
insights-hours-description = See when you make time to read. Stronger color means more reading time.
insights-taste = Reading taste
insights-taste-description = Where your reading time goes, across all books you read.
insights-period = Period
insights-range-30 = Last 30 days
insights-range-90 = Last 90 days
insights-range-365 = Last 365 days
insights-range-all = All time
insights-summary = { $time } read · Books: { $books }
insights-duration = { $hours }h { $minutes }m
insights-under-minute = <1m
insights-clock-note = Clock hours in { $timezone }. Weekdays follow your reading day, starting at { $start }; time before that belongs to the previous day.
insights-taste-group = Group reading time by
insights-authors = Authors
insights-genres = Genres
insights-languages = Languages
insights-series = Series
insights-unknown = Unknown
insights-no-series = No series / unknown
insights-other = Other
insights-taste-note = Time is split evenly between multiple authors or genre tags. Genres come from book metadata; missing values stay visible.
insights-empty = No recorded reading time in this period. Try a longer period or sync your reading history.
