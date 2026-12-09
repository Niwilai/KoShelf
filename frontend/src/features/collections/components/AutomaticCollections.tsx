import { useQuery } from '@tanstack/react-query';
import { api } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { LibraryCard } from '../../library/components/LibraryCard';
import { sectionFromLibraryItem } from '../../library/model/library-model';
import { PageErrorState } from '../../../shared/ui/feedback/PageErrorState';
import { LoadingSpinner } from '../../../shared/ui/feedback/LoadingSpinner';
import { automaticCollections } from '../model/automatic-collections';

const labels = {
    paused: ['auto-paused', 'auto-paused-description'],
    'finished-highlights': [
        'auto-finished-highlights',
        'auto-finished-highlights-description',
    ],
    'quick-finish': ['auto-quick-finish', 'auto-quick-finish-description'],
} as const;

export function AutomaticCollections() {
    const query = useQuery({
        queryKey: ['automatic-collections'],
        queryFn: () => api.getItems('all'),
        refetchInterval: 60_000,
    });
    const collections = automaticCollections(
        query.data?.items ?? [],
        query.dataUpdatedAt,
    );
    return (
        <section className="space-y-5">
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
                collections.map((collection) => (
                    <details
                        key={collection.id}
                        open
                        className="group rounded-xl border border-gray-200 dark:border-dark-700 bg-white dark:bg-dark-850/50 p-4 md:p-5"
                    >
                        <summary className="cursor-pointer font-semibold">
                            {translation.get(labels[collection.id][0])}
                            <span className="ml-3 inline-flex rounded-full bg-primary-100 dark:bg-primary-900/30 px-2.5 py-0.5 text-sm text-primary-700 dark:text-primary-300">
                                {collection.items.length}
                            </span>
                        </summary>
                        <p className="mt-2 mb-4 text-sm text-gray-500 dark:text-dark-400">
                            {translation.get(labels[collection.id][1])}
                        </p>
                        {collection.items.length === 0 ? (
                            <p className="text-sm text-gray-500 dark:text-dark-400 py-4">
                                {translation.get('auto-empty')}
                            </p>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-4 md:gap-6">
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
                    </details>
                ))}
        </section>
    );
}
