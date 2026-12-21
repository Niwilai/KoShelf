import type { EChartsCoreOption } from '../../../shared/ui/charts/echarts';
import {
    chartTooltip,
    escapeChartHtml,
    type ChartTheme,
} from '../../../shared/ui/charts/chart-theme';

export type PageActivityBar = {
    page: number;
    seconds: number;
    tooltip: string;
    mark: string | null;
};

export type PageActivityChapter = {
    title: string;
    startPage: number;
    endPage: number;
    bandIndex: number;
};

export function pageActivityOption(
    bars: PageActivityBar[],
    chapters: PageActivityChapter[],
    theme: ChartTheme,
): EChartsCoreOption {
    const showZoom = bars.length > 180;

    return {
        grid: {
            top: 18,
            right: 8,
            bottom: showZoom ? 42 : 24,
            left: 8,
            outerBoundsMode: 'same',
            outerBoundsContain: 'axisLabel',
        },
        tooltip: {
            ...chartTooltip(theme),
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (params: Array<{ dataIndex: number }>) => {
                const bar = bars[params[0]?.dataIndex ?? 0];
                return bar
                    ? escapeChartHtml(bar.tooltip).replaceAll('\n', '<br>')
                    : '';
            },
        },
        dataZoom: showZoom
            ? [
                  { type: 'inside', start: 0, end: 35 },
                  { type: 'slider', height: 16, bottom: 4, start: 0, end: 35 },
              ]
            : undefined,
        xAxis: {
            type: 'category',
            data: bars.map((bar) => String(bar.page)),
            axisLabel: {
                color: theme.muted,
                fontSize: 10,
                interval: Math.max(0, Math.floor(bars.length / 8) - 1),
            },
            axisLine: { lineStyle: { color: theme.border } },
            axisTick: { show: false },
        },
        yAxis: {
            type: 'value',
            min: 0,
            axisLabel: { show: false },
            splitLine: { lineStyle: { color: theme.border } },
        },
        series: [
            {
                type: 'bar',
                data: bars.map((bar) => ({
                    value: bar.seconds,
                    itemStyle: {
                        color: bar.seconds > 0 ? '#0284c7' : 'transparent',
                    },
                })),
                barMaxWidth: 10,
                markArea: {
                    silent: true,
                    data: chapters.map((chapter) => [
                        {
                            xAxis: String(chapter.startPage),
                            itemStyle: {
                                color:
                                    chapter.bandIndex === 0
                                        ? 'transparent'
                                        : theme.dark
                                          ? 'rgba(255,255,255,0.03)'
                                          : 'rgba(100,116,139,0.06)',
                            },
                        },
                        { xAxis: String(chapter.endPage) },
                    ]),
                },
                markPoint: {
                    symbol: 'circle',
                    symbolSize: 7,
                    data: bars
                        .filter((bar) => bar.mark)
                        .map((bar) => ({
                            coord: [String(bar.page), bar.seconds],
                            itemStyle: { color: bar.mark ?? '#eab308' },
                        })),
                },
            },
        ],
    };
}
