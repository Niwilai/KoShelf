import type { EChartsCoreOption } from '../../../shared/ui/charts/echarts';
import {
    chartTooltip,
    escapeChartHtml,
    type ChartTheme,
} from '../../../shared/ui/charts/chart-theme';
import type { FunnelStep } from '../model/stop-bands';

const BAR_COLORS = ['#0369a1', '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'];

export function stopFunnelOption(
    steps: Array<FunnelStep & { label: string }>,
    theme: ChartTheme,
): EChartsCoreOption {
    const started = steps[0]?.count ?? 0;

    return {
        grid: {
            top: 8,
            right: 36,
            bottom: 8,
            left: 8,
            outerBoundsMode: 'same',
            outerBoundsContain: 'axisLabel',
        },
        tooltip: {
            ...chartTooltip(theme),
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (params: Array<{ dataIndex: number }>) => {
                const step = steps[params[0]?.dataIndex ?? 0];
                return step
                    ? escapeChartHtml(`${step.label}: ${step.count}`)
                    : '';
            },
        },
        xAxis: {
            type: 'value',
            min: 0,
            max: Math.max(started, 1),
            splitLine: { lineStyle: { color: theme.border } },
            axisLabel: { color: theme.muted, fontSize: 11 },
        },
        yAxis: {
            type: 'category',
            inverse: true,
            data: steps.map((step) => step.label),
            axisTick: { show: false },
            axisLine: { show: false },
            axisLabel: { color: theme.foreground, fontSize: 12 },
        },
        series: [
            {
                type: 'bar',
                data: steps.map((step, index) => ({
                    value: step.count,
                    itemStyle: {
                        color: BAR_COLORS[index] ?? BAR_COLORS[0],
                        borderRadius: [0, 4, 4, 0],
                    },
                })),
                barMaxWidth: 22,
                label: {
                    show: true,
                    position: 'right',
                    color: theme.foreground,
                    fontSize: 12,
                },
            },
        ],
    };
}
