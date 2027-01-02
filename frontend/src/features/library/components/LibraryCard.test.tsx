import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import type { LibraryListItem } from '../api/library-data';
import { LibraryCard } from './LibraryCard';

vi.mock('../../../shared/i18n', () => ({
    translation: {
        get: (key: string, args?: number | { percent?: number }) => {
            if (key === 'library-card-annotations') {
                return `${args} annotations`;
            }
            if (
                key === 'library-card-progress' &&
                args &&
                typeof args === 'object'
            ) {
                return `${args.percent}%`;
            }
            return key;
        },
    },
}));
vi.mock('../../../shared/api', () => ({
    isServeMode: () => false,
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const container = document.createElement('div');
const root = createRoot(container);
let client: QueryClient;

afterEach(async () => {
    await act(async () => root.render(null));
    client?.clear();
});

function book(overrides: Partial<LibraryListItem> = {}): LibraryListItem {
    return {
        availability: 'available',
        id: 'book-1',
        title: 'Forgiveness',
        authors: ['Osho'],
        status: 'reading',
        progress_percentage: 0.54,
        annotation_count: 17,
        cover_url: '/covers/forgiveness.webp',
        content_type: 'book',
        ...overrides,
    };
}

async function renderCard(
    item: LibraryListItem,
    sectionKey: 'reading' | 'unread' | 'completed' = 'reading',
) {
    client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    await act(async () =>
        root.render(
            <QueryClientProvider client={client}>
                <MemoryRouter>
                    <LibraryCard
                        item={item}
                        collection="books"
                        sectionKey={sectionKey}
                    />
                </MemoryRouter>
            </QueryClientProvider>,
        ),
    );
}

it('puts the annotation count and percentage under the cover', async () => {
    await renderCard(book());

    const cover = container.querySelector('.aspect-book');
    expect(cover?.querySelector('.absolute.top-2.right-2')).toBeNull();
    expect(cover?.textContent).not.toContain('17');

    const card = container.querySelector('.book-card');
    expect(card?.textContent).toContain('17');
    expect(card?.textContent).toContain('54%');
    expect(container.querySelector('[title="17 annotations"]')).not.toBeNull();
    expect(container.querySelector('[title="54%"]')).not.toBeNull();
});

it('keeps the cover clear when a book has no annotations', async () => {
    await renderCard(
        book({
            status: 'unknown',
            progress_percentage: 0,
            annotation_count: 0,
        }),
        'unread',
    );

    const cover = container.querySelector('.aspect-book');
    expect(cover?.querySelector('.absolute.top-2.right-2')).toBeNull();
    expect(container.querySelector('[title="0 annotations"]')).toBeNull();
    expect(container.querySelector('[title="0%"]')).toBeNull();
});
