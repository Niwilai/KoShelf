# ===========================================
#      Hungarian (hu) — Base Language File
# ===========================================
# This is the base translation file for Hungarian, using hu_HU.
# Regional variants should only override keys that differ.

# Machine-readable metadata (used by --list-languages)
-lang-code = hu
-lang-name = Magyar (Magyarország)
-lang-dialect = hu_HU

# -----------------------------------
#           Navigation & Shared
# -----------------------------------
books = Könyvek
comics = Képregények
statistics = Statisztikák
calendar = Naptár
recap = Visszatekintés
collections = Gyűjtemények
collections-empty = Még nincsenek gyűjtemények
settings = Beállítások
github = GitHub
reading-companion = Olvasónapló
# Used in footer/sidebar for update time
last-updated = Utoljára frissítve:
view-details = Részletek
# -----------------------------------
#             Settings
# -----------------------------------
appearance-setting = Megjelenés
theme-setting = Téma
    .description = Válaszd ki a KoShelf megjelenését. Az "Automatikus" a rendszered beállítását követi.
    .option-auto = Automatikus
    .option-light = Világos
    .option-dark = Sötét
prefetch-setting = Linkek előtöltése
    .description = Oldalak előtöltése, amikor a linkekre viszed az egeret vagy ráböksz, a gyorsabb navigáció érdekében.
    .option-enabled = Engedélyezve
    .option-disabled = Letiltva
    .connection-note = Megjegyzés: Az előtöltés automatikusan kikapcsol, ha a kapcsolatod korlátozott (pl. adatforgalom-csökkentő mód vagy lassú mobilhálózat).
language-setting = Nyelv
    .hint = A felület fordításának nyelvét állítja be.
region-setting = Régió
    .hint = Befolyásolja a dátumok és számok formázását.
    .preview-date = Dátum előnézet
    .preview-number = Szám előnézet
    .majority-group = Leggyakoribb régiók
    .all-group = Minden támogatott régió

# -----------------------------------
#         Authentication
# -----------------------------------
login = Bejelentkezés
    .title = Jelentkezz be: { $site }
    .password = Jelszó
    .submit = Bejelentkezés
    .error = Érvénytelen jelszó
    .rate-limited = Túl sok próbálkozás. Kérjük, próbáld újra hamarosan.
change-password = Jelszó módosítása
    .setting = Jelszó
    .current = Jelenlegi jelszó
    .new = Új jelszó
    .confirm = Jelszó megerősítése
    .changed = A jelszó sikeresen módosítva
    .too-short = A jelszónak legalább { $min } karakter hosszúnak kell lennie
    .mismatch = A jelszavak nem egyeznek
    .incorrect = Hibás jelenlegi jelszó
    .current-placeholder = Jelenlegi jelszó megadása
    .new-placeholder = Min. 8 karakter
    .new-hint = Legalább 8 karakter hosszú legyen
    .confirm-placeholder = Új jelszó újra
session-management =
    .setting = Munkamenetek
    .current = Jelenlegi munkamenet
    .this-device = Ez az eszköz
    .last-active = Utoljára aktív
    .revoke = Visszavonás
    .revoke-confirm = Visszavonod ezt a munkamenetet?
    .revoked = Munkamenet visszavonva
    .device-info = { $browser } – { $os }
    .logout = Kijelentkezés

# -----------------------------------
#        Book List & Library
# -----------------------------------
search-placeholder = Keresés: könyv, szerző, sorozat...
filter =
    .aria-label = Könyvek szűrése
    .all = Összes
    .all-aria = { filter.aria-label } - Jelenleg: { filter.all }
    .reading = { status.reading }
    .reading-aria = { filter.aria-label } - Jelenleg: { filter.reading }
    .completed = { status.completed }
    .completed-aria = { filter.aria-label } - Jelenleg: { filter.completed }
    .unread = { status.unread }
    .unread-aria = { filter.aria-label } - Jelenleg: { filter.unread }
    .on-hold = { status.on-hold }
    .on-hold-aria = { filter.aria-label } - Jelenleg: { filter.on-hold }
    .did-not-finish = { status.did-not-finish }
    .did-not-finish-aria = { filter.aria-label } - Jelenleg: { filter.did-not-finish }
no-books-found = Nem találhatók könyvek
no-books-match = Egyetlen könyv sem felel meg a keresési vagy szűrési feltételeknek.
try-adjusting = Próbáld meg módosítani a keresési vagy szűrési feltételeket
status =
    .reading = Most olvasom
    .reading-short = Olvasás
    .on-hold = Félretéve
    .did-not-finish = Nem fejeztem be
    .completed = Befejezve
    .completed-short = Befejezett
    .unread = Olvasatlan
book-label = { $count ->
   *[other] Könyv
}
comic-label = { $count ->
   *[other] Képregény
}
books-finished = { $count ->
   *[other] { book-label } befejezve
}
comics-finished = { $count ->
   *[other] { comic-label } befejezve
}
unknown-book = Ismeretlen könyv
unknown-author = Ismeretlen szerző
by = Írta:
book-overview = Könyv áttekintése
comic-overview = Képregény áttekintése

# -----------------------------------
#            Book Details
# -----------------------------------
description = Leírás
publisher = Kiadó
series = Sorozat
genres = Műfajok
language = Nyelv
goodreads-rating = Goodreads
goodreads-ratings-count = { $count ->
   *[other] { $count } értékelés
}
book-identifiers = Könyv azonosítók
my-review = Értékelésem
my-note = Jegyzetem
highlights = Kiemelések
highlights-label = { $count ->
   *[other] Kiemelés
}
notes-label = { $count ->
   *[other] Jegyzet
}
bookmarks = Könyvjelzők
page-bookmark = Oldal könyvjelző
highlights-quotes = Kiemelések és idézetek
additional-information = További információk
reading-progress = Olvasási folyamat
library-card-annotations = { $count ->
   *[other] { $count } jegyzet
}
library-card-progress = { $percent }%
page-number = { $count }. oldal
last-read = Utoljára olvasva
pages = { $count ->
   *[other] { $count } oldal
}
pages-label = { $count ->
   *[other] Oldal
}

# -----------------------------------
#       Statistics & Progress
# -----------------------------------
reading-statistics = Olvasási statisztikák
overall-statistics = Összesített statisztikák
weekly-statistics = Heti statisztikák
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
yearly-statistics = Éves statisztikák
total-read-time = Teljes olvasási idő
total-pages-read = Elolvasott oldalak száma
pages-per-hour = Oldal/óra
# Abbreviation for Pages Per Hour
pph-abbreviation = old./ó.
# Estimated time remaining to finish an in-progress book
estimated-time-left = Hátralévő idő
reading-sessions-label = { $count ->
   *[other] Olvasási alkalom
}
session =
    .longest = Leghosszabb olvasás
    .average = Átlagos olvasás
# Suffix for average session duration (e.g. '/avg session')
avg-session-suffix = /átl. olvasás
streak =
    .current = Jelenlegi sorozat
    .longest = Leghosszabb sorozat
reading-streak = Olvasási sorozat
average-time-day = Átlag idő/nap
average-pages-day = Átlag oldal/nap
most-pages-in-day = Legtöbb oldal egy nap
longest-daily-reading = Leghosszabb napi olvasás
reading-completions = Befejezett olvasások
completed-books = Befejezett könyvek
statistics-from-koreader = Statisztikák a KoReader munkameneteiből.
reading-time = Olvasási idő
pages-read = Elolvasott oldalak
units-days = { $count ->
   *[other] { $count } nap
}
units-sessions = { $count ->
   *[other] { $count } olvasás
}

# -----------------------------------
#               Recap
# -----------------------------------
my-reading-recap = Olvasási visszatekintésem
share = Megosztás
    .recap-label = Összegző kép megosztása
download = Letöltés
    .recap-label = Összegző kép letöltése
recap-story = Történet (Story)
    .details = 1260 x 2240 — Függőleges 9:16
recap-square = Négyzet
    .details = 1500 x 1500 — Négyzet 1:1
recap-banner = Transzparens (Banner)
    .details = 2400 x 1260 — Vízszintes 2:1
best-month = Legjobb hónap
active-days = { $count ->
   *[other] Aktív nap
}
active-days-tooltip = { $count ->
   *[other] aktív nap
}
toggle =
    .hide = Elrejtés
    .show = Mutatás
less = Kevesebb
more = Több
period = Időszak
sessions = Olvasási alkalom
yearly-summary = Éves összegzés: { $count }
recap-empty =
    .nothing-here = Itt még nincs semmi
    .try-switching = Próbálj meg fentebb hatókört vagy évet váltani.
    .finish-reading = Fejezz be egy könyvet a KoReaderben, hogy lásd az összegzést.
    .info-question = Miért nem jelenik meg az összegzésem?
    .info-answer = A KoShelf az olvasási statisztikákat használja a befejezett könyvek és képregények érzékeléséhez, ami lehetővé teszi az újraolvasások nyomon követését. Ha egyszerűen "befejezett"-re állítasz egy könyvet olvasási adatok nélkül, az nem fog itt megjelenni.
stats-empty =
    .nothing-here = Itt még nincs semmi
    .start-reading = Kezdj el olvasni a KoReaderben, hogy itt lásd a statisztikáidat.
    .info-question = Hogyan működik az olvasás nyomon követése?
    .info-answer = A KoReader automatikusan rögzíti az olvasási munkameneteidet, beleértve az eltöltött időt és az elolvasott oldalakat. Szinkronizáld a statisztikai adatbázisodat a KoShelffel, hogy itt vizuálisan is lásd a tevékenységedet.
error-state =
    .title = Valami hiba történt
    .description =
        Az adatokat nem sikerült betölteni.
        Kérjük, próbáld újra.
    .not-found-title = Nem található
    .not-found-description = A keresett oldal nem létezik, vagy eltávolították.
    .connection-title = Csatlakozási hiba
    .connection-description =
        Nem sikerült elérni a szervert.
        Ellenőrizd az internetkapcsolatot, és próbáld újra.
    .file-unavailable-title = A könyvfájl nem érhető el
    .file-unavailable-description = A könyv adatai megvannak, de a könyvfájl hiányzik.
    .retry = Újrapróbálkozás
    .go-to-list = Ugrás ide: {$collection}
    .crash-title = Valami hiba történt
    .crash-description = Váratlan hiba történt az oldal megjelenítése közben.
    .crash-report = Hiba jelentése

# Navigation and sorting
library-sort =
    .last-opened = Rendezés: Utoljára megnyitott
    .alphabetical = Rendezés: A–Z
    .goodreads = Rendezés: Goodreads
sort-order =
    .aria-label-toggle = Rendezési sorrend megváltoztatása
    .newest-first = { sort-order.aria-label-toggle } - Jelenleg: Legújabb elöl
    .oldest-first = { sort-order.aria-label-toggle } - Jelenleg: Legrégebbi elöl
    .page-ascending = { sort-order.aria-label-toggle } - Jelenleg: oldalszám szerint növekvő
    .page-descending = { sort-order.aria-label-toggle } - Jelenleg: oldalszám szerint csökkenő
previous-month =
    .aria-label = Előző hónap
next-month =
    .aria-label = Következő hónap
search =
    .aria-label = Keresés
close-search =
    .aria-label = Keresés bezárása
go-back =
    .aria-label = Vissza

# -----------------------------------
#              Reader
# -----------------------------------
reader =
    .title = Olvasó
    .loading = Könyv betöltése…
    .previous-page = Előző oldal
    .next-page = Következő oldal
    .contents = Tartalom
open-at-annotation = Megnyitás a jelölésnél
open-in-reader = Megnyitás
    .aria-label = Megnyitás az olvasóban
reader-settings =
    .label = Beállítások
    .aria-label = Megjelenítési beállítások
    .typography = Tipográfia
    .margins = Margók
reader-font-size = Betűméret
    .decrease-aria = Betűméret csökkentése
    .increase-aria = Betűméret növelése
reader-line-spacing = Sortávolság
    .decrease-aria = Sortávolság csökkentése
    .increase-aria = Sortávolság növelése
reader-word-spacing = Szóköz
    .decrease-aria = Szóköz csökkentése
    .increase-aria = Szóköz növelése
reader-hyphenation = Elválasztás
reader-floating-punctuation = Lebegő írásjelek
reader-embedded-fonts = Beágyazott betűtípusok
reader-left-margin = Bal margó
    .decrease-aria = Bal margó csökkentése
    .increase-aria = Bal margó növelése
reader-right-margin = Jobb margó
    .decrease-aria = Jobb margó csökkentése
    .increase-aria = Jobb margó növelése
reader-top-margin = Felső margó
    .decrease-aria = Felső margó csökkentése
    .increase-aria = Felső margó növelése
reader-bottom-margin = Alsó margó
    .decrease-aria = Alsó margó csökkentése
    .increase-aria = Alsó margó növelése
reader-mode =
    .auto = Könyv
    .on = Be
    .off = Ki
reader-reset =
    .book = Könyvbeállítások használata
    .book-aria = Visszaállítás a könyv szinkronizált megjelenítési beállításaira
    .defaults = Visszaállítás alapértékekre
    .defaults-aria = Olvasó megjelenítési beállításainak visszaállítása alapértékekre
reader-drawer =
    .label = Navigáció
    .aria-label = Könyvnavigációs panel
reader-no-toc = Nem érhető el tartalomjegyzék
    .description = Ez a fájl nem tartalmaz fejezetjelölőket.
reader-no-highlights = Még nincsenek kiemelések
    .description = A KoReaderben hozzáadott kiemelések itt fognak megjelenni.
reader-no-bookmarks = Még nincsenek könyvjelzők
    .description = A KoReaderben hozzáadott könyvjelzők itt fognak megjelenni.
select-month = Hónap kiválasztása

# -----------------------------------
#           Time & Dates
# -----------------------------------
weekday =
    .mon = H
    .tue = K
    .wed = Sze
    .thu = Cs
    .fri = P
    .sat = Szo
    .sun = V

units =
    .w = h
    .d = n
    .h = ó
    .m = p
    .s = s
today = Ma
of-the-year = az évből
of = /
last = Utolsó

# Time unit labels (standalone word forms for displaying after numbers)
days_label = { $count ->
   *[other] nap
}
hours_label = { $count ->
   *[other] óra
}
minutes_label = { $count ->
   *[other] perc
}

# -----------------------------------
#         Writeback / Editing
# -----------------------------------
edit-warning =
    .title = Mielőtt szerkesztenél
    .body = Győződj meg róla, hogy a könyv be van zárva a KoReaderben, és elég idő eltelt a bezárás óta, hogy az esetleges fájlszinkronizálás (pl. Syncthing) befejeződjön. A KoReader felülírja a metaadat-fájlt, amíg a könyv nyitva van. Ha itt mentesz módosításokat, amíg a könyv még nyitva van (vagy mielőtt a legfrissebb sidecar fájl szinkronizálódott volna) a módosításaid elvesznek.
    .dismiss = Ne jelenjen meg többé ez a figyelmeztetés
    .understood = Megértettem
edit =
    .aria-label = Szerkesztés
save = Mentés
cancel = Mégse
delete = Törlés
no-review-available = Nincs elérhető értékelés
    .hint-edit = Használd a szerkesztés gombot az értékelésed hozzáadásához.
    .hint-readonly = Az értékelések közvetlenül a KoReaderben adhatók hozzá.
add-review = Értékelés hozzáadása
delete-review = Értékelés törlése
add-note = Jegyzet hozzáadása
edit-note = Jegyzet szerkesztése
edit-highlight = Edit highlight
change-passage = Change passage
change-passage-hint = Select the new passage in the book, then save.
save-passage = Save passage
passage-select = Select the passage to highlight.
passage-mismatch = This passage could not be matched to the book. The highlight was left unchanged.
create-highlight-hint = Add an optional note, then save this highlight.
save-highlight = Save highlight
toast-create-annotation-error = Failed to create highlight
delete-note = Jegyzet törlése
delete-highlight = Kiemelés törlése
delete-highlight-and-note = Kiemelés és jegyzet törlése
delete-bookmark = Könyvjelző törlése
highlight-color =
    .aria-label = Szín
highlight-drawer =
    .aria-label = Stílus
    .lighten = Kiemelés
    .underscore = Aláhúzás
    .strikeout = Áthúzás
    .invert = Invertálás

# -----------------------------------
#         Toast notifications
# -----------------------------------
toast-dismiss-label = Elvetés
toast-update-item-error = A módosítások mentése sikertelen
    .subtitle = A szerkesztések visszaállítva.
toast-update-annotation-error = A jegyzet frissítése sikertelen
    .subtitle = A módosítások visszaállítva.
toast-delete-annotation-error = A jegyzet törlése sikertelen
    .subtitle = Visszaállítva.

# -----------------------------------
#            Page Activity
# -----------------------------------
all-notes = Jegyzetek
notes-search-placeholder = Kiemelések, jegyzetek, könyvek keresése...
notes-book-filter = Szűrés könyv szerint
notes-book-search-placeholder = Könyvek keresése…
notes-empty = Nem találhatók megjegyzések
notes-empty-hint = A KOReaderben hozzáadott kiemelések és jegyzetek itt jelennek meg.

page-activity = Oldalaktivitás
    .select-reading = Olvasás kiválasztása
    .page = { $page }. oldal
    .unread = olvasatlan
    .visits = { $count ->
        [one] { $count } látogatás
       *[other] { $count } látogatás
    }
    .highlights = { $count ->
        [one] { $count } kiemelés
       *[other] { $count } kiemelés
    }
    .bookmarks = { $count ->
        [one] { $count } könyvjelző
       *[other] { $count } könyvjelző
    }
    .notes = { $count ->
        [one] { $count } jegyzet
       *[other] { $count } jegyzet
    }
    .of = { $total } oldalból
    .pages-read = oldal elolvasva
    .no-data = Ehhez az elemhez nem állnak rendelkezésre oldalszintű olvasási adatok.
    .legend-bookmark = Könyvjelző
    .legend-chapter = Fejezet
    .info = Az oldalszámokat a dokumentum aktuális formázási beállításai befolyásolják. A KoShelf többi részétől eltérően ez a nézet nem támogatja a szintetikus oldalszámozást.
    .curve = Reading curve
    .curve-description = Daily minutes, and the furthest page reached by the end of each reading day.
    .curve-minutes = Minutes
    .curve-progress = Page
    .sittings = Sittings
    .sittings-description = The page range each recent sitting covered.
    .sitting-range = Pages { $start }–{ $end }

metadata-edit-stale = A metaadatok szerkesztés közben megváltoztak. A piszkozat megmaradt. Zárd be a szerkesztőt, és ellenőrizd az aktuális adatokat az újabb szerkesztés előtt.
metadata-backup-edit = Ezek az adatok egy KOReader biztonsági mentésből származnak. Egy módosítás mentése visszaállítja az elsődleges metaadatfájlt.

library-archived = Archivált
library-available = Elérhető
library-all = Összes
library-availability = Elérhetőség
library-remove = Archívum eltávolítása
library-remove-book-body = Ez a könyv többé nem jelenik meg a könyvtáradban.
library-remove-comic-body = Ez a képregény többé nem jelenik meg a könyvtáradban.
library-remove-immediate = A KoShelf azonnal törli az archívumot.
library-remove-forever = A KoShelf korlátlan ideig megőrzi az archívumot az adatmappájában.
library-remove-days = A KoShelf { $days } napig megőrzi az archívumot az adatmappájában, majd törli azt.
library-remove-error = Nem sikerült eltávolítani a könyvtárból. Frissítsd az oldalt, és próbáld újra.
library-backup-pending = A módosítások az eredeti fájlba mentve. A biztonsági mentés még függőben van, és újra meg lesz próbálva.

library-reading-status = Olvasási állapot

# Custom metadata and covers
custom-edit-title = Részletek szerkesztése
custom-tab-status = Állapot
custom-metadata = Metaadatok
custom-cover = Borító
custom-override = Felülírva
custom-reset = Visszaállítás
custom-reset-original = Eredeti visszaállítása
custom-metadata-reset-pending = Mentéskor az eredeti metaadatok visszaállnak.
custom-cover-reset-pending = Mentéskor az eredeti borító visszaáll.
custom-cover-choose = Húzzon ide egy képet, vagy kattintson a kiválasztáshoz
koreader-cache-notice =
    .title = Előfordulhat, hogy a módosítások nem jelennek meg azonnal
    .body = A KOReader és egyes bővítményei gyorsítótárazzák a könyvadatokat, ezért a módosítás nem biztos, hogy azonnal megjelenik az eszközén.
    .step-refresh = A KOReader fájlböngészőjében nyomja hosszan a könyvet, és válassza a „Gyorsítótárazott könyvinformációk frissítése” lehetőséget.
    .step-bookshelf = A Bookshelf bővítményt használja? Nyomja hosszan a borítót, nyissa meg a „Szerkesztés” lapot, és válassza a „Metaadatok frissítése” lehetőséget.
    .step-restart = Ha továbbra sem jelenik meg, indítsa újra a KOReadert.
    .step-repeat = Még mindig nem látszik? Ismételje meg ezeket a lépéseket még néhányszor; a KOReadernek és bővítményeinek néha több próbálkozás kell a módosítás átvételéhez.
    .dismiss = Ne jelenjen meg többé
    .ok = Értem
custom-issues = Forrás részletei
custom-cover-preview = Borító előnézete
custom-series-index-invalid = A sorszámnak számnak kell lennie, például 2 vagy 2.5.
custom-lists-help = Soronként egy szerzőt, kulcsszót vagy azonosítót adjon meg. Az azonosító formája: isbn:9781234567890.
custom-edit-stale = A forrás megváltozott. Lépjen ki, majd nyissa meg újra a szerkesztőt.
custom-edit-unavailable = A szerkesztés nem érhető el
custom-field-title = Cím
custom-field-authors = Szerzők
custom-field-series = Sorozat
custom-field-series_index = Sorszám
custom-field-language = Nyelv
custom-field-keywords = Kulcsszavak
custom-field-identifiers = Azonosítók
custom-field-description = Leírás
custom-reason-writeback_disabled = A visszaírás le van tiltva
custom-reason-archived = Archivált elem
custom-reason-inaccessible_custom_files = Az egyéni fájlok nem olvashatók
custom-saving = Mentés…


library-metadata = Metaadatok

# Personal reading tools (English fallback)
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
sync-send-running = Sending…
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
sync-running = Syncing…
sync-ready = Library sync
sync-description = Bring your device's books, reading progress and highlights into KoShelf.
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

# Reading dashboard (English fallback)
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
