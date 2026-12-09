import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { companionApi, type ReadingInsightsData } from '../api';
import { ReadingInsights } from './ReadingInsights';

vi.mock('../api', () => ({ companionApi: { insights: vi.fn() } }));
vi.mock('../../../shared/i18n', () => ({
    translation: {
        get: (key: string, values?: Record<string, unknown>) =>
            values ? `${key} ${Object.values(values).join(' ')}` : key,
        getLanguage: () => 'en-US',
    },
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let client: QueryClient;
let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
const data: ReadingInsightsData = {
    from_day: '2026-09-11',
    to_day: '2026-12-09',
    timezone: 'Europe/Berlin',
    day_start: '04:00',
    total_reading_time_sec: 3600,
    books_read: 2,
    hours: Array.from({ length: 7 }, (_, day) =>
        Array.from({ length: 24 }, (_, hour) =>
            day === 0 && hour === 20 ? 3600 : 0,
        ),
    ),
    authors: [
        { label: 'Ursula Le Guin', reading_time_sec: 2700 },
        { label: 'Jane Austen', reading_time_sec: 900 },
    ],
    genres: [
        { label: 'Fantasy', reading_time_sec: 2400 },
        { label: null, reading_time_sec: 1200 },
    ],
    languages: [{ label: 'en', reading_time_sec: 3600 }],
    series: [{ label: null, reading_time_sec: 3600 }],
};
async function render(value = data) {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    client = new QueryClient({
        defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    client.setQueryData(['reading-insights', '90'], value);
    vi.mocked(companionApi.insights).mockResolvedValue(value);
    await act(async () =>
        root.render(
            <QueryClientProvider client={client}>
                <ReadingInsights />
            </QueryClientProvider>,
        ),
    );
}
async function click(label: string) {
    const button = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent === label,
    )!;
    await act(async () => button.click());
}
afterEach(async () => {
    if (root) await act(async () => root.unmount());
    container?.remove();
    client?.clear();
    vi.clearAllMocks();
    vi.useRealTimers();
});

it('shows a complete hours grid, timezone and time-weighted author shares', async () => {
    await render();
    expect(container.querySelectorAll('button[data-cell]')).toHaveLength(168);
    expect(
        container.querySelector('[data-cell="20"]')?.getAttribute('aria-label'),
    ).toContain('20:00–21:00');
    expect(container.textContent).toContain('Europe/Berlin');
    expect(container.textContent).toContain('04:00');
    expect(container.textContent).toContain('Ursula Le Guin');
    expect(container.textContent).toContain('75%');
    expect(container.textContent).toContain('25%');
    const cell = container.querySelector<HTMLButtonElement>('[data-cell="0"]')!;
    await act(async () => cell.focus());
    await act(async () =>
        cell.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
        ),
    );
    expect(document.activeElement?.getAttribute('data-cell')).toBe('24');
    expect(
        container.querySelectorAll('[data-cell][tabindex="0"]'),
    ).toHaveLength(1);
});

it('switches taste dimensions and keeps unknown metadata visible', async () => {
    await render();
    await click('insights-genres');
    expect(container.textContent).toContain('Fantasy');
    expect(container.textContent).toContain('insights-unknown');
    expect(container.textContent).not.toContain('Ursula Le Guin');
    await click('insights-languages');
    expect(container.textContent).toContain('English');
    await click('insights-series');
    expect(container.textContent).toContain('insights-no-series');
});

it('requests the selected range and shows an empty state without old charts', async () => {
    await render();
    vi.mocked(companionApi.insights).mockResolvedValue({
        ...data,
        total_reading_time_sec: 0,
        books_read: 0,
    });
    const select = container.querySelector('select')!;
    await act(async () => {
        select.value = '30';
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await act(async () => {
        await vi.advanceTimersByTimeAsync(50);
    });
    expect(companionApi.insights).toHaveBeenCalledWith('30');
    expect(container.textContent).toContain('insights-empty');
    expect(container.querySelector('table')).toBeNull();
    expect(container.textContent).not.toContain('Ursula Le Guin');
});

it('refreshes charts after query invalidation', async () => {
    await render();
    vi.mocked(companionApi.insights).mockResolvedValue({
        ...data,
        authors: [{ label: 'New author', reading_time_sec: 3600 }],
    });
    await act(async () => {
        await client.invalidateQueries({ queryKey: ['reading-insights'] });
        await vi.advanceTimersByTimeAsync(50);
    });
    expect(container.textContent).toContain('New author');
    expect(container.textContent).not.toContain('Ursula Le Guin');
});

it('keeps the remainder visible when there are more than seven categories', async () => {
    await render({
        ...data,
        total_reading_time_sec: 3600,
        authors: Array.from({ length: 9 }, (_, i) => ({
            label: `Author ${i}`,
            reading_time_sec: 400,
        })),
    });
    expect(container.querySelectorAll('ol li')).toHaveLength(8);
    expect(container.textContent).toContain('insights-other');
    expect(container.textContent).toContain('22.2%');
});
