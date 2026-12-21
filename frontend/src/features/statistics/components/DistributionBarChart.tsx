import { useMemo } from 'react';

import { useChartTheme } from '../../../shared/ui/charts/chart-theme';
import { EChart } from '../../../shared/ui/charts/EChart';
import { DataFormatter } from '../lib/formatters';
import {
    distributionBarOption,
    type DistributionBarTone,
} from '../lib/distribution-bar';

export type DistributionBarItem = {
    readTime: number;
    tooltip: string;
    label: string;
};

type DistributionBarChartProps = {
    items: DistributionBarItem[];
    heightClassName: string;
    tone: DistributionBarTone;
    ariaLabel: string;
};

export function DistributionBarChart({
    items,
    heightClassName,
    tone,
    ariaLabel,
}: DistributionBarChartProps) {
    const theme = useChartTheme();
    const option = useMemo(
        () =>
            distributionBarOption(items, theme, tone, (seconds) =>
                DataFormatter.formatReadTime(seconds),
            ),
        [items, theme, tone],
    );

    return (
        <div className={heightClassName}>
            <EChart
                option={option}
                ariaLabel={ariaLabel}
                className="h-full w-full"
            />
            <ul className="sr-only">
                {items.map((item) => (
                    <li key={item.label}>{item.tooltip}</li>
                ))}
            </ul>
        </div>
    );
}
