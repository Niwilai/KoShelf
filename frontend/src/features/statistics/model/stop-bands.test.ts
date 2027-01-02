import { describe, expect, it } from 'vitest';

import type { LibraryListItem } from '../../../shared/contracts';
import { buildStopBands } from './stop-bands';

function item(
    partial: Partial<LibraryListItem> & Pick<LibraryListItem, 'id' | 'title'>,
): LibraryListItem {
    return {
        availability: 'available',
        authors: [],
        status: 'unknown',
        cover_url: '',
        content_type: 'book',
        ...partial,
    };
}

describe('buildStopBands', () => {
    it('funnels started books and groups on-hold books by progress', () => {
        const bands = buildStopBands([
            item({
                id: 'a',
                title: 'Adult Children',
                status: 'abandoned',
                progress_percentage: 0.2,
            }),
            item({
                id: 'b',
                title: 'Nice Guy',
                status: 'reading',
                progress_percentage: 0.49,
            }),
            item({
                id: 'c',
                title: 'Forgiveness',
                status: 'abandoned',
                progress_percentage: 0.51,
            }),
            item({
                id: 'f',
                title: 'Sisyphos',
                status: 'dnf',
                progress_percentage: 0.3,
            }),
            item({
                id: 'd',
                title: 'Done',
                status: 'complete',
                progress_percentage: 0.12,
            }),
            item({ id: 'e', title: 'Unread', status: 'unknown' }),
        ]);

        expect(bands.funnel.map((step) => step.count)).toEqual([5, 4, 2, 1, 1]);
        expect(bands.stopped['before-quarter'].map((book) => book.id)).toEqual([
            'a',
        ]);
        expect(bands.stopped['quarter-half'].map((book) => book.id)).toEqual([
            'f',
        ]);
        expect(
            bands.stopped['half-three-quarters'].map((book) => book.id),
        ).toEqual(['c']);
        expect(bands.stoppedCount).toBe(3);
    });
});
