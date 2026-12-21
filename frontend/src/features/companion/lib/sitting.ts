import type { DashboardTimeToReadBook } from '../api';

/** Sittings on offer, in seconds. */
export const SITTINGS = [15 * 60, 30 * 60, 60 * 60, 2 * 60 * 60] as const;
export const DEFAULT_SITTING: number = 30 * 60;

const ROWS = 3;
/** One row is kept for a book the sitting only moves along, while there is one. */
const FINISHED_ROWS = 2;

export interface SittingRow {
    book: DashboardTimeToReadBook;
    /** Points of progress this sitting adds. */
    gain: number;
    finishes: boolean;
    /** Reading left once the sitting is over; to the end of the book when it is finished. */
    seconds: number;
}

/**
 * What one sitting does: the books it would finish, open ones before unread and long before short,
 * then the book being read, then the ones it moves furthest.
 */
export function sittingRows(
    books: readonly DashboardTimeToReadBook[],
    sitting: number,
): SittingRow[] {
    const finished = books
        .filter((book) => book.seconds_left <= sitting)
        .sort(
            (a, b) =>
                Number(b.progress > 0) - Number(a.progress > 0) ||
                b.seconds_left - a.seconds_left,
        )
        .map((book) => ({
            book,
            gain: 100 - book.progress,
            finishes: true,
            seconds: book.seconds_left,
        }));

    const current = books[0];
    const moved = books
        .filter((book) => book.seconds_left > sitting)
        .sort(
            (a, b) =>
                Number(b === current) - Number(a === current) ||
                a.seconds_left - b.seconds_left,
        )
        .map((book) => ({
            book,
            gain: Math.max(
                1,
                Math.round(
                    (sitting / book.seconds_left) * (100 - book.progress),
                ),
            ),
            finishes: false,
            seconds: book.seconds_left - sitting,
        }));

    const finishedRows = Math.max(FINISHED_ROWS, ROWS - moved.length);
    return [...finished.slice(0, finishedRows), ...moved].slice(0, ROWS);
}

export function storedSitting(value: unknown): number {
    return SITTINGS.find((seconds) => seconds === value) ?? DEFAULT_SITTING;
}
