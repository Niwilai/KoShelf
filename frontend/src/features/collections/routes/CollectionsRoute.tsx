import { AutomaticCollections } from '../components/AutomaticCollections';
import { useCallback, useMemo, useState } from 'react';
import { LuLibrary } from 'react-icons/lu';

import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle';
import { useSiteQuery } from '../../../shared/hooks/useSiteQuery';
import { translation } from '../../../shared/i18n';
import { useBookCardTiltEffect } from '../../../shared/lib/dom/useTiltEffect';
import { useSectionVisibilityState } from '../../../shared/lib/state/useSectionVisibilityState';
import { useQueryTransitionState } from '../../../shared/lib/state/useQueryTransitionState';
import { QueryStateLayout } from '../../../shared/ui/feedback/QueryStateLayout';
import { PageContent } from '../../../shared/ui/layout/PageContent';
import { PageHeader } from '../../../shared/ui/layout/PageHeader';
import {
    CollectionShelf,
    collectionGridClassName,
} from '../components/CollectionShelf';
import type {
    LibraryListItem,
    UserCollection,
} from '../../../shared/contracts';
import { LibraryCard } from '../../library/components/LibraryCard';
import {
    sectionFromLibraryItem,
    type LibraryCollection,
} from '../../library/model/library-model';
import { useCollectionsQuery } from '../hooks/useCollectionsQuery';

const EMPTY_COLLECTIONS: UserCollection[] = [];

function collectionForItem(item: LibraryListItem): LibraryCollection {
    return item.content_type === 'comic' ? 'comics' : 'books';
}

export function CollectionsRoute() {
    const { siteQuery } = useSiteQuery();
    const collectionsQuery = useCollectionsQuery();
    const transition = useQueryTransitionState({
        data: collectionsQuery.data,
        isLoading: collectionsQuery.isLoading,
        isFetching: collectionsQuery.isFetching,
        isPlaceholderData: collectionsQuery.isPlaceholderData,
    });

    useDocumentTitle(translation.get('collections'), siteQuery.data?.title);

    const collections =
        transition.displayData?.collections ?? EMPTY_COLLECTIONS;

    const sectionKeys = useMemo(
        () => collections.map((collection) => collection.name),
        [collections],
    );
    const defaults = useMemo(
        () =>
            Object.fromEntries(sectionKeys.map((key) => [key, true])) as Record<
                string,
                boolean
            >,
        [sectionKeys],
    );

    const { state: sectionState, toggle } = useSectionVisibilityState<string>({
        routeId: 'collections',
        sectionKeys,
        defaults,
    });

    const cardKey = useMemo(
        () =>
            collections
                .flatMap((collection) =>
                    collection.items.map(
                        (item) => `${collection.name}:${item.id}`,
                    ),
                )
                .join('|'),
        [collections],
    );
    const [automaticCardKey, setAutomaticCardKey] = useState('');
    const onAutomaticCardKey = useCallback((key: string) => {
        setAutomaticCardKey((current) => (current === key ? current : key));
    }, []);
    useBookCardTiltEffect(`${cardKey}|${automaticCardKey}`);

    return (
        <>
            <PageHeader title={translation.get('collections')} />

            <PageContent className="space-y-6 md:space-y-8">
                <AutomaticCollections onCardKey={onAutomaticCardKey} />
                <div className="flex items-center gap-4 py-4">
                    <div
                        className="h-px flex-1 bg-gray-200/80 dark:bg-dark-700/70"
                        aria-hidden="true"
                    />
                    <h2 className="shrink-0 text-xl font-semibold">
                        {translation.get('manual-collections')}
                    </h2>
                    <div
                        className="h-px flex-1 bg-gray-200/80 dark:bg-dark-700/70"
                        aria-hidden="true"
                    />
                </div>
                <QueryStateLayout
                    isError={collectionsQuery.isError}
                    error={collectionsQuery.error}
                    onRetry={() => collectionsQuery.refetch()}
                    showBlockingSpinner={transition.showBlockingSpinner}
                    showOverlaySpinner={transition.showOverlaySpinner}
                    hasData={Boolean(transition.displayData)}
                    srLabel="Loading collections"
                    renderContent={() =>
                        collections.length === 0 ? (
                            <div className="text-center py-16 text-gray-400 dark:text-dark-500">
                                <LuLibrary className="w-12 h-12 mx-auto mb-4 opacity-40" />
                                <p className="text-lg font-medium">
                                    {translation.get('collections-empty')}
                                </p>
                            </div>
                        ) : (
                            <>
                                {collections.map((collection) => {
                                    const visible =
                                        sectionState[collection.name] ?? true;

                                    return (
                                        <CollectionShelf
                                            key={collection.name}
                                            sectionKey={collection.name}
                                            title={collection.name}
                                            count={collection.items.length}
                                            visible={visible}
                                            onToggle={() =>
                                                toggle(collection.name)
                                            }
                                        >
                                            <div
                                                className={
                                                    collectionGridClassName
                                                }
                                            >
                                                {collection.items.map(
                                                    (item) => (
                                                        <LibraryCard
                                                            key={item.id}
                                                            item={item}
                                                            collection={collectionForItem(
                                                                item,
                                                            )}
                                                            sectionKey={sectionFromLibraryItem(
                                                                item,
                                                            )}
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        </CollectionShelf>
                                    );
                                })}
                            </>
                        )
                    }
                />
            </PageContent>
        </>
    );
}
