# ===========================================
#      Spanish (es) — Base Language File
# ===========================================
# This is the base translation file for Spanish, using Spain vocabulary (es_ES).
# Regional variants (e.g., es_MX.ftl) should only override keys that differ.
#
#
# NEW KEYS: Always add new translation keys to en.ftl first, then other bases.

# Machine-readable metadata (used by --list-languages)
-lang-code = es
-lang-name = Español (España)
-lang-dialect = es_ES

# -----------------------------------
#           Navigation & Shared
# -----------------------------------
books = Libros
comics = Cómics
statistics = Estadísticas
calendar = Calendario
recap = Resumen
collections = Colecciones
collections-empty = Aún no hay colecciones
settings = Configuración
github = GitHub
reading-companion = Compañero de lectura
# Used in footer/sidebar for update time
last-updated = Última actualización
view-details = Ver detalles

# -----------------------------------
#             Settings
# -----------------------------------
appearance-setting = Apariencia
theme-setting = Tema
    .description = Elige cómo se ve KoShelf. Automático sigue la preferencia de tu sistema.
    .option-auto = Automático
    .option-light = Claro
    .option-dark = Oscuro
prefetch-setting = Precarga de enlaces
    .description = Precarga páginas cuando pasas el cursor, enfocas o tocas enlaces para que la navegación se sienta más rápida.
    .option-enabled = Activado
    .option-disabled = Desactivado
    .connection-note = Nota: la precarga se omite automáticamente cuando tu conexión es limitada (por ejemplo, ahorro de datos o redes móviles lentas).
language-setting = Idioma
    .hint = Establece el idioma de todas las traducciones de la interfaz.
region-setting = Región
    .hint = Afecta el formato de fechas y números.
    .preview-date = Vista previa Fecha
    .preview-number = Vista previa Número
    .majority-group = Regiones de mayoría lingüística
    .all-group = Todas las regiones compatibles

# -----------------------------------
#         Authentication
# -----------------------------------
login = Iniciar sesión
    .title = Inicia sesión en { $site }
    .password = Contraseña
    .submit = Entrar
    .error = Contraseña incorrecta
    .rate-limited = Demasiados intentos. Inténtalo de nuevo en breve.
change-password = Cambiar contraseña
    .setting = Contraseña
    .current = Contraseña actual
    .new = Nueva contraseña
    .confirm = Confirmar contraseña
    .changed = Contraseña cambiada correctamente
    .too-short = La contraseña debe tener al menos { $min } caracteres
    .mismatch = Las contraseñas no coinciden
    .incorrect = La contraseña actual es incorrecta
    .current-placeholder = Ingresa la contraseña actual
    .new-placeholder = Mín. 8 caracteres
    .new-hint = Debe tener al menos 8 caracteres
    .confirm-placeholder = Reingresa la nueva contraseña
session-management =
    .setting = Sesiones
    .current = Sesión actual
    .this-device = Este dispositivo
    .last-active = Última actividad
    .revoke = Revocar
    .revoke-confirm = ¿Revocar esta sesión?
    .revoked = Sesión revocada
    .device-info = { $browser } en { $os }
    .logout = Cerrar sesión

# -----------------------------------
#        Book List & Library
# -----------------------------------
search-placeholder = Buscar libro, autor, serie...
filter =
    .aria-label = Filtrar libros
    .all = Todos
    .all-aria = { filter.aria-label } - Actual: { filter.all }
    .reading = { status.reading }
    .reading-aria = { filter.aria-label } - Actual: { filter.reading }
    .completed = { status.completed }
    .completed-aria = { filter.aria-label } - Actual: { filter.completed }
    .unread = { status.unread }
    .unread-aria = { filter.aria-label } - Actual: { filter.unread }
    .on-hold = { status.on-hold }
    .on-hold-aria = { filter.aria-label } - Actual: { filter.on-hold }
    .did-not-finish = { status.did-not-finish }
    .did-not-finish-aria = { filter.aria-label } - Actual: { filter.did-not-finish }
no-books-found = No se encontraron libros
no-books-match = Ningún libro coincide con tu búsqueda o filtros actuales.
try-adjusting = Prueba a ajustar tu búsqueda o los filtros
status =
    .reading = Leyendo
    .reading-short = Leyendo
    .on-hold = En espera
    .did-not-finish = No terminado
    .completed = Completado
    .completed-short = Completado
    .unread = Sin leer
book-label = { $count ->
    [one] Libro
   *[other] Libros
}
comic-label = { $count ->
    [one] Cómic
   *[other] Cómics
}
books-finished = { $count ->
    [one] { book-label } terminado
   *[other] { book-label } terminados
}
comics-finished = { $count ->
    [one] { comic-label } terminado
   *[other] { comic-label } terminados
}
unknown-book = Libro desconocido
unknown-author = Autor desconocido
by = por
book-overview = Resumen del libro
comic-overview = Resumen del cómic

# -----------------------------------
#            Book Details
# -----------------------------------
description = Descripción
publisher = Editorial
series = Serie
genres = Géneros
language = Idioma
goodreads-rating = Goodreads
goodreads-ratings-count = { $count ->
    [one] { $count } valoración
   *[other] { $count } valoraciones
}
book-identifiers = Identificadores
my-review = Mi reseña
my-note = Mi nota
highlights = Subrayados
highlights-label = { $count ->
    [one] Subrayado
   *[other] Subrayados
}
notes-label = { $count ->
    [one] Nota
   *[other] Notas
}
bookmarks = Marcadores
page-bookmark = Marcador de página
highlights-quotes = Subrayados y Citas
additional-information = Información adicional
reading-progress = Progreso de lectura
library-card-annotations = { $count ->
    [one] { $count } anotación
   *[other] { $count } anotaciones
}
library-card-progress = { $percent }%
page-number = Página { $count }
last-read = Leído por última vez
pages = { $count ->
    [one] { $count } página
   *[other] { $count } páginas
}
pages-label = { $count ->
    [one] Página
   *[other] Páginas
}

# -----------------------------------
#       Statistics & Progress
# -----------------------------------
reading-statistics = Estadísticas de lectura
overall-statistics = Estadísticas generales
weekly-statistics = Estadísticas semanales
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
yearly-statistics = Estadísticas anuales
total-read-time = Tiempo total de lectura
total-pages-read = Total de páginas leídas
pages-per-hour = Páginas/Hora
# Abbreviation for Pages Per Hour
pph-abbreviation = pph
# Estimated time remaining to finish an in-progress book
estimated-time-left = Tiempo restante
reading-sessions-label = { $count ->
    [one] Sesión de lectura
   *[other] Sesiones de lectura
}
session =
    .longest = Sesión más larga
    .average = Sesión media
# Suffix for average session duration (e.g. '/avg session')
avg-session-suffix = /sesión media
streak =
    .current = Racha actual
    .longest = Racha más larga
reading-streak = Racha de lectura
average-time-day = Media tiempo/día
average-pages-day = Media páginas/día
most-pages-in-day = Más páginas en un día
longest-daily-reading = Lectura diaria más larga
reading-completions = Lecturas completadas
completed-books = Libros completados
statistics-from-koreader = Estadísticas de las sesiones de KoReader.
reading-time = Tiempo de lectura
pages-read = Páginas leídas
units-days = { $count ->
    [one] { $count } día
   *[other] { $count } días
}
units-sessions = { $count ->
    [one] { $count } sesión
   *[other] { $count } sesiones
}

# -----------------------------------
#               Recap
# -----------------------------------
my-reading-recap = Mi resumen de KoShelf
share = Compartir
    .recap-label = Compartir imagen de resumen
download = Descargar
    .recap-label = Descargar imagen de resumen
recap-story = Historia
    .details = 1260 x 2240 — Vertical 9:16
recap-square = Cuadrado
    .details = 1500 x 1500 — Cuadrado 1:1
recap-banner = Banner
    .details = 2400 x 1260 — Horizontal 2:1
best-month = Mejor mes
active-days = { $count ->
    [one] Día activo
   *[other] Días activos
}
active-days-tooltip = { $count ->
    [one] día activo
   *[other] días activos
}
toggle =
    .hide = Ocultar
    .show = Mostrar
less = Menos
more = Más
period = Periodo
sessions = Sesiones
yearly-summary = Resumen anual { $count }
recap-empty =
    .nothing-here = Aún no hay nada aquí
    .try-switching = Prueba a cambiar el alcance o el año arriba.
    .finish-reading = Termina de leer en KoReader para ver tu resumen.
    .info-question = ¿Por qué no aparece mi resumen?
    .info-answer = KoShelf usa estadísticas de lectura para detectar libros y cómics completados, lo que permite rastrear relecturas. Marcar un libro como "terminado" sin datos de lectura no hará que aparezca aquí.
stats-empty =
    .nothing-here = Aún no hay nada aquí
    .start-reading = Empieza a leer con KoReader para ver tus estadísticas aquí.
    .info-question = ¿Cómo funciona el seguimiento de lectura?
    .info-answer = KoReader rastrea automáticamente tus sesiones de lectura, incluido el tiempo empleado y las páginas leídas. Sincroniza tu base de datos de estadísticas con KoShelf para ver tu actividad visualizada aquí.
error-state =
    .title = Algo salió mal
    .description =
        No se pudieron cargar los datos.
        Por favor, inténtalo de nuevo.
    .not-found-title = No encontrado
    .not-found-description = La página que buscas no existe o ha sido eliminada.
    .connection-title = Conexión fallida
    .connection-description =
        No se pudo contactar con el servidor.
        Comprueba tu conexión e inténtalo de nuevo.
    .file-unavailable-title = Archivo del libro no disponible
    .file-unavailable-description = Se encontraron los detalles del libro, pero falta el archivo del libro.
    .retry = Reintentar
    .go-to-list = Ir a {$collection}
    .crash-title = Algo salió mal
    .crash-description = Ocurrió un error inesperado al renderizar esta página.
    .crash-report = Reportar problema

# Navigation and sorting
library-sort =
    .last-opened = Orden: Último abierto
    .alphabetical = Orden: A–Z
    .goodreads = Orden: Goodreads
sort-order =
    .aria-label-toggle = Alternar orden
    .newest-first = { sort-order.aria-label-toggle } - Actual: Más recientes primero
    .oldest-first = { sort-order.aria-label-toggle } - Actual: Más antiguos primero
    .page-ascending = { sort-order.aria-label-toggle } - Actual: Número de página ascendente
    .page-descending = { sort-order.aria-label-toggle } - Actual: Número de página descendente
previous-month =
    .aria-label = Mes anterior
next-month =
    .aria-label = Mes siguiente
search =
    .aria-label = Buscar
close-search =
    .aria-label = Cerrar búsqueda
go-back =
    .aria-label = Volver

# -----------------------------------
#              Reader
# -----------------------------------
reader =
    .title = Lector
    .loading = Cargando libro…
    .previous-page = Página anterior
    .next-page = Página siguiente
    .contents = Contenido
open-at-annotation = Abrir en la anotación
open-in-reader = Abrir
    .aria-label = Abrir en el lector
reader-settings =
    .label = Ajustes
    .aria-label = Ajustes de visualización
    .typography = Tipografía
    .margins = Márgenes
reader-font-size = Tamaño de fuente
    .decrease-aria = Disminuir tamaño de fuente
    .increase-aria = Aumentar tamaño de fuente
reader-line-spacing = Interlineado
    .decrease-aria = Disminuir interlineado
    .increase-aria = Aumentar interlineado
reader-word-spacing = Espaciado de palabras
    .decrease-aria = Disminuir espaciado de palabras
    .increase-aria = Aumentar espaciado de palabras
reader-hyphenation = Guionado
reader-floating-punctuation = Puntuación flotante
reader-embedded-fonts = Fuentes incrustadas
reader-left-margin = Margen izquierdo
    .decrease-aria = Disminuir margen izquierdo
    .increase-aria = Aumentar margen izquierdo
reader-right-margin = Margen derecho
    .decrease-aria = Disminuir margen derecho
    .increase-aria = Aumentar margen derecho
reader-top-margin = Margen superior
    .decrease-aria = Disminuir margen superior
    .increase-aria = Aumentar margen superior
reader-bottom-margin = Margen inferior
    .decrease-aria = Disminuir margen inferior
    .increase-aria = Aumentar margen inferior
reader-mode =
    .auto = Libro
    .on = Activado
    .off = Desactivado
reader-reset =
    .book = Usar ajustes del libro
    .book-aria = Restablecer a los ajustes de visualización sincronizados del libro
    .defaults = Restablecer valores predeterminados
    .defaults-aria = Restablecer la configuración de visualización del lector a los valores predeterminados
reader-drawer =
    .label = Navegación
    .aria-label = Panel de navegación del libro
reader-no-toc = No hay tabla de contenido disponible
    .description = Este archivo no incluye marcadores de capítulo.
reader-no-highlights = Aún no hay subrayados
    .description = Los subrayados que agregues en KoReader aparecerán aquí.
reader-no-bookmarks = Aún no hay marcadores
    .description = Los marcadores que agregues en KoReader aparecerán aquí.
select-month = Seleccionar mes

# -----------------------------------
#           Time & Dates
# -----------------------------------
weekday =
    .mon = Lun
    .tue = Mar
    .wed = Mié
    .thu = Jue
    .fri = Vie
    .sat = Sáb
    .sun = Dom

units =
    .w = sem
    .d = d
    .h = h
    .m = min
    .s = s
today = Hoy
of-the-year = del año
of = de
last = Último

# Time unit labels (standalone word forms for displaying after numbers)
days_label = { $count ->
    [one] día
   *[other] días
}
hours_label = { $count ->
    [one] hora
   *[other] horas
}
minutes_label = { $count ->
    [one] minuto
   *[other] minutos
}

# -----------------------------------
#         Writeback / Editing
# -----------------------------------
edit-warning =
    .title = Antes de editar
    .body = Asegúrate de que el libro esté cerrado en KoReader y haya estado cerrado el tiempo suficiente para que cualquier sincronización de archivos (por ejemplo, Syncthing) se complete. KoReader sobrescribe el archivo de metadatos cuando un libro está abierto. Si guardas cambios aquí mientras el libro sigue abierto (o antes de que el último archivo sidecar se haya sincronizado) tus cambios se perderán.
    .dismiss = No mostrar esta advertencia de nuevo
    .understood = Entendido
edit =
    .aria-label = Editar
save = Guardar
cancel = Cancelar
delete = Eliminar
no-review-available = Sin reseña disponible
    .hint-edit = Usa el botón de edición para agregar tu reseña y calificación.
    .hint-readonly = Las reseñas se pueden agregar directamente en KoReader.
add-review = Agregar reseña
delete-review = Eliminar reseña
add-note = Agregar nota
edit-note = Editar nota
edit-highlight = Edit highlight
change-passage = Change passage
change-passage-hint = Select the new passage in the book, then save.
save-passage = Save passage
passage-select = Select the passage to highlight.
passage-mismatch = This passage could not be matched to the book. The highlight was left unchanged.
create-highlight-hint = Add an optional note, then save this highlight.
save-highlight = Save highlight
toast-create-annotation-error = Failed to create highlight
delete-note = Eliminar nota
delete-highlight = Eliminar resaltado
delete-highlight-and-note = Eliminar resaltado y nota
delete-bookmark = Eliminar marcador
highlight-color =
    .aria-label = Color
highlight-drawer =
    .aria-label = Estilo
    .lighten = Resaltado
    .underscore = Subrayado
    .strikeout = Tachado
    .invert = Invertido

# -----------------------------------
#         Toast notifications
# -----------------------------------
toast-dismiss-label = Cerrar
toast-update-item-error = No se pudieron guardar los cambios
    .subtitle = Tus ediciones han sido revertidas.
toast-update-annotation-error = No se pudo actualizar la anotación
    .subtitle = Tus cambios han sido revertidos.
toast-delete-annotation-error = No se pudo eliminar la anotación
    .subtitle = Ha sido restaurada.

# -----------------------------------
#            Page Activity
# -----------------------------------
all-notes = Notas
notes-search-placeholder = Buscar resaltados, notas, libros...
notes-book-filter = Filtrar por libro
notes-book-search-placeholder = Buscar libros…
notes-empty = No se encontraron anotaciones
notes-empty-hint = Los resaltados y notas que agregues en KOReader aparecerán aquí.

page-activity = Actividad de páginas
    .select-reading = Seleccionar lectura
    .page = Página { $page }
    .unread = sin leer
    .visits = { $count ->
        [one] { $count } visita
       *[other] { $count } visitas
    }
    .highlights = { $count ->
        [one] { $count } subrayado
       *[other] { $count } subrayados
    }
    .bookmarks = { $count ->
        [one] { $count } marcador
       *[other] { $count } marcadores
    }
    .notes = { $count ->
        [one] { $count } nota
       *[other] { $count } notas
    }
    .of = de { $total }
    .pages-read = páginas leídas
    .no-data = No hay datos de lectura a nivel de página disponibles para este elemento.
    .legend-bookmark = Marcador
    .legend-chapter = Capítulo
    .info = Los números de página se ven afectados por las opciones de formato actuales del documento. A diferencia de otras partes de KoShelf, esta vista no admite el escalado sintético de páginas.
    .curve = Reading curve
    .curve-description = Daily minutes, and the furthest page reached by the end of each reading day.
    .curve-minutes = Minutes
    .curve-progress = Page
    .sittings = Sittings
    .sittings-description = The page range each recent sitting covered.
    .sitting-range = Pages { $start }–{ $end }

metadata-edit-stale = Los metadatos cambiaron durante la edición. Tu borrador se conserva. Cierra este editor y revisa los datos actuales antes de volver a editar.
metadata-backup-edit = Estos datos se recuperaron de una copia de seguridad de KOReader. Al guardar un cambio se restaurará el archivo principal de metadatos.

library-archived = Archivado
library-available = Disponible
library-all = Todos
library-availability = Disponibilidad
library-remove = Eliminar archivo guardado
library-remove-book-body = Este libro ya no aparecerá en tu biblioteca.
library-remove-comic-body = Este cómic ya no aparecerá en tu biblioteca.
library-remove-immediate = KoShelf eliminará inmediatamente el archivo guardado.
library-remove-forever = KoShelf conservará el archivo guardado en su carpeta de datos indefinidamente.
library-remove-days = { $days ->
    [one] KoShelf conservará el archivo guardado en su carpeta de datos durante un día antes de eliminarlo.
   *[other] KoShelf conservará el archivo guardado en su carpeta de datos durante { $days } días antes de eliminarlo.
}
library-remove-error = No se pudo quitar de la biblioteca. Actualiza la página e inténtalo de nuevo.
library-backup-pending = Los cambios se han guardado en el original. La copia de seguridad está pendiente y se volverá a intentar.

library-reading-status = Estado de lectura

# Custom metadata and covers
custom-edit-title = Editar detalles
custom-tab-status = Estado
custom-metadata = Metadatos
custom-cover = Portada
custom-override = Personalizado
custom-reset = Restablecer
custom-reset-original = Restaurar original
custom-metadata-reset-pending = Los metadatos originales se restaurarán al guardar.
custom-cover-reset-pending = La portada original se restaurará al guardar.
custom-cover-choose = Suelta una imagen aquí o haz clic para elegir
koreader-cache-notice =
    .title = Es posible que los cambios no aparezcan de inmediato
    .body = KOReader y algunos de sus complementos guardan en caché los detalles del libro, así que tu cambio puede no aparecer de inmediato en tu dispositivo.
    .step-refresh = En el explorador de archivos de KOReader, mantén pulsado el libro y elige «Actualizar información del libro en caché».
    .step-bookshelf = ¿Usas el complemento Bookshelf? Mantén pulsada la portada, abre la pestaña «Editar» y elige «Actualizar metadatos».
    .step-restart = Si sigue sin aparecer, reinicia KOReader.
    .step-repeat = ¿Sigue sin aparecer? Repite estos pasos unas cuantas veces más; a veces KOReader y sus complementos necesitan varios intentos para detectar el cambio.
    .dismiss = No volver a mostrar
    .ok = Entendido
custom-issues = Detalles de la fuente
custom-cover-preview = Vista previa de portada
custom-series-index-invalid = El número de serie debe ser un número, como 2 o 2.5.
custom-lists-help = Introduce un autor, una palabra clave o un identificador por línea. Un identificador tiene la forma isbn:9781234567890.
custom-edit-stale = La fuente ha cambiado. Cancela y vuelve a abrir el editor.
custom-edit-unavailable = Edición no disponible
custom-field-title = Título
custom-field-authors = Autores
custom-field-series = Serie
custom-field-series_index = Número de serie
custom-field-language = Idioma
custom-field-keywords = Palabras clave
custom-field-identifiers = Identificadores
custom-field-description = Descripción
custom-reason-writeback_disabled = Escritura desactivada
custom-reason-archived = Elemento archivado
custom-reason-inaccessible_custom_files = No se pueden leer los archivos personalizados
custom-saving = Guardando…


library-metadata = Metadatos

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
