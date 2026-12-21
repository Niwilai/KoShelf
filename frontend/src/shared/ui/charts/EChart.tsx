import { useEffect, useRef } from 'react';

import { echarts, type EChartsCoreOption, type EChartsType } from './echarts';

type ChartEventHandler = (params: unknown) => void;

type EChartProps = {
    option: EChartsCoreOption;
    ariaLabel: string;
    className?: string;
    onEvents?: Record<string, ChartEventHandler>;
    onChart?: (chart: EChartsType | null) => void;
};

export function EChart({
    option,
    ariaLabel,
    className,
    onEvents,
    onChart,
}: EChartProps) {
    const hostRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<EChartsType | null>(null);
    const onChartRef = useRef(onChart);

    useEffect(() => {
        onChartRef.current = onChart;
    }, [onChart]);

    useEffect(() => {
        const host = hostRef.current;
        if (!host) {
            return;
        }

        let chart: ReturnType<typeof echarts.init>;
        try {
            chart = echarts.init(host, undefined, { renderer: 'svg' });
        } catch {
            return;
        }
        chartRef.current = chart;
        onChartRef.current?.(chart);

        const observer =
            typeof ResizeObserver === 'undefined'
                ? null
                : new ResizeObserver(() => {
                      chart.resize();
                  });
        observer?.observe(host);

        return () => {
            observer?.disconnect();
            onChartRef.current?.(null);
            chart.dispose();
            chartRef.current = null;
        };
    }, []);

    useEffect(() => {
        chartRef.current?.setOption(option, true);
    }, [option]);

    useEffect(() => {
        const chart = chartRef.current;
        if (!chart || !onEvents) {
            return;
        }

        const entries = Object.entries(onEvents);
        for (const [name, handler] of entries) {
            chart.on(name, handler);
        }
        return () => {
            for (const [name, handler] of entries) {
                chart.off(name, handler);
            }
        };
    }, [onEvents]);

    return (
        <div
            ref={hostRef}
            role="img"
            aria-label={ariaLabel}
            className={className}
        />
    );
}
