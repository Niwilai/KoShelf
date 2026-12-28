import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { HiOutlineBookOpen } from 'react-icons/hi2';
import {
    LuArrowUpRight,
    LuCheck,
    LuClock3,
    LuFlame,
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
import { formatDuration } from '../../../shared/lib/intl/formatDuration';
import { PageHeader } from '../../../shared/ui/layout/PageHeader';
import { PageContent } from '../../../shared/ui/layout/PageContent';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import { PageErrorState } from '../../../shared/ui/feedback/PageErrorState';
import { buildRoutePath } from '../../../app/routes/route-registry';
import { companionApi } from '../api';
import { ReadingInsights } from '../components/ReadingInsights';
import { BooksLeft } from '../components/BooksLeft';
import { YearlyGoal } from '../components/YearlyGoal';
import { TimeToReadCard } from '../components/TimeToReadCard';
import { YourWeekCard } from '../components/YourWeekCard';
import { RelatedBooks } from '../components/RelatedBooks';

function QuoteBookCover({ src }: { src: string }) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const cover = src.trim();
    const frame =
        'w-10 h-14 shrink-0 rounded-sm border border-stone-200/80 dark:border-stone-700/70';

    if (!cover || failedSrc === cover) {
        return (
            <span
                className={`${frame} inline-flex items-center justify-center bg-muted text-muted-foreground`}
            >
                <HiOutlineBookOpen className="w-5 h-5" aria-hidden="true" />
            </span>
        );
    }

    return (
        <img
            src={cover}
            alt=""
            className={`${frame} object-cover shadow-xs bg-card`}
            onError={() => setFailedSrc(cover)}
        />
    );
}

function formatReadToday(seconds: number): string {
    if (seconds > 0 && seconds < 60) {
        return formatDuration(seconds, { includeSeconds: true });
    }
    if (seconds <= 0) {
        return `0 ${translation.get('units.m')}`;
    }
    return formatDuration(seconds);
}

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
    const todaySeconds =
        data?.week.find((day) => day.day === data.day)?.reading_time_sec ?? 0;
    const readToday = todaySeconds > 0;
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
                                        className="text-sm text-muted-foreground hover:underline"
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
                                <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
                                    <YearlyGoal day={data.day} />
                                    <BooksLeft day={data.day} />
                                </div>
                                <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
                                    <YourWeekCard data={data} />
                                    <TimeToReadCard
                                        books={data.time_to_read ?? []}
                                    />
                                </div>
                                <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
                                    <section
                                        aria-labelledby="dashboard-streak-heading"
                                        className="h-full rounded-2xl bg-linear-to-br from-slate-900 to-sky-950 text-white p-6 md:p-8 shadow-sm"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                                            <div className="min-w-0">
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
                                                        {
                                                            data.streaks.current
                                                                .days
                                                        }
                                                    </span>
                                                    <span className="text-lg text-sky-100">
                                                        {translation.get(
                                                            'days_label',
                                                            data.streaks.current
                                                                .days,
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                            <section
                                                aria-labelledby="dashboard-read-today-tile"
                                                className="flex min-w-0 items-center gap-3"
                                            >
                                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sky-200">
                                                    <LuClock3
                                                        className="w-5 h-5"
                                                        aria-hidden="true"
                                                    />
                                                </span>
                                                <div className="min-w-0">
                                                    <h3
                                                        id="dashboard-read-today-tile"
                                                        className="text-sm font-medium text-sky-200"
                                                    >
                                                        {translation.get(
                                                            'dashboard-read-today-label',
                                                        )}
                                                    </h3>
                                                    <p className="text-2xl font-semibold tracking-tight tabular-nums">
                                                        {formatReadToday(
                                                            todaySeconds,
                                                        )}
                                                    </p>
                                                </div>
                                            </section>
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
                                            data-dashboard-streak-week=""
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
                                        className="h-full min-w-0 rounded-2xl border border-stone-200/80 dark:border-stone-700/60 bg-linear-to-br from-amber-50/80 via-stone-50 to-white dark:from-stone-800 dark:via-dark-850 dark:to-dark-900 p-6 md:p-9 shadow-sm"
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <h3
                                                id="dashboard-quote-heading"
                                                className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500 dark:text-stone-400"
                                            >
                                                {translation.get(
                                                    'dashboard-quote',
                                                )}
                                            </h3>
                                        </div>
                                        {quote ? (
                                            <figure className="mt-7 md:mt-9">
                                                <span
                                                    aria-hidden="true"
                                                    className="block h-12 select-none font-serif text-8xl leading-none text-amber-700/30 dark:text-amber-200/35"
                                                >
                                                    “
                                                </span>
                                                <blockquote
                                                    className={`mt-3 border-l-2 border-amber-700/20 dark:border-amber-200/20 pl-5 md:pl-7 font-serif italic ${(quote.text?.length ?? 0) > 450 ? 'text-xl md:text-2xl' : 'text-2xl md:text-3xl'} leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] text-stone-800 dark:text-stone-100`}
                                                >
                                                    <p>{quote.text}</p>
                                                </blockquote>
                                                <figcaption className="mt-7 pl-5 md:pl-7">
                                                    <Link
                                                        to={buildRoutePath(
                                                            quote.item_content_type ===
                                                                'comic'
                                                                ? 'comics-detail'
                                                                : 'books-detail',
                                                            {
                                                                id: quote.item_id,
                                                            },
                                                        )}
                                                        className="group flex items-center justify-between gap-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500"
                                                    >
                                                        <QuoteBookCover
                                                            src={
                                                                quote.item_cover_url
                                                            }
                                                        />
                                                        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                                                            {quote.item_authors
                                                                .length > 0 && (
                                                                <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
                                                                    <span aria-hidden="true">
                                                                        —{' '}
                                                                    </span>
                                                                    {quote.item_authors.join(
                                                                        ', ',
                                                                    )}
                                                                </p>
                                                            )}
                                                            <cite className="mt-1 block text-sm not-italic text-stone-600 dark:text-stone-300 group-hover:text-primary-600 dark:group-hover:text-primary-300">
                                                                {
                                                                    quote.item_title
                                                                }
                                                            </cite>
                                                            {quote.chapter && (
                                                                <p className="text-xs text-muted-foreground mt-2">
                                                                    {
                                                                        quote.chapter
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                        <LuArrowUpRight
                                                            className="w-4 h-4 shrink-0 text-stone-400 group-hover:text-primary-600 dark:group-hover:text-primary-300"
                                                            aria-hidden="true"
                                                        />
                                                    </Link>
                                                </figcaption>
                                            </figure>
                                        ) : (
                                            <div className="py-10 space-y-3">
                                                <p className="text-lg font-medium">
                                                    {translation.get(
                                                        'dashboard-no-quotes',
                                                    )}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {translation.get(
                                                        'dashboard-no-quotes-help',
                                                    )}
                                                </p>
                                            </div>
                                        )}
                                        <div className="mt-8 border-t border-stone-200/80 dark:border-stone-700/60 pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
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
                                <RelatedBooks />
                                <ReadingInsights />
                            </div>
                        )}
                    </>
                )}
            </PageContent>
        </>
    );
}
