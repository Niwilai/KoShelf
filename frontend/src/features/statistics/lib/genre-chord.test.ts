import { describe, expect, it } from 'vitest';

import { genreChordOption, shortenGenreLabel } from './genre-chord';

const theme = {
    foreground: '#0f172a',
    muted: '#64748b',
    card: '#ffffff',
    border: '#e2e8f0',
    dark: false,
};

const copy = {
    books: (count: number) => `${count} books`,
    pair: (count: number) => `${count} books carry both`,
};

describe('genreChordOption', () => {
    it('draws one chord node per genre and one ribbon per known link', () => {
        const option = genreChordOption(
            [
                { name: 'Fiction', books: 3 },
                { name: 'Classics', books: 2 },
            ],
            [
                { source: 'Fiction', target: 'Classics', books: 2 },
                { source: 'Fiction', target: 'Missing', books: 1 },
            ],
            theme,
            copy,
        );

        const series = (
            option.series as Array<{
                type: string;
                data: Array<{ name: string; books: number }>;
                links: Array<{ source: string; target: string; value: number }>;
            }>
        )[0];

        expect(series.type).toBe('chord');
        expect(series.data.map((node) => node.name)).toEqual([
            'Fiction',
            'Classics',
        ]);
        expect(series.links).toEqual([
            { source: 'Fiction', target: 'Classics', value: 2 },
        ]);
    });

    it('shortens a long genre name for the circle label', () => {
        expect(shortenGenreLabel('Fiction')).toBe('Fiction');
        expect(shortenGenreLabel('Motivational & Inspirational')).toBe(
            'Motivational & Inspir…',
        );
    });
});
