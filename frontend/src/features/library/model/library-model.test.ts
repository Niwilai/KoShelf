import { describe, expect, it } from 'vitest';
import type { LibraryListItem } from '../api/library-data';
import {
    bucketLibraryItems,
    itemMatchesAvailability,
    itemMatchesSearch,
    nextLibrarySortOrder,
    sectionMatchesFilter,
} from './library-model';

describe('archive availability filtering', () => {
    const base: LibraryListItem = {
        id: 'a',
        availability: 'available',
        title: 'A book',
        authors: ['Author'],
        status: 'reading',
        content_type: 'book',
        cover_url: '/cover.webp',
    };
    const items = [
        base,
        { ...base, id: 'b', availability: 'archived' as const },
        { ...base, id: 'c', title: 'Other', availability: 'archived' as const },
        {
            ...base,
            id: 'd',
            status: 'complete' as const,
            availability: 'archived' as const,
        },
    ];
    it('defaults to all and filters by explicit availability', () => {
        expect(
            items.filter((item) => itemMatchesAvailability(item, 'all')),
        ).toHaveLength(4);
        expect(
            items
                .filter((item) => itemMatchesAvailability(item, 'available'))
                .map((item) => item.id),
        ).toEqual(['a']);
    });
    it('keeps metadata entries in the active library', () => {
        const item: LibraryListItem = { ...base, availability: 'metadata' };
        expect(itemMatchesAvailability(item, 'available')).toBe(true);
        expect(itemMatchesAvailability(item, 'archived')).toBe(false);
    });
    it('sorts a section by Goodreads rating and leaves unknown ratings last', () => {
        const items = [
            { ...base, id: 'low', title: 'Low' },
            { ...base, id: 'missing', title: 'Missing' },
            { ...base, id: 'high', title: 'High' },
            { ...base, id: 'none', title: 'None' },
            { ...base, id: 'tied', title: 'Tied' },
        ];
        const ratings = new Map<string, number | null>([
            ['low', 3.2],
            ['high', 4.8],
            ['none', null],
            ['tied', 4.8],
        ]);
        expect(
            bucketLibraryItems(items, 'goodreads', ratings).reading.map(
                (item) => item.id,
            ),
        ).toEqual(['high', 'tied', 'low', 'missing', 'none']);
    });
    it('cycles books through Goodreads and keeps comics on the two shelf sorts', () => {
        expect(nextLibrarySortOrder('last-opened', 'books')).toBe(
            'alphabetical',
        );
        expect(nextLibrarySortOrder('alphabetical', 'books')).toBe('goodreads');
        expect(nextLibrarySortOrder('goodreads', 'books')).toBe('last-opened');
        expect(nextLibrarySortOrder('alphabetical', 'comics')).toBe(
            'last-opened',
        );
        expect(nextLibrarySortOrder('goodreads', 'comics')).toBe('last-opened');
    });
    it('puts a did-not-finish book on its own shelf instead of unread', () => {
        const buckets = bucketLibraryItems([
            { ...base, id: 'stopped', status: 'dnf' },
            { ...base, id: 'fresh', status: 'unknown' },
        ]);
        expect(buckets.dnf.map((item) => item.id)).toEqual(['stopped']);
        expect(buckets.unread.map((item) => item.id)).toEqual(['fresh']);
    });
    it('combines archive selection with search and reading status', () => {
        const buckets = bucketLibraryItems(items);
        const reading = sectionMatchesFilter('reading', 'reading')
            ? buckets.reading
            : [];
        expect(
            reading
                .filter(
                    (item) =>
                        itemMatchesSearch(item, 'a book') &&
                        itemMatchesAvailability(item, 'archived'),
                )
                .map((item) => item.id),
        ).toEqual(['b']);
    });
});
