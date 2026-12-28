import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { HiOutlineBookOpen } from 'react-icons/hi2';
import { LuRefreshCw, LuSparkles } from 'react-icons/lu';
import { isServeMode } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { companionApi, type RelatedBook, type RelatedBooksData } from '../api';

function RelatedCover({ book }: { book: RelatedBook }) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const cover = book.cover_url?.trim() ?? '';
    const frame = 'h-[92px] w-[62px] shrink-0 rounded-[3px]';

    if (!cover || failedSrc === cover) {
        return (
            <span
                className={`${frame} inline-flex items-center justify-center bg-muted text-muted-foreground`}
            >
                <HiOutlineBookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
        );
    }

    return (
        <img
            src={cover}
            alt=""
            className={`${frame} bg-card object-cover shadow-xs`}
            onError={() => setFailedSrc(cover)}
        />
    );
}

function reasonOf(book: RelatedBook): string | null {
    const reason = book.reasons[0];
    if (!reason) return null;
    return translation.get(
        reason.kind === 'finished'
            ? 'dashboard-related-finished'
            : 'dashboard-related-progress',
        { title: reason.title },
    );
}

export function RelatedBooks() {
    const queryClient = useQueryClient();
    const [refreshing, setRefreshing] = useState(false);
    const [refreshFailed, setRefreshFailed] = useState(false);
    const query = useQuery({
        queryKey: ['related-books'],
        queryFn: () => companionApi.relatedBooks(),
        enabled: isServeMode(),
        staleTime: 60 * 60 * 1000,
    });
    const books = (query.data?.books ?? []).slice(0, 9);
    const page = query.data?.page ?? 1;
    const pages = query.data?.pages ?? 1;
    if (!query.isLoading && !query.isError && books.length === 0) {
        return null;
    }

    async function refresh() {
        await showPage(() => companionApi.refreshRelatedBooks());
    }

    async function showPage(load: () => Promise<RelatedBooksData>) {
        setRefreshing(true);
        setRefreshFailed(false);
        try {
            const data = await load();
            queryClient.setQueryData(['related-books'], data);
        } catch {
            setRefreshFailed(true);
        } finally {
            setRefreshing(false);
        }
    }

    return (
        <section
            aria-labelledby="dashboard-related-heading"
            className="rounded-2xl border border-stone-200/80 bg-card px-4 pt-3.5 pb-4 shadow-sm dark:border-stone-700/60"
        >
            <header className="mb-3.5 flex min-h-5 items-center gap-2">
                <LuSparkles
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                />
                <h3
                    id="dashboard-related-heading"
                    className="text-[15px] font-semibold"
                >
                    {translation.get('dashboard-related')}
                </h3>
                <button
                    type="button"
                    className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:opacity-60"
                    aria-label={translation.get('dashboard-related-refresh')}
                    title={translation.get('dashboard-related-refresh')}
                    disabled={refreshing || query.isLoading}
                    onClick={() => {
                        void refresh();
                    }}
                >
                    <LuRefreshCw
                        className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                    />
                </button>
            </header>
            <p className="mb-4 text-sm text-muted-foreground">
                {translation.get('dashboard-related-help')}
            </p>
            {query.isLoading && (
                <p className="py-4 text-sm text-muted-foreground">
                    {translation.get('dashboard-related-loading')}
                </p>
            )}
            {(query.isError || refreshFailed) && (
                <p className="py-4 text-sm text-muted-foreground">
                    {translation.get('dashboard-related-error')}
                </p>
            )}
            {books.length > 0 && (
                <ul className="grid grid-cols-3 gap-x-4 gap-y-5">
                    {books.map((book) => {
                        const reason = reasonOf(book);
                        return (
                            <li
                                key={
                                    book.asin ||
                                    `${book.title}|${book.authors.join(',')}`
                                }
                                className="min-w-0"
                            >
                                <a
                                    href={book.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="group block min-w-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500"
                                >
                                    <RelatedCover book={book} />
                                    <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary-600 dark:group-hover:text-primary-300">
                                        {book.title}
                                    </p>
                                    {book.authors.length > 0 && (
                                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                            {book.authors.join(', ')}
                                        </p>
                                    )}
                                    {reason && (
                                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                            {reason}
                                        </p>
                                    )}
                                </a>
                            </li>
                        );
                    })}
                </ul>
            )}
            {pages > 1 && (
                <nav
                    className="mt-4 flex items-center justify-center gap-1"
                    aria-label={translation.get('dashboard-related-pages')}
                >
                    {Array.from({ length: pages }, (_, index) => {
                        const number = index + 1;
                        const current = number === page;
                        return (
                            <button
                                key={number}
                                type="button"
                                className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs ${current ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                                aria-label={translation.get(
                                    'dashboard-related-page',
                                    { page: number },
                                )}
                                aria-current={current ? 'page' : undefined}
                                disabled={refreshing || query.isLoading}
                                onClick={() => {
                                    if (!current) {
                                        void showPage(() =>
                                            companionApi.relatedBooks(number),
                                        );
                                    }
                                }}
                            >
                                {number}
                            </button>
                        );
                    })}
                </nav>
            )}
        </section>
    );
}
