import { describe, expect, it } from 'vitest';
import type { DashboardTimeToReadBook } from '../api';
import { sittingRows } from './sitting';

const MINUTE = 60;

function book(
    id: string,
    minutesLeft: number,
    progress = 0,
): DashboardTimeToReadBook {
    return {
        id,
        title: id,
        cover_url: `/assets/covers/${id}.webp`,
        content_type: 'book',
        progress,
        seconds_left: minutesLeft * MINUTE,
    };
}

const ids = (rows: ReturnType<typeof sittingRows>) =>
    rows.map((row) => row.book.id);

describe('sittingRows', () => {
    it('finishes two books at most and fills up with the one being read', () => {
        const books = [
            book('1', 180, 40),
            book('2', 20),
            book('3', 28),
            book('4', 10),
            book('5', 45, 60),
        ];

        const rows = sittingRows(books, 30 * MINUTE);

        expect(ids(rows)).toEqual(['3', '2', '1']);
        expect(rows.map((row) => row.finishes)).toEqual([true, true, false]);
    });

    it('says how far a sitting moves a book and how much is left after it', () => {
        const [row] = sittingRows([book('1', 120, 40)], 30 * MINUTE);

        expect(row).toMatchObject({
            gain: 15,
            finishes: false,
            seconds: 90 * MINUTE,
        });
    });

    it('puts the books a sitting moves furthest after the one being read', () => {
        expect(
            ids(
                sittingRows(
                    [book('1', 600, 10), book('2', 300, 10), book('3', 90, 10)],
                    30 * MINUTE,
                ),
            ),
        ).toEqual(['1', '3', '2']);
    });
});
