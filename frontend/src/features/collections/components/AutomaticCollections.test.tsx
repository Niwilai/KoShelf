import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import type { LibraryListItem } from '../../../shared/contracts';
import { api } from '../../../shared/api';
import { AutomaticCollections } from './AutomaticCollections';

vi.mock('../../../shared/api', () => ({
    api: { getItems: vi.fn() },
}));
vi.mock('../../../shared/i18n', () => ({
    translation: { get: (key: string) => key },
}));
vi.mock('../../library/components/LibraryCard', () => ({
    LibraryCard: ({ item }: { item: LibraryListItem }) => (
        <article>{item.title}</article>
    ),
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const container = document.createElement('div');
const root = createRoot(container);
let client: QueryClient;

afterEach(async () => {
    await act(async () => root.render(null));
    client?.clear();
    vi.clearAllMocks();
});

it('renders automatic shelves with the same section heading as other collections', async () => {
    client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    vi.mocked(api.getItems).mockResolvedValue({
        items: [
            {
                id: 'paused-book',
                availability: 'available',
                title: 'Paused book',
                authors: [],
                status: 'reading',
                cover_url: '',
                content_type: 'book',
                last_open_at: '2020-01-01T00:00:00Z',
            },
        ],
    });
    await act(async () => {
        root.render(
            <QueryClientProvider client={client}>
                <AutomaticCollections />
            </QueryClientProvider>,
        );
    });
    await act(async () => {
        await vi.waitFor(() => {
            expect(container.textContent).toContain('Paused book');
        });
    });

    expect(container.querySelector('details')).toBeNull();
    expect(container.querySelectorAll('h2').length).toBe(4);
    expect(container.textContent).toContain('auto-paused');
    expect(container.textContent).toContain('auto-paused-description');
    expect(container.textContent).toContain('auto-empty');
    const paused = container.querySelector('[data-name="auto:paused"]');
    expect(paused?.textContent).toContain('Paused book');
    expect(paused?.textContent).toContain('1');
});
