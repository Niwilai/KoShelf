import type { EChartsCoreOption } from '../../../shared/ui/charts/echarts';
import {
    escapeChartHtml,
    type ChartTheme,
} from '../../../shared/ui/charts/chart-theme';

export type ChordGenre = {
    name: string;
    books: number;
};

export type ChordLink = {
    source: string;
    target: string;
    books: number;
};

export const GENRE_CHORD_COLORS = [
    '#0284c7',
    '#0f766e',
    '#7c3aed',
    '#c2410c',
    '#be123c',
    '#4d7c0f',
    '#0369a1',
    '#a16207',
    '#4338ca',
    '#0e7490',
];

const LABEL_LIMIT = 22;

export function shortenGenreLabel(name: string, limit = LABEL_LIMIT): string {
    if (name.length <= limit) {
        return name;
    }
    return `${name.slice(0, Math.max(limit - 1, 1)).trimEnd()}…`;
}

type GenreChordCopy = {
    books: (count: number) => string;
    pair: (count: number) => string;
};

type ChordTooltipParams = {
    dataType?: string;
    name?: string;
    value?: number;
    data?: {
        name?: string;
        label?: string;
        books?: number;
        source?: string;
        target?: string;
        value?: number;
    };
};

export function genreChordOption(
    genres: ChordGenre[],
    links: ChordLink[],
    theme: ChartTheme,
    copy: GenreChordCopy,
): EChartsCoreOption {
    const known = new Set(genres.map((genre) => genre.name));

    return {
        tooltip: {
            trigger: 'item',
            backgroundColor: theme.card,
            borderColor: theme.border,
            textStyle: { color: theme.foreground, fontSize: 12 },
            formatter: (params: ChordTooltipParams) => {
                const data = params.data ?? {};
                if (params.dataType === 'edge') {
                    const source = data.source ?? '';
                    const target = data.target ?? '';
                    const books = data.value ?? params.value ?? 0;
                    return `<b>${escapeChartHtml(source)} + ${escapeChartHtml(target)}</b><br>${escapeChartHtml(copy.pair(books))}`;
                }
                const name = data.label ?? data.name ?? params.name ?? '';
                const books = data.books ?? 0;
                return `<b>${escapeChartHtml(name)}</b><br>${escapeChartHtml(copy.books(books))}`;
            },
        },
        series: [
            {
                type: 'chord',
                center: ['50%', '50%'],
                radius: ['56%', '64%'],
                padAngle: 3,
                startAngle: 90,
                data: genres.map((genre, index) => ({
                    name: genre.name,
                    label: genre.name,
                    books: genre.books,
                    value: genre.books,
                    itemStyle: {
                        color: GENRE_CHORD_COLORS[
                            index % GENRE_CHORD_COLORS.length
                        ],
                    },
                })),
                links: links
                    .filter(
                        (link) =>
                            link.books > 0 &&
                            known.has(link.source) &&
                            known.has(link.target),
                    )
                    .map((link) => ({
                        source: link.source,
                        target: link.target,
                        value: link.books,
                    })),
                label: {
                    show: true,
                    position: 'outside',
                    distance: 6,
                    color: theme.foreground,
                    fontSize: 11,
                    formatter: (params: ChordTooltipParams) =>
                        shortenGenreLabel(
                            params.data?.label ?? params.name ?? '',
                        ),
                },
                labelLayout: { hideOverlap: true },
                itemStyle: { borderRadius: 3 },
                lineStyle: { color: 'gradient', opacity: 0.38 },
                emphasis: {
                    focus: 'adjacency',
                    lineStyle: { opacity: 0.78 },
                },
            },
        ],
    };
}
