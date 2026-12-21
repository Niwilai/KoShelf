import { useMemo } from 'react';

import { translation } from '../../../shared/i18n';
import { formatDuration } from '../../../shared/lib/intl/formatDuration';
import { useChartTheme } from '../../../shared/ui/charts/chart-theme';
import { EChart } from '../../../shared/ui/charts/EChart';
import type {
    ChapterEntry,
    PageActivityAnnotation,
} from '../../../shared/contracts';
import {
    type AggregatedPage,
    buildAnnotationMap,
} from '../lib/page-activity-data';
import { pageActivityOption } from '../lib/page-activity-chart';

type PageActivityGridProps = {
    totalPages: number;
    pageData: Map<number, AggregatedPage>;
    annotations: PageActivityAnnotation[];
    chapters: ChapterEntry[];
    animationSeed: string;
};

function annotationMark(
    annotations: PageActivityAnnotation[],
    dark: boolean,
): string | null {
    if (annotations.some((annotation) => annotation.kind === 'note')) {
        return dark ? '#e879f9' : '#d946ef';
    }
    if (annotations.some((annotation) => annotation.kind === 'bookmark')) {
        return dark ? '#fb7185' : '#f43f5e';
    }
    if (annotations.some((annotation) => annotation.kind === 'highlight')) {
        return dark ? '#facc15' : '#eab308';
    }
    return null;
}

export function PageActivityGrid({
    totalPages,
    pageData,
    annotations,
    chapters,
}: PageActivityGridProps) {
    const theme = useChartTheme();
    const annotationMap = useMemo(
        () => buildAnnotationMap(annotations),
        [annotations],
    );

    const chaptersWithPages = useMemo(
        () =>
            chapters.map((chapter) => ({
                title: chapter.title,
                page: Math.round(
                    Math.min(1, Math.max(0, chapter.position)) * totalPages,
                ),
            })),
        [chapters, totalPages],
    );

    const chapterRanges = useMemo(() => {
        const sorted = [...chaptersWithPages]
            .filter(
                (chapter) => chapter.page >= 1 && chapter.page <= totalPages,
            )
            .sort((a, b) => a.page - b.page);
        return sorted.map((chapter, index) => ({
            title: chapter.title,
            startPage: chapter.page,
            endPage:
                index + 1 < sorted.length
                    ? sorted[index + 1].page - 1
                    : totalPages,
            bandIndex: index % 2,
        }));
    }, [chaptersWithPages, totalPages]);

    const chapterByPage = useMemo(() => {
        const map = new Map<number, string>();
        for (const chapter of chaptersWithPages) {
            if (chapter.page >= 1 && chapter.page <= totalPages) {
                map.set(chapter.page, chapter.title);
            }
        }
        return map;
    }, [chaptersWithPages, totalPages]);

    const bars = useMemo(() => {
        const result = [];
        for (let page = 1; page <= totalPages; page++) {
            const data = pageData.get(page);
            const pageAnnotations = annotationMap.get(page) ?? [];
            let tooltip: string;
            if (data) {
                tooltip = `${translation.get('page-activity.page', { page })} — ${formatDuration(data.totalDuration, { includeSeconds: true })}, ${translation.get('page-activity.visits', data.readCount)}`;
            } else {
                tooltip = `${translation.get('page-activity.page', { page })} — ${translation.get('page-activity.unread')}`;
            }

            const highlightCount = pageAnnotations.filter(
                (annotation) => annotation.kind === 'highlight',
            ).length;
            const bookmarkCount = pageAnnotations.filter(
                (annotation) => annotation.kind === 'bookmark',
            ).length;
            const noteCount = pageAnnotations.filter(
                (annotation) => annotation.kind === 'note',
            ).length;
            const parts: string[] = [];
            if (highlightCount > 0) {
                parts.push(
                    translation.get('page-activity.highlights', highlightCount),
                );
            }
            if (noteCount > 0) {
                parts.push(translation.get('page-activity.notes', noteCount));
            }
            if (bookmarkCount > 0) {
                parts.push(
                    translation.get('page-activity.bookmarks', bookmarkCount),
                );
            }
            if (parts.length > 0) {
                tooltip += ` (${parts.join(', ')})`;
            }
            const chapterTitle = chapterByPage.get(page);
            if (chapterTitle) {
                tooltip = `${chapterTitle}\n${tooltip}`;
            }

            result.push({
                page,
                seconds: data?.totalDuration ?? 0,
                tooltip,
                mark: annotationMark(pageAnnotations, theme.dark),
            });
        }
        return result;
    }, [annotationMap, chapterByPage, pageData, theme.dark, totalPages]);

    const option = useMemo(
        () => pageActivityOption(bars, chapterRanges, theme),
        [bars, chapterRanges, theme],
    );

    const pagesRead = pageData.size;
    const readPercent =
        totalPages > 0 ? Math.round((pagesRead / totalPages) * 100) : 0;
    const hasChapters = chapterRanges.length > 0;
    const hasHighlights = annotations.some(
        (annotation) => annotation.kind === 'highlight',
    );
    const hasBookmarks = annotations.some(
        (annotation) => annotation.kind === 'bookmark',
    );
    const hasNotes = annotations.some(
        (annotation) => annotation.kind === 'note',
    );

    return (
        <div className="bg-card rounded-lg p-3 sm:p-4 md:p-5 border border-gray-200/30 dark:border-dark-700/70">
            <EChart
                option={option}
                ariaLabel={translation.get('page-activity.pages-read')}
                className="h-64 w-full"
            />
            <ul className="sr-only">
                {bars
                    .filter((bar) => bar.seconds > 0 || bar.mark)
                    .map((bar) => (
                        <li key={bar.page}>{bar.tooltip}</li>
                    ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mt-4 text-xs font-medium">
                <span className="text-muted-foreground">
                    {pagesRead}{' '}
                    {translation.get('page-activity.of', { total: totalPages })}{' '}
                    {translation.get('page-activity.pages-read')}{' '}
                    <span className="text-muted-foreground">
                        ({readPercent}%)
                    </span>
                </span>

                {(hasHighlights || hasBookmarks || hasNotes || hasChapters) && (
                    <div className="flex items-center gap-3 text-muted-foreground">
                        {hasHighlights && (
                            <span className="flex items-center gap-1.5">
                                <span className="inline-block w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-xs bg-yellow-400" />
                                {translation.get('highlights-label', 1)}
                            </span>
                        )}
                        {hasBookmarks && (
                            <span className="flex items-center gap-1.5">
                                <span className="inline-block w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-xs bg-rose-400" />
                                {translation.get(
                                    'page-activity.legend-bookmark',
                                )}
                            </span>
                        )}
                        {hasNotes && (
                            <span className="flex items-center gap-1.5">
                                <span className="inline-block w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-xs bg-fuchsia-400" />
                                {translation.get('notes-label', 1)}
                            </span>
                        )}
                        {hasChapters && (
                            <span className="flex items-center gap-1.5">
                                <span className="inline-flex w-2.5 sm:w-3 gap-px">
                                    <span className="inline-block flex-1 h-2.5 sm:h-3 rounded-xs bg-gray-300 dark:bg-dark-600" />
                                    <span className="inline-block flex-1 h-2.5 sm:h-3 rounded-xs bg-gray-400 dark:bg-dark-500" />
                                </span>
                                {translation.get(
                                    'page-activity.legend-chapter',
                                )}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
