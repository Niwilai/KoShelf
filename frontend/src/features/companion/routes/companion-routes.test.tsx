import { DashboardRoute } from './DashboardRoute';
import type { DashboardData } from '../api';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { companionApi, type ReviewQueue, type SyncOverview } from '../api';
import { ReviewRoute } from './ReviewRoute';
import { SyncRoute } from './SyncRoute';

vi.mock('../api', () => ({
    companionApi: {
        dashboard: vi.fn(),
        review: vi.fn(),
        recordReview: vi.fn(),
        sync: vi.fn(),
        startSync: vi.fn(),
    },
}));
vi.mock('../components/ReadingInsights', () => ({
    ReadingInsights: () => null,
}));
vi.mock('../../../shared/api', () => ({ isServeMode: () => true }));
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
    vi.useRealTimers();
    vi.clearAllMocks();
});
function setup() {
    vi.useFakeTimers();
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
        (b) => b.textContent === text,
    )!;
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
        })),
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
    expect(container.textContent).toContain('dashboard-read-today-label');
    expect(
        container.querySelector('[aria-labelledby="dashboard-read-today-tile"]')
            ?.textContent,
    ).toContain('0 units.m');
    expect(container.querySelector('a[href="/books/book"]')).not.toBeNull();
    expect(
        container
            .querySelector('a[href="/books/book"] img')
            ?.getAttribute('src'),
    ).toBe('/covers/a-book.webp');
    expect(container.querySelectorAll('li')).toHaveLength(7);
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
        quote: null,
    });
    await render(<DashboardRoute />);
    expect(container.textContent).toContain('dashboard-no-history');
    expect(container.textContent).toContain('dashboard-no-quotes-help');
});
