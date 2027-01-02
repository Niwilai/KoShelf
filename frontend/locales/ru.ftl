# ===========================================
#      Russian (ru) — Base Language File
# ===========================================
# This is the base translation file for Russian, using Standard Russian (ru_RU).
# Regional variants (e.g., ru_UA.ftl) should only override keys that differ.
#
# LOCALE HIERARCHY:
#   1. Regional variant (e.g., ru_UA.ftl) — sparse, only differences
#   2. Base language (this file) — complete translations
#   3. English fallback (en.ftl) — ultimate fallback for all languages
#
# NEW KEYS: Always add new translation keys to en.ftl first, then other bases.

# Machine-readable metadata (used by --list-languages)
-lang-code = ru
-lang-name = Русский (Россия)
-lang-dialect = ru_RU

# -----------------------------------
#           Navigation & Shared
# -----------------------------------
books = Книги
comics = Комиксы
statistics = Статистика
calendar = Календарь
recap = Итоги
collections = Коллекции
collections-empty = Коллекций пока нет
settings = Настройки
github = GitHub
reading-companion = Помощник чтения
# Used in footer/sidebar for update time
last-updated = Последнее обновление
view-details = Подробнее

# -----------------------------------
#             Settings
# -----------------------------------
appearance-setting = Оформление
theme-setting = Тема
    .description = Выберите внешний вид KoShelf. Авто следует системной теме.
    .option-auto = Авто
    .option-light = Светлая
    .option-dark = Темная
prefetch-setting = Предзагрузка ссылок
    .description = Предварительно загружайте страницы при наведении, фокусе или касании ссылок, чтобы навигация ощущалась быстрее.
    .option-enabled = Включено
    .option-disabled = Выключено
    .connection-note = Примечание: предзагрузка все равно автоматически отключается при ограниченном соединении (например, режим экономии трафика или более медленные мобильные сети).
language-setting = Язык
    .hint = Задаёт язык для всех переводов интерфейса.
region-setting = Регион
    .hint = Влияет на формат дат и чисел.
    .preview-date = Предпросмотр Дата
    .preview-number = Предпросмотр Число
    .majority-group = Регионы с языковым большинством
    .all-group = Все поддерживаемые регионы

# -----------------------------------
#         Authentication
# -----------------------------------
login = Войти
    .title = Войдите в { $site }
    .password = Пароль
    .submit = Войти
    .error = Неверный пароль
    .rate-limited = Слишком много попыток. Попробуйте снова чуть позже.
change-password = Сменить пароль
    .setting = Пароль
    .current = Текущий пароль
    .new = Новый пароль
    .confirm = Подтвердите пароль
    .changed = Пароль успешно изменен
    .too-short = Пароль должен содержать не менее { $min } символов
    .mismatch = Пароли не совпадают
    .incorrect = Неверный текущий пароль
    .current-placeholder = Введите текущий пароль
    .new-placeholder = Мин. 8 символов
    .new-hint = Должен содержать не менее 8 символов
    .confirm-placeholder = Повторите новый пароль
session-management =
    .setting = Сеансы
    .current = Текущий сеанс
    .this-device = Это устройство
    .last-active = Последняя активность
    .revoke = Отозвать
    .revoke-confirm = Отозвать этот сеанс?
    .revoked = Сеанс отозван
    .device-info = { $browser } на { $os }
    .logout = Выйти

# -----------------------------------
#        Book List & Library
# -----------------------------------
search-placeholder = Поиск книги, автора, серии...
filter =
    .aria-label = Фильтр книг
    .all = Все
    .all-aria = { filter.aria-label } - Текущий: { filter.all }
    .reading = { status.reading }
    .reading-aria = { filter.aria-label } - Текущий: { filter.reading }
    .completed = { status.completed }
    .completed-aria = { filter.aria-label } - Текущий: { filter.completed }
    .unread = { status.unread }
    .unread-aria = { filter.aria-label } - Текущий: { filter.unread }
    .on-hold = { status.on-hold }
    .on-hold-aria = { filter.aria-label } - Текущий: { filter.on-hold }
    .did-not-finish = { status.did-not-finish }
    .did-not-finish-aria = { filter.aria-label } - Текущий: { filter.did-not-finish }
no-books-found = Книги не найдены
no-books-match = Нет книг, соответствующих вашему поиску или фильтру.
try-adjusting = Попробуйте изменить критерии поиска или фильтра
status =
    .reading = Читаю сейчас
    .reading-short = Читаю
    .on-hold = Отложено
    .did-not-finish = Не дочитано
    .completed = Прочитано
    .completed-short = Завершено
    .unread = Не прочитано
book-label = { $count ->
    [one] Книга
    [few] Книги
    [many] Книг
   *[other] Книг
}
comic-label = { $count ->
    [one] Комикс
    [few] Комикса
    [many] Комиксов
   *[other] Комиксов
}
books-finished = { $count ->
    [one] { book-label } прочитана
    [few] { book-label } прочитаны
    [many] { book-label } прочитано
   *[other] { book-label } прочитано
}
comics-finished = { $count ->
    [one] { comic-label } прочитан
    [few] { comic-label } прочитаны
    [many] { comic-label } прочитано
   *[other] { comic-label } прочитано
}
unknown-book = Неизвестная книга
unknown-author = Неизвестный автор
by = автор
book-overview = Обзор книги
comic-overview = Обзор комикса

# -----------------------------------
#            Book Details
# -----------------------------------
description = Описание
publisher = Издательство
series = Серия
genres = Жанры
language = Язык
goodreads-rating = Goodreads
goodreads-ratings-count = { $count ->
    [one] { $count } оценка
    [few] { $count } оценки
    [many] { $count } оценок
   *[other] { $count } оценок
}
book-identifiers = Идентификаторы книги
my-review = Мой отзыв
my-note = Моя заметка
highlights = Выделения
highlights-label = { $count ->
    [one] Выделение
    [few] Выделения
    [many] Выделений
   *[other] Выделений
}
notes-label = { $count ->
    [one] Заметка
    [few] Заметки
    [many] Заметок
   *[other] Заметок
}
bookmarks = Закладки
page-bookmark = Закладка страницы
highlights-quotes = Выделения и цитаты
additional-information = Дополнительная информация
reading-progress = Прогресс чтения
library-card-annotations = { $count ->
    [one] { $count } аннотация
    [few] { $count } аннотации
    [many] { $count } аннотаций
   *[other] { $count } аннотаций
}
library-card-progress = { $percent }%
page-number = Страница { $count }
last-read = Последнее чтение
pages = { $count ->
    [one] { $count } страница
    [few] { $count } страницы
    [many] { $count } страниц
   *[other] { $count } страниц
}
pages-label = { $count ->
    [one] Страница
    [few] Страницы
    [many] Страниц
   *[other] Страниц
}

# -----------------------------------
#       Statistics & Progress
# -----------------------------------
reading-statistics = Статистика чтения
overall-statistics = Общая статистика
weekly-statistics = Недельная статистика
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
yearly-statistics = Годовая статистика
total-read-time = Общее время чтения
total-pages-read = Всего прочитано страниц
pages-per-hour = Страниц/час
# Abbreviation for Pages Per Hour
pph-abbreviation = стр/ч
# Estimated time remaining to finish an in-progress book
estimated-time-left = Осталось времени
reading-sessions-label = { $count ->
    [one] Сессия чтения
    [few] Сессии чтения
    [many] Сессий чтения
   *[other] Сессий чтения
}
session =
    .longest = Самая длинная сессия
    .average = Средняя сессия
# Suffix for average session duration (e.g. '/avg session')
avg-session-suffix = /сред. сессия
streak =
    .current = Текущая серия
    .longest = Самая длинная серия
reading-streak = Серия чтения
average-time-day = Среднее время/день
average-pages-day = Средние страницы/день
most-pages-in-day = Больше всего страниц за день
longest-daily-reading = Самое длинное чтение за день
reading-completions = Завершённые чтения
completed-books = Завершённые книги
statistics-from-koreader = Статистика из сессий чтения KoReader.
reading-time = Время чтения
pages-read = Прочитано страниц
units-days = { $count ->
    [one] { $count } день
    [few] { $count } дня
    [many] { $count } дней
   *[other] { $count } дней
}
units-sessions = { $count ->
    [one] { $count } сессия
    [few] { $count } сессии
    [many] { $count } сессий
   *[other] { $count } сессий
}

# -----------------------------------
#               Recap
# -----------------------------------
my-reading-recap = Мои итоги чтения KoShelf
share = Поделиться
    .recap-label = Поделиться изображением итогов
download = Скачать
    .recap-label = Скачать изображение итогов
recap-story = История
    .details = 1260 x 2240 — Вертикальный 9:16
recap-square = Квадрат
    .details = 1500 x 1500 — Квадрат 1:1
recap-banner = Баннер
    .details = 2400 x 1260 — Горизонтальный 2:1
best-month = Лучший месяц
active-days = { $count ->
    [one] Активный день
    [few] Активных дня
    [many] Активных дней
   *[other] Активных дней
}
active-days-tooltip = { $count ->
    [one] активный день
    [few] активных дня
    [many] активных дней
   *[other] активных дней
}
toggle =
    .hide = Скрыть
    .show = Показать
less = Меньше
more = Больше
period = Период
sessions = Сессии
yearly-summary = Итог { $count } года
recap-empty =
    .nothing-here = Пока ничего нет
    .try-switching = Попробуйте изменить область или год выше.
    .finish-reading = Завершите чтение в KoReader, чтобы увидеть ваши итоги.
    .info-question = Почему мои итоги не отображаются?
    .info-answer = KoShelf использует статистику чтения для определения завершений книг и комиксов, что позволяет отслеживать перечитывания. Простое пометка книги как "завершённой" без данных о чтении не приведёт к её появлению здесь.
stats-empty =
    .nothing-here = Пока ничего нет
    .start-reading = Начните читать в KoReader, чтобы увидеть вашу статистику здесь.
    .info-question = Как работает отслеживание чтения?
    .info-answer = KoReader автоматически отслеживает ваши сессии чтения, включая потраченное время и прочитанные страницы. Синхронизируйте базу данных статистики с KoShelf, чтобы увидеть вашу активность визуализированной здесь.
error-state =
    .title = Что-то пошло не так
    .description =
        Не удалось загрузить данные.
        Пожалуйста, попробуйте ещё раз.
    .not-found-title = Не найдено
    .not-found-description = Страница, которую вы ищете, не существует или была удалена.
    .connection-title = Ошибка подключения
    .connection-description =
        Не удалось связаться с сервером.
        Проверьте подключение и попробуйте снова.
    .file-unavailable-title = Файл книги недоступен
    .file-unavailable-description = Данные книги найдены, но файл книги отсутствует.
    .retry = Попробовать снова
    .go-to-list = Открыть {$collection}
    .crash-title = Что-то пошло не так
    .crash-description = При отображении этой страницы произошла непредвиденная ошибка.
    .crash-report = Сообщить о проблеме

# Navigation and sorting
library-sort =
    .last-opened = Сортировка: Последнее открытие
    .alphabetical = Сортировка: А–Я
    .goodreads = Сортировка: Goodreads
sort-order =
    .aria-label-toggle = Переключить порядок сортировки
    .newest-first = { sort-order.aria-label-toggle } - Текущий: Сначала новые
    .oldest-first = { sort-order.aria-label-toggle } - Текущий: Сначала старые
    .page-ascending = { sort-order.aria-label-toggle } - Текущий: по номеру страницы по возрастанию
    .page-descending = { sort-order.aria-label-toggle } - Текущий: по номеру страницы по убыванию
previous-month =
    .aria-label = Предыдущий месяц
next-month =
    .aria-label = Следующий месяц
search =
    .aria-label = Поиск
close-search =
    .aria-label = Закрыть поиск
go-back =
    .aria-label = Назад

# -----------------------------------
#              Reader
# -----------------------------------
reader =
    .title = Читалка
    .loading = Загрузка книги…
    .previous-page = Предыдущая страница
    .next-page = Следующая страница
    .contents = Содержание
open-at-annotation = Открыть на аннотации
open-in-reader = Открыть
    .aria-label = Открыть в читалке
reader-settings =
    .label = Настройки
    .aria-label = Настройки отображения
    .typography = Типографика
    .margins = Отступы
reader-font-size = Размер шрифта
    .decrease-aria = Уменьшить размер шрифта
    .increase-aria = Увеличить размер шрифта
reader-line-spacing = Межстрочный интервал
    .decrease-aria = Уменьшить межстрочный интервал
    .increase-aria = Увеличить межстрочный интервал
reader-word-spacing = Межсловный интервал
    .decrease-aria = Уменьшить межсловный интервал
    .increase-aria = Увеличить межсловный интервал
reader-hyphenation = Переносы
reader-floating-punctuation = Висячая пунктуация
reader-embedded-fonts = Встроенные шрифты
reader-left-margin = Левый отступ
    .decrease-aria = Уменьшить левый отступ
    .increase-aria = Увеличить левый отступ
reader-right-margin = Правый отступ
    .decrease-aria = Уменьшить правый отступ
    .increase-aria = Увеличить правый отступ
reader-top-margin = Верхний отступ
    .decrease-aria = Уменьшить верхний отступ
    .increase-aria = Увеличить верхний отступ
reader-bottom-margin = Нижний отступ
    .decrease-aria = Уменьшить нижний отступ
    .increase-aria = Увеличить нижний отступ
reader-mode =
    .auto = Книга
    .on = Вкл
    .off = Выкл
reader-reset =
    .book = Настройки книги
    .book-aria = Вернуть синхронизированные настройки отображения книги
    .defaults = Сбросить по умолчанию
    .defaults-aria = Сбросить настройки отображения читалки по умолчанию
reader-drawer =
    .label = Навигация
    .aria-label = Панель навигации по книге
reader-no-toc = Оглавление недоступно
    .description = В этом файле нет маркеров глав.
reader-no-highlights = Пока нет выделений
    .description = Выделения, которые вы добавите в KoReader, появятся здесь.
reader-no-bookmarks = Пока нет закладок
    .description = Закладки, которые вы добавите в KoReader, появятся здесь.
select-month = Выбрать месяц

# -----------------------------------
#           Time & Dates
# -----------------------------------
weekday =
    .mon = Пн
    .tue = Вт
    .wed = Ср
    .thu = Чт
    .fri = Пт
    .sat = Сб
    .sun = Вс

units =
    .w = нед
    .d = д
    .h = ч
    .m = мин
    .s = s
today = Сегодня
of-the-year = года
of = из
last = Последний

# Time unit labels (standalone word forms for displaying after numbers)
days_label = { $count ->
    [one] день
    [few] дня
    [many] дней
   *[other] дней
}
hours_label = { $count ->
    [one] час
    [few] часа
    [many] часов
   *[other] часов
}
minutes_label = { $count ->
    [one] минута
    [few] минуты
    [many] минут
   *[other] минут
}

# -----------------------------------
#         Writeback / Editing
# -----------------------------------
edit-warning =
    .title = Перед редактированием
    .body = Убедитесь, что книга закрыта в KoReader и была закрыта достаточно долго, чтобы синхронизация файлов (например, Syncthing) завершилась. KoReader перезаписывает файл метаданных, когда книга открыта. Если вы сохраните изменения здесь, пока книга ещё открыта (или до того, как последний sidecar-файл синхронизировался) ваши изменения будут потеряны.
    .dismiss = Больше не показывать это предупреждение
    .understood = Понятно
edit =
    .aria-label = Редактировать
save = Сохранить
cancel = Отмена
delete = Удалить
no-review-available = Рецензия отсутствует
    .hint-edit = Используйте кнопку редактирования, чтобы добавить рецензию и оценку.
    .hint-readonly = Рецензии можно добавлять непосредственно в KoReader.
add-review = Добавить рецензию
delete-review = Удалить рецензию
add-note = Добавить заметку
edit-note = Редактировать заметку
edit-highlight = Edit highlight
change-passage = Change passage
change-passage-hint = Select the new passage in the book, then save.
save-passage = Save passage
passage-select = Select the passage to highlight.
passage-mismatch = This passage could not be matched to the book. The highlight was left unchanged.
create-highlight-hint = Add an optional note, then save this highlight.
save-highlight = Save highlight
toast-create-annotation-error = Failed to create highlight
delete-note = Удалить заметку
delete-highlight = Удалить выделение
delete-highlight-and-note = Удалить выделение и заметку
delete-bookmark = Удалить закладку
highlight-color =
    .aria-label = Цвет
highlight-drawer =
    .aria-label = Стиль
    .lighten = Выделение
    .underscore = Подчёркивание
    .strikeout = Зачёркивание
    .invert = Инверсия

# -----------------------------------
#         Toast notifications
# -----------------------------------
toast-dismiss-label = Закрыть
toast-update-item-error = Не удалось сохранить изменения
    .subtitle = Ваши правки были отменены.
toast-update-annotation-error = Не удалось обновить аннотацию
    .subtitle = Ваши изменения были отменены.
toast-delete-annotation-error = Не удалось удалить аннотацию
    .subtitle = Она была восстановлена.

# -----------------------------------
#            Page Activity
# -----------------------------------
all-notes = Заметки
notes-search-placeholder = Поиск выделений, заметок, книг...
notes-book-filter = Фильтр по книге
notes-book-search-placeholder = Поиск книг…
notes-empty = Аннотации не найдены
notes-empty-hint = Выделения и заметки, добавленные в KOReader, появятся здесь.

page-activity = Активность по страницам
    .select-reading = Выбрать прочтение
    .page = Страница { $page }
    .unread = не прочитано
    .visits = { $count ->
        [one] { $count } посещение
        [few] { $count } посещения
       *[other] { $count } посещений
    }
    .highlights = { $count ->
        [one] { $count } выделение
        [few] { $count } выделения
       *[other] { $count } выделений
    }
    .bookmarks = { $count ->
        [one] { $count } закладка
        [few] { $count } закладки
       *[other] { $count } закладок
    }
    .notes = { $count ->
        [one] { $count } заметка
        [few] { $count } заметки
       *[other] { $count } заметок
    }
    .of = из { $total }
    .pages-read = прочитано страниц
    .no-data = Для этого элемента отсутствуют данные о чтении на уровне страниц.
    .legend-bookmark = Закладка
    .legend-chapter = Глава
    .info = Номера страниц зависят от текущих параметров форматирования документа. В отличие от других разделов KoShelf, это представление не поддерживает синтетическое масштабирование страниц.
    .curve = Reading curve
    .curve-description = Daily minutes, and the furthest page reached by the end of each reading day.
    .curve-minutes = Minutes
    .curve-progress = Page
    .sittings = Sittings
    .sittings-description = The page range each recent sitting covered.
    .sitting-range = Pages { $start }–{ $end }

metadata-edit-stale = Метаданные изменились во время редактирования. Черновик сохранён. Закройте редактор и проверьте актуальные данные перед повторным редактированием.
metadata-backup-edit = Эти данные восстановлены из резервной копии KOReader. При сохранении изменений будет восстановлен основной файл метаданных.

library-archived = В архиве
library-available = Доступно
library-all = Все
library-availability = Доступность
library-remove = Удалить архив
library-remove-book-body = Эта книга больше не будет отображаться в вашей библиотеке.
library-remove-comic-body = Этот комикс больше не будет отображаться в вашей библиотеке.
library-remove-immediate = KoShelf сразу удалит архив.
library-remove-forever = KoShelf будет бессрочно хранить архив в своей папке данных.
library-remove-days = { $days ->
    [one] KoShelf будет хранить архив в своей папке данных { $days } день, а затем удалит его.
    [few] KoShelf будет хранить архив в своей папке данных { $days } дня, а затем удалит его.
    [many] KoShelf будет хранить архив в своей папке данных { $days } дней, а затем удалит его.
   *[other] KoShelf будет хранить архив в своей папке данных { $days } дня, а затем удалит его.
}
library-remove-error = Не удалось убрать из библиотеки. Обновите страницу и попробуйте снова.
library-backup-pending = Изменения сохранены в исходном файле. Резервное копирование ещё не завершено; попытка будет повторена.

library-reading-status = Статус чтения

# Custom metadata and covers
custom-edit-title = Изменить сведения
custom-tab-status = Статус
custom-metadata = Метаданные
custom-cover = Обложка
custom-override = Переопределено
custom-reset = Сбросить
custom-reset-original = Восстановить исходное
custom-metadata-reset-pending = Исходные метаданные будут восстановлены при сохранении.
custom-cover-reset-pending = Исходная обложка будет восстановлена при сохранении.
custom-cover-choose = Перетащите изображение сюда или нажмите, чтобы выбрать
koreader-cache-notice =
    .title = Изменения могут появиться не сразу
    .body = KOReader и некоторые его плагины кешируют сведения о книгах, поэтому изменение может появиться на устройстве не сразу.
    .step-refresh = В файловом браузере KOReader нажмите и удерживайте книгу и выберите «Обновить кешированную информацию о книге».
    .step-bookshelf = Пользуетесь плагином Bookshelf? Нажмите и удерживайте обложку, откройте вкладку «Изменить» и выберите «Обновить метаданные».
    .step-restart = Если изменение так и не появилось, перезапустите KOReader.
    .step-repeat = Всё ещё не видно? Повторите эти шаги ещё несколько раз: иногда KOReader и его плагинам нужно несколько попыток, чтобы подхватить изменение.
    .dismiss = Больше не показывать
    .ok = Понятно
custom-issues = Сведения об источнике
custom-cover-preview = Предпросмотр обложки
custom-series-index-invalid = Номер в серии должен быть числом, например 2 или 2.5.
custom-lists-help = Укажите каждого автора, ключевое слово или идентификатор на отдельной строке. Идентификатор записывается как isbn:9781234567890.
custom-edit-stale = Источник изменился. Отмените изменения и откройте редактор заново.
custom-edit-unavailable = Редактирование недоступно
custom-field-title = Название
custom-field-authors = Авторы
custom-field-series = Серия
custom-field-series_index = Номер в серии
custom-field-language = Язык
custom-field-keywords = Ключевые слова
custom-field-identifiers = Идентификаторы
custom-field-description = Описание
custom-reason-writeback_disabled = Запись отключена
custom-reason-archived = Архивный элемент
custom-reason-inaccessible_custom_files = Не удалось прочитать пользовательские файлы
custom-saving = Сохранение…


library-metadata = Метаданные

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
