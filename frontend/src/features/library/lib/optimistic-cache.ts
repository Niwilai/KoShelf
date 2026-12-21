/**
 * Optimistic updaters for the library detail cache.  Each `apply*` function
 * is a pure, immutable updater that returns a new `LibraryDetailData` with
 * the relevant fields changed.  Used by the mutation hooks in
 * `library-mutations.ts`.
 */

import type { QueryClient } from '@tanstack/react-query';

import type {
    MetadataPatch,
    UpdateAnnotationPayload,
    UpdateItemPayload,
} from '../../../shared/api-client';
import type {
    ExternalIdentifier,
    LibraryAnnotation,
    LibraryDetailData,
    LibraryStatus,
} from '../api/library-data';

/**
 * Snapshot the current detail cache, apply `updater`, and return the
 * previous value for rollback.  Returns `undefined` if the cache was empty.
 */
export function patchDetailCache(
    queryClient: QueryClient,
    queryKey: readonly unknown[],
    updater: (data: LibraryDetailData) => LibraryDetailData,
): LibraryDetailData | undefined {
    const previous = queryClient.getQueryData<LibraryDetailData>(queryKey);
    if (previous) {
        queryClient.setQueryData<LibraryDetailData>(
            queryKey,
            updater(previous),
        );
    }
    return previous;
}

function updateInList(
    list: LibraryAnnotation[] | null | undefined,
    annotationId: string,
    payload: UpdateAnnotationPayload,
): LibraryAnnotation[] | null | undefined {
    return list?.map((a) => (a.id === annotationId ? { ...a, ...payload } : a));
}

/** Patch a single annotation's note, color, drawer, or passage in the cache. */
export function applyAnnotationUpdate(
    data: LibraryDetailData,
    annotationId: string,
    payload: UpdateAnnotationPayload,
): LibraryDetailData {
    return {
        ...data,
        highlights: updateInList(data.highlights, annotationId, payload),
        bookmarks: updateInList(data.bookmarks, annotationId, payload),
    };
}

/** Remove an annotation and adjust the stat counters. */
export function applyAnnotationDeletion(
    data: LibraryDetailData,
    annotationId: string,
): LibraryDetailData {
    const wasHighlight = data.highlights?.some((a) => a.id === annotationId);
    const wasBookmark = data.bookmarks?.some((a) => a.id === annotationId);

    const itemStats = data.statistics?.item_stats;

    return {
        ...data,
        highlights: data.highlights?.filter((a) => a.id !== annotationId),
        bookmarks: data.bookmarks?.filter((a) => a.id !== annotationId),
        statistics: data.statistics
            ? {
                  ...data.statistics,
                  item_stats: itemStats
                      ? {
                            ...itemStats,
                            highlights: wasHighlight
                                ? Math.max(0, (itemStats.highlights ?? 0) - 1)
                                : itemStats.highlights,
                            bookmarks: wasBookmark
                                ? Math.max(0, (itemStats.bookmarks ?? 0) - 1)
                                : itemStats.bookmarks,
                        }
                      : itemStats,
              }
            : data.statistics,
    };
}

/** Patch item-level fields (review note, rating, status). */
export function applyItemUpdate(
    data: LibraryDetailData,
    payload: UpdateItemPayload,
): LibraryDetailData {
    const item = { ...data.item };
    if (payload.review_note !== undefined) {
        item.review_note = payload.review_note;
    }
    if (payload.rating !== undefined) {
        item.rating = payload.rating || null;
    }
    if (payload.status !== undefined) {
        item.status = payload.status as LibraryStatus;
    }
    return { ...data, item };
}

const IDENTIFIER_LABELS: Record<string, string> = {
    isbn: 'ISBN',
    google: 'Google Books',
    amazon: 'Amazon',
    asin: 'Amazon',
    'mobi-asin': 'Amazon',
    goodreads: 'Goodreads',
    doi: 'DOI',
    kobo: 'Kobo',
    oclc: 'WorldCat',
    lccn: 'Library of Congress',
    hardcover: 'Hardcover',
    'hardcover-slug': 'Hardcover',
    'hardcover-edition': 'Hardcover Edition',
};

function identifierUrl(scheme: string, value: string): string | undefined {
    switch (scheme) {
        case 'isbn':
            return `https://www.worldcat.org/isbn/${value}`;
        case 'google':
            return `https://books.google.com/books?id=${value}`;
        case 'amazon':
        case 'asin':
        case 'mobi-asin':
            return `https://www.amazon.com/dp/${value}`;
        case 'goodreads':
            return `https://www.goodreads.com/book/show/${value}`;
        case 'doi':
            return `https://doi.org/${value}`;
        case 'kobo':
            return `https://www.kobo.com/ebook/${value}`;
        case 'oclc':
            return `https://www.worldcat.org/oclc/${value}`;
        case 'hardcover':
        case 'hardcover-edition':
            return `https://hardcover.app/books/${value}`;
        default:
            return undefined;
    }
}

/** Recognized `scheme:value` lines, matching the book page's identifier cards. */
function identifierCards(text: string): ExternalIdentifier[] {
    const cards: ExternalIdentifier[] = [];
    for (const line of text.split('\n')) {
        const trimmed = line.trim();
        const split = trimmed.indexOf(':');
        if (split <= 0) continue;
        const scheme = trimmed.slice(0, split).trim();
        const value = trimmed.slice(split + 1).trim();
        const display_scheme = IDENTIFIER_LABELS[scheme.toLowerCase()];
        if (!scheme || !value || !display_scheme) continue;
        cards.push({
            scheme,
            value,
            display_scheme,
            url: identifierUrl(scheme.toLowerCase(), value),
        });
    }
    return cards;
}

/**
 * Apply custom metadata overrides and re-derive the displayed fields.
 * Empty or `null` values clear an override and fall back to the source.
 */
export function applyCustomMetadataUpdate(
    data: LibraryDetailData,
    patch: MetadataPatch,
): LibraryDetailData {
    const current = data.item.custom_edit;
    if (!current) return data;

    const overrides = { ...current.overrides };
    for (const [key, value] of Object.entries(patch)) {
        if (value == null || !value.trim()) delete overrides[key];
        else overrides[key] = value;
    }
    const field = (key: string) => overrides[key] ?? current.base[key] ?? '';
    const lines = (key: string) => field(key).split('\n').filter(Boolean);
    const identifiers =
        'identifiers' in patch || 'identifiers' in current.base
            ? identifierCards(field('identifiers'))
            : data.item.identifiers;

    return {
        ...data,
        item: {
            ...data.item,
            title: field('title'),
            authors: lines('authors'),
            subjects: lines('keywords'),
            description: field('description'),
            language: field('language'),
            series: field('series')
                ? { name: field('series'), index: field('series_index') }
                : null,
            identifiers,
            custom_edit: { ...current, overrides },
        },
    };
}
