import { useState } from 'react';
import { Link } from 'react-router';
import { HiOutlineBookOpen } from 'react-icons/hi2';
import { LuTimer } from 'react-icons/lu';
import type { DashboardTimeToReadBook } from '../api';
import { translation } from '../../../shared/i18n';
import { formatNumber } from '../../../shared/lib/intl/formatNumber';
import { formatDuration } from '../../../shared/lib/intl/formatDuration';
import { StorageManager } from '../../../shared/storage-manager';
import { buildRoutePath } from '../../../app/routes/route-registry';
import {
    DEFAULT_SITTING,
    SITTINGS,
    sittingRows,
    storedSitting,
    type SittingRow,
} from '../lib/sitting';

const SITTING_KEY = 'dashboard-sitting';

function formatSitting(seconds: number): string {
    if (seconds > 0 && seconds < 60) {
        return formatDuration(seconds, { includeSeconds: true });
    }
    if (seconds >= 3600 && seconds % 3600 === 0) {
        return `${formatNumber(seconds / 3600)} ${translation.get('units.h')}`;
    }
    return formatDuration(seconds);
}

function TimeToReadCover({ book }: { book: DashboardTimeToReadBook }) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const cover = book.cover_url.trim();
    const frame = 'h-[46px] w-[31px] shrink-0 rounded-[3px]';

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

function detailOf(row: SittingRow): string {
    const time = formatSitting(row.seconds);
    return row.finishes
        ? translation.get('dashboard-time-to-read-to-the-end', { time })
        : translation.get('dashboard-time-to-read-left-after', { time });
}

function resultOf(row: SittingRow): string {
    return row.finishes
        ? translation.get('dashboard-time-to-read-finish')
        : `+${formatNumber(row.gain)}%`;
}

export function TimeToReadCard({
    books,
}: {
    books: DashboardTimeToReadBook[];
}) {
    const [sitting, setSitting] = useState(() =>
        storedSitting(StorageManager.getByKey(SITTING_KEY, DEFAULT_SITTING)),
    );
    const rows = sittingRows(books, sitting);

    function choose(seconds: number) {
        setSitting(seconds);
        StorageManager.setByKey(SITTING_KEY, seconds);
    }

    return (
        <section
            aria-labelledby="dashboard-time-to-read-heading"
            className="@container h-full rounded-2xl border border-stone-200/80 bg-card px-4 pt-3.5 pb-4 shadow-sm dark:border-stone-700/60"
        >
            <header className="mb-3.5 flex min-h-5 items-center gap-2">
                <LuTimer
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                />
                <h3
                    id="dashboard-time-to-read-heading"
                    className="text-[15px] font-semibold whitespace-nowrap"
                >
                    {translation.get('dashboard-time-to-read')}
                </h3>
                {books.length > 0 && (
                    <div
                        role="group"
                        aria-label={translation.get(
                            'dashboard-time-to-read-sitting',
                        )}
                        className="ms-auto flex rounded-[9px] bg-muted-foreground/15 p-0.5"
                    >
                        {SITTINGS.map((seconds) => (
                            <button
                                key={seconds}
                                type="button"
                                aria-pressed={seconds === sitting}
                                className={`h-7 min-w-8 rounded-[7px] px-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                                    seconds === sitting
                                        ? 'bg-primary text-primary-foreground'
                                        : 'text-foreground hover:bg-muted'
                                }`}
                                onClick={() => choose(seconds)}
                            >
                                {formatSitting(seconds)}
                            </button>
                        ))}
                    </div>
                )}
            </header>
            {rows.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    {translation.get('dashboard-time-to-read-empty')}
                </p>
            ) : (
                <ul className="grid gap-3">
                    {rows.map((row) => {
                        const done = Math.min(
                            100,
                            Math.max(0, row.book.progress),
                        );
                        const added = Math.min(
                            100 - done,
                            Math.max(0, row.gain),
                        );
                        return (
                            <li key={row.book.id} className="min-w-0">
                                <Link
                                    to={buildRoutePath(
                                        row.book.content_type === 'comic'
                                            ? 'comics-detail'
                                            : 'books-detail',
                                        { id: row.book.id },
                                    )}
                                    title={row.book.title}
                                    className="group flex h-[46px] gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                >
                                    <TimeToReadCover book={row.book} />
                                    <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] grid-rows-[17px_26px] content-between gap-x-3">
                                        <span className="col-span-2 truncate text-[13px] leading-[17px] font-semibold group-hover:underline">
                                            {row.book.title}
                                        </span>
                                        <span className="grid content-center gap-1">
                                            <span
                                                className="flex h-1.5 overflow-hidden rounded-full bg-muted-foreground/25"
                                                aria-hidden="true"
                                            >
                                                <span
                                                    className="block h-full bg-primary"
                                                    style={{
                                                        width: `${done}%`,
                                                    }}
                                                />
                                                {added > 0 && (
                                                    <span
                                                        className="block h-full bg-[repeating-linear-gradient(115deg,color-mix(in_oklab,var(--primary)_78%,var(--card))_0_2px,color-mix(in_oklab,var(--primary)_34%,var(--card))_2px_5px)]"
                                                        style={{
                                                            width: `${added}%`,
                                                        }}
                                                    />
                                                )}
                                            </span>
                                            <span className="truncate text-xs leading-3 text-muted-foreground">
                                                {detailOf(row)}
                                            </span>
                                        </span>
                                        <span
                                            className={`grid h-7 min-w-16 place-items-center rounded-[7px] px-2 text-[12.5px] font-semibold tabular-nums ${
                                                row.finishes
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted-foreground/15 text-foreground'
                                            }`}
                                        >
                                            {resultOf(row)}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
