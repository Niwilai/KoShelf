import type { LibraryListItem } from '../../../shared/contracts';

export type AutomaticCollectionId =
    'paused' | 'finished-highlights' | 'quick-finish';
export interface AutomaticCollection {
    id: AutomaticCollectionId;
    items: LibraryListItem[];
}

export function automaticCollections(
    items: LibraryListItem[],
    now = Date.now(),
): AutomaticCollection[] {
    const pausedBefore = now - 30 * 24 * 60 * 60 * 1000;
    return [
        {
            id: 'paused',
            items: items
                .filter(
                    (item) =>
                        item.status === 'reading' &&
                        item.last_open_at &&
                        Date.parse(item.last_open_at) <= pausedBefore,
                )
                .sort(
                    (a, b) =>
                        Date.parse(a.last_open_at!) -
                            Date.parse(b.last_open_at!) ||
                        a.id.localeCompare(b.id),
                ),
        },
        {
            id: 'finished-highlights',
            items: items.filter(
                (item) =>
                    item.status === 'complete' &&
                    (item.highlight_count ?? 0) > 0,
            ),
        },
        {
            id: 'quick-finish',
            items: items
                .filter(
                    (item) =>
                        item.status === 'reading' &&
                        typeof item.estimated_remaining_seconds === 'number' &&
                        Number.isFinite(item.estimated_remaining_seconds) &&
                        item.estimated_remaining_seconds > 0 &&
                        item.estimated_remaining_seconds <= 7200,
                )
                .sort(
                    (a, b) =>
                        a.estimated_remaining_seconds! -
                            b.estimated_remaining_seconds! ||
                        a.id.localeCompare(b.id),
                ),
        },
    ];
}
