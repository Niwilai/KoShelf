import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import {
    LuArrowUpRight,
    LuCheck,
    LuFlame,
    LuQuote,
    LuTrophy,
} from 'react-icons/lu';
import { isServeMode } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle';
import { useSiteQuery } from '../../../shared/hooks/useSiteQuery';
import {
    formatDateObject,
    formatPlainDate,
    parsePlainDate,
} from '../../../shared/lib/intl/formatDate';
import { PageHeader } from '../../../shared/ui/layout/PageHeader';
import { PageContent } from '../../../shared/ui/layout/PageContent';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import { PageErrorState } from '../../../shared/ui/feedback/PageErrorState';
import { buildRoutePath } from '../../../app/routes/route-registry';
import { companionApi } from '../api';

export function DashboardRoute() {
    const { siteQuery } = useSiteQuery();
    const query = useQuery({
        queryKey: ['dashboard'],
        queryFn: companionApi.dashboard,
        enabled: isServeMode(),
        refetchInterval: 60_000,
    });
    useDocumentTitle(translation.get('dashboard'), siteQuery.data?.title);
    const data = query.data;
    const quote = data?.quote;
    const readToday = (data?.week.at(-1)?.reading_time_sec ?? 0) > 0;
    return (
        <>
            <PageHeader title={translation.get('dashboard')} />
            <PageContent className="space-y-6">
                {!isServeMode() ? (
                    <p>{translation.get('companion-serve-only')}</p>
                ) : (
                    <>
                        {query.isLoading && <LoadingSpinner />}
                        {query.isError && (
                            <PageErrorState
                                error={query.error}
                                onRetry={() => query.refetch()}
                            />
                        )}
                        {data && (
                            <div className="max-w-6xl mx-auto space-y-6">
                                <div className="flex flex-wrap justify-between items-end gap-3">
                                    <div>
                                        <p className="text-sm font-medium text-primary-600 dark:text-primary-300">
                                            {formatPlainDate(data.day)}
                                        </p>
                                        <h2 className="mt-1 text-2xl md:text-3xl font-semibold tracking-tight">
                                            {translation.get(
                                                'dashboard-welcome',
                                            )}
                                        </h2>
                                    </div>
                                    <Link
                                        to="/sync"
                                        className="text-sm text-gray-500 dark:text-dark-400 hover:underline"
                                    >
                                        {translation.get(
                                            'dashboard-synced-history',
                                        )}{' '}
                                        <LuArrowUpRight
                                            className="inline w-4 h-4"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </div>
                                <div className="grid lg:grid-cols-5 gap-6 items-start">
                                    <section
                                        aria-labelledby="dashboard-streak-heading"
                                        className="lg:col-span-2 rounded-2xl bg-linear-to-br from-slate-900 to-sky-950 text-white p-6 md:p-8 shadow-sm"
                                    >
                                        <div className="flex items-center gap-2 text-sky-200">
                                            <LuFlame
                                                className="w-5 h-5"
                                                aria-hidden="true"
                                            />
                                            <h3
                                                id="dashboard-streak-heading"
                                                className="font-medium"
                                            >
                                                {translation.get(
                                                    'reading-streak',
                                                )}
                                            </h3>
                                        </div>
                                        <div className="mt-5 flex items-baseline gap-3">
                                            <span className="text-7xl font-semibold tracking-tighter tabular-nums">
                                                {data.streaks.current.days}
                                            </span>
                                            <span className="text-lg text-sky-100">
                                                {translation.get(
                                                    'days_label',
                                                    data.streaks.current.days,
                                                )}
                                            </span>
                                        </div>
                                        <p className="mt-3 text-sm text-sky-100/90">
                                            {translation.get(
                                                !data.has_reading_data
                                                    ? 'dashboard-no-history'
                                                    : readToday
                                                      ? 'dashboard-read-today'
                                                      : data.streaks.current
                                                              .days > 0
                                                        ? 'dashboard-keep-streak'
                                                        : 'dashboard-start-streak',
                                            )}
                                        </p>
                                        <ul
                                            className="grid grid-cols-7 gap-2 mt-7"
                                            aria-label={translation.get(
                                                'dashboard-week',
                                            )}
                                        >
                                            {data.week.map((day) => {
                                                const active =
                                                    day.reading_time_sec > 0;
                                                const label = `${formatPlainDate(day.day)}: ${translation.get('dashboard-day-time', { minutes: Math.ceil(day.reading_time_sec / 60) })}`;
                                                return (
                                                    <li
                                                        key={day.day}
                                                        className="flex flex-col items-center gap-2"
                                                        aria-label={label}
                                                        title={label}
                                                    >
                                                        <span
                                                            className={`flex h-8 w-8 items-center justify-center rounded-full border ${active ? 'bg-sky-300 border-sky-300 text-slate-950' : day.day === data.day ? 'border-sky-200 bg-white/5' : 'border-white/10 bg-white/5'}`}
                                                        >
                                                            {active && (
                                                                <LuCheck
                                                                    className="w-4 h-4"
                                                                    aria-hidden="true"
                                                                />
                                                            )}
                                                        </span>
                                                        <span className="text-xs text-sky-100/80">
                                                            {formatDateObject(
                                                                parsePlainDate(
                                                                    day.day,
                                                                )!,
                                                                {
                                                                    weekday:
                                                                        'narrow',
                                                                },
                                                            )}
                                                        </span>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                        <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between gap-3 text-sm">
                                            <span className="inline-flex items-center gap-2 text-sky-100/80">
                                                <LuTrophy
                                                    className="w-4 h-4"
                                                    aria-hidden="true"
                                                />
                                                {translation.get(
                                                    'dashboard-best-streak',
                                                )}
                                            </span>
                                            <strong>
                                                {translation.get('units-days', {
                                                    count: data.streaks.longest
                                                        .days,
                                                })}
                                            </strong>
                                        </div>
                                        {data.has_reading_data && (
                                            <Link
                                                to="/statistics"
                                                className="inline-flex items-center gap-1 mt-5 text-sm font-medium text-sky-200 hover:text-white"
                                            >
                                                {translation.get(
                                                    'dashboard-all-statistics',
                                                )}
                                                <LuArrowUpRight
                                                    className="w-4 h-4"
                                                    aria-hidden="true"
                                                />
                                            </Link>
                                        )}
                                    </section>
                                    <section
                                        aria-labelledby="dashboard-quote-heading"
                                        className="lg:col-span-3 rounded-2xl border border-gray-200 dark:border-dark-700 bg-white dark:bg-dark-850/60 p-6 md:p-8 shadow-sm"
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <h3
                                                id="dashboard-quote-heading"
                                                className="font-medium text-gray-600 dark:text-dark-300"
                                            >
                                                {translation.get(
                                                    'dashboard-quote',
                                                )}
                                            </h3>
                                            <LuQuote
                                                className="w-6 h-6 text-primary-500"
                                                aria-hidden="true"
                                            />
                                        </div>
                                        {quote ? (
                                            <>
                                                <blockquote className="my-7 text-xl md:text-2xl leading-relaxed whitespace-pre-wrap break-words text-gray-900 dark:text-dark-50">
                                                    {quote.text}
                                                </blockquote>
                                                <Link
                                                    to={buildRoutePath(
                                                        quote.item_content_type ===
                                                            'comic'
                                                            ? 'comics-detail'
                                                            : 'books-detail',
                                                        { id: quote.item_id },
                                                    )}
                                                    className="group flex items-center justify-between gap-4 border-t border-gray-100 dark:border-dark-700 pt-5"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="font-semibold group-hover:text-primary-600 dark:group-hover:text-primary-300">
                                                            {quote.item_title}
                                                        </p>
                                                        {quote.item_authors
                                                            .length > 0 && (
                                                            <p className="text-sm text-gray-500 dark:text-dark-400 mt-1">
                                                                {quote.item_authors.join(
                                                                    ', ',
                                                                )}
                                                            </p>
                                                        )}
                                                        {quote.chapter && (
                                                            <p className="text-xs text-gray-500 dark:text-dark-400 mt-2">
                                                                {quote.chapter}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <LuArrowUpRight
                                                        className="w-5 h-5 shrink-0 text-primary-500"
                                                        aria-hidden="true"
                                                    />
                                                </Link>
                                            </>
                                        ) : (
                                            <div className="py-10 space-y-3">
                                                <p className="text-lg font-medium">
                                                    {translation.get(
                                                        'dashboard-no-quotes',
                                                    )}
                                                </p>
                                                <p className="text-sm text-gray-500 dark:text-dark-400">
                                                    {translation.get(
                                                        'dashboard-no-quotes-help',
                                                    )}
                                                </p>
                                            </div>
                                        )}
                                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 dark:text-dark-400">
                                            <span>
                                                {translation.get(
                                                    'dashboard-quote-refresh',
                                                )}
                                            </span>
                                            <Link
                                                to="/review"
                                                className="font-medium text-primary-600 dark:text-primary-300 hover:underline"
                                            >
                                                {translation.get(
                                                    'highlight-review',
                                                )}
                                            </Link>
                                        </div>
                                    </section>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </PageContent>
        </>
    );
}
