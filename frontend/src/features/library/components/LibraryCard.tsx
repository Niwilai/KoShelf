import { useMemo } from 'react';
import { Link, useLocation } from 'react-router';
import { FaHighlighter, FaStar } from 'react-icons/fa';
import { HiSparkles } from 'react-icons/hi';
import { HiOutlineBookOpen } from 'react-icons/hi2';

import {
    buildRoutePath,
    detailRouteIdForCollection,
} from '../../../app/routes/route-registry';
import { translation } from '../../../shared/i18n';
import { isServeMode } from '../../../shared/api';
import { useLazyImageSource } from '../../../shared/lib/dom/useLazyImageSource';
import { useGoodreadsRatingQuery } from '../hooks/useLibraryQueries';
import { createDetailReturnState } from '../../../shared/lib/navigation/detail-return-state';
import { AvailabilityBadge } from './AvailabilityBadge';
import type { LibraryListItem } from '../api/library-data';
import {
    formatSeriesDisplay,
    toProgressPercentage,
} from '../lib/library-detail-formatters';
import type {
    LibraryCollection,
    LibrarySectionKey,
} from '../model/library-model';

type LibraryCardProps = {
    item: LibraryListItem;
    collection: LibraryCollection;
    sectionKey: LibrarySectionKey;
    showGoodreadsRating?: boolean;
};

export function LibraryCard({
    item,
    collection,
    sectionKey,
    showGoodreadsRating = false,
}: LibraryCardProps) {
    const location = useLocation();
    const detailPath = buildRoutePath(detailRouteIdForCollection(collection), {
        id: item.id,
    });
    const primaryAuthor = item.authors[0];
    const annotationCount = item.annotation_count ?? 0;
    const goodreadsQuery = useGoodreadsRatingQuery(
        item.id,
        showGoodreadsRating && collection === 'books' && isServeMode(),
    );
    const goodreadsRating =
        typeof goodreadsQuery.data?.rating === 'number'
            ? goodreadsQuery.data.rating
            : null;
    const goodreadsText =
        showGoodreadsRating && goodreadsRating !== null
            ? (Math.round(goodreadsRating * 100) / 100).toFixed(2)
            : null;
    const goodreadsCount = goodreadsQuery.data?.rating_count ?? 0;
    const progressPercentage = toProgressPercentage(item.progress_percentage);
    const seriesDisplay = formatSeriesDisplay(item.series);
    const showProgress =
        sectionKey === 'reading' ||
        sectionKey === 'abandoned' ||
        sectionKey === 'dnf' ||
        sectionKey === 'completed';
    const progressLabel = translation.get('library-card-progress', {
        percent: progressPercentage,
    });
    const annotationsLabel = translation.get(
        'library-card-annotations',
        annotationCount,
    );

    const {
        imageRef,
        resolvedSrc,
        isLoaded,
        hasError,
        shouldAnimateReveal,
        onLoad,
        onError,
    } = useLazyImageSource({
        src: item.cover_url,
    });

    const detailsAriaLabel = useMemo(() => {
        const title = primaryAuthor
            ? `${item.title} ${translation.get('by')} ${primaryAuthor}`
            : item.title;
        const parts = [title];
        if (annotationCount > 0) {
            parts.push(annotationsLabel);
        }
        if (showProgress) {
            parts.push(progressLabel);
        }
        if (goodreadsText === null) {
            return parts.join(', ');
        }
        const ratingLabel = `${translation.get('goodreads-rating')} ${goodreadsText}`;
        parts.push(ratingLabel);
        if (goodreadsCount > 0) {
            parts.push(
                translation.get('goodreads-ratings-count', goodreadsCount),
            );
        }
        return parts.join(', ');
    }, [
        annotationCount,
        annotationsLabel,
        goodreadsCount,
        goodreadsText,
        item.title,
        primaryAuthor,
        progressLabel,
        showProgress,
    ]);
    const detailReturnState = createDetailReturnState(
        location.pathname,
        location.search,
    );

    return (
        <article
            className="book-card group shadow-lg dark:shadow-none"
            data-library-item-id={item.id}
            data-library-collection={collection}
            data-library-item-title={item.title}
            data-library-item-authors={item.authors.join(', ')}
            data-library-item-series={seriesDisplay}
        >
            <Link
                to={detailPath}
                state={detailReturnState}
                className="block"
                aria-label={detailsAriaLabel}
            >
                <div className="aspect-book bg-muted relative overflow-hidden">
                    {!hasError && (
                        <img
                            ref={imageRef}
                            src={resolvedSrc}
                            alt={item.title}
                            className={`w-full h-full object-cover ${
                                shouldAnimateReveal
                                    ? 'transition-opacity duration-500 ease-out '
                                    : ''
                            }${isLoaded ? 'opacity-100' : 'opacity-0'}`}
                            loading="lazy"
                            onLoad={onLoad}
                            onError={onError}
                        />
                    )}

                    <div
                        className={`absolute inset-0 flex items-center justify-center text-4xl text-muted-foreground bg-gray-300 dark:bg-gray-600 ${
                            shouldAnimateReveal
                                ? 'transition-opacity duration-300 '
                                : ''
                        }${
                            isLoaded && !hasError
                                ? 'opacity-0 pointer-events-none'
                                : 'opacity-100'
                        }`}
                    >
                        <HiOutlineBookOpen
                            className="w-10 h-10"
                            aria-hidden="true"
                        />
                    </div>

                    {(sectionKey === 'reading' ||
                        sectionKey === 'abandoned' ||
                        sectionKey === 'dnf') && (
                        <div
                            className="book-progress-bar progress-reading"
                            style={{ width: `${progressPercentage}%` }}
                        />
                    )}

                    {typeof item.rating === 'number' && item.rating > 0 && (
                        <div className="absolute top-2 left-2 bg-linear-to-br from-yellow-400 to-yellow-500 text-white text-xs px-2 py-1 rounded-lg shadow-lg backdrop-blur-xs border border-yellow-300/30 flex items-center space-x-1">
                            <FaStar className="w-3 h-3" aria-hidden="true" />
                            <span className="font-medium">{item.rating}</span>
                        </div>
                    )}

                    {goodreadsText !== null && (
                        <div
                            className={`absolute left-2 ${item.availability === 'archived' || item.availability === 'metadata' ? 'bottom-8' : 'bottom-2'} bg-black/75 text-white text-xs px-1.5 py-0.5 rounded-md shadow-lg flex items-center gap-1`}
                            title={
                                goodreadsCount > 0
                                    ? `${translation.get('goodreads-rating')} ${goodreadsText}, ${translation.get('goodreads-ratings-count', goodreadsCount)}`
                                    : `${translation.get('goodreads-rating')} ${goodreadsText}`
                            }
                        >
                            <FaStar
                                className="w-3 h-3 text-yellow-300"
                                aria-hidden="true"
                            />
                            <span className="font-medium tabular-nums">
                                {goodreadsText}
                            </span>
                        </div>
                    )}

                    <div className="absolute bottom-2 inset-x-2 flex flex-col items-center gap-1.5">
                        {(item.availability === 'archived' ||
                            item.availability === 'metadata') && (
                            <AvailabilityBadge
                                availability={item.availability}
                            />
                        )}
                    </div>

                    {sectionKey === 'unread' && (
                        <div className="absolute top-2 left-2 bg-linear-to-br from-orange-500 to-orange-600 text-white text-xs px-2.5 py-1 rounded-lg shadow-lg backdrop-blur-xs border border-orange-400/30 flex items-center space-x-1">
                            <HiSparkles
                                className="w-3 h-3"
                                aria-hidden="true"
                            />
                            <span className="font-medium">
                                {translation.get('status.unread')}
                            </span>
                        </div>
                    )}
                </div>
                <div className="flex min-h-7 items-center justify-between gap-2 px-2 py-1.5 text-xs text-muted-foreground">
                    {annotationCount > 0 ? (
                        <span
                            className="inline-flex items-center gap-1"
                            title={annotationsLabel}
                        >
                            <FaHighlighter
                                className="h-2.5 w-2.5 text-blue-600 dark:text-blue-400"
                                aria-hidden="true"
                            />
                            <span className="font-medium tabular-nums text-foreground">
                                {annotationCount}
                            </span>
                        </span>
                    ) : (
                        <span aria-hidden="true" />
                    )}
                    {showProgress ? (
                        <span
                            className="font-medium tabular-nums text-foreground"
                            title={progressLabel}
                        >
                            {progressLabel}
                        </span>
                    ) : null}
                </div>
            </Link>
        </article>
    );
}
