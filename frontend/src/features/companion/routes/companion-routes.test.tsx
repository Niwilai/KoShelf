import { DashboardRoute } from './DashboardRoute';
import type { DashboardData } from '../api';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { api } from '../../../shared/api';
import type { ReadingSummaryData } from '../../../shared/contracts';
import { companionApi, type ReviewQueue, type SyncOverview } from '../api';
import { ReviewRoute } from './ReviewRoute';
import { SyncRoute } from './SyncRoute';

vi.mock('../../../shared/ui/selectors/SearchableMultiSelect', () => ({
    SearchableMultiSelect: ({
        options,
        selected,
        onChange,
        allLabel,
    }: {
        options: { value: string; label: string }[];
        selected: Set<string>;
        onChange: (selected: Set<string>) => void;
        allLabel: string;
    }) => (
        <div>
            <span>{allLabel}</span>
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                        const next = new Set(selected);
                        if (next.has(option.value)) next.delete(option.value);
                        else next.add(option.value);
                        onChange(next);
                    }}
                >
                    {option.label}
                </button>
            ))}
        </div>
    ),
}));
vi.mock('../api', () => ({
    companionApi: {
        dashboard: vi.fn(),
        relatedBooks: vi.fn(async () => ({ books: [] })),
        refreshRelatedBooks: vi.fn(async () => ({ books: [] })),
        readingGoal: vi.fn(async () => ({ target: null })),
        setReadingGoal: vi.fn(async (target: number) => ({ target })),
        review: vi.fn(),
        recordReview: vi.fn(),
        sync: vi.fn(),
        startSync: vi.fn(),
        startSend: vi.fn(),
        startBookOrbit: vi.fn(),
    },
}));
vi.mock('../components/ReadingInsights', () => ({
    ReadingInsights: () => null,
}));
vi.mock('../../../shared/api', () => ({
    isServeMode: () => true,
    api: { getReadingSummary: vi.fn() },
}));
vi.mock('../../../shared/hooks/useSiteQuery', () => ({
    useSiteQuery: () => ({
        siteQuery: {
            data: { title: 'KoShelf', capabilities: { has_files: false } },
        },
    }),
}));
vi.mock('../../../shared/hooks/useDocumentTitle', () => ({
    useDocumentTitle: () => {},
}));
vi.mock('../../../shared/ui/layout/PageHeader', () => ({
    PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
vi.mock('../../../shared/i18n', () => ({
    translation: { get: (key: string) => key, getLanguage: () => 'en-US' },
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const container = document.createElement('div');
const root = createRoot(container);
let client: QueryClient;
afterEach(async () => {
    await act(async () => root.render(null));
    client?.clear();
    localStorage.clear();
    vi.useRealTimers();
    vi.clearAllMocks();
});
function setup() {
    vi.useFakeTimers();
    vi.mocked(companionApi.relatedBooks).mockReset();
    vi.mocked(companionApi.relatedBooks).mockResolvedValue({ books: [] });
    vi.mocked(companionApi.readingGoal).mockReset();
    vi.mocked(companionApi.readingGoal).mockResolvedValue({ target: null });
    vi.mocked(companionApi.setReadingGoal).mockReset();
    vi.mocked(companionApi.setReadingGoal).mockImplementation(
        async (target: number) => ({ target }),
    );
    client = new QueryClient({
        defaultOptions: {
            queries: { retry: false, staleTime: Infinity },
            mutations: { retry: false },
        },
    });
}
async function render(element: React.ReactNode) {
    await act(async () =>
        root.render(
            <QueryClientProvider client={client}>
                <MemoryRouter>{element}</MemoryRouter>
            </QueryClientProvider>,
        ),
    );
}
async function flush() {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(50);
    });
}
function button(text: string) {
    return Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent === text && b.getAttribute('role') !== 'tab',
    )!;
}
function tab(text: string) {
    return Array.from(
        container.querySelectorAll<HTMLElement>('[role="tab"]'),
    ).find((b) => b.textContent === text)!;
}

it('saves a review, advances the queue and keeps the card on a failed save', async () => {
    setup();
    const queue: ReviewQueue = {
        daily_goal: 5,
        reviewed_today: 0,
        hidden_count: 0,
        total_due: 2,
        items: ['one', 'two'].map((id) => ({
            id,
            item_id: 'book',
            item_title: 'A book',
            item_authors: [],
            item_cover_url: '',
            item_content_type: 'book',
            item_format: 'epub',
            item_kind_index: 0,
            text: id,
            drawer: 'lighten',
        })),
    };
    client.setQueryData(['highlight-review', false], queue);
    vi.mocked(companionApi.recordReview).mockResolvedValue(null);
    vi.mocked(companionApi.review).mockResolvedValue({
        ...queue,
        reviewed_today: 1,
        items: queue.items.slice(1),
    });
    await render(<ReviewRoute />);
    expect(container.textContent).toContain('one');
    await act(async () => button('review-remembered').click());
    await flush();
    expect(companionApi.recordReview).toHaveBeenCalledWith('one', 'remembered');
    expect(container.textContent).toContain('two');
    vi.mocked(companionApi.recordReview).mockRejectedValue(
        new Error('offline'),
    );
    await act(async () => button('review-again').click());
    await flush();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
        'offline',
    );
    expect(container.textContent).toContain('two');
});

it('starts sync and prevents repeat submissions while transfer is running', async () => {
    setup();
    const data: SyncOverview = {
        configured: true,
        send_configured: true,
        bookorbit_configured: false,
        bookorbit_books: [],
        pending_sends: 0,
        live: { running: false, phase: 'idle', output: '' },
        last_success_at: null,
        statistics_modified_at: null,
        history: [],
    };
    client.setQueryData(['sync-overview'], data);
    vi.mocked(companionApi.startSync).mockResolvedValue(null);
    vi.mocked(companionApi.sync).mockResolvedValue({
        ...data,
        live: { running: true, phase: 'transferring', output: 'Copying books' },
    });
    await render(<SyncRoute />);
    expect(button('sync-now').disabled).toBe(false);
    await act(async () => button('sync-now').click());
    await flush();
    expect(companionApi.startSync).toHaveBeenCalledTimes(1);
    expect(button('sync-running').disabled).toBe(true);
    expect(container.textContent).toContain('Copying books');
    await act(async () =>
        client.setQueryData(['sync-overview'], { ...data, configured: false }),
    );
    await flush();
    expect(button('sync-now').disabled).toBe(true);
    expect(container.textContent).toContain('sync-not-configured');
    expect(button('sync-send').disabled).toBe(true);
    expect(container.textContent).not.toContain(
        'sync-bookorbit-not-configured',
    );
    await act(async () => tab('sync-bookorbit').click());
    expect(button('sync-bookorbit').disabled).toBe(true);
    expect(container.textContent).toContain('sync-bookorbit-not-configured');
    expect(container.textContent).not.toContain('sync-now');
});

it('keeps pull off while sidecar edits are waiting to be sent', async () => {
    setup();
    const data: SyncOverview = {
        configured: true,
        send_configured: true,
        bookorbit_configured: true,
        bookorbit_books: [
            { id: 'book-1', title: 'Forgiveness', authors: ['Osho'] },
        ],
        pending_sends: 2,
        live: { running: false, phase: 'idle', output: '' },
        last_success_at: null,
        statistics_modified_at: null,
        history: [],
    };
    client.setQueryData(['sync-overview'], data);
    await render(<SyncRoute />);
    expect(button('sync-send').disabled).toBe(false);
    expect(button('sync-now').disabled).toBe(true);
    expect(container.textContent).toContain('sync-pending');
    expect(container.textContent).not.toContain('sync-bookorbit-choose');
    await act(async () => tab('sync-bookorbit').click());
    expect(button('sync-bookorbit').disabled).toBe(true);
    expect(container.textContent).not.toContain(
        'sync-bookorbit-not-configured',
    );
    const option = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Forgiveness'),
    );
    expect(option).toBeTruthy();
    await act(async () => option!.click());
    await flush();
    expect(button('sync-bookorbit').disabled).toBe(false);
    vi.mocked(companionApi.sync).mockResolvedValue(data);
    vi.mocked(companionApi.startBookOrbit).mockResolvedValue(null);
    await act(async () => button('sync-bookorbit').click());
    await flush();
    expect(companionApi.startBookOrbit).toHaveBeenCalledWith(['book-1']);
    await act(async () =>
        client.setQueryData(['sync-overview'], {
            ...data,
            pending_sends: 0,
        }),
    );
    await flush();
    await act(async () => tab('sync-ready').click());
    expect(button('sync-send').disabled).toBe(true);
    expect(button('sync-now').disabled).toBe(false);
});

it('shows the saved daily quote and refreshes it when the next reading day arrives', async () => {
    setup();
    const data: DashboardData = {
        day: '2026-12-09',
        has_reading_data: true,
        streaks: { current: { days: 3 }, longest: { days: 8 } },
        week: Array.from({ length: 7 }, (_, index) => ({
            day: `2026-12-${String(index + 3).padStart(2, '0')}`,
            reading_time_sec: index > 2 && index < 6 ? 600 : 0,
            books:
                index === 5
                    ? [
                          {
                              id: 'emma',
                              title: 'Emma',
                              cover_url: '/covers/emma.webp',
                              content_type: 'book' as const,
                          },
                      ]
                    : [],
        })),
        previous_week_reading_time_sec: 600,
        time_to_read: [
            {
                id: 'dune',
                title: 'Dune',
                cover_url: '/covers/dune.webp',
                content_type: 'book',
                progress: 40,
                seconds_left: 7200,
            },
            {
                id: 'emma',
                title: 'Emma',
                cover_url: '/covers/emma.webp',
                content_type: 'book',
                progress: 0,
                seconds_left: 1200,
            },
        ],
        quote: {
            id: 'quote',
            item_id: 'book',
            item_title: 'A book',
            item_authors: ['An author'],
            item_cover_url: '/covers/a-book.webp',
            item_content_type: 'book',
            item_format: 'epub',
            item_kind_index: 0,
            text: 'Today’s saved passage',
            drawer: 'lighten',
        },
    };
    client.setQueryData(['dashboard'], data);
    vi.mocked(companionApi.dashboard).mockResolvedValue({
        ...data,
        day: '2026-12-10',
        quote: { ...data.quote!, text: 'Tomorrow’s passage' },
    });
    await render(<DashboardRoute />);
    expect(container.textContent).toContain('Today’s saved passage');
    expect(container.textContent).toContain('An author');
    expect(container.textContent).toContain('dashboard-keep-streak');
    const streak = container.querySelector(
        '[aria-labelledby="dashboard-streak-heading"]',
    );
    expect(streak?.textContent).toContain('dashboard-read-today-label');
    expect(
        streak?.querySelector('[aria-labelledby="dashboard-read-today-tile"]')
            ?.textContent,
    ).toContain('0 units.m');
    expect(container.querySelector('a[href="/books/book"]')).not.toBeNull();
    expect(
        container
            .querySelector('a[href="/books/book"] img')
            ?.getAttribute('src'),
    ).toBe('/covers/a-book.webp');
    expect(container.textContent).toContain('dashboard-your-week');
    expect(container.textContent).toContain('dashboard-your-week-more');
    expect(container.textContent).toContain('dashboard-time-to-read');
    expect(container.textContent).toContain('dashboard-books-left');
    expect(container.textContent).toContain('dashboard-time-to-read-finish');
    expect(container.textContent).toContain('+15%');
    expect(container.querySelector('a[href="/books/emma"]')).not.toBeNull();
    expect(container.querySelector('a[href="/books/dune"]')).not.toBeNull();
    expect(
        container
            .querySelector(
                '[aria-labelledby="dashboard-your-week-heading"] img',
            )
            ?.getAttribute('src'),
    ).toBe('/covers/emma.webp');
    expect(
        container.querySelectorAll('[data-dashboard-streak-week] li'),
    ).toHaveLength(7);
    expect(
        container.querySelectorAll(
            '[aria-labelledby="dashboard-your-week-heading"] li',
        ),
    ).toHaveLength(7);
    await act(async () => vi.advanceTimersByTimeAsync(60_050));
    expect(container.textContent).toContain('Tomorrow’s passage');
    expect(container.textContent).not.toContain('Today’s saved passage');
});

it('shows helpful dashboard states without statistics or annotations', async () => {
    setup();
    client.setQueryData(['dashboard'], {
        day: '2026-12-09',
        has_reading_data: false,
        streaks: { current: { days: 0 }, longest: { days: 0 } },
        week: [],
        previous_week_reading_time_sec: 0,
        time_to_read: [],
        quote: null,
    });
    await render(<DashboardRoute />);
    await flush();
    expect(container.textContent).toContain('dashboard-no-history');
    expect(container.textContent).toContain('dashboard-your-week');
    expect(container.textContent).toContain('dashboard-time-to-read-empty');
    expect(container.textContent).toContain('dashboard-no-quotes-help');
    expect(container.textContent).toContain('dashboard-yearly-goal-prompt');
    expect(container.textContent).toContain('dashboard-books-left');
    expect(api.getReadingSummary).toHaveBeenCalledWith(
        'all',
        '2025-12-10',
        '2026-12-09',
    );
    expect(companionApi.setReadingGoal).not.toHaveBeenCalled();
});

it('shows related books from finished titles and books past halfway', async () => {
    setup();
    client.setQueryData(['dashboard'], dashboard());
    vi.mocked(api.getReadingSummary).mockResolvedValue(summary(1));
    const relatedPage = (page: number, title: string) => ({
        page,
        pages: 3,
        books: Array.from({ length: 9 }, (_, index) => ({
            title: index === 0 ? title : `${title} ${index}`,
            authors: ['Osho'],
            cover_url: `/assets/related-covers/NEW${page}${index}`,
            url: `https://www.goodreads.com/book/show/${56269054 + page * 10 + index}`,
            asin: `NEW${page}${index}`,
            reasons: [
                {
                    id: 'forgiveness',
                    title: 'Forgiveness',
                    kind: 'progress' as const,
                },
            ],
        })),
    });
    vi.mocked(companionApi.relatedBooks).mockImplementation(async (page) =>
        relatedPage(
            page ?? 1,
            page === 2 ? 'Second Page Book' : 'Coming Home to Yourself',
        ),
    );
    await render(<DashboardRoute />);
    await flush();
    expect(container.textContent).toContain('dashboard-related');
    expect(container.textContent).toContain('Coming Home to Yourself');
    expect(container.textContent).toContain('dashboard-related-progress');
    expect(container.textContent).not.toContain('Related 9');
    const shelf = container.querySelector(
        '[aria-labelledby="dashboard-related-heading"] ul',
    );
    expect(shelf?.className).toContain('grid-cols-3');
    expect(shelf?.querySelectorAll('li')).toHaveLength(9);
    expect(
        container
            .querySelector(
                'a[href="https://www.goodreads.com/book/show/56269064"] img',
            )
            ?.getAttribute('src'),
    ).toBe('/assets/related-covers/NEW10');
    const pageButtons = container.querySelectorAll(
        '[aria-label="dashboard-related-pages"] button',
    );
    expect(pageButtons).toHaveLength(3);
    await act(async () => {
        pageButtons[1]?.dispatchEvent(
            new MouseEvent('click', { bubbles: true }),
        );
    });
    await flush();
    expect(companionApi.relatedBooks).toHaveBeenCalledWith(2);
    expect(container.textContent).toContain('Second Page Book');
    expect(container.textContent).not.toContain('Coming Home to Yourself');
    await act(async () => {
        container
            .querySelectorAll(
                '[aria-label="dashboard-related-pages"] button',
            )[0]
            ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await flush();
    expect(companionApi.relatedBooks).toHaveBeenCalledWith(1);
    expect(container.textContent).toContain('Coming Home to Yourself');
    expect(container.textContent).not.toContain('Second Page Book');
    const refresh = container.querySelector(
        'button[aria-label="dashboard-related-refresh"]',
    );
    expect(refresh).not.toBeNull();
    vi.mocked(companionApi.refreshRelatedBooks).mockResolvedValue({
        books: [
            {
                title: 'A Fresh Suggestion',
                authors: ['Osho'],
                cover_url: '/assets/related-covers/NEWF',
                url: 'https://www.goodreads.com/book/show/1',
                asin: 'NEWFRESH',
                reasons: [
                    {
                        id: 'forgiveness',
                        title: 'Forgiveness',
                        kind: 'progress',
                    },
                ],
            },
        ],
    });
    await act(async () => {
        refresh?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await flush();
    expect(companionApi.refreshRelatedBooks).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain('A Fresh Suggestion');
    expect(container.textContent).not.toContain('Coming Home to Yourself');
});

it('draws one books-left mark for each book still ahead', async () => {
    setup();
    client.setQueryData(['dashboard'], {
        day: '2026-12-09',
        has_reading_data: true,
        streaks: { current: { days: 1 }, longest: { days: 1 } },
        week: [],
        previous_week_reading_time_sec: 0,
        time_to_read: [],
        quote: null,
    });
    vi.mocked(api.getReadingSummary).mockResolvedValue(summary(1));
    await render(<DashboardRoute />);
    await flush();
    expect(container.querySelectorAll('[data-books-left-mark]')).toHaveLength(
        40,
    );
    expect(container.textContent).toContain('dashboard-books-left-grid');
});

function summary(completions: number): ReadingSummaryData {
    return {
        range: { from: '2026-01-01', to: '2026-12-09', tz: 'UTC' },
        overview: {
            reading_time_sec: 0,
            pages_read: 0,
            sessions: 0,
            completions,
            items_completed: completions,
            longest_reading_time_in_day_sec: 0,
            most_pages_in_day: 0,
        },
        streaks: { current: { days: 0 }, longest: { days: 0 } },
        heatmap_config: {},
    };
}

function dashboard(day = '2026-12-09'): DashboardData {
    return {
        day,
        has_reading_data: true,
        streaks: { current: { days: 0 }, longest: { days: 0 } },
        week: [],
        previous_week_reading_time_sec: 0,
        time_to_read: [],
        quote: null,
    };
}

function setGoalInput(value: string) {
    const input = container.querySelector(
        '#yearly-goal-count',
    ) as HTMLInputElement;
    Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
    )!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
}

function submitGoal() {
    container.querySelector('form')!.requestSubmit();
}

it('saves a yearly goal and shows books finished so far this year', async () => {
    setup();
    client.setQueryData(['dashboard'], dashboard());
    vi.mocked(api.getReadingSummary).mockResolvedValue(summary(4));
    await render(<DashboardRoute />);
    await flush();
    expect(container.textContent).toContain('dashboard-yearly-goal-prompt');
    await act(async () => setGoalInput('12'));
    await act(async () => submitGoal());
    await flush();
    expect(companionApi.setReadingGoal).toHaveBeenCalledWith(12);
    expect(localStorage.getItem('koshelf_reading-goal')).toBeNull();
    expect(api.getReadingSummary).toHaveBeenCalledWith(
        'all',
        '2026-01-01',
        '2026-12-09',
    );
    expect(container.textContent).toContain('dashboard-yearly-goal-progress');
    expect(container.textContent).toContain('completed-books');
    const progress = container.querySelector('progress');
    expect(progress?.getAttribute('value')).toBe('4');
    expect(progress?.getAttribute('max')).toBe('12');
});

it('keeps the same yearly goal and marks it reached', async () => {
    setup();
    localStorage.setItem('koshelf_reading-goal', '99');
    vi.mocked(companionApi.readingGoal).mockResolvedValue({ target: 10 });
    client.setQueryData(['dashboard'], dashboard('2026-03-02'));
    vi.mocked(api.getReadingSummary).mockResolvedValue(summary(12));
    await render(<DashboardRoute />);
    await flush();
    expect(localStorage.getItem('koshelf_reading-goal')).toBeNull();
    expect(companionApi.setReadingGoal).not.toHaveBeenCalled();
    expect(api.getReadingSummary).toHaveBeenCalledWith(
        'all',
        '2026-01-01',
        '2026-03-02',
    );
    expect(container.textContent).toContain('dashboard-yearly-goal-reached');
    const progress = container.querySelector('progress');
    expect(progress?.getAttribute('value')).toBe('10');
    expect(progress?.getAttribute('max')).toBe('10');
    await act(async () => button('dashboard-yearly-goal-edit').click());
    await act(async () => setGoalInput('20'));
    await act(async () => submitGoal());
    await flush();
    expect(companionApi.setReadingGoal).toHaveBeenCalledWith(20);
    expect(container.textContent).not.toContain(
        'dashboard-yearly-goal-reached',
    );
    expect(container.querySelector('progress')?.getAttribute('max')).toBe('20');
});

it('copies a browser goal into the server once', async () => {
    setup();
    localStorage.setItem('koshelf_reading-goal', '12');
    client.setQueryData(['dashboard'], dashboard());
    vi.mocked(api.getReadingSummary).mockResolvedValue(summary(4));
    await render(<DashboardRoute />);
    await flush();
    expect(companionApi.setReadingGoal).toHaveBeenCalledWith(12);
    expect(localStorage.getItem('koshelf_reading-goal')).toBeNull();
    expect(container.querySelector('progress')?.getAttribute('max')).toBe('12');
});
