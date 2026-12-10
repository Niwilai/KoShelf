import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { useSectionVisibilityState } from '../../../shared/lib/state/useSectionVisibilityState';
import { LibraryCard } from '../../library/components/LibraryCard';
import { sectionFromLibraryItem } from '../../library/model/library-model';
import { PageErrorState } from '../../../shared/ui/feedback/PageErrorState';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import {
    automaticCollections,
    type AutomaticCollectionId,
} from '../model/automatic-collections';
import { CollectionShelf, collectionGridClassName } from './CollectionShelf';

const labels: Record<AutomaticCollectionId, readonly [string, string]> = {
    paused: ['auto-paused', 'auto-paused-description'],
    'finished-highlights': [
        'auto-finished-highlights',
        'auto-finished-highlights-description',
    ],
    'quick-finish': ['auto-quick-finish', 'auto-quick-finish-description'],
};

type AutomaticCollectionsProps = {
    onCardKey?: (key: string) => void;
};

export function AutomaticCollections({ onCardKey }: AutomaticCollectionsProps) {
    const query = useQuery({
        queryKey: ['automatic-collections'],
        queryFn: () => api.getItems('all'),
        refetchInterval: 60_000,
    });
    const collections = automaticCollections(
        query.data?.items ?? [],
        query.dataUpdatedAt,
    );
    const sectionKeys = collections.map(
        (collection) => `auto:${collection.id}` as const,
    );
    const { state: sectionState, toggle } = useSectionVisibilityState({
        routeId: 'collections',
        sectionKeys,
        defaults: {
            'auto:paused': true,
            'auto:finished-highlights': true,
            'auto:quick-finish': true,
        },
        fieldName: 'automaticSectionVisibility',
    });
    const cardKey = collections
        .flatMap((collection) =>
            collection.items.map((item) => `${collection.id}:${item.id}`),
        )
        .join('|');

    useEffect(() => {
        onCardKey?.(cardKey);
    }, [cardKey, onCardKey]);

    return (
        <section className="space-y-6 md:space-y-8">
            <div>
                <h2 className="text-xl font-semibold">
                    {translation.get('automatic-collections')}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-dark-400">
                    {translation.get('automatic-collections-description')}
                </p>
            </div>
            {query.isError && (
                <PageErrorState
                    error={query.error}
                    onRetry={() => query.refetch()}
                />
            )}
            {query.isLoading && <LoadingSpinner />}
            {query.data &&
                collections.map((collection) => {
                    const sectionKey = `auto:${collection.id}` as const;
                    return (
                        <CollectionShelf
                            key={collection.id}
                            sectionKey={sectionKey}
                            title={translation.get(labels[collection.id][0])}
                            count={collection.items.length}
                            description={translation.get(
                                labels[collection.id][1],
                            )}
                            visible={sectionState[sectionKey]}
                            onToggle={() => toggle(sectionKey)}
                        >
                            {collection.items.length === 0 ? (
                                <p className="text-sm text-gray-500 dark:text-dark-400 mb-6">
                                    {translation.get('auto-empty')}
                                </p>
                            ) : (
                                <div className={collectionGridClassName}>
                                    {collection.items.map((item) => (
                                        <LibraryCard
                                            key={item.id}
                                            item={item}
                                            collection={
                                                item.content_type === 'comic'
                                                    ? 'comics'
                                                    : 'books'
                                            }
                                            sectionKey={sectionFromLibraryItem(
                                                item,
                                            )}
                                        />
                                    ))}
                                </div>
                            )}
                        </CollectionShelf>
                    );
                })}
        </section>
    );
}
