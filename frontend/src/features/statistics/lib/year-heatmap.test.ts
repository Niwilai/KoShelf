import { describe, expect, it } from 'vitest';

import { yearHeatmapOption } from './year-heatmap';

const theme = {
    foreground: '#0f172a',
    muted: '#64748b',
    card: '#ffffff',
    border: '#e2e8f0',
    dark: false,
};

describe('yearHeatmapOption', () => {
    it('plots reading days on a Monday-first calendar', () => {
        const option = yearHeatmapOption(
            2026,
            [
                {
                    date: '2026-01-01',
                    seconds: 0,
                    tooltip: '1 January: 0m',
                },
                {
                    date: '2026-01-02',
                    seconds: 1800,
                    tooltip: '2 January: 30m',
                },
            ],
            7200,
            theme,
            ['Jan'],
            ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        );

        const calendar = option.calendar as {
            range: number;
            dayLabel: { firstDay: number; nameMap: string[] };
        };
        const series = (
            option.series as Array<{
                type: string;
                data: Array<[string, number]>;
            }>
        )[0];

        expect(calendar.range).toBe(2026);
        expect(calendar.dayLabel.firstDay).toBe(1);
        expect(calendar.dayLabel.nameMap[0]).toBe('Sun');
        expect(series.type).toBe('heatmap');
        expect(series.data).toEqual([['2026-01-02', 1800]]);
    });
});
