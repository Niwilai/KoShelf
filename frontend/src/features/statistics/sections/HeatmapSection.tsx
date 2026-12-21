import { useEffect, useMemo, useRef } from 'react';

import {
    scrollToHorizontalOverflowRatio,
    scrollToHorizontalPosition,
} from '../../../shared/lib/dom/horizontal-scroll';
import {
    formatMonthOfYear,
    formatPlainDate,
} from '../../../shared/lib/intl/formatDate';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import { useChartTheme } from '../../../shared/ui/charts/chart-theme';
import { EChart } from '../../../shared/ui/charts/EChart';
import { DataFormatter } from '../lib/formatters';
import type { StatisticsYearResponse } from '../api/statistics-data';
import { translation } from '../../../shared/i18n';
import { yearHeatmapOption } from '../lib/year-heatmap';

type HeatmapSectionProps = {
    selectedYear: number | null;
    yearData: StatisticsYearResponse | undefined;
    loading: boolean;
    animationSeed: string;
};

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export function HeatmapSection({
    selectedYear,
    yearData,
    loading,
}: HeatmapSectionProps) {
    const theme = useChartTheme();
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const heatmapContainerRef = useRef<HTMLDivElement>(null);
    const effectiveYear = yearData?.year ?? selectedYear;

    const days = useMemo(() => {
        const activity = new Map(
            (yearData?.daily_activity ?? []).map((entry) => [
                entry.date,
                entry,
            ]),
        );
        if (!effectiveYear) {
            return [];
        }

        const result = [];
        const cursor = new Date(effectiveYear, 0, 1);
        while (cursor.getFullYear() === effectiveYear) {
            const date = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
            const entry = activity.get(date);
            const seconds = entry?.reading_time_sec ?? 0;
            const pages = entry?.pages_read ?? 0;
            const tooltipDate = formatPlainDate(date, {
                monthStyle: 'long',
                yearDisplay: 'auto',
            });
            result.push({
                date,
                seconds,
                tooltip: `${tooltipDate}: ${DataFormatter.formatReadTime(seconds)}, ${DataFormatter.formatCount(pages)} ${translation.get('pages-label', pages)}`,
            });
            cursor.setDate(cursor.getDate() + 1);
        }
        return result;
    }, [effectiveYear, yearData]);

    const maxSeconds = useMemo(() => {
        const configured = yearData?.heatmap_config.max_scale_sec;
        if (configured !== null && configured !== undefined) {
            return configured;
        }
        return Math.max(0, ...days.map((day) => day.seconds));
    }, [days, yearData]);

    const option = useMemo(() => {
        if (!effectiveYear) {
            return {};
        }
        return yearHeatmapOption(
            effectiveYear,
            days,
            maxSeconds,
            theme,
            Array.from({ length: 12 }, (_, monthIndex) =>
                formatMonthOfYear(monthIndex, { monthStyle: 'short' }),
            ),
            WEEKDAYS.map((day) => translation.get(`weekday.${day}`)),
        );
    }, [days, effectiveYear, maxSeconds, theme]);

    useEffect(() => {
        const scrollContainer = scrollContainerRef.current;
        const heatmapContainer = heatmapContainerRef.current;
        if (!scrollContainer || !heatmapContainer || !effectiveYear) {
            return;
        }

        if (effectiveYear === new Date().getFullYear()) {
            const weekWidth = heatmapContainer.scrollWidth / 53;
            const today = new Date();
            const janFirst = new Date(today.getFullYear(), 0, 1);
            const janDayOfWeek = janFirst.getDay();
            const shiftToMonday = janDayOfWeek === 0 ? -6 : 1 - janDayOfWeek;
            const firstMonday = new Date(janFirst);
            firstMonday.setDate(janFirst.getDate() + shiftToMonday);
            const daysDiff = Math.floor(
                (today.getTime() - firstMonday.getTime()) /
                    (1000 * 60 * 60 * 24),
            );
            scrollToHorizontalPosition(
                scrollContainer,
                heatmapContainer,
                Math.floor(daysDiff / 7) * weekWidth,
                0.7,
            );
            return;
        }

        scrollToHorizontalOverflowRatio(scrollContainer, heatmapContainer, 0.8);
    }, [effectiveYear, yearData]);

    return (
        <div className="relative bg-card rounded-lg p-3 sm:p-4 md:p-5 border border-gray-200/30 dark:border-dark-700/70">
            {loading && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/70 backdrop-blur-[1px]">
                    <LoadingSpinner
                        size="md"
                        srLabel="Loading reading heatmap"
                    />
                </div>
            )}

            <div
                className="overflow-x-auto overflow-y-hidden scrollbar-hide"
                ref={scrollContainerRef}
            >
                <div
                    className="min-w-[680px] sm:min-w-[850px] md:min-w-[900px] lg:min-w-[1100px]"
                    ref={heatmapContainerRef}
                >
                    <EChart
                        option={option}
                        ariaLabel={translation.get('reading-streak')}
                        className="h-44 w-full sm:h-48"
                    />
                </div>
            </div>

            <ul className="sr-only">
                {days
                    .filter((day) => day.seconds > 0)
                    .map((day) => (
                        <li key={day.date}>{day.tooltip}</li>
                    ))}
            </ul>

            <div className="flex items-center justify-end mt-4 space-x-2 text-xs font-medium">
                <span className="text-muted-foreground">
                    {translation.get('less')}
                </span>
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4 rounded-xs bg-muted"></div>
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4 rounded-xs bg-green-100 dark:bg-green-900"></div>
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4 rounded-xs bg-green-300 dark:bg-green-700"></div>
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4 rounded-xs bg-green-500 dark:bg-green-500"></div>
                <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4 rounded-xs bg-green-600 dark:bg-green-300"></div>
                <span className="text-muted-foreground">
                    {translation.get('more')}
                </span>
            </div>
        </div>
    );
}
