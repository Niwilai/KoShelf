import type { EChartsCoreOption } from '../../../shared/ui/charts/echarts';
import {
    chartTooltip,
    escapeChartHtml,
    type ChartTheme,
} from '../../../shared/ui/charts/chart-theme';

const LIGHT_HOURS = ['#e0f2fe', '#7dd3fc', '#0ea5e9', '#0369a1'];
const DARK_HOURS = ['#082f49', '#075985', '#0ea5e9', '#7dd3fc'];

export function readingHoursOption(
    hours: number[][],
    weekdays: string[],
    theme: ChartTheme,
    tooltipFor: (day: number, hour: number, seconds: number) => string,
): EChartsCoreOption {
    const maximum = Math.max(0, ...hours.flat(), 1);
    const colors = theme.dark ? DARK_HOURS : LIGHT_HOURS;
    const data = hours.flatMap((row, day) =>
        row.map((seconds, hour) => [hour, day, seconds]),
    );

    return {
        grid: {
            top: 8,
            right: 8,
            bottom: 24,
            left: 36,
            outerBoundsMode: 'same',
            outerBoundsContain: 'axisLabel',
        },
        tooltip: {
            ...chartTooltip(theme),
            formatter: (params: { data?: [number, number, number] }) => {
                const cell = params.data;
                if (!cell) {
                    return '';
                }
                return escapeChartHtml(tooltipFor(cell[1], cell[0], cell[2]));
            },
        },
        xAxis: {
            type: 'category',
            data: Array.from({ length: 24 }, (_, hour) =>
                String(hour).padStart(2, '0'),
            ),
            splitArea: { show: true },
            axisLabel: {
                color: theme.muted,
                fontSize: 10,
                interval: 2,
            },
            axisLine: { lineStyle: { color: theme.border } },
        },
        yAxis: {
            type: 'category',
            data: weekdays,
            inverse: true,
            axisLabel: { color: theme.muted, fontSize: 11 },
            axisLine: { lineStyle: { color: theme.border } },
        },
        visualMap: {
            show: false,
            min: 0,
            max: maximum,
            inRange: { color: [theme.dark ? '#1f2937' : '#f1f5f9', ...colors] },
        },
        series: [
            {
                type: 'heatmap',
                data,
                itemStyle: {
                    borderColor: theme.card,
                    borderWidth: 1,
                },
            },
        ],
    };
}

export function tasteBarOption(
    rows: Array<{ label: string; seconds: number; percent: number }>,
    theme: ChartTheme,
    tooltipFor: (row: {
        label: string;
        seconds: number;
        percent: number;
    }) => string,
): EChartsCoreOption {
    return {
        grid: {
            top: 4,
            right: 12,
            bottom: 4,
            left: 4,
            outerBoundsMode: 'same',
            outerBoundsContain: 'axisLabel',
        },
        tooltip: {
            ...chartTooltip(theme),
            formatter: (params: { dataIndex: number }) => {
                const row = rows[params.dataIndex];
                return row ? escapeChartHtml(tooltipFor(row)) : '';
            },
        },
        xAxis: {
            type: 'value',
            max: 100,
            axisLabel: {
                color: theme.muted,
                formatter: (value: number) => `${value}%`,
            },
            splitLine: { lineStyle: { color: theme.border } },
        },
        yAxis: {
            type: 'category',
            inverse: true,
            data: rows.map((row) => row.label),
            axisLabel: { color: theme.foreground, fontSize: 12 },
            axisLine: { show: false },
            axisTick: { show: false },
        },
        series: [
            {
                type: 'bar',
                data: rows.map((row) => Number(row.percent.toFixed(1))),
                barMaxWidth: 14,
                itemStyle: {
                    color: '#0ea5e9',
                    borderRadius: [0, 4, 4, 0],
                },
            },
        ],
    };
}
