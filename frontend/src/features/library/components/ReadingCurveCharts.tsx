import { useMemo } from 'react';

import type {
    PageActivityDay,
    PageActivitySitting,
} from '../../../shared/contracts';
import { translation } from '../../../shared/i18n';
import { formatPlainDate } from '../../../shared/lib/intl/formatDate';
import { formatDuration } from '../../../shared/lib/intl/formatDuration';
import { useChartTheme } from '../../../shared/ui/charts/chart-theme';
import { EChart } from '../../../shared/ui/charts/EChart';
import {
    readingCurveOption,
    sittingRangeOption,
} from '../lib/reading-curve-chart';

const MAX_SITTINGS = 18;

export function ReadingCurveCharts({
    days,
    sittings,
    totalPages,
}: {
    days: PageActivityDay[];
    sittings: PageActivitySitting[];
    totalPages: number;
}) {
    const theme = useChartTheme();
    const curveDays = days.map((day) => ({
        day: day.day,
        label: formatPlainDate(day.day, { monthStyle: 'short' }),
        minutes: Math.round(day.reading_time_sec / 60),
        page: day.page,
        tooltip: `${formatPlainDate(day.day)}\n${formatDuration(day.reading_time_sec)}\n${translation.get('page-activity.page', { page: day.page })}`,
    }));
    const visibleSittings = sittings.slice(-MAX_SITTINGS).map((sitting) => ({
        label: formatPlainDate(sitting.day, { monthStyle: 'short' }),
        startPage: sitting.start_page,
        endPage: sitting.end_page,
        tooltip: `${formatPlainDate(sitting.day)}\n${translation.get('page-activity.sitting-range', { start: sitting.start_page, end: sitting.end_page })}\n${formatDuration(sitting.duration_sec)}`,
    }));
    const curve = useMemo(
        () =>
            readingCurveOption(curveDays, totalPages, theme, {
                minutes: translation.get('page-activity.curve-minutes'),
                progress: translation.get('page-activity.curve-progress'),
            }),
        [curveDays, theme, totalPages],
    );
    const ranges = useMemo(
        () => sittingRangeOption(visibleSittings, totalPages, theme),
        [theme, totalPages, visibleSittings],
    );

    if (days.length === 0) {
        return null;
    }

    return (
        <div className="mt-6 grid gap-6">
            <div>
                <h4 className="text-sm font-semibold">
                    {translation.get('page-activity.curve')}
                </h4>
                <p className="mt-1 text-sm text-muted-foreground">
                    {translation.get('page-activity.curve-description')}
                </p>
                <EChart
                    option={curve}
                    ariaLabel={translation.get('page-activity.curve')}
                    className="mt-3 h-64 w-full"
                />
            </div>
            {visibleSittings.length > 0 && (
                <div>
                    <h4 className="text-sm font-semibold">
                        {translation.get('page-activity.sittings')}
                    </h4>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {translation.get('page-activity.sittings-description')}
                    </p>
                    <EChart
                        option={ranges}
                        ariaLabel={translation.get('page-activity.sittings')}
                        className="mt-3 h-72 w-full"
                    />
                </div>
            )}
        </div>
    );
}
