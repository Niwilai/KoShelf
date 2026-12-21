import type { EChartsCoreOption } from '../../../shared/ui/charts/echarts';
import {
    chartTooltip,
    escapeChartHtml,
    type ChartTheme,
} from '../../../shared/ui/charts/chart-theme';

const LIGHT_COLORS = ['#dcfce7', '#86efac', '#22c55e', '#16a34a'];
const DARK_COLORS = ['#14532d', '#15803d', '#22c55e', '#86efac'];

export type YearHeatmapDay = {
    date: string;
    seconds: number;
    tooltip: string;
};

export function yearHeatmapOption(
    year: number,
    days: YearHeatmapDay[],
    maxSeconds: number,
    theme: ChartTheme,
    monthNames: string[],
    dayNames: string[],
): EChartsCoreOption {
    const colors = theme.dark ? DARK_COLORS : LIGHT_COLORS;
    const ceiling = Math.max(maxSeconds, 1);
    const step = ceiling / colors.length;

    return {
        tooltip: {
            ...chartTooltip(theme),
            formatter: (params: { data?: [string, number]; name?: string }) => {
                const date = params.data?.[0];
                const day = days.find((entry) => entry.date === date);
                return day ? escapeChartHtml(day.tooltip) : '';
            },
        },
        visualMap: {
            show: false,
            type: 'piecewise',
            min: 0,
            max: ceiling,
            pieces: colors.map((color, index) => ({
                min: index === 0 ? 1 : step * index,
                max: index === colors.length - 1 ? ceiling : step * (index + 1),
                color,
            })),
            outOfRange: {
                color: theme.dark ? '#1f2937' : '#f3f4f6',
            },
        },
        calendar: {
            range: year,
            cellSize: ['auto', 16],
            left: 36,
            right: 8,
            top: 28,
            bottom: 8,
            splitLine: { show: false },
            itemStyle: {
                color: theme.dark ? '#1f2937' : '#f3f4f6',
                borderWidth: 2,
                borderColor: theme.card,
            },
            yearLabel: { show: false },
            monthLabel: {
                color: theme.muted,
                fontSize: 11,
                nameMap: monthNames,
            },
            dayLabel: {
                firstDay: 1,
                color: theme.muted,
                fontSize: 11,
                nameMap: dayNames,
            },
        },
        series: [
            {
                type: 'heatmap',
                coordinateSystem: 'calendar',
                data: days
                    .filter((day) => day.seconds > 0)
                    .map((day) => [day.date, day.seconds]),
            },
        ],
    };
}
