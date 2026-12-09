import { useState } from 'react';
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
const colors = [
    'bg-gray-100 dark:bg-dark-800',
    'bg-sky-100 dark:bg-sky-950',
    'bg-sky-300 dark:bg-sky-800',
    'bg-sky-500 dark:bg-sky-600',
    'bg-sky-700 dark:bg-sky-400',
];

function duration(seconds: number): string {
    if (seconds > 0 && seconds < 60)
        return translation.get('insights-under-minute');
    return translation.get('insights-duration', {
        hours: formatNumber(Math.floor(seconds / 3600)),
        minutes: formatNumber(Math.floor((seconds % 3600) / 60)),
    });
}

function ReadingHours({ data }: { data: ReadingInsightsData }) {
    const [active, setActive] = useState(0);
    const maximum = Math.max(0, ...data.hours.flat());
    const cellLabel = (index: number) => {
        const day = Math.floor(index / 24);
        const hour = index % 24;
        return `${translation.get(`weekday.${weekdays[day]}`)} · ${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00 · ${duration(data.hours[day]?.[hour] ?? 0)}`;
    };
    return (
        <section
            aria-labelledby="reading-hours-heading"
            className="min-w-0 rounded-2xl border border-gray-200 dark:border-dark-700 bg-white dark:bg-dark-850/60 p-5 md:p-7"
        >
            <h3
                id="reading-hours-heading"
                className="flex items-center gap-2 text-lg font-semibold"
            >
                <LuClock3 className="text-primary-500" aria-hidden="true" />
                {translation.get('insights-hours')}
            </h3>
            <p className="mt-2 text-sm text-gray-500 dark:text-dark-400">
                {translation.get('insights-hours-description')}
            </p>
            <div className="relative mt-5 overflow-x-auto pb-2">
                <table className="w-full min-w-[440px] table-fixed border-separate border-spacing-1 text-xs">
                    <caption className="sr-only">
                        {translation.get('insights-hours')} —{' '}
                        {translation.get('insights-keyboard')}
                    </caption>
                    <thead>
                        <tr>
                            <th className="w-9">
                                <span className="sr-only">
                                    {translation.get('insights-weekday')}
                                </span>
                            </th>
                            {Array.from({ length: 24 }, (_, hour) => (
                                <th
                                    scope="col"
                                    key={hour}
                                    className="pb-2 font-normal text-gray-500 dark:text-dark-400"
                                >
                                    <span className={hour % 3 ? 'sr-only' : ''}>
                                        {String(hour).padStart(2, '0')}
                                    </span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {data.hours.map((hours, day) => (
                            <tr key={day}>
                                <th
                                    scope="row"
                                    className="text-left font-medium text-gray-500 dark:text-dark-400"
                                >
                                    {translation.get(
                                        `weekday.${weekdays[day]}`,
                                    )}
                                </th>
                                {hours.map((seconds, hour) => {
                                    const index = day * 24 + hour;
                                    const level =
                                        seconds === 0
                                            ? 0
                                            : Math.max(
                                                  1,
                                                  Math.ceil(
                                                      (seconds / maximum) * 4,
                                                  ),
                                              );
                                    return (
                                        <td key={hour} className="p-0">
                                            <button
                                                type="button"
                                                data-cell={index}
                                                tabIndex={
                                                    active === index ? 0 : -1
                                                }
                                                className={`block h-6 w-full rounded-sm ${colors[level]} hover:ring-2 hover:ring-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500`}
                                                title={cellLabel(index)}
                                                aria-label={cellLabel(index)}
                                                onFocus={() => setActive(index)}
                                                onClick={() => setActive(index)}
                                                onMouseEnter={() =>
                                                    setActive(index)
                                                }
                                                onKeyDown={(event) => {
                                                    const delta = {
                                                        ArrowLeft: -1,
                                                        ArrowRight: 1,
                                                        ArrowUp: -24,
                                                        ArrowDown: 24,
                                                    }[event.key];
                                                    if (delta === undefined)
                                                        return;
                                                    event.preventDefault();
                                                    const next = Math.max(
                                                        0,
                                                        Math.min(
                                                            167,
                                                            index + delta,
                                                        ),
                                                    );
                                                    event.currentTarget
                                                        .closest('table')
                                                        ?.querySelector<HTMLButtonElement>(
                                                            `[data-cell="${next}"]`,
                                                        )
                                                        ?.focus();
                                                }}
                                            />
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 dark:text-dark-400">
                <p aria-live="polite" aria-atomic="true">
                    {cellLabel(active)}
                </p>
                <div className="flex items-center gap-1" aria-hidden="true">
                    <span className="mr-1">
                        {translation.get('insights-less')}
                    </span>
                    {colors.map((color) => (
                        <span
                            key={color}
                            className={`h-3 w-3 rounded-sm ${color}`}
                        />
                    ))}
                    <span className="ml-1">
                        {translation.get('insights-more')}
                    </span>
                </div>
            </div>
            <p className="mt-5 text-xs leading-relaxed text-gray-500 dark:text-dark-400">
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
    if (rest > 0)
        visible.push({
            label: '__other',
            display: translation.get('insights-other'),
            reading_time_sec: rest,
        });
    return (
        <section
            aria-labelledby="reading-taste-heading"
            className="min-w-0 rounded-2xl border border-gray-200 dark:border-dark-700 bg-white dark:bg-dark-850/60 p-5 md:p-7"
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
            <p className="mt-2 text-sm text-gray-500 dark:text-dark-400">
                {translation.get('insights-taste-description')}
            </p>
            <div
                role="group"
                aria-label={translation.get('insights-taste-group')}
                className="mt-5 flex flex-wrap gap-1 rounded-xl bg-gray-100 dark:bg-dark-800 p-1"
            >
                {dimensions.map((value) => (
                    <button
                        type="button"
                        key={value}
                        aria-pressed={dimension === value}
                        onClick={() => setDimension(value)}
                        className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-primary-500 ${dimension === value ? 'bg-white dark:bg-dark-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-dark-400 hover:text-primary-600 dark:hover:text-primary-300'}`}
                    >
                        {translation.get(dimensionLabels[value])}
                    </button>
                ))}
            </div>
            <ol
                className="mt-5 space-y-4"
                aria-label={translation.get(dimensionLabels[dimension])}
            >
                {visible.map((bucket, index) => {
                    const percent =
                        data.total_reading_time_sec > 0
                            ? (bucket.reading_time_sec /
                                  data.total_reading_time_sec) *
                              100
                            : 0;
                    return (
                        <li key={`${dimension}-${index}`}>
                            <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
                                <span className="min-w-0 break-words font-medium">
                                    {bucket.display}
                                </span>
                                <span className="shrink-0 text-xs tabular-nums text-gray-500 dark:text-dark-400">
                                    {duration(bucket.reading_time_sec)} ·{' '}
                                    {formatNumber(percent, {
                                        maximumFractionDigits: 1,
                                    })}
                                    %
                                </span>
                            </div>
                            <div
                                aria-hidden="true"
                                className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-dark-800"
                            >
                                <div
                                    className={`h-full rounded-full ${bucket.label === null ? 'bg-slate-400' : 'bg-primary-500 dark:bg-primary-400'}`}
                                    style={{ width: `${percent}%` }}
                                />
                            </div>
                        </li>
                    );
                })}
            </ol>
            <p className="mt-5 text-xs leading-relaxed text-gray-500 dark:text-dark-400">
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
                        <p className="mt-1 text-sm text-gray-500 dark:text-dark-400">
                            {translation.get('insights-summary', {
                                time: duration(data.total_reading_time_sec),
                                books: formatNumber(data.books_read),
                            })}
                            {data.from_day &&
                                ` · ${formatPlainDate(data.from_day)} – ${formatPlainDate(data.to_day)}`}
                        </p>
                    )}
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-500 dark:text-dark-400">
                    {translation.get('insights-period')}
                    <select
                        value={range}
                        onChange={(event) =>
                            setRange(event.target.value as InsightsRange)
                        }
                        className="rounded-lg border border-gray-200 dark:border-dark-700 bg-white dark:bg-dark-850 px-3 py-2 text-gray-900 dark:text-dark-100 focus-visible:outline-primary-500"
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
                    <div className="grid xl:grid-cols-2 gap-6 items-start">
                        <ReadingHours data={data} />
                        <ReadingTaste data={data} />
                    </div>
                ) : (
                    <p className="rounded-2xl border border-dashed border-gray-300 dark:border-dark-700 p-8 text-center text-sm text-gray-500 dark:text-dark-400">
                        {translation.get('insights-empty')}
                    </p>
                ))}
        </section>
    );
}
