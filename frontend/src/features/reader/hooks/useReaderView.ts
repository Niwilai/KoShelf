import { documentAvailable } from '../../../shared/library-availability';
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type Dispatch,
    type RefObject,
    type SetStateAction,
} from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';

import {
    buildRoutePath,
    detailRouteIdForCollection,
} from '../../../app/routes/route-registry';
import { ApiHttpError, api } from '../../../shared/api';
import {
    apiHttpErrorFromResponse,
    handleUnauthorizedResponse,
} from '../../../shared/api-fetch';
import { translation } from '../../../shared/i18n';
import { StorageManager } from '../../../shared/storage-manager';
import type {
    LibraryAnnotation,
    LibraryDetailData,
    LibraryReaderPresentation,
} from '../../library/api/library-data';
import type { LibraryCollection } from '../../library/model/library-model';
import {
    attachHighlightDrawListener,
    type HighlightDrawListenerHandle,
} from '../lib/reader-highlight-overlay';
import {
    isReaderFormatSupported,
    normalizeLibraryFormat,
} from '../lib/reader-format-support';
import { resolveTargetAnnotation } from '../lib/reader-annotation-url';
import { highlightColor } from '../lib/reader-highlight-colors';
import { resolveHighlightsBySection } from '../lib/reader-highlight-resolution';
import { resolveAnnotationTarget } from '../lib/reader-navigation-resolution';
import { openReaderAtSavedPosition } from '../lib/reader-open-position';
import { readingPositionMarkCfi } from '../lib/reader-position-mark';
import { parseKoReaderPosition } from '../lib/reader-position-parser';
import { applyReaderPresentation } from '../lib/reader-theme';
import type {
    FoliateView,
    ReaderHighlightValue,
    ReaderLocation,
    TocEntry,
} from '../model/reader-model';

const READER_POSITION_KEY_PREFIX = 'reader_position_';

type UseReaderViewResult = {
    containerRef: RefObject<HTMLDivElement | null>;
    loading: boolean;
    error: unknown | null;
    backHref: string;
    title: string;
    chapterLabel: string;
    chapterHref: string | null;
    currentSectionIndex: number | null;
    toc: TocEntry[];
    highlights: LibraryAnnotation[];
    bookmarks: LibraryAnnotation[];
    activeAnnotation: LibraryAnnotation | null;
    dismissAnnotation: () => void;
    showAnnotation: (annotation: LibraryAnnotation) => void;
    goTo: (target: string | number) => void;
    pulseHighlight: (annotationId: string) => Promise<void>;
    handleBackClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
    handlePrev: () => void;
    handleNext: () => void;
};

type ReaderDetailState = {
    data: LibraryDetailData | undefined;
    error: unknown;
    isError: boolean;
};

export function useReaderView(
    collection: LibraryCollection,
    viewRef: RefObject<FoliateView | null>,
    location: ReaderLocation | null,
    setLocation: Dispatch<SetStateAction<ReaderLocation | null>>,
    scrubSettlingRef: RefObject<boolean>,
    setDragFraction: (value: number | null) => void,
    detailState: ReaderDetailState,
    fontSizePt: number,
    lineSpacing: number,
    readerPresentation: LibraryReaderPresentation | null | undefined,
): UseReaderViewResult {
    const navigate = useNavigate();
    const params = useParams();
    const [searchParams] = useSearchParams();
    const id = params.id;
    const highlightId = searchParams.get('highlight');
    const bookmarkId = searchParams.get('bookmark');

    const detailData = detailState.data;
    const detailError = detailState.error;
    const detailIsError = detailState.isError;

    const item = detailData?.item;
    const hasItem = Boolean(item);
    const highlights = useMemo(
        () => detailData?.highlights ?? [],
        [detailData?.highlights],
    );
    const bookmarks = useMemo(
        () => detailData?.bookmarks ?? [],
        [detailData?.bookmarks],
    );

    const annotationParamsConsumedRef = useRef(false);

    const fontSizePtRef = useRef(fontSizePt);
    const lineSpacingRef = useRef(lineSpacing);
    const readerPresentationRef = useRef(readerPresentation);
    useLayoutEffect(() => {
        fontSizePtRef.current = fontSizePt;
        lineSpacingRef.current = lineSpacing;
        readerPresentationRef.current = readerPresentation;
    });

    const containerRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<unknown | null>(null);
    const [activeAnnotation, setActiveAnnotation] =
        useState<LibraryAnnotation | null>(null);
    const [toc, setToc] = useState<TocEntry[]>([]);
    const annotationByValueRef = useRef(new Map<string, string>());
    const highlightsRef = useRef(highlights);
    const bookmarksRef = useRef(bookmarks);
    useLayoutEffect(() => {
        highlightsRef.current = highlights;
        bookmarksRef.current = bookmarks;
    });
    const refreshAnnotationsRef = useRef<(() => Promise<void>) | null>(null);
    const [annotationDrawEpoch, setAnnotationDrawEpoch] = useState(0);
    const pulseHighlightRef = useRef<
        ((annotationId: string) => Promise<void>) | null
    >(null);

    const dismissAnnotation = useCallback(() => setActiveAnnotation(null), []);
    const showAnnotation = useCallback(
        (annotation: LibraryAnnotation) => setActiveAnnotation(annotation),
        [],
    );

    const supportsReader = isReaderFormatSupported(item?.format);
    const normalizedFormat = supportsReader
        ? normalizeLibraryFormat(item?.format)
        : null;
    const fileHref =
        supportsReader && documentAvailable(item)
            ? api.getItemFileHref(id ?? '', item?.format)
            : null;
    const lastXpointer = item?.last_xpointer ?? null;
    const progressPercentage = item?.progress_percentage ?? null;
    const backHref = id
        ? buildRoutePath(detailRouteIdForCollection(collection), { id })
        : `/${collection}`;

    const closeReaderView = useCallback(() => {
        const currentView = viewRef.current;
        viewRef.current = null;
        if (!currentView) {
            return;
        }

        try {
            currentView.close();
        } catch {
            // Ignore cleanup errors.
        }

        if (currentView.isConnected) {
            currentView.remove();
        }
    }, [viewRef]);

    const handleBackClick = useCallback(
        (event: React.MouseEvent<HTMLAnchorElement>) => {
            event.preventDefault();
            closeReaderView();
            if (window.history.length > 1) {
                navigate(-1);
            } else {
                navigate(backHref);
            }
        },
        [backHref, closeReaderView, navigate],
    );

    const handlePrev = useCallback(() => {
        viewRef.current?.prev();
    }, [viewRef]);

    const handleNext = useCallback(() => {
        viewRef.current?.next();
    }, [viewRef]);

    const goTo = useCallback(
        (target: string | number) => {
            viewRef.current?.goTo(target);
        },
        [viewRef],
    );

    const pulseHighlight = useCallback(async (annotationId: string) => {
        await pulseHighlightRef.current?.(annotationId);
    }, []);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }

        let cancelled = false;
        let currentView: FoliateView | null = null;
        let highlightDrawHandle: HighlightDrawListenerHandle | null = null;
        let showAnnotationListener: EventListener | null = null;
        let applyPresentationLoadListener: EventListener | null = null;
        const invertObservers: MutationObserver[] = [];

        const initReader = async () => {
            if (detailIsError) {
                setError(
                    detailError ?? new Error('Failed to load book details.'),
                );
                setLoading(false);
                return;
            }

            if (hasItem && !supportsReader) {
                setError(
                    new Error(
                        normalizedFormat
                            ? `Unsupported format for in-app reader: ${normalizedFormat.toUpperCase()}`
                            : 'Unsupported format for in-app reader.',
                    ),
                );
                setLoading(false);
                return;
            }

            if (hasItem && !fileHref) {
                setError(
                    new ApiHttpError('/assets/files', 404, {
                        code: 'book_file_unavailable',
                    }),
                );
                setLoading(false);
                return;
            }

            if (!fileHref) {
                return;
            }

            setLoading(true);
            setError(null);
            setActiveAnnotation(null);
            setToc([]);
            annotationByValueRef.current.clear();

            try {
                const [{ View }, { Overlayer }] = await Promise.all([
                    import('@xincmm/foliate-js/view.js'),
                    import('@xincmm/foliate-js/overlayer.js'),
                ]);
                // WeakMap: placeholder <g> → invertSVG injected in the iframe body
                const invertOverlayMap = new WeakMap<Element, SVGSVGElement>();
                const invertRenderer = (
                    rects: DOMRectList | ArrayLike<DOMRect>,
                    opts?: Record<string, unknown>,
                ) => {
                    const doc = opts?.doc as Document | undefined;

                    // Transparent placeholder — kept in the Overlayer SVG for
                    // bookkeeping and hit-testing.
                    const placeholder = document.createElementNS(
                        'http://www.w3.org/2000/svg',
                        'g',
                    );

                    if (doc?.body) {
                        // Inject the invert overlay directly into the iframe's document.
                        // Firefox only applies mix-blend-mode correctly when it is on an
                        // SVG element that is a direct child of an HTML element. Placing
                        // it on a <g> or on a nested <svg> inside the Overlayer SVG does
                        // not blend against the page content in Firefox.
                        const invertSVG = doc.createElementNS(
                            'http://www.w3.org/2000/svg',
                            'svg',
                        ) as SVGSVGElement;
                        Object.assign(invertSVG.style, {
                            position: 'absolute',
                            top: '0',
                            left: '0',
                            width: '100%',
                            height: '100%',
                            pointerEvents: 'none',
                            overflow: 'visible',
                            mixBlendMode: 'difference',
                        });
                        const g = doc.createElementNS(
                            'http://www.w3.org/2000/svg',
                            'g',
                        );
                        g.setAttribute('fill', '#ffffff');
                        for (const { left, top, height, width } of Array.from(
                            rects,
                        )) {
                            const el = doc.createElementNS(
                                'http://www.w3.org/2000/svg',
                                'rect',
                            );
                            el.setAttribute('x', String(left));
                            el.setAttribute('y', String(top));
                            el.setAttribute('height', String(height));
                            el.setAttribute('width', String(width));
                            g.append(el);
                        }
                        invertSVG.append(g);
                        doc.body.append(invertSVG);
                        invertOverlayMap.set(placeholder, invertSVG);

                        // Watch the Overlayer SVG for removal of this placeholder
                        // so we can clean up the corresponding invertSVG.
                        queueMicrotask(() => {
                            if (cancelled) return;
                            const overlayerSVG = placeholder.parentElement;
                            if (!overlayerSVG) return;
                            const observer = new MutationObserver(
                                (mutations) => {
                                    for (const { removedNodes } of mutations) {
                                        for (const node of removedNodes) {
                                            if (!(node instanceof Element))
                                                continue;
                                            const s =
                                                invertOverlayMap.get(node);
                                            if (s) {
                                                s.remove();
                                                invertOverlayMap.delete(node);
                                            }
                                        }
                                    }
                                },
                            );
                            observer.observe(overlayerSVG, {
                                childList: true,
                            });
                            invertObservers.push(observer);
                        });
                    } else {
                        // Fallback when doc is unavailable (works in Chrome/Safari,
                        // not Firefox).
                        const g = Overlayer.highlight(rects, {
                            color: '#ffffff',
                        });
                        g.style.opacity = '1';
                        g.style.mixBlendMode = 'difference';
                        return g;
                    }

                    return placeholder as unknown as SVGElement;
                };
                const renderers = {
                    highlight: Overlayer.highlight,
                    underline: Overlayer.underline,
                    strikethrough: Overlayer.strikethrough,
                    invert: invertRenderer,
                };

                if (cancelled) {
                    return;
                }

                const response = await fetch(fileHref);
                if (response.status === 401) {
                    await handleUnauthorizedResponse(fileHref, response);
                }

                if (!response.ok) {
                    if (response.status === 404) {
                        throw new ApiHttpError(fileHref, response.status, {
                            code: 'book_file_unavailable',
                            apiMessage: response.statusText.trim() || undefined,
                        });
                    }

                    throw await apiHttpErrorFromResponse(fileHref, response);
                }

                if (cancelled) {
                    return;
                }

                const blob = await response.blob();
                const file = new File(
                    [blob],
                    `book.${normalizedFormat ?? 'epub'}`,
                    {
                        type: blob.type,
                    },
                );

                if (!customElements.get('foliate-view')) {
                    customElements.define('foliate-view', View);
                }

                const view = document.createElement(
                    'foliate-view',
                ) as FoliateView;
                view.style.width = '100%';
                view.style.height = '100%';

                const highlightsBySection = new Map<
                    number,
                    ReaderHighlightValue[]
                >();
                const loadedOverlaySections = new Set<number>();
                const addedHighlightValuesBySection = new Map<
                    number,
                    Set<string>
                >();

                const registerNotes = (
                    sectionHighlights: ReaderHighlightValue[],
                ) => {
                    for (const h of sectionHighlights) {
                        if (h.annotationId) {
                            annotationByValueRef.current.set(
                                h.value,
                                h.annotationId,
                            );
                        }
                    }
                };

                const addHighlightsForSection = async (
                    sectionIndex: number,
                ) => {
                    const sectionHighlights =
                        highlightsBySection.get(sectionIndex);
                    if (!sectionHighlights || sectionHighlights.length === 0) {
                        return;
                    }

                    let addedValues =
                        addedHighlightValuesBySection.get(sectionIndex);
                    if (!addedValues) {
                        addedValues = new Set<string>();
                        addedHighlightValuesBySection.set(
                            sectionIndex,
                            addedValues,
                        );
                    }

                    const pendingHighlights: ReaderHighlightValue[] = [];
                    for (let i = 0; i < sectionHighlights.length; i += 1) {
                        const highlight = sectionHighlights[i];
                        if (addedValues.has(highlight.value)) {
                            continue;
                        }

                        addedValues.add(highlight.value);
                        pendingHighlights.push(highlight);
                    }

                    if (pendingHighlights.length === 0) {
                        return;
                    }

                    await Promise.all(
                        pendingHighlights.map(async (highlight) => {
                            try {
                                await view.addAnnotation(highlight);
                            } catch {
                                addedValues?.delete(highlight.value);
                            }
                        }),
                    );
                };

                const createOverlayListener = ((e: CustomEvent) => {
                    const detail = e.detail as { index?: number } | undefined;
                    if (typeof detail?.index !== 'number') {
                        return;
                    }

                    addedHighlightValuesBySection.delete(detail.index);

                    loadedOverlaySections.add(detail.index);
                    void addHighlightsForSection(detail.index);
                }) as EventListener;

                view.addEventListener('relocate', ((e: CustomEvent) => {
                    const detail = e.detail;
                    const loc: ReaderLocation = {
                        fraction: detail.fraction ?? 0,
                        tocItem: detail.tocItem ?? null,
                        section: detail.section ?? null,
                    };
                    setLocation(loc);
                    if (scrubSettlingRef.current) {
                        scrubSettlingRef.current = false;
                        setDragFraction(null);
                    }
                    const cfi = view.lastLocation?.cfi;
                    if (cfi && id) {
                        StorageManager.setSessionByKey(
                            `${READER_POSITION_KEY_PREFIX}${id}`,
                            cfi,
                        );
                    }
                }) as EventListener);
                highlightDrawHandle = attachHighlightDrawListener(
                    view,
                    renderers,
                );

                pulseHighlightRef.current = async (annotationId: string) => {
                    let target: ReaderHighlightValue | null = null;
                    for (const sectionHighlights of highlightsBySection.values()) {
                        for (const h of sectionHighlights) {
                            if (h.annotationId === annotationId) {
                                target = h;
                                break;
                            }
                        }
                        if (target) break;
                    }

                    if (!target) {
                        return;
                    }

                    highlightDrawHandle?.clearAnimatedValue(target.value);
                    target.target = true;

                    try {
                        await view.addAnnotation(target);
                    } catch {
                        // Section not loaded; pulse fires via create-overlay path.
                    }
                };

                showAnnotationListener = ((e: CustomEvent) => {
                    const detail = e.detail as { value?: string } | undefined;
                    if (!detail?.value) {
                        setActiveAnnotation(null);
                        return;
                    }

                    const annotationId = annotationByValueRef.current.get(
                        detail.value,
                    );
                    const annotation = [
                        ...highlightsRef.current,
                        ...bookmarksRef.current,
                    ].find((item) => item.id === annotationId);
                    setActiveAnnotation(annotation ?? null);
                }) as EventListener;
                view.addEventListener(
                    'show-annotation',
                    showAnnotationListener,
                );

                view.addEventListener('create-overlay', createOverlayListener);

                applyPresentationLoadListener = (() => {
                    applyReaderPresentation(
                        view,
                        fontSizePtRef.current,
                        lineSpacingRef.current,
                        readerPresentationRef.current,
                    );
                }) as EventListener;
                view.addEventListener('load', applyPresentationLoadListener);

                container.appendChild(view);
                currentView = view;
                viewRef.current = view;

                await view.open(file);
                setToc(resolveTocEntries(view));
                applyReaderPresentation(
                    view,
                    fontSizePtRef.current,
                    lineSpacingRef.current,
                    readerPresentationRef.current,
                );

                const hasAnnotationTarget =
                    !annotationParamsConsumedRef.current &&
                    (highlightId !== null || bookmarkId !== null);
                const savedCfi = id
                    ? StorageManager.getSessionByKey<string>(
                          `${READER_POSITION_KEY_PREFIX}${id}`,
                      )
                    : null;

                const openedAt = await openReaderAtSavedPosition(view, {
                    hasAnnotationTarget,
                    lastXpointer,
                    savedCfi,
                    progress: progressPercentage,
                });
                const positionMark = openedAt
                    ? await readingPositionMarkCfi(view, openedAt)
                    : null;
                if (positionMark) {
                    const sectionMarks =
                        highlightsBySection.get(positionMark.sectionIndex) ??
                        [];
                    sectionMarks.push({
                        value: positionMark.cfi,
                        color: highlightColor(
                            'blue',
                            document.documentElement.classList.contains('dark'),
                        ),
                        drawer: 'lighten',
                        target: true,
                    });
                    highlightsBySection.set(
                        positionMark.sectionIndex,
                        sectionMarks,
                    );
                    if (loadedOverlaySections.has(positionMark.sectionIndex)) {
                        await addHighlightsForSection(
                            positionMark.sectionIndex,
                        );
                    }
                }

                if (cancelled) {
                    return;
                }

                const openHighlights = highlightsRef.current;
                const openBookmarks = bookmarksRef.current;
                const prioritySectionIndexes = buildPrioritySectionIndexes(
                    openHighlights,
                    openBookmarks,
                    highlightId,
                    bookmarkId,
                    loadedOverlaySections,
                );

                const isDark =
                    document.documentElement.classList.contains('dark');
                const targetAnnotation =
                    highlightId !== null
                        ? resolveTargetAnnotation(
                              openHighlights,
                              openBookmarks,
                              highlightId,
                              null,
                          )
                        : null;

                const resolvedHighlightsPromise = resolveHighlightsBySection(
                    view,
                    openHighlights,
                    isDark,
                    {
                        prioritizeSectionIndexes: prioritySectionIndexes,
                        targetAnnotationId: targetAnnotation?.annotation.id,
                        onSectionResolved: async (
                            sectionIndex,
                            sectionHighlights,
                        ) => {
                            if (cancelled) {
                                return;
                            }

                            registerNotes(sectionHighlights);
                            highlightsBySection.set(
                                sectionIndex,
                                sectionHighlights,
                            );
                            if (loadedOverlaySections.has(sectionIndex)) {
                                await addHighlightsForSection(sectionIndex);
                            }
                        },
                    },
                );

                await navigateToAnnotation(
                    view,
                    openHighlights,
                    openBookmarks,
                    highlightId,
                    bookmarkId,
                );

                if (hasAnnotationTarget) {
                    annotationParamsConsumedRef.current = true;
                    stripAnnotationParams();
                }

                if (cancelled) {
                    return;
                }

                setLoading(false);

                const resolvedHighlights = await resolvedHighlightsPromise;

                if (cancelled) {
                    return;
                }

                for (const [
                    sectionIndex,
                    sectionHighlights,
                ] of resolvedHighlights) {
                    registerNotes(sectionHighlights);
                    highlightsBySection.set(sectionIndex, sectionHighlights);
                }

                await Promise.all(
                    Array.from(loadedOverlaySections, (sectionIndex) =>
                        addHighlightsForSection(sectionIndex),
                    ),
                );

                setAnnotationDrawEpoch((epoch) => epoch + 1);
                refreshAnnotationsRef.current = async () => {
                    if (cancelled) {
                        return;
                    }

                    for (const [
                        sectionIndex,
                        sectionHighlights,
                    ] of highlightsBySection) {
                        for (const highlight of sectionHighlights) {
                            if (highlight.value === positionMark?.cfi) {
                                continue;
                            }
                            try {
                                await view.deleteAnnotation(highlight);
                            } catch {
                                // The section may have been unloaded.
                            }
                        }
                        highlightsBySection.set(
                            sectionIndex,
                            sectionHighlights.filter(
                                (highlight) =>
                                    highlight.value === positionMark?.cfi,
                            ),
                        );
                    }

                    addedHighlightValuesBySection.clear();
                    annotationByValueRef.current.clear();

                    const nextHighlights = await resolveHighlightsBySection(
                        view,
                        highlightsRef.current,
                        document.documentElement.classList.contains('dark'),
                    );
                    if (cancelled) {
                        return;
                    }

                    for (const [
                        sectionIndex,
                        sectionHighlights,
                    ] of nextHighlights) {
                        registerNotes(sectionHighlights);
                        const existing =
                            highlightsBySection.get(sectionIndex) ?? [];
                        highlightsBySection.set(sectionIndex, [
                            ...existing,
                            ...sectionHighlights,
                        ]);
                    }

                    await Promise.all(
                        Array.from(loadedOverlaySections, (sectionIndex) =>
                            addHighlightsForSection(sectionIndex),
                        ),
                    );
                };
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err
                            : new Error('Failed to load book'),
                    );
                    setLoading(false);
                }
            }
        };

        void initReader();

        return () => {
            cancelled = true;
            pulseHighlightRef.current = null;
            refreshAnnotationsRef.current = null;
            highlightDrawHandle?.detach();
            for (const observer of invertObservers) observer.disconnect();
            invertObservers.length = 0;
            if (showAnnotationListener && currentView) {
                currentView.removeEventListener(
                    'show-annotation',
                    showAnnotationListener,
                );
            }
            if (applyPresentationLoadListener && currentView) {
                currentView.removeEventListener(
                    'load',
                    applyPresentationLoadListener,
                );
            }
            if (currentView === viewRef.current) {
                closeReaderView();
            }
        };
    }, [
        closeReaderView,
        detailError,
        bookmarkId,
        detailIsError,
        fileHref,
        hasItem,
        highlightId,
        id,
        lastXpointer,
        normalizedFormat,
        progressPercentage,
        scrubSettlingRef,
        setDragFraction,
        setLocation,
        supportsReader,
        viewRef,
    ]);

    useEffect(() => {
        if (loading) {
            return;
        }
        void refreshAnnotationsRef.current?.();
    }, [annotationDrawEpoch, highlights, loading]);

    const title = item?.title ?? translation.get('reader.title');
    const chapterLabel = location?.tocItem?.label ?? '';
    const chapterHref = location?.tocItem?.href ?? null;
    const currentSectionIndex =
        typeof location?.section?.current === 'number'
            ? location.section.current
            : null;

    return {
        containerRef,
        loading,
        error,
        backHref,
        title,
        chapterLabel,
        chapterHref,
        currentSectionIndex,
        toc,
        highlights,
        bookmarks,
        activeAnnotation,
        dismissAnnotation,
        showAnnotation,
        goTo,
        pulseHighlight,
        handleBackClick,
        handlePrev,
        handleNext,
    };
}

function stripAnnotationParams(): void {
    const hash = window.location.hash;
    const qIndex = hash.indexOf('?');
    if (qIndex === -1) {
        return;
    }

    const params = new URLSearchParams(hash.slice(qIndex));
    params.delete('highlight');
    params.delete('bookmark');
    params.delete('edit');

    const path = hash.slice(0, qIndex);
    const remaining = params.toString();
    const newHash = remaining ? `${path}?${remaining}` : path;

    // Bypass React Router to avoid re-triggering the reader init effect.
    window.history.replaceState(window.history.state, '', newHash);
}

function resolveTocEntries(view: FoliateView): TocEntry[] {
    const result: TocEntry[] = [];

    const visit = (
        entries: NonNullable<NonNullable<FoliateView['book']>['toc']>,
        depth: number,
    ) => {
        for (const entry of entries) {
            const href =
                typeof entry.href === 'string' ? entry.href.trim() : '';

            if (href !== '') {
                const label =
                    typeof entry.label === 'string' && entry.label.trim() !== ''
                        ? entry.label.trim()
                        : href;
                const sectionIndex = view.resolveNavigation(href)?.index;

                result.push(
                    typeof sectionIndex === 'number'
                        ? { href, label, sectionIndex, depth }
                        : { href, label, depth },
                );
            }

            const subitems = entry.subitems;
            if (Array.isArray(subitems) && subitems.length > 0) {
                visit(subitems, depth + 1);
            }
        }
    };

    const toc = view.book?.toc;
    if (Array.isArray(toc) && toc.length > 0) {
        visit(toc, 0);
    }

    return result;
}

async function navigateToAnnotation(
    view: FoliateView,
    highlights: LibraryAnnotation[],
    bookmarks: LibraryAnnotation[],
    highlightId: string | null,
    bookmarkId: string | null,
) {
    const resolved = resolveTargetAnnotation(
        highlights,
        bookmarks,
        highlightId,
        bookmarkId,
    );
    if (!resolved) {
        return;
    }

    const target = await resolveAnnotationTarget(view, resolved.annotation);
    if (target === null) {
        return;
    }

    try {
        await view.goTo(target);
    } catch {
        // Navigation failed, stay at current position.
    }
}

function buildPrioritySectionIndexes(
    highlights: LibraryAnnotation[],
    bookmarks: LibraryAnnotation[],
    highlightId: string | null,
    bookmarkId: string | null,
    loadedOverlaySections: Set<number>,
): number[] {
    const sectionIndexes = new Set<number>(loadedOverlaySections);
    const resolved = resolveTargetAnnotation(
        highlights,
        bookmarks,
        highlightId,
        bookmarkId,
    );

    if (resolved?.annotation.pos0) {
        const parsedPos = parseKoReaderPosition(resolved.annotation.pos0);
        if (parsedPos) {
            sectionIndexes.add(parsedPos.spineIndex);
        }
    }

    return Array.from(sectionIndexes);
}
