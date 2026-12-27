import type { EChartsCoreOption } from '../../../shared/ui/charts/echarts';
import {
    chartTooltip,
    escapeChartHtml,
    type ChartTheme,
} from '../../../shared/ui/charts/chart-theme';

export type ReadingCurveDay = {
    day: string;
    label: string;
    minutes: number;
    page: number;
    tooltip: string;
};

export type ReadingCurveSitting = {
    label: string;
    startPage: number;
    endPage: number;
    tooltip: string;
};

export function readingCurveOption(
    days: ReadingCurveDay[],
    totalPages: number,
    theme: ChartTheme,
    labels: { minutes: string; progress: string },
): EChartsCoreOption {
    return {
        grid: {
            top: 28,
            right: 36,
            bottom: 28,
            left: 8,
            outerBoundsMode: 'same',
            outerBoundsContain: 'axisLabel',
        },
        tooltip: {
            ...chartTooltip(theme),
            trigger: 'axis',
            formatter: (params: Array<{ dataIndex: number }>) => {
                const day = days[params[0]?.dataIndex ?? 0];
                return day
                    ? escapeChartHtml(day.tooltip).replaceAll('\n', '<br>')
                    : '';
            },
        },
        legend: {
            data: [labels.minutes, labels.progress],
            textStyle: { color: theme.muted, fontSize: 11 },
        },
        xAxis: {
            type: 'category',
            data: days.map((day) => day.label),
            axisLabel: {
                color: theme.muted,
                fontSize: 10,
                interval: Math.max(0, Math.floor(days.length / 6) - 1),
            },
            axisLine: { lineStyle: { color: theme.border } },
            axisTick: { show: false },
        },
        yAxis: [
            {
                type: 'value',
                min: 0,
                axisLabel: { color: theme.muted, fontSize: 10 },
                splitLine: { lineStyle: { color: theme.border } },
            },
            {
                type: 'value',
                min: 0,
                max: Math.max(totalPages, 1),
                axisLabel: { color: theme.muted, fontSize: 10 },
                splitLine: { show: false },
            },
        ],
        series: [
            {
                name: labels.minutes,
                type: 'bar',
                data: days.map((day) => day.minutes),
                itemStyle: { color: '#0284c7' },
            },
            {
                name: labels.progress,
                type: 'line',
                yAxisIndex: 1,
                data: days.map((day) => day.page),
                showSymbol: days.length < 24,
                lineStyle: { color: '#d97706', width: 2 },
                itemStyle: { color: '#d97706' },
            },
        ],
    };
}

export function sittingRangeOption(
    sittings: ReadingCurveSitting[],
    totalPages: number,
    theme: ChartTheme,
): EChartsCoreOption {
    return {
        grid: {
            top: 12,
            right: 12,
            bottom: 24,
            left: 8,
            outerBoundsMode: 'same',
            outerBoundsContain: 'axisLabel',
        },
        tooltip: {
            ...chartTooltip(theme),
            formatter: (params: { dataIndex?: number }) => {
                const sitting = sittings[params.dataIndex ?? 0];
                return sitting
                    ? escapeChartHtml(sitting.tooltip).replaceAll('\n', '<br>')
                    : '';
            },
        },
        xAxis: {
            type: 'value',
            min: 1,
            max: Math.max(totalPages, 1),
            axisLabel: { color: theme.muted, fontSize: 10 },
            splitLine: { lineStyle: { color: theme.border } },
        },
        yAxis: {
            type: 'category',
            data: sittings.map((sitting) => sitting.label),
            axisLabel: { color: theme.muted, fontSize: 10 },
            axisTick: { show: false },
            axisLine: { lineStyle: { color: theme.border } },
        },
        series: [
            {
                type: 'bar',
                stack: 'range',
                data: sittings.map((sitting) =>
                    Math.max(0, sitting.startPage - 1),
                ),
                itemStyle: { color: 'transparent' },
                emphasis: { disabled: true },
                tooltip: { show: false },
            },
            {
                type: 'bar',
                stack: 'range',
                data: sittings.map((sitting) =>
                    Math.max(1, sitting.endPage - sitting.startPage + 1),
                ),
                itemStyle: { color: '#0284c7' },
            },
        ],
    };
}
