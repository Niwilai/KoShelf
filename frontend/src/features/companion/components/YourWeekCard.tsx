import { useState } from 'react';
import { Link } from 'react-router';
import { HiOutlineBookOpen } from 'react-icons/hi2';
import { LuCalendarDays } from 'react-icons/lu';
import type { DashboardData, DashboardWeekBook } from '../api';
import { translation } from '../../../shared/i18n';
import {
    comparisonMessageKey,
    formatWeekDuration,
    weekComparison,
    weekDayLabel,
    weekDayName,
} from '../lib/your-week';

function WeekCover({ book }: { book: DashboardWeekBook }) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const cover = book.cover_url.trim();
    const frame = 'aspect-[2/3] w-full rounded-sm';

    if (!cover || failedSrc === cover) {
        return (
            <span
                className={`${frame} inline-flex items-center justify-center bg-muted text-muted-foreground`}
            >
                <HiOutlineBookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
        );
    }

    return (
        <img
            src={cover}
            alt=""
            className={`${frame} bg-card object-cover`}
            onError={() => setFailedSrc(cover)}
        />
    );
}

function comparisonText(
    totalSeconds: number,
    previousSeconds: number,
    short: boolean,
): string | null {
    const comparison = weekComparison(totalSeconds, previousSeconds);
    if (!comparison) return null;
    return translation.get(comparisonMessageKey(comparison.key, short), {
        total: formatWeekDuration(totalSeconds),
        difference: formatWeekDuration(comparison.difference),
    });
}

function EmphasizedTotal({ text, total }: { text: string; total: string }) {
    const index = text.indexOf(total);
    if (index < 0) return text;
    return (
        <>
            {text.slice(0, index)}
            <strong className="font-semibold text-foreground">{total}</strong>
            {text.slice(index + total.length)}
        </>
    );
}

export function YourWeekCard({ data }: { data: DashboardData }) {
    const totalSeconds = data.week.reduce(
        (sum, day) => sum + day.reading_time_sec,
        0,
    );
    const previousSeconds = data.previous_week_reading_time_sec ?? 0;
    const total = formatWeekDuration(totalSeconds);
    const longComparison = comparisonText(totalSeconds, previousSeconds, false);
    const shortComparison = comparisonText(totalSeconds, previousSeconds, true);

    return (
        <section
            aria-labelledby="dashboard-your-week-heading"
            className="@container h-full rounded-2xl border border-stone-200/80 bg-card px-4 pt-3.5 pb-4 shadow-sm dark:border-stone-700/60"
        >
            <header className="mb-3.5 flex h-5 items-center gap-2">
                <LuCalendarDays
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                />
                <h3
                    id="dashboard-your-week-heading"
                    className="text-[15px] font-semibold whitespace-nowrap"
                >
                    {translation.get('dashboard-your-week')}
                </h3>
                <div className="ms-auto min-w-0 truncate text-[12.5px] tabular-nums text-muted-foreground">
                    {longComparison && shortComparison ? (
                        <>
                            <span className="hidden @[350px]:inline">
                                <EmphasizedTotal
                                    text={longComparison}
                                    total={total}
                                />
                            </span>
                            <span className="@[350px]:hidden">
                                <EmphasizedTotal
                                    text={shortComparison}
                                    total={total}
                                />
                            </span>
                        </>
                    ) : (
                        <strong className="font-semibold text-foreground">
                            {total}
                        </strong>
                    )}
                </div>
            </header>
            <ol className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-1.5">
                {data.week.map((day) => {
                    const books = day.books ?? [];
                    const stack = [...books].reverse();
                    const label = weekDayLabel(day, data.day);
                    const isToday = day.day === data.day;
                    return (
                        <li key={day.day} className="min-w-0">
                            <Link
                                to="/calendar"
                                title={label}
                                aria-label={label}
                                className="grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[1fr_13px] justify-items-center gap-1 rounded-sm text-[11.5px] leading-[13px] whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                                <span className="grid w-full max-w-11 content-end justify-items-center">
                                    <span className="mb-1 hidden text-foreground @[290px]:block">
                                        {day.reading_time_sec > 0
                                            ? formatWeekDuration(
                                                  day.reading_time_sec,
                                              )
                                            : ''}
                                    </span>
                                    {stack.map((book, index) => (
                                        <span
                                            key={book.id}
                                            className={`block w-full ${index > 0 ? 'mt-[calc(-150%+27px)] shadow-[0_-3px_8px_-1px_rgb(0_0_0/0.6)]' : ''}`}
                                        >
                                            <WeekCover book={book} />
                                        </span>
                                    ))}
                                    {stack.length === 0 && (
                                        <span className="aspect-[2/3] w-full rounded-sm border-[1.5px] border-dashed border-muted-foreground/70" />
                                    )}
                                </span>
                                <span
                                    className={
                                        isToday
                                            ? 'font-semibold text-foreground'
                                            : 'text-muted-foreground'
                                    }
                                >
                                    {weekDayName(day.day, data.day)}
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
