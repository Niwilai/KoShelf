import type { EChartsCoreOption } from '../../../shared/ui/charts/echarts';
import {
    chartTooltip,
    escapeChartHtml,
    type ChartTheme,
} from '../../../shared/ui/charts/chart-theme';
import type { DistributionBarItem } from '../components/DistributionBarChart';

export type DistributionBarTone = 'yearly' | 'weekly';

const TONES: Record<DistributionBarTone, [string, string]> = {
    yearly: ['#4f46e5', '#8b5cf6'],
    weekly: ['#2563eb', '#38bdf8'],
};

export function distributionBarOption(
    items: DistributionBarItem[],
    theme: ChartTheme,
    tone: DistributionBarTone,
    formatValue: (seconds: number) => string,
): EChartsCoreOption {
    const [from, to] = TONES[tone];

    return {
        grid: {
            top: 12,
            right: 8,
            bottom: 28,
            left: 8,
            outerBoundsMode: 'same',
            outerBoundsContain: 'axisLabel',
        },
        tooltip: {
            ...chartTooltip(theme),
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (params: Array<{ dataIndex: number }>) => {
                const item = items[params[0]?.dataIndex ?? 0];
                return item ? escapeChartHtml(item.tooltip) : '';
            },
        },
        xAxis: {
            type: 'category',
            data: items.map((item) => item.label),
            axisTick: { show: false },
            axisLine: { lineStyle: { color: theme.border } },
            axisLabel: { color: theme.muted, fontSize: 11 },
        },
        yAxis: {
            type: 'value',
            min: 0,
            splitLine: { lineStyle: { color: theme.border } },
            axisLabel: {
                color: theme.muted,
                fontSize: 11,
                formatter: (value: number) => formatValue(value),
            },
        },
        series: [
            {
                type: 'bar',
                data: items.map((item) => item.readTime),
                barMaxWidth: 36,
                itemStyle: {
                    borderRadius: [4, 4, 0, 0],
                    color: {
                        type: 'linear',
                        x: 0,
                        y: 1,
                        x2: 0,
                        y2: 0,
                        colorStops: [
                            { offset: 0, color: from },
                            { offset: 1, color: to },
                        ],
                    },
                },
            },
        ],
    };
}
