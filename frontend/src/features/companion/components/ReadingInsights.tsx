import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LuClock3, LuChartNoAxesCombined } from 'react-icons/lu';
import {
    companionApi,
    type InsightsRange,
    type ReadingInsightsData,
    type TasteDimension,
} from '../api';
import { translation } from '../../../shared/i18n';
import { formatNumber } from '../../../shared/lib/intl/formatNumber';
import { formatPlainDate } from '../../../shared/lib/intl/formatDate';
import { formatLanguageDisplayName } from '../../library/lib/library-detail-formatters';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import { PageErrorState } from '../../../shared/ui/feedback/PageErrorState';
import { useChartTheme } from '../../../shared/ui/charts/chart-theme';
import { EChart } from '../../../shared/ui/charts/EChart';
import { readingHoursOption, tasteBarOption } from '../lib/insights-charts';

const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const dimensions: TasteDimension[] = [
    'authors',
    'genres',
    'languages',
    'series',
];
const dimensionLabels: Record<TasteDimension, string> = {
    authors: 'insights-authors',
    genres: 'insights-genres',
    languages: 'insights-languages',
    series: 'insights-series',
};
const rangeLabels: Record<InsightsRange, string> = {
    '30': 'insights-range-30',
    '90': 'insights-range-90',
    '365': 'insights-range-365',
    all: 'insights-range-all',
};
function duration(seconds: number): string {
    if (seconds > 0 && seconds < 60)
        return translation.get('insights-under-minute');
    return translation.get('insights-duration', {
        hours: formatNumber(Math.floor(seconds / 3600)),
        minutes: formatNumber(Math.floor((seconds % 3600) / 60)),
    });
}

function ReadingHours({ data }: { data: ReadingInsightsData }) {
    const theme = useChartTheme();
    const [active, setActive] = useState(20);
    const cellLabel = (index: number) => {
        const day = Math.floor(index / 24);
        const hour = index % 24;
        return `${translation.get(`weekday.${weekdays[day]}`)} · ${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00 · ${duration(data.hours[day]?.[hour] ?? 0)}`;
    };
    const option = useMemo(
        () =>
            readingHoursOption(
                data.hours,
                weekdays.map((day) => translation.get(`weekday.${day}`)),
                theme,
                (day, hour, seconds) =>
                    `${translation.get(`weekday.${weekdays[day]}`)} · ${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00 · ${duration(seconds)}`,
            ),
        [data.hours, theme],
    );
    return (
        <section
            aria-labelledby="reading-hours-heading"
            className="min-w-0 rounded-2xl border border-border bg-card p-5 md:p-7"
        >
            <h3
                id="reading-hours-heading"
                className="flex items-center gap-2 text-lg font-semibold"
            >
                <LuClock3 className="text-primary-500" aria-hidden="true" />
                {translation.get('insights-hours')}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
                {translation.get('insights-hours-description')}
            </p>
            <div className="relative mt-5 overflow-x-auto pb-2">
                <EChart
                    option={option}
                    ariaLabel={translation.get('insights-hours')}
                    className="h-64 w-full min-w-[440px]"
                    onEvents={{
                        mouseover: (params) => {
                            const cell = (
                                params as { data?: [number, number, number] }
                            ).data;
                            if (cell) {
                                setActive(cell[1] * 24 + cell[0]);
                            }
                        },
                    }}
                />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <p aria-live="polite" aria-atomic="true">
                    {cellLabel(active)}
                </p>
                <div className="flex items-center gap-1.5 font-medium">
                    <span>{translation.get('less')}</span>
                    <span className="h-2.5 w-2.5 rounded-xs bg-muted" />
                    <span className="h-2.5 w-2.5 rounded-xs bg-sky-200 dark:bg-sky-950" />
                    <span className="h-2.5 w-2.5 rounded-xs bg-sky-400 dark:bg-sky-700" />
                    <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" />
                    <span className="h-2.5 w-2.5 rounded-xs bg-sky-700 dark:bg-sky-300" />
                    <span>{translation.get('more')}</span>
                </div>
            </div>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
                {translation.get('insights-clock-note', {
                    timezone: data.timezone,
                    start: data.day_start,
                })}
            </p>
        </section>
    );
}

function ReadingTaste({ data }: { data: ReadingInsightsData }) {
    const [dimension, setDimension] = useState<TasteDimension>('authors');
    const theme = useChartTheme();
    const rows = useMemo(() => {
        const buckets = data[dimension];
        const visible = buckets.slice(0, 7).map((bucket) => ({
            ...bucket,
            display:
                bucket.label === null
                    ? translation.get(
                          dimension === 'series'
                              ? 'insights-no-series'
                              : 'insights-unknown',
                      )
                    : dimension === 'languages'
                      ? formatLanguageDisplayName(bucket.label)
                      : bucket.label,
        }));
        const rest = buckets
            .slice(7)
            .reduce((sum, bucket) => sum + bucket.reading_time_sec, 0);
        if (rest > 0) {
            visible.push({
                label: '__other',
                display: translation.get('insights-other'),
                reading_time_sec: rest,
            });
        }
        return visible.map((bucket) => ({
            label: bucket.display,
            seconds: bucket.reading_time_sec,
            percent:
                data.total_reading_time_sec > 0
                    ? (bucket.reading_time_sec / data.total_reading_time_sec) *
                      100
                    : 0,
        }));
    }, [data, dimension]);
    const option = useMemo(
        () =>
            tasteBarOption(rows, theme, (row) => {
                return `${row.label}: ${duration(row.seconds)} · ${formatNumber(row.percent, { maximumFractionDigits: 1 })}%`;
            }),
        [rows, theme],
    );
    return (
        <section
            aria-labelledby="reading-taste-heading"
            className="min-w-0 rounded-2xl border border-border bg-card p-5 md:p-7"
        >
            <h3
                id="reading-taste-heading"
                className="flex items-center gap-2 text-lg font-semibold"
            >
                <LuChartNoAxesCombined
                    className="text-primary-500"
                    aria-hidden="true"
                />
                {translation.get('insights-taste')}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
                {translation.get('insights-taste-description')}
            </p>
            <div
                role="group"
                aria-label={translation.get('insights-taste-group')}
                className="mt-5 flex flex-wrap gap-1 rounded-xl bg-muted p-1"
            >
                {dimensions.map((value) => (
                    <button
                        type="button"
                        key={value}
                        aria-pressed={dimension === value}
                        onClick={() => setDimension(value)}
                        className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-primary-500 ${dimension === value ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-primary-600 dark:hover:text-primary-300'}`}
                    >
                        {translation.get(dimensionLabels[value])}
                    </button>
                ))}
            </div>
            <div
                className="mt-5 w-full"
                style={{ height: Math.max(180, rows.length * 36) }}
            >
                <EChart
                    option={option}
                    ariaLabel={translation.get(dimensionLabels[dimension])}
                    className="h-full w-full"
                />
            </div>
            <ol
                className="sr-only"
                aria-label={translation.get(dimensionLabels[dimension])}
            >
                {rows.map((row, index) => (
                    <li key={`${dimension}-${index}`}>
                        {row.label} {duration(row.seconds)}{' '}
                        {formatNumber(row.percent, {
                            maximumFractionDigits: 1,
                        })}
                        %
                    </li>
                ))}
            </ol>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
                {translation.get('insights-taste-note')}
            </p>
        </section>
    );
}

export function ReadingInsights() {
    const [range, setRange] = useState<InsightsRange>('90');
    const query = useQuery({
        queryKey: ['reading-insights', range],
        queryFn: () => companionApi.insights(range),
        refetchInterval: 60_000,
    });
    const data = query.data;
    return (
        <section
            aria-labelledby="reading-insights-heading"
            className="space-y-5 pt-3"
        >
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2
                        id="reading-insights-heading"
                        className="text-xl font-semibold tracking-tight"
                    >
                        {translation.get('insights-heading')}
                    </h2>
                    {data && (
                        <p className="mt-1 text-sm text-muted-foreground">
                            {translation.get('insights-summary', {
                                time: duration(data.total_reading_time_sec),
                                books: formatNumber(data.books_read),
                            })}
                            {data.from_day &&
                                ` · ${formatPlainDate(data.from_day)} – ${formatPlainDate(data.to_day)}`}
                        </p>
                    )}
                </div>
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    {translation.get('insights-period')}
                    <select
                        value={range}
                        onChange={(event) =>
                            setRange(event.target.value as InsightsRange)
                        }
                        className="rounded-lg border border-border bg-card px-3 py-2 text-foreground focus-visible:outline-primary-500"
                    >
                        {(['30', '90', '365', 'all'] as const).map((value) => (
                            <option key={value} value={value}>
                                {translation.get(rangeLabels[value])}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            {query.isLoading && <LoadingSpinner />}
            {query.isError && (
                <PageErrorState
                    error={query.error}
                    onRetry={() => query.refetch()}
                />
            )}
            {data &&
                (data.total_reading_time_sec > 0 ? (
                    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
                        <ReadingHours data={data} />
                        <ReadingTaste data={data} />
                    </div>
                ) : (
                    <p className="rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">
                        {translation.get('insights-empty')}
                    </p>
                ))}
        </section>
    );
}
