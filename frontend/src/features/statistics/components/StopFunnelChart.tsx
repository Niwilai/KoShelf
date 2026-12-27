import { useMemo } from 'react';

import { translation } from '../../../shared/i18n';
import { useChartTheme } from '../../../shared/ui/charts/chart-theme';
import { EChart } from '../../../shared/ui/charts/EChart';
import { stopFunnelOption } from '../lib/stop-funnel';
import type { FunnelStep } from '../model/stop-bands';

const LABELS: Record<FunnelStep['key'], string> = {
    started: 'where-you-stop-started',
    quarter: 'where-you-stop-quarter',
    half: 'where-you-stop-half',
    'three-quarters': 'where-you-stop-three-quarters',
    finished: 'where-you-stop-finished',
};

export function StopFunnelChart({ steps }: { steps: FunnelStep[] }) {
    const theme = useChartTheme();
    const labeled = useMemo(
        () =>
            steps.map((step) => ({
                ...step,
                label: translation.get(LABELS[step.key]),
            })),
        [steps],
    );
    const option = useMemo(
        () => stopFunnelOption(labeled, theme),
        [labeled, theme],
    );

    return (
        <div className="grid gap-4">
            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {labeled.map((step) => (
                    <li
                        key={step.key}
                        className="rounded-xl bg-muted/60 px-3 py-2.5"
                    >
                        <p className="text-xl font-semibold tabular-nums tracking-tight">
                            {step.count}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {step.label}
                        </p>
                    </li>
                ))}
            </ol>
            <EChart
                option={option}
                ariaLabel={translation.get('where-you-stop-chart')}
                className="h-[240px] w-full"
            />
        </div>
    );
}
