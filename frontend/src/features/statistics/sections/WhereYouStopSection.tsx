import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { HiOutlineBookOpen } from 'react-icons/hi2';

import { api } from '../../../shared/api';
import { translation } from '../../../shared/i18n';
import { CollapsibleSection } from '../../../shared/ui/sections/CollapsibleSection';
import { buildRoutePath } from '../../../app/routes/route-registry';
import { toProgressPercentage } from '../../library/lib/library-detail-formatters';
import type { StatisticsScope } from '../api/statistics-data';
import { StopFunnelChart } from '../components/StopFunnelChart';
import type { SectionName } from '../model/statistics-model';
import { STOP_BANDS, buildStopBands, type StopBand } from '../model/stop-bands';

const BAND_LABELS: Record<StopBand, string> = {
    'before-quarter': 'where-you-stop-before-quarter',
    'quarter-half': 'where-you-stop-quarter-half',
    'half-three-quarters': 'where-you-stop-half-three-quarters',
    'after-three-quarters': 'where-you-stop-after-three-quarters',
};

type WhereYouStopSectionProps = {
    visible: boolean;
    onToggle: (sectionName: SectionName) => void;
    scope: StatisticsScope;
};

export function WhereYouStopSection({
    visible,
    onToggle,
    scope,
}: WhereYouStopSectionProps) {
    const query = useQuery({
        queryKey: ['library-list', scope],
        queryFn: () => api.getItems(scope),
    });
    const bands = buildStopBands(query.data?.items ?? []);
    const hasStarted = (bands.funnel[0]?.count ?? 0) > 0;

    return (
        <CollapsibleSection
            sectionKey="where-you-stop"
            title={translation.get('where-you-stop')}
            visible={visible}
            onToggle={() => onToggle('where-you-stop')}
        >
            <div className="mb-8">
                <p className="mb-4 text-sm text-muted-foreground">
                    {translation.get('where-you-stop-description')}
                </p>
                {query.isError ? (
                    <p className="text-sm text-muted-foreground">
                        {translation.get('where-you-stop-error')}
                    </p>
                ) : !query.data ? (
                    <p className="text-sm text-muted-foreground">
                        {translation.get('where-you-stop-loading')}
                    </p>
                ) : hasStarted ? (
                    <>
                        <StopFunnelChart steps={bands.funnel} />
                        <div className="mt-8 flex items-baseline justify-between gap-3">
                            <h4 className="text-sm font-semibold">
                                {translation.get('where-you-stop-stopped')}
                            </h4>
                            <p className="text-xs tabular-nums text-muted-foreground">
                                {bands.stoppedCount}
                            </p>
                        </div>
                        {bands.stoppedCount === 0 ? (
                            <p className="mt-2 text-sm text-muted-foreground">
                                {translation.get('where-you-stop-none-stopped')}
                            </p>
                        ) : (
                            <div className="mt-4 grid gap-8 md:grid-cols-2">
                                {STOP_BANDS.map((band) => {
                                    const books = bands.stopped[band];
                                    if (books.length === 0) return null;
                                    return (
                                        <section
                                            key={band}
                                            className="min-w-0 overflow-hidden"
                                        >
                                            <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-border pb-2">
                                                <p className="text-sm font-medium">
                                                    {translation.get(
                                                        BAND_LABELS[band],
                                                    )}
                                                </p>
                                                <p className="text-xs tabular-nums text-muted-foreground">
                                                    {books.length}
                                                </p>
                                            </div>
                                            <ul className="grid gap-3">
                                                {books.map((book) => {
                                                    const percent =
                                                        toProgressPercentage(
                                                            book.progress_percentage,
                                                        );
                                                    return (
                                                        <li
                                                            key={book.id}
                                                            className="min-w-0"
                                                        >
                                                            <Link
                                                                to={buildRoutePath(
                                                                    book.content_type ===
                                                                        'comic'
                                                                        ? 'comics-detail'
                                                                        : 'books-detail',
                                                                    {
                                                                        id: book.id,
                                                                    },
                                                                )}
                                                                className="flex w-full min-w-0 items-center gap-3 rounded-lg px-1 py-1 hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                                            >
                                                                {book.cover_url ? (
                                                                    <img
                                                                        src={
                                                                            book.cover_url
                                                                        }
                                                                        alt=""
                                                                        className="h-14 w-9 shrink-0 rounded-[3px] object-cover shadow-sm"
                                                                    />
                                                                ) : (
                                                                    <span className="flex h-14 w-9 shrink-0 items-center justify-center rounded-[3px] bg-muted text-muted-foreground">
                                                                        <HiOutlineBookOpen
                                                                            className="h-4 w-4"
                                                                            aria-hidden="true"
                                                                        />
                                                                    </span>
                                                                )}
                                                                <span className="min-w-0 flex-1 overflow-hidden">
                                                                    <span className="flex min-w-0 items-baseline justify-between gap-2">
                                                                        <span className="min-w-0 truncate text-sm font-medium">
                                                                            {
                                                                                book.title
                                                                            }
                                                                        </span>
                                                                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                                                            {translation.get(
                                                                                'where-you-stop-progress',
                                                                                {
                                                                                    percent,
                                                                                },
                                                                            )}
                                                                        </span>
                                                                    </span>
                                                                    <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-muted">
                                                                        <span
                                                                            className="block h-full rounded-full bg-primary"
                                                                            style={{
                                                                                width: `${percent}%`,
                                                                            }}
                                                                        />
                                                                    </span>
                                                                </span>
                                                            </Link>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </section>
                                    );
                                })}
                            </div>
                        )}
                    </>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        {translation.get('where-you-stop-empty')}
                    </p>
                )}
            </div>
        </CollapsibleSection>
    );
}
