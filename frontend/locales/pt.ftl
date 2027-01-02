# ===========================================
#      Portuguese (pt) — Base Language File
# ===========================================
# This is the base translation file for Portuguese, using Brazilian Portuguese (pt_BR).
# Regional variants (e.g., pt_PT.ftl) should only override keys that differ.
#
# LOCALE HIERARCHY:
#   1. Regional variant (e.g., pt_PT.ftl) — sparse, only differences
#   2. Base language (this file) — complete translations
#   3. English fallback (en.ftl) — ultimate fallback for all languages
#
# NEW KEYS: Always add new translation keys to en.ftl first, then other bases.

# Machine-readable metadata (used by --list-languages)
-lang-code = pt
-lang-name = Português (Brasil)
-lang-dialect = pt_BR

# -----------------------------------
#           Navigation & Shared
# -----------------------------------
books = Livros
comics = Quadrinhos
statistics = Estatísticas
calendar = Calendário
recap = Retrospectiva
collections = Coleções
collections-empty = Ainda não há coleções
settings = Configurações
github = GitHub
reading-companion = Companheiro de Leitura
# Used in footer/sidebar for update time
last-updated = Última atualização
view-details = Ver Detalhes

# -----------------------------------
#             Settings
# -----------------------------------
appearance-setting = Aparência
theme-setting = Tema
    .description = Escolha como o KoShelf deve aparecer. Automático segue a preferência do seu sistema.
    .option-auto = Automático
    .option-light = Claro
    .option-dark = Escuro
prefetch-setting = Pré-carregamento de links
    .description = Pré-carrega páginas ao passar o mouse, focar ou tocar em links para deixar a navegação mais rápida.
    .option-enabled = Ativado
    .option-disabled = Desativado
    .connection-note = Observação: o pré-carregamento ainda é ignorado automaticamente quando a conexão está limitada (por exemplo, Economia de dados ou redes móveis mais lentas).
language-setting = Idioma
    .hint = Define o idioma utilizado para todas as traduções da interface.
region-setting = Região
    .hint = Afeta a formatação de datas e números.
    .preview-date = Pré-visualização Data
    .preview-number = Pré-visualização Número
    .majority-group = Regiões de maioria linguística
    .all-group = Todas as regiões compatíveis

# -----------------------------------
#         Authentication
# -----------------------------------
login = Iniciar sessão
    .title = Entre no { $site }
    .password = Palavra-passe
    .submit = Entrar
    .error = Palavra-passe inválida
    .rate-limited = Muitas tentativas. Tente novamente em breve.
change-password = Alterar palavra-passe
    .setting = Palavra-passe
    .current = Palavra-passe atual
    .new = Nova palavra-passe
    .confirm = Confirmar palavra-passe
    .changed = Palavra-passe alterada com sucesso
    .too-short = A palavra-passe deve ter pelo menos { $min } caracteres
    .mismatch = As palavras-passe não coincidem
    .incorrect = Palavra-passe atual incorreta
    .current-placeholder = Insira a palavra-passe atual
    .new-placeholder = Mín. 8 caracteres
    .new-hint = Deve ter pelo menos 8 caracteres
    .confirm-placeholder = Reinsira a nova palavra-passe
session-management =
    .setting = Sessões
    .current = Sessão atual
    .this-device = Este dispositivo
    .last-active = Última atividade
    .revoke = Revogar
    .revoke-confirm = Revogar esta sessão?
    .revoked = Sessão revogada
    .device-info = { $browser } em { $os }
    .logout = Terminar sessão

# -----------------------------------
#        Book List & Library
# -----------------------------------
search-placeholder = Buscar livro, autor, série...
filter =
    .aria-label = Filtrar livros
    .all = Todos
    .all-aria = { filter.aria-label } - Atual: { filter.all }
    .reading = { status.reading }
    .reading-aria = { filter.aria-label } - Atual: { filter.reading }
    .completed = { status.completed }
    .completed-aria = { filter.aria-label } - Atual: { filter.completed }
    .unread = { status.unread }
    .unread-aria = { filter.aria-label } - Atual: { filter.unread }
    .on-hold = { status.on-hold }
    .on-hold-aria = { filter.aria-label } - Atual: { filter.on-hold }
    .did-not-finish = { status.did-not-finish }
    .did-not-finish-aria = { filter.aria-label } - Atual: { filter.did-not-finish }
no-books-found = Nenhum livro encontrado
no-books-match = Nenhum livro corresponde aos seus critérios de busca ou filtro.
try-adjusting = Tente ajustar sua busca ou filtros
status =
    .reading = Lendo Atualmente
    .reading-short = A ler
    .on-hold = Em Espera
    .did-not-finish = Não terminei
    .completed = Concluído
    .completed-short = Concluído
    .unread = Não lido
book-label = { $count ->
    [one] Livro
   *[other] Livros
}
comic-label = { $count ->
    [one] Banda desenhada
   *[other] Bandas desenhadas
}
books-finished = { $count ->
    [one] { book-label } Terminado
   *[other] { book-label } Terminados
}
comics-finished = { $count ->
    [one] { comic-label } Terminada
   *[other] { comic-label } Terminadas
}
unknown-book = Livro Desconhecido
unknown-author = Autor Desconhecido
by = por
book-overview = Visão Geral
comic-overview = Visão Geral da Banda Desenhada

# -----------------------------------
#            Book Details
# -----------------------------------
description = Descrição
publisher = Editora
series = Série
genres = Gêneros
language = Idioma
goodreads-rating = Goodreads
goodreads-ratings-count = { $count ->
    [one] { $count } avaliação
   *[other] { $count } avaliações
}
book-identifiers = Identificadores
my-review = Minha Resenha
my-note = Minha Nota
highlights = Destaques
highlights-label = { $count ->
    [one] Destaque
   *[other] Destaques
}
notes-label = { $count ->
    [one] Nota
   *[other] Notas
}
bookmarks = Marcadores
page-bookmark = Marcador de Página
highlights-quotes = Destaques & Citações
additional-information = Informações Adicionais
reading-progress = Progresso de Leitura
library-card-annotations = { $count ->
    [one] { $count } anotação
   *[other] { $count } anotações
}
library-card-progress = { $percent }%
page-number = Página { $count }
last-read = Última Leitura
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
reading-statistics = Estatísticas de Leitura
overall-statistics = Estatísticas Gerais
weekly-statistics = Estatísticas Semanais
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
yearly-statistics = Estatísticas Anuais
total-read-time = Tempo Total de Leitura
total-pages-read = Total de Páginas Lidas
pages-per-hour = Páginas/Hora
# Abbreviation for Pages Per Hour
pph-abbreviation = pph
# Estimated time remaining to finish an in-progress book
estimated-time-left = Tempo restante
reading-sessions-label = { $count ->
    [one] Sessão de Leitura
   *[other] Sessões de Leitura
}
session =
    .longest = Sessão Mais Longa
    .average = Sessão Média
# Suffix for average session duration (e.g. '/avg session')
avg-session-suffix = /sessão média
streak =
    .current = Sequência Atual
    .longest = Maior Sequência
reading-streak = Sequência de Leitura
average-time-day = Tempo Médio/Dia
average-pages-day = Média de Páginas/Dia
most-pages-in-day = Mais Páginas em um Dia
longest-daily-reading = Maior Leitura Diária
reading-completions = Leituras Concluídas
completed-books = Livros Concluídos
statistics-from-koreader = Estatísticas das sessões de leitura do KoReader.
reading-time = Tempo de Leitura
pages-read = Páginas Lidas
units-days = { $count ->
    [one] { $count } dia
   *[other] { $count } dias
}
units-sessions = { $count ->
    [one] { $count } sessão
   *[other] { $count } sessões
}

# -----------------------------------
#               Recap
# -----------------------------------
my-reading-recap = Minha Retrospectiva KoShelf
share = Compartilhar
    .recap-label = Compartilhar Imagem
download = Baixar
    .recap-label = Baixar Imagem
recap-story = Story
    .details = 1260 x 2240 — Vertical 9:16
recap-square = Quadrado
    .details = 1500 x 1500 — Quadrado 1:1
recap-banner = Banner
    .details = 2400 x 1260 — Horizontal 2:1
best-month = Melhor Mês
active-days = { $count ->
    [one] Dia Ativo
   *[other] Dias Ativos
}
active-days-tooltip = { $count ->
    [one] dia ativo
   *[other] dias ativos
}
toggle =
    .hide = Ocultar
    .show = Mostrar
less = Menos
more = Mais
period = Período
sessions = Sessões
yearly-summary = Resumo Anual { $count }
recap-empty =
    .nothing-here = Nada aqui ainda
    .try-switching = Tente mudar o escopo ou o ano acima.
    .finish-reading = Termine de ler no KoReader para ver seu resumo.
    .info-question = Por que meu resumo não está aparecendo?
    .info-answer = O KoShelf usa estatísticas de leitura para detectar conclusões, o que permite o rastreamento de releituras. Apenas marcar um livro como "concluído" sem dados de leitura não fará com que ele apareça aqui.
stats-empty =
    .nothing-here = Nada aqui ainda
    .start-reading = Comece a ler com o KoReader para ver suas estatísticas aqui.
    .info-question = Como funciona o rastreamento de leitura?
    .info-answer = O KoReader rastreia automaticamente suas sessões de leitura, incluindo tempo gasto e páginas lidas. Sincronize seu banco de dados de estatísticas com o KoShelf para ver sua atividade visualizada aqui.
error-state =
    .title = Algo deu errado
    .description =
        Não foi possível carregar os dados.
        Por favor, tente novamente.
    .not-found-title = Não encontrado
    .not-found-description = A página que você procura não existe ou foi removida.
    .connection-title = Falha na conexão
    .connection-description =
        Não foi possível contactar o servidor.
        Verifique sua conexão e tente novamente.
    .file-unavailable-title = Arquivo do livro indisponível
    .file-unavailable-description = Os detalhes do livro foram encontrados, mas o arquivo do livro está ausente.
    .retry = Tentar novamente
    .go-to-list = Ir para {$collection}
    .crash-title = Algo deu errado
    .crash-description = Ocorreu um erro inesperado ao renderizar esta página.
    .crash-report = Reportar problema

# Navigation and sorting
library-sort =
    .last-opened = Ordem: Último aberto
    .alphabetical = Ordem: A–Z
    .goodreads = Ordem: Goodreads
sort-order =
    .aria-label-toggle = Alternar ordem
    .newest-first = { sort-order.aria-label-toggle } - Atual: Mais Recentes Primeiro
    .oldest-first = { sort-order.aria-label-toggle } - Atual: Mais Antigos Primeiro
    .page-ascending = { sort-order.aria-label-toggle } - Atual: Número da página em ordem crescente
    .page-descending = { sort-order.aria-label-toggle } - Atual: Número da página em ordem decrescente
previous-month =
    .aria-label = Mês anterior
next-month =
    .aria-label = Próximo mês
search =
    .aria-label = Buscar
close-search =
    .aria-label = Fechar busca
go-back =
    .aria-label = Voltar

# -----------------------------------
#              Reader
# -----------------------------------
reader =
    .title = Leitor
    .loading = A carregar livro…
    .previous-page = Página anterior
    .next-page = Próxima página
    .contents = Conteúdo
open-at-annotation = Abrir na anotação
open-in-reader = Abrir
    .aria-label = Abrir no leitor
reader-settings =
    .label = Definições
    .aria-label = Configurações de exibição
    .typography = Tipografia
    .margins = Margens
reader-font-size = Tamanho da fonte
    .decrease-aria = Diminuir tamanho da fonte
    .increase-aria = Aumentar tamanho da fonte
reader-line-spacing = Espaçamento entre linhas
    .decrease-aria = Diminuir espaçamento entre linhas
    .increase-aria = Aumentar espaçamento entre linhas
reader-word-spacing = Espaçamento entre palavras
    .decrease-aria = Diminuir espaçamento entre palavras
    .increase-aria = Aumentar espaçamento entre palavras
reader-hyphenation = Hifenização
reader-floating-punctuation = Pontuação flutuante
reader-embedded-fonts = Fontes incorporadas
reader-left-margin = Margem esquerda
    .decrease-aria = Diminuir margem esquerda
    .increase-aria = Aumentar margem esquerda
reader-right-margin = Margem direita
    .decrease-aria = Diminuir margem direita
    .increase-aria = Aumentar margem direita
reader-top-margin = Margem superior
    .decrease-aria = Diminuir margem superior
    .increase-aria = Aumentar margem superior
reader-bottom-margin = Margem inferior
    .decrease-aria = Diminuir margem inferior
    .increase-aria = Aumentar margem inferior
reader-mode =
    .auto = Livro
    .on = Ativado
    .off = Desativado
reader-reset =
    .book = Usar configurações do livro
    .book-aria = Restaurar para as configurações de exibição sincronizadas do livro
    .defaults = Restaurar padrões
    .defaults-aria = Restaurar as configurações de exibição do leitor para os padrões
reader-drawer =
    .label = Navegação
    .aria-label = Painel de navegação do livro
reader-no-toc = Nenhum sumário disponível
    .description = Este ficheiro não inclui marcadores de capítulo.
reader-no-highlights = Ainda não há destaques
    .description = Os destaques que adicionar no KoReader aparecerão aqui.
reader-no-bookmarks = Ainda não há marcadores
    .description = Os marcadores que adicionar no KoReader aparecerão aqui.
select-month = Selecionar mês

# -----------------------------------
#           Time & Dates
# -----------------------------------
weekday =
    .mon = Seg
    .tue = Ter
    .wed = Qua
    .thu = Qui
    .fri = Sex
    .sat = Sáb
    .sun = Dom

units =
    .w = sem
    .d = d
    .h = h
    .m = m
    .s = s
today = Hoje
of-the-year = do ano
of = de
last = Último

# Time unit labels (standalone word forms for displaying after numbers)
days_label = { $count ->
    [one] dia
   *[other] dias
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
    .body = Certifique-se de que o livro está fechado no KoReader e que ficou fechado tempo suficiente para que qualquer sincronização de ficheiros (por exemplo, Syncthing) tenha sido concluída. O KoReader sobrescreve o ficheiro de metadados quando um livro está aberto. Se guardar alterações aqui enquanto o livro ainda estiver aberto (ou antes de o último ficheiro sidecar ter sido sincronizado) as suas alterações serão perdidas.
    .dismiss = Não mostrar este aviso novamente
    .understood = Entendido
edit =
    .aria-label = Editar
save = Guardar
cancel = Cancelar
delete = Eliminar
no-review-available = Sem avaliação disponível
    .hint-edit = Use o botão de edição para adicionar a sua avaliação e classificação.
    .hint-readonly = As avaliações podem ser adicionadas diretamente no KoReader.
add-review = Adicionar avaliação
delete-review = Eliminar avaliação
add-note = Adicionar nota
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
delete-highlight = Eliminar destaque
delete-highlight-and-note = Eliminar destaque e nota
delete-bookmark = Eliminar marcador
highlight-color =
    .aria-label = Cor
highlight-drawer =
    .aria-label = Estilo
    .lighten = Destaque
    .underscore = Sublinhado
    .strikeout = Riscado
    .invert = Invertido

# -----------------------------------
#         Toast notifications
# -----------------------------------
toast-dismiss-label = Dispensar
toast-update-item-error = Não foi possível guardar as alterações
    .subtitle = As suas edições foram revertidas.
toast-update-annotation-error = Não foi possível atualizar a anotação
    .subtitle = As suas alterações foram revertidas.
toast-delete-annotation-error = Não foi possível eliminar a anotação
    .subtitle = Foi restaurada.

# -----------------------------------
#            Page Activity
# -----------------------------------
all-notes = Notas
notes-search-placeholder = Pesquisar destaques, notas, livros...
notes-book-filter = Filtrar por livro
notes-book-search-placeholder = Pesquisar livros…
notes-empty = Nenhuma anotação encontrada
notes-empty-hint = Destaques e notas adicionados no KOReader aparecerão aqui.

page-activity = Atividade de Páginas
    .select-reading = Selecionar leitura
    .page = Página { $page }
    .unread = não lido
    .visits = { $count ->
        [one] { $count } visita
       *[other] { $count } visitas
    }
    .highlights = { $count ->
        [one] { $count } destaque
       *[other] { $count } destaques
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
    .pages-read = páginas lidas
    .no-data = Não existem dados de leitura ao nível da página disponíveis para este elemento.
    .legend-bookmark = Marcador
    .legend-chapter = Capítulo
    .info = Os números de página são afetados pelas opções de formatação atuais do documento. Ao contrário de outras partes do KoShelf, esta vista não suporta escalonamento sintético de páginas.
    .curve = Reading curve
    .curve-description = Daily minutes, and the furthest page reached by the end of each reading day.
    .curve-minutes = Minutes
    .curve-progress = Page
    .sittings = Sittings
    .sittings-description = The page range each recent sitting covered.
    .sitting-range = Pages { $start }–{ $end }

metadata-edit-stale = Os metadados mudaram durante a edição. O rascunho foi preservado. Feche este editor e reveja os dados atuais antes de voltar a editar.
metadata-backup-edit = Estes dados foram recuperados de uma cópia de segurança do KOReader. Guardar uma alteração irá restaurar o ficheiro principal de metadados.

library-archived = Arquivado
library-available = Disponível
library-all = Todos
library-availability = Disponibilidade
library-remove = Remover arquivo guardado
library-remove-book-body = Este livro não aparecerá mais na sua biblioteca.
library-remove-comic-body = Este quadrinho não aparecerá mais na sua biblioteca.
library-remove-immediate = O KoShelf excluirá imediatamente o arquivo guardado.
library-remove-forever = O KoShelf manterá o arquivo guardado na sua pasta de dados por tempo indeterminado.
library-remove-days = { $days ->
    [one] O KoShelf manterá o arquivo guardado na sua pasta de dados por { $days } dia antes de excluí-lo.
   *[other] O KoShelf manterá o arquivo guardado na sua pasta de dados por { $days } dias antes de excluí-lo.
}
library-remove-error = Não foi possível remover da biblioteca. Atualize a página e tente novamente.
library-backup-pending = As alterações foram salvas no original. O backup está pendente e será tentado novamente.

library-reading-status = Status de leitura

# Custom metadata and covers
custom-edit-title = Editar detalhes
custom-tab-status = Estado
custom-metadata = Metadados
custom-cover = Capa
custom-override = Personalizado
custom-reset = Repor
custom-reset-original = Restaurar original
custom-metadata-reset-pending = Os metadados originais serão restaurados ao guardar.
custom-cover-reset-pending = A capa original será restaurada ao guardar.
custom-cover-choose = Largue uma imagem aqui ou clique para escolher
koreader-cache-notice =
    .title = As alterações podem não aparecer imediatamente
    .body = O KOReader e alguns de seus plugins armazenam em cache os detalhes dos livros, então sua alteração pode não aparecer imediatamente no seu dispositivo.
    .step-refresh = No navegador de arquivos do KOReader, mantenha o livro pressionado e escolha “Atualizar informações do livro em cache”.
    .step-bookshelf = Usa o plugin Bookshelf? Mantenha a capa pressionada, abra a aba “Editar” e escolha “Atualizar metadados”.
    .step-restart = Se ainda não aparecer, reinicie o KOReader.
    .step-repeat = Ainda não apareceu? Repita estes passos mais algumas vezes; às vezes o KOReader e seus plugins precisam de várias tentativas para reconhecer a alteração.
    .dismiss = Não mostrar novamente
    .ok = Entendi
custom-issues = Detalhes da fonte
custom-cover-preview = Pré-visualização da capa
custom-series-index-invalid = O número na série deve ser um número, como 2 ou 2.5.
custom-lists-help = Introduza um autor, uma palavra-chave ou um identificador por linha. Um identificador tem a forma isbn:9781234567890.
custom-edit-stale = A fonte mudou. Cancele e reabra o editor.
custom-edit-unavailable = Edição indisponível
custom-field-title = Título
custom-field-authors = Autores
custom-field-series = Série
custom-field-series_index = Número na série
custom-field-language = Idioma
custom-field-keywords = Palavras-chave
custom-field-identifiers = Identificadores
custom-field-description = Descrição
custom-reason-writeback_disabled = Escrita desativada
custom-reason-archived = Item arquivado
custom-reason-inaccessible_custom_files = Não é possível ler os ficheiros personalizados
custom-saving = Salvando…


library-metadata = Metadados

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
