import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LuCheck, LuEyeOff, LuRotateCcw } from 'react-icons/lu';
import { isServeMode } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle';
import { useSiteQuery } from '../../../shared/hooks/useSiteQuery';
import { PageHeader } from '../../../shared/ui/layout/PageHeader';
import { PageContent } from '../../../shared/ui/layout/PageContent';
import { Button } from '../../../shared/ui/button/Button';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import { PageErrorState } from '../../../shared/ui/feedback/PageErrorState';
import { NotesAnnotationCard } from '../../notes/components/NotesAnnotationCard';
import { companionApi, type ReviewAction } from '../api';

export function ReviewRoute() {
    const [hidden, setHidden] = useState(false);
    const { siteQuery } = useSiteQuery();
    const client = useQueryClient();
    const query = useQuery({
        queryKey: ['highlight-review', hidden],
        queryFn: () => companionApi.review(hidden),
        enabled: isServeMode(),
        refetchInterval: 60_000,
    });
    const mutation = useMutation({
        mutationFn: ({ id, action }: { id: string; action: ReviewAction }) =>
            companionApi.recordReview(id, action),
        onSuccess: () =>
            client.invalidateQueries({ queryKey: ['highlight-review'] }),
    });
    useDocumentTitle(
        translation.get('highlight-review'),
        siteQuery.data?.title,
    );
    const data = query.data;
    const current = data?.items[0];
    return (
        <>
            <PageHeader title={translation.get('highlight-review')} />
            <PageContent className="space-y-6">
                {!isServeMode() ? (
                    <p>{translation.get('companion-serve-only')}</p>
                ) : (
                    <>
                        <div className="max-w-3xl mx-auto space-y-6">
                            <p className="text-gray-600 dark:text-dark-300">
                                {translation.get('review-description')}
                            </p>
                            {query.isError && (
                                <PageErrorState
                                    error={query.error}
                                    onRetry={() => query.refetch()}
                                />
                            )}
                            {query.isLoading && <LoadingSpinner />}
                            {data && (
                                <>
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div
                                            role="status"
                                            className="font-medium text-gray-800 dark:text-dark-100"
                                        >
                                            {translation.get(
                                                'review-progress',
                                                {
                                                    count: data.reviewed_today,
                                                    goal: data.daily_goal,
                                                },
                                            )}
                                        </div>
                                        <Button
                                            active={hidden}
                                            onClick={() => {
                                                setHidden(!hidden);
                                                mutation.reset();
                                            }}
                                        >
                                            {hidden
                                                ? translation.get('review-back')
                                                : translation.get(
                                                      'review-hidden',
                                                      {
                                                          count: data.hidden_count,
                                                      },
                                                  )}
                                        </Button>
                                    </div>
                                    {!hidden && (
                                        <progress
                                            className="w-full h-2 accent-primary-500"
                                            max={data.daily_goal}
                                            value={Math.min(
                                                data.reviewed_today,
                                                data.daily_goal,
                                            )}
                                            aria-label={translation.get(
                                                'highlight-review',
                                            )}
                                        />
                                    )}
                                    {mutation.isError && (
                                        <p
                                            role="alert"
                                            className="text-red-600 dark:text-red-400"
                                        >
                                            {translation.get(
                                                'companion-action-failed',
                                            )}{' '}
                                            {mutation.error.message}
                                        </p>
                                    )}
                                    {hidden ? (
                                        <div className="space-y-6">
                                            {data.items.length === 0 && (
                                                <p>
                                                    {translation.get(
                                                        'review-no-hidden',
                                                    )}
                                                </p>
                                            )}
                                            {data.items.map((annotation) => (
                                                <div
                                                    key={annotation.id}
                                                    className="space-y-2"
                                                >
                                                    <NotesAnnotationCard
                                                        annotation={annotation}
                                                        hasFiles={
                                                            siteQuery.data
                                                                ?.capabilities
                                                                .has_files
                                                        }
                                                    />
                                                    <Button
                                                        icon={LuRotateCcw}
                                                        disabled={
                                                            mutation.isPending
                                                        }
                                                        onClick={() =>
                                                            mutation.mutate({
                                                                id: annotation.id,
                                                                action: 'restore',
                                                            })
                                                        }
                                                    >
                                                        {translation.get(
                                                            'review-restore',
                                                        )}
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : current ? (
                                        <div
                                            className="space-y-4"
                                            aria-busy={mutation.isPending}
                                        >
                                            <NotesAnnotationCard
                                                annotation={current}
                                                hasFiles={
                                                    siteQuery.data?.capabilities
                                                        .has_files
                                                }
                                            />
                                            <div className="flex flex-wrap gap-3">
                                                <Button
                                                    icon={LuRotateCcw}
                                                    disabled={
                                                        mutation.isPending
                                                    }
                                                    onClick={() =>
                                                        mutation.mutate({
                                                            id: current.id,
                                                            action: 'again',
                                                        })
                                                    }
                                                >
                                                    {translation.get(
                                                        'review-again',
                                                    )}
                                                </Button>
                                                <Button
                                                    variant="gradient"
                                                    icon={LuCheck}
                                                    disabled={
                                                        mutation.isPending
                                                    }
                                                    onClick={() =>
                                                        mutation.mutate({
                                                            id: current.id,
                                                            action: 'remembered',
                                                        })
                                                    }
                                                >
                                                    {translation.get(
                                                        'review-remembered',
                                                    )}
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    icon={LuEyeOff}
                                                    disabled={
                                                        mutation.isPending
                                                    }
                                                    onClick={() =>
                                                        mutation.mutate({
                                                            id: current.id,
                                                            action: 'hide',
                                                        })
                                                    }
                                                >
                                                    {translation.get(
                                                        'review-hide',
                                                    )}
                                                </Button>
                                            </div>
                                            <p className="text-sm text-gray-500 dark:text-dark-400">
                                                {translation.get(
                                                    'review-scheduling',
                                                )}
                                            </p>
                                        </div>
                                    ) : (
                                        <div
                                            role="status"
                                            className="rounded-xl bg-primary-50 dark:bg-dark-800 p-8 text-center space-y-2"
                                        >
                                            <LuCheck className="w-8 h-8 mx-auto text-primary-500" />
                                            <h2 className="text-lg font-semibold">
                                                {translation.get(
                                                    data.reviewed_today >=
                                                        data.daily_goal
                                                        ? 'review-complete'
                                                        : 'review-empty',
                                                )}
                                            </h2>
                                            <p className="text-gray-600 dark:text-dark-300">
                                                {translation.get(
                                                    'review-return',
                                                )}
                                            </p>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </>
                )}
            </PageContent>
        </>
    );
}
