import { describe, expect, it } from 'vitest';

import { booksLeft, parseAge, yearWindowStart, yearsLeft } from './books-left';

describe('books left for a lifetime', () => {
    it('uses forty years and the last year of finishes', () => {
        expect(yearsLeft(40, 80)).toBe(40);
        expect(booksLeft(8, 40)).toBe(320);
        expect(yearWindowStart('2026-12-27')).toBe('2025-12-28');
        expect(parseAge('40')).toBe(40);
        expect(parseAge('0')).toBeNull();
    });
});
