import { describe, expect, it } from 'vitest';

import { stopFunnelOption } from './stop-funnel';

const theme = {
    foreground: '#0f172a',
    muted: '#64748b',
    card: '#ffffff',
    border: '#e2e8f0',
    dark: false,
};

describe('stopFunnelOption', () => {
    it('draws one horizontal bar per progress step', () => {
        const option = stopFunnelOption(
            [
                { key: 'started', count: 37, label: 'Started' },
                { key: 'quarter', count: 21, label: 'Reached 25%' },
                { key: 'half', count: 10, label: 'Reached 50%' },
                { key: 'three-quarters', count: 2, label: 'Reached 75%' },
                { key: 'finished', count: 2, label: 'Finished' },
            ],
            theme,
        );

        const series = option.series as Array<{
            type: string;
            data: Array<{ value: number }>;
        }>;
        const yAxis = option.yAxis as { data: string[]; inverse: boolean };

        expect(series[0]?.type).toBe('bar');
        expect(series[0]?.data.map((item) => item.value)).toEqual([
            37, 21, 10, 2, 2,
        ]);
        expect(yAxis.inverse).toBe(true);
        expect(yAxis.data).toEqual([
            'Started',
            'Reached 25%',
            'Reached 50%',
            'Reached 75%',
            'Finished',
        ]);
    });
});
