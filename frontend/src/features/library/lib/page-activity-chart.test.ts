import { describe, expect, it } from 'vitest';

import { pageActivityOption } from './page-activity-chart';

const theme = {
    foreground: '#0f172a',
    muted: '#64748b',
    card: '#ffffff',
    border: '#e2e8f0',
    dark: false,
};

describe('pageActivityOption', () => {
    it('adds a zoom slider only for long books', () => {
        const shortBook = pageActivityOption(
            [
                {
                    page: 1,
                    seconds: 40,
                    tooltip: 'Page 1',
                    mark: null,
                },
            ],
            [],
            theme,
        );
        const longBook = pageActivityOption(
            Array.from({ length: 181 }, (_, index) => ({
                page: index + 1,
                seconds: index === 0 ? 40 : 0,
                tooltip: `Page ${index + 1}`,
                mark: index === 0 ? '#eab308' : null,
            })),
            [
                {
                    title: 'One',
                    startPage: 1,
                    endPage: 90,
                    bandIndex: 0,
                },
            ],
            theme,
        );

        expect(shortBook.dataZoom).toBeUndefined();
        expect(Array.isArray(longBook.dataZoom)).toBe(true);
        const series = (
            longBook.series as Array<{
                type: string;
                markPoint: { data: unknown[] };
            }>
        )[0];
        expect(series.type).toBe('bar');
        expect(series.markPoint.data).toHaveLength(1);
    });
});
