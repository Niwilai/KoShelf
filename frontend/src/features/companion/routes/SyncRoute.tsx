import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LuArrowLeftRight, LuArrowUp, LuRefreshCw } from 'react-icons/lu';
import { isServeMode } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle';
import { useSiteQuery } from '../../../shared/hooks/useSiteQuery';
import { PageHeader } from '../../../shared/ui/layout/PageHeader';
import { PageContent } from '../../../shared/ui/layout/PageContent';
import { Button } from '../../../shared/ui/button/Button';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import { PageErrorState } from '../../../shared/ui/feedback/PageErrorState';
import { SearchableMultiSelect } from '../../../shared/ui/selectors/SearchableMultiSelect';
import { companionApi, type BookOrbitBook } from '../api';

function date(value: string | null) {
    return value
        ? new Date(value).toLocaleString()
        : translation.get('sync-never');
}
function TransferLog({ output }: { output: string }) {
    if (!output) return null;
    return (
        <details className="mt-3">
            <summary className="cursor-pointer text-sm font-medium">
                {translation.get('sync-log')}
            </summary>
            <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-gray-950 p-4 text-xs text-gray-100">
                {output}
            </pre>
        </details>
    );
}

const noBooks: BookOrbitBook[] = [];

function bookLabel(book: BookOrbitBook) {
    const authors = book.authors.filter(Boolean).join(', ');
    return authors ? `${book.title} — ${authors}` : book.title;
}

const statusLabels = {
    running: 'sync-status-running',
    succeeded: 'sync-status-succeeded',
    failed: 'sync-status-failed',
} as const;

export function SyncRoute() {
    const { siteQuery } = useSiteQuery();
    const client = useQueryClient();
    const query = useQuery({
        queryKey: ['sync-overview'],
        queryFn: companionApi.sync,
        enabled: isServeMode(),
        refetchInterval: (q) => (q.state.data?.live.running ? 1_000 : 10_000),
    });
    const mutation = useMutation({
        mutationFn: companionApi.startSync,
        onSuccess: () =>
            client.invalidateQueries({ queryKey: ['sync-overview'] }),
    });
    const send = useMutation({
        mutationFn: companionApi.startSend,
        onSuccess: () =>
            client.invalidateQueries({ queryKey: ['sync-overview'] }),
    });
    const bookorbit = useMutation({
        mutationFn: (itemIds: string[]) => companionApi.startBookOrbit(itemIds),
        onSuccess: () =>
            client.invalidateQueries({ queryKey: ['sync-overview'] }),
    });
    const [chosenBooks, setChosenBooks] = useState<Set<string>>(new Set());
    const books = query.data?.bookorbit_books ?? noBooks;
    const bookOptions = useMemo(
        () => books.map((book) => ({ value: book.id, label: bookLabel(book) })),
        [books],
    );
    const activeChoice = useMemo(() => {
        const allowed = new Set(bookOptions.map((option) => option.value));
        const next = new Set([...chosenBooks].filter((id) => allowed.has(id)));
        return next.size === chosenBooks.size ? chosenBooks : next;
    }, [bookOptions, chosenBooks]);
    const data = query.data;
    useDocumentTitle(translation.get('sync-overview'), siteQuery.data?.title);
    const stale =
        data?.statistics_modified_at &&
        query.dataUpdatedAt - Date.parse(data.statistics_modified_at) >
            24 * 60 * 60 * 1000;
    return (
        <>
            <PageHeader title={translation.get('sync-overview')} />
            <PageContent className="space-y-6">
                {!isServeMode() ? (
                    <p>{translation.get('companion-serve-only')}</p>
                ) : (
                    <div className="max-w-4xl mx-auto space-y-6">
                        {query.isError && (
                            <PageErrorState
                                error={query.error}
                                onRetry={() => query.refetch()}
                            />
                        )}
                        {query.isLoading && <LoadingSpinner />}
                        {data && (
                            <>
                                <section className="rounded-xl border border-gray-200 dark:border-dark-700 bg-white dark:bg-dark-850 p-5 md:p-6 space-y-5">
                                    <div className="flex flex-wrap justify-between items-center gap-4">
                                        <div>
                                            <h2 className="font-semibold text-lg">
                                                {translation.get(
                                                    !data.live.running
                                                        ? 'sync-ready'
                                                        : data.live.phase ===
                                                            'indexing'
                                                          ? 'sync-indexing'
                                                          : data.live.phase ===
                                                              'sending'
                                                            ? 'sync-send-running'
                                                            : data.live
                                                                    .phase ===
                                                                'bookorbit'
                                                              ? 'sync-bookorbit-running'
                                                              : 'sync-transferring',
                                                )}
                                            </h2>
                                            <p className="text-sm text-gray-500 dark:text-dark-400">
                                                {translation.get(
                                                    'sync-description',
                                                )}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                variant="neutral"
                                                icon={LuArrowUp}
                                                disabled={
                                                    !data.send_configured ||
                                                    data.pending_sends === 0 ||
                                                    data.live.running ||
                                                    send.isPending
                                                }
                                                onClick={() => send.mutate()}
                                            >
                                                {translation.get(
                                                    data.live.phase ===
                                                        'sending'
                                                        ? 'sync-send-running'
                                                        : 'sync-send',
                                                )}
                                            </Button>
                                            <Button
                                                variant="gradient"
                                                icon={LuRefreshCw}
                                                disabled={
                                                    !data.configured ||
                                                    data.pending_sends > 0 ||
                                                    data.live.running ||
                                                    mutation.isPending
                                                }
                                                onClick={() =>
                                                    mutation.mutate()
                                                }
                                            >
                                                {translation.get(
                                                    data.live.running &&
                                                        data.live.phase !==
                                                            'sending' &&
                                                        data.live.phase !==
                                                            'bookorbit'
                                                        ? 'sync-running'
                                                        : 'sync-now',
                                                )}
                                            </Button>
                                            <Button
                                                variant="neutral"
                                                icon={LuArrowLeftRight}
                                                disabled={
                                                    !data.bookorbit_configured ||
                                                    activeChoice.size === 0 ||
                                                    data.live.running ||
                                                    bookorbit.isPending
                                                }
                                                onClick={() =>
                                                    bookorbit.mutate([
                                                        ...activeChoice,
                                                    ])
                                                }
                                            >
                                                {translation.get(
                                                    data.live.phase ===
                                                        'bookorbit'
                                                        ? 'sync-bookorbit-running'
                                                        : 'sync-bookorbit',
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                    {data.bookorbit_configured && (
                                        <SearchableMultiSelect
                                            options={bookOptions}
                                            selected={activeChoice}
                                            onChange={setChosenBooks}
                                            requireSelection
                                            fullWidth
                                            allLabel={translation.get(
                                                'sync-bookorbit-choose',
                                            )}
                                            ariaLabel={translation.get(
                                                'sync-bookorbit-choose',
                                            )}
                                            searchPlaceholder={translation.get(
                                                'sync-bookorbit-search',
                                            )}
                                            selectedCountLabel={(count) =>
                                                translation.get(
                                                    'sync-bookorbit-selected',
                                                    { count },
                                                )
                                            }
                                        />
                                    )}
                                    <dl className="grid sm:grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <dt className="text-gray-500 dark:text-dark-400">
                                                {translation.get(
                                                    'sync-last-success',
                                                )}
                                            </dt>
                                            <dd className="mt-1 font-medium">
                                                {date(data.last_success_at)}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-gray-500 dark:text-dark-400">
                                                {translation.get(
                                                    'sync-local-statistics',
                                                )}
                                            </dt>
                                            <dd className="mt-1 font-medium">
                                                {date(
                                                    data.statistics_modified_at,
                                                )}
                                            </dd>
                                        </div>
                                    </dl>
                                    {data.pending_sends > 0 && (
                                        <p className="text-sm">
                                            {translation.get('sync-pending', {
                                                count: data.pending_sends,
                                            })}
                                        </p>
                                    )}
                                    {!data.configured && (
                                        <p className="text-sm">
                                            {translation.get(
                                                'sync-not-configured',
                                            )}
                                        </p>
                                    )}
                                    {data.pending_sends > 0 &&
                                        !data.send_configured && (
                                            <p className="text-sm">
                                                {translation.get(
                                                    'sync-send-not-configured',
                                                )}
                                            </p>
                                        )}
                                    {!data.bookorbit_configured && (
                                        <p className="text-sm">
                                            {translation.get(
                                                'sync-bookorbit-not-configured',
                                            )}
                                        </p>
                                    )}
                                    {stale && (
                                        <p className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3 text-sm text-amber-800 dark:text-amber-200">
                                            {translation.get('sync-stale')}
                                        </p>
                                    )}
                                    {(mutation.isError ||
                                        send.isError ||
                                        bookorbit.isError) && (
                                        <p
                                            role="alert"
                                            className="text-red-600 dark:text-red-400"
                                        >
                                            {translation.get(
                                                'companion-action-failed',
                                            )}{' '}
                                            {
                                                (
                                                    mutation.error ??
                                                    send.error ??
                                                    bookorbit.error
                                                )?.message
                                            }
                                        </p>
                                    )}
                                    {data.live.running && (
                                        <div
                                            role="status"
                                            className="space-y-2"
                                        >
                                            <LoadingSpinner />
                                            <p className="text-sm">
                                                {translation.get(
                                                    data.live.phase ===
                                                        'indexing'
                                                        ? 'sync-indexing-description'
                                                        : data.live.phase ===
                                                            'bookorbit'
                                                          ? 'sync-bookorbit-description'
                                                          : 'sync-transferring-description',
                                                )}
                                            </p>
                                            <TransferLog
                                                output={data.live.output}
                                            />
                                        </div>
                                    )}
                                </section>
                                <section className="space-y-3">
                                    <h2 className="text-lg font-semibold">
                                        {translation.get('sync-history')}
                                    </h2>
                                    {data.history.length === 0 && (
                                        <p className="text-gray-500 dark:text-dark-400">
                                            {translation.get('sync-no-history')}
                                        </p>
                                    )}
                                    {data.history.map((run) => (
                                        <article
                                            key={run.id}
                                            className="rounded-xl border border-gray-200 dark:border-dark-700 p-4 space-y-2"
                                        >
                                            <div className="flex flex-wrap justify-between gap-2">
                                                <span
                                                    className={
                                                        run.status === 'failed'
                                                            ? 'font-medium text-red-600 dark:text-red-400'
                                                            : 'font-medium'
                                                    }
                                                >
                                                    {translation.get(
                                                        statusLabels[
                                                            run.status
                                                        ],
                                                    )}
                                                </span>
                                                <time
                                                    dateTime={run.started_at}
                                                    className="text-sm text-gray-500 dark:text-dark-400"
                                                >
                                                    {date(run.started_at)}
                                                </time>
                                            </div>
                                            {run.status === 'succeeded' &&
                                                run.direction === 'send' && (
                                                    <p className="text-sm">
                                                        {translation.get(
                                                            'sync-sent',
                                                        )}
                                                    </p>
                                                )}
                                            {run.status === 'succeeded' &&
                                                run.direction ===
                                                    'bookorbit' && (
                                                    <p className="text-sm">
                                                        {translation.get(
                                                            'sync-bookorbit-result',
                                                            {
                                                                sent: run.added,
                                                                written:
                                                                    run.updated,
                                                                skipped:
                                                                    run.removed,
                                                            },
                                                        )}
                                                    </p>
                                                )}
                                            {run.status === 'succeeded' &&
                                                run.direction !== 'send' &&
                                                run.direction !==
                                                    'bookorbit' && (
                                                    <p className="text-sm">
                                                        {translation.get(
                                                            'sync-changes',
                                                            {
                                                                added: run.added,
                                                                updated:
                                                                    run.updated,
                                                                removed:
                                                                    run.removed,
                                                                highlights:
                                                                    run.new_highlights,
                                                            },
                                                        )}
                                                    </p>
                                                )}
                                            {run.error && (
                                                <p className="text-sm text-red-600 dark:text-red-400 break-words">
                                                    {run.error}
                                                </p>
                                            )}
                                            {run.status !== 'running' && (
                                                <TransferLog
                                                    output={run.output}
                                                />
                                            )}
                                        </article>
                                    ))}
                                </section>
                            </>
                        )}
                    </div>
                )}
            </PageContent>
        </>
    );
}
