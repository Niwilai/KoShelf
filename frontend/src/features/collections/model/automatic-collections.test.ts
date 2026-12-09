import { describe, expect, it } from 'vitest';
import type { LibraryListItem } from '../../../shared/contracts';
import { automaticCollections } from './automatic-collections';

const item = (
    id: string,
    fields: Partial<LibraryListItem> = {},
): LibraryListItem => ({
    id,
    availability: 'available',
    title: id,
    authors: [],
    status: 'reading',
    cover_url: '',
    content_type: 'book',
    ...fields,
});
const now = Date.parse('2026-12-09T12:00:00Z');
describe('automatic collections', () => {
    it('uses the 30-day boundary and excludes unknown or invalid reading dates', () => {
        const groups = automaticCollections(
            [
                item('boundary', { last_open_at: '2026-11-09T12:00:00Z' }),
                item('older', { last_open_at: '2026-10-01T12:00:00Z' }),
                item('recent', { last_open_at: '2026-11-09T12:00:01Z' }),
                item('missing'),
                item('invalid', { last_open_at: 'bad' }),
                item('complete', {
                    status: 'complete',
                    last_open_at: '2026-10-01T12:00:00Z',
                }),
            ],
            now,
        );
        expect(groups[0].items.map((i) => i.id)).toEqual(['older', 'boundary']);
    });
    it('requires highlights, rather than bookmarks, on completed books', () => {
        const groups = automaticCollections(
            [
                item('highlights', { status: 'complete', highlight_count: 2 }),
                item('bookmarks', {
                    status: 'complete',
                    annotation_count: 8,
                    highlight_count: 0,
                }),
                item('reading', { highlight_count: 2 }),
            ],
            now,
        );
        expect(groups[1].items.map((i) => i.id)).toEqual(['highlights']);
    });
    it('orders valid short estimates and excludes completed, unknown and non-finite estimates', () => {
        const groups = automaticCollections(
            [
                item('boundary', { estimated_remaining_seconds: 7200 }),
                item('short', { estimated_remaining_seconds: 60 }),
                item('long', { estimated_remaining_seconds: 7201 }),
                item('zero', { estimated_remaining_seconds: 0 }),
                item('infinite', { estimated_remaining_seconds: Infinity }),
                item('nan', { estimated_remaining_seconds: NaN }),
                item('unknown'),
                item('complete', {
                    status: 'complete',
                    estimated_remaining_seconds: 60,
                }),
            ],
            now,
        );
        expect(groups[2].items.map((i) => i.id)).toEqual(['short', 'boundary']);
    });
});
