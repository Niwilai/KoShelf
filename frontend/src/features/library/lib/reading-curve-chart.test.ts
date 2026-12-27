import { describe, expect, it } from 'vitest';

import { readingCurveOption, sittingRangeOption } from './reading-curve-chart';

const theme = {
    foreground: '#0f172a',
    muted: '#64748b',
    card: '#ffffff',
    border: '#e2e8f0',
    dark: false,
};

describe('reading curve charts', () => {
    it('plots daily minutes against the furthest page', () => {
        const option = readingCurveOption(
            [
                {
                    day: '2026-12-21',
                    label: '21 Dec',
                    minutes: 12,
                    page: 40,
                    tooltip: '21 Dec',
                },
            ],
            367,
            theme,
            { minutes: 'Minutes', progress: 'Page' },
        );
        const series = option.series as Array<{
            type: string;
            yAxisIndex?: number;
        }>;
        expect(series.map((entry) => entry.type)).toEqual(['bar', 'line']);
        expect(series[1]?.yAxisIndex).toBe(1);
    });

    it('draws each sitting as a page range', () => {
        const option = sittingRangeOption(
            [
                {
                    label: '21 Dec',
                    startPage: 40,
                    endPage: 52,
                    tooltip: 'Pages 40–52',
                },
            ],
            367,
            theme,
        );
        const series = option.series as Array<{ data: number[] }>;
        expect(series[0]?.data).toEqual([39]);
        expect(series[1]?.data).toEqual([13]);
    });
});
