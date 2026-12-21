import { describe, expect, it } from 'vitest';

import { readingHoursOption, tasteBarOption } from './insights-charts';

const theme = {
    foreground: '#0f172a',
    muted: '#64748b',
    card: '#ffffff',
    border: '#e2e8f0',
    dark: false,
};

describe('insights charts', () => {
    it('maps weekday hours onto a heatmap grid', () => {
        const hours = Array.from({ length: 7 }, (_, day) =>
            Array.from({ length: 24 }, (_, hour) =>
                day === 0 && hour === 20 ? 3600 : 0,
            ),
        );
        const option = readingHoursOption(
            hours,
            ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            theme,
            (day, hour, seconds) => `${day}:${hour}:${seconds}`,
        );
        const series = (
            option.series as Array<{
                type: string;
                data: Array<[number, number, number]>;
            }>
        )[0];

        expect(series.type).toBe('heatmap');
        expect(series.data).toHaveLength(168);
        expect(series.data[20]).toEqual([20, 0, 3600]);
    });

    it('draws taste shares as horizontal bars', () => {
        const option = tasteBarOption(
            [
                { label: 'Ursula Le Guin', seconds: 2700, percent: 75 },
                { label: 'Jane Austen', seconds: 900, percent: 25 },
            ],
            theme,
            (row) => row.label,
        );
        const series = (
            option.series as Array<{ type: string; data: number[] }>
        )[0];
        const yAxis = option.yAxis as { data: string[]; inverse: boolean };

        expect(series.type).toBe('bar');
        expect(series.data).toEqual([75, 25]);
        expect(yAxis.inverse).toBe(true);
        expect(yAxis.data).toEqual(['Ursula Le Guin', 'Jane Austen']);
    });
});
