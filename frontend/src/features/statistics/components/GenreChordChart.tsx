import { useMemo, useState } from 'react';

import type { GenreCount, GenreLink } from '../../../shared/contracts';
import { translation } from '../../../shared/i18n';
import { useChartTheme } from '../../../shared/ui/charts/chart-theme';
import { EChart } from '../../../shared/ui/charts/EChart';
import type { EChartsType } from '../../../shared/ui/charts/echarts';
import { GENRE_CHORD_COLORS, genreChordOption } from '../lib/genre-chord';

type GenreChordChartProps = {
    genres: GenreCount[];
    links: GenreLink[];
};

type ChordHoverParams = {
    dataType?: string;
    name?: string;
    data?: { label?: string; name?: string };
};

export function GenreChordChart({ genres, links }: GenreChordChartProps) {
    const theme = useChartTheme();
    const [active, setActive] = useState<string | null>(null);
    const [chart, setChart] = useState<EChartsType | null>(null);
    const option = useMemo(
        () =>
            genreChordOption(genres, links, theme, {
                books: (count) => translation.get('genre-links-books', count),
                pair: (count) => translation.get('genre-links-pair', count),
            }),
        [genres, links, theme],
    );
    const partners = active
        ? links
              .filter(
                  (link) => link.source === active || link.target === active,
              )
              .map((link) =>
                  link.source === active ? link.target : link.source,
              )
        : [];

    const focusGenre = (name: string | null) => {
        setActive(name);
        if (!chart) {
            return;
        }
        chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
        if (name) {
            chart.dispatchAction({
                type: 'highlight',
                seriesIndex: 0,
                name,
            });
        }
    };

    return (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-center">
            <div>
                <EChart
                    option={option}
                    ariaLabel={translation.get('genre-links-chart')}
                    className="mx-auto h-[420px] w-full max-w-[640px] sm:h-[460px]"
                    onChart={setChart}
                    onEvents={{
                        mouseover: (params) => {
                            const hover = params as ChordHoverParams;
                            if (hover.dataType === 'edge') {
                                return;
                            }
                            const name =
                                hover.data?.label ??
                                hover.data?.name ??
                                hover.name ??
                                null;
                            if (name) {
                                setActive(name);
                            }
                        },
                        mouseout: () => setActive(null),
                    }}
                />
                {active ? (
                    <p className="mt-2 text-center text-sm text-muted-foreground">
                        {active}
                        {partners.length > 0 ? ` · ${partners.join(', ')}` : ''}
                    </p>
                ) : null}
            </div>
            <ul className="space-y-2 text-sm">
                {genres.map((genre, index) => (
                    <li key={genre.name}>
                        <button
                            type="button"
                            className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1 text-left hover:bg-muted"
                            onMouseEnter={() => focusGenre(genre.name)}
                            onMouseLeave={() => focusGenre(null)}
                            onFocus={() => focusGenre(genre.name)}
                            onBlur={() => focusGenre(null)}
                        >
                            <span className="flex min-w-0 items-center gap-2">
                                <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                    style={{
                                        backgroundColor:
                                            GENRE_CHORD_COLORS[
                                                index %
                                                    GENRE_CHORD_COLORS.length
                                            ],
                                    }}
                                />
                                <span className="truncate">{genre.name}</span>
                            </span>
                            <span className="tabular-nums text-muted-foreground">
                                {genre.books}
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
