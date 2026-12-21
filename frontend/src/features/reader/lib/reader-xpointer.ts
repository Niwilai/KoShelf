import type { LibraryAnnotation } from '../../library/api/library-data';
import {
    resolveCfiFromKoReaderPositionsInDocument,
    sectionDocumentAt,
} from './reader-cfi-resolution';
import { normalizeReaderText } from './reader-drawer-utils';
import type { ReaderTargetingView } from '../model/reader-model';
import {
    clampTextOffset,
    parseKoReaderPosition,
    resolveTextNodeForPath,
} from './reader-position-parser';

export type HighlightPassage = {
    text: string;
    pos0: string;
    pos1: string;
};

export type PassageCapture =
    | { ok: true; passage: HighlightPassage }
    | { ok: false; reason: 'selection' | 'mismatch' };

function elementIndex(element: Element): number {
    const parent = element.parentNode;
    if (!parent) {
        return 1;
    }

    const name = element.nodeName.toLowerCase();
    let nth = 0;
    for (const child of parent.childNodes) {
        if (
            child.nodeType === Node.ELEMENT_NODE &&
            (child as Element).nodeName.toLowerCase() === name
        ) {
            nth += 1;
            if (child === element) {
                return nth;
            }
        }
    }

    return 1;
}

function textIndex(node: Text): number {
    const parent = node.parentNode;
    if (!parent) {
        return 1;
    }

    let nth = 0;
    for (const child of parent.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
            nth += 1;
            if (child === node) {
                return nth;
            }
        }
    }

    return 1;
}

function stepName(name: string, nth: number): string {
    return nth === 1 ? name : `${name}[${nth}]`;
}

/** Build the KOReader xpointer for one text boundary. */
export function xpointerFromTextBoundary(
    doc: Document,
    sectionIndex: number,
    node: Text,
    offset: number,
): string | null {
    if (sectionIndex < 0 || !doc.body || !doc.body.contains(node)) {
        return null;
    }

    const steps: string[] = [];
    let current: Node | null = node;
    while (current && current !== doc.body) {
        if (current.nodeType === Node.TEXT_NODE) {
            steps.unshift(stepName('text()', textIndex(current as Text)));
        } else if (current.nodeType === Node.ELEMENT_NODE) {
            const element = current as Element;
            steps.unshift(
                stepName(element.nodeName.toLowerCase(), elementIndex(element)),
            );
        } else {
            return null;
        }
        current = current.parentNode;
    }

    if (current !== doc.body || steps.length === 0) {
        return null;
    }

    const clamped = clampTextOffset(node, offset);
    return `/body/DocFragment[${sectionIndex + 1}]/body/${steps.join('/')}.${clamped}`;
}

function textBoundary(
    container: Node,
    offset: number,
    edge: 'start' | 'end',
): { node: Text; offset: number } | null {
    if (container.nodeType === Node.TEXT_NODE) {
        return {
            node: container as Text,
            offset: clampTextOffset(container as Text, offset),
        };
    }

    if (container.nodeType !== Node.ELEMENT_NODE) {
        return null;
    }

    const element = container as Element;
    const children = element.childNodes;
    if (edge === 'start') {
        const child = children[offset] ?? children[offset - 1] ?? null;
        const text = child ? firstText(child, edge) : lastText(element);
        if (!text) {
            return null;
        }
        return {
            node: text,
            offset: child && containsTextStart(child, text) ? 0 : text.length,
        };
    }

    const child = offset > 0 ? children[offset - 1] : null;
    const text = child ? lastText(child) : firstText(element, 'start');
    if (!text) {
        return null;
    }
    return {
        node: text,
        offset: child ? text.length : 0,
    };
}

function containsTextStart(root: Node, text: Text): boolean {
    return root === text || root.contains(text);
}

function firstText(root: Node, edge: 'start' | 'end'): Text | null {
    if (root.nodeType === Node.TEXT_NODE) {
        return root as Text;
    }

    const walker = root.ownerDocument?.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT,
    );
    if (!walker) {
        return null;
    }

    if (edge === 'start') {
        return (walker.nextNode() as Text | null) ?? null;
    }

    let last: Text | null = null;
    while (walker.nextNode()) {
        last = walker.currentNode as Text;
    }
    return last;
}

function lastText(root: Node): Text | null {
    return firstText(root, 'end');
}

function rangeText(range: Range): string {
    return range.toString().replace(/\s+/g, ' ').trim();
}

function rangeFromPositions(
    doc: Document,
    pos0: string,
    pos1: string,
): Range | null {
    const start = parseKoReaderPosition(pos0);
    const end = parseKoReaderPosition(pos1);
    if (!start || !end || start.spineIndex !== end.spineIndex) {
        return null;
    }

    const startNode = resolveTextNodeForPath(doc, start.nodePath);
    const endNode = resolveTextNodeForPath(doc, end.nodePath);
    if (!startNode || !endNode) {
        return null;
    }

    const range = doc.createRange();
    try {
        range.setStart(startNode, clampTextOffset(startNode, start.offset));
        range.setEnd(endNode, clampTextOffset(endNode, end.offset));
    } catch {
        return null;
    }

    return range.collapsed ? null : range;
}

export function passageFromRange(
    doc: Document,
    sectionIndex: number,
    range: Range,
): HighlightPassage | null {
    if (range.collapsed) {
        return null;
    }

    const start = textBoundary(
        range.startContainer,
        range.startOffset,
        'start',
    );
    const end = textBoundary(range.endContainer, range.endOffset, 'end');
    if (!start || !end) {
        return null;
    }

    const pos0 = xpointerFromTextBoundary(
        doc,
        sectionIndex,
        start.node,
        start.offset,
    );
    const pos1 = xpointerFromTextBoundary(
        doc,
        sectionIndex,
        end.node,
        end.offset,
    );
    const text = rangeText(range);
    if (!pos0 || !pos1 || !text) {
        return null;
    }

    const resolved = rangeFromPositions(doc, pos0, pos1);
    if (
        !resolved ||
        normalizeReaderText(rangeText(resolved)) !== normalizeReaderText(text)
    ) {
        return null;
    }

    return { text, pos0, pos1 };
}

async function documentForSection(
    view: ReaderTargetingView,
    sectionIndex: number,
): Promise<Document | null> {
    return sectionDocumentAt(view, sectionIndex);
}

/** Confirm the stored highlight still maps onto this book's reader document. */
export async function storedHighlightMaps(
    view: ReaderTargetingView,
    annotation: LibraryAnnotation,
): Promise<boolean> {
    if (!annotation.pos0 || !annotation.pos1 || !annotation.text) {
        return false;
    }

    const start = parseKoReaderPosition(annotation.pos0);
    if (!start) {
        return false;
    }

    const doc = await documentForSection(view, start.spineIndex);
    if (!doc) {
        return false;
    }

    const range = rangeFromPositions(doc, annotation.pos0, annotation.pos1);
    if (!range) {
        return false;
    }

    if (
        normalizeReaderText(rangeText(range)) !==
        normalizeReaderText(annotation.text)
    ) {
        return false;
    }

    return (
        resolveCfiFromKoReaderPositionsInDocument(
            view,
            annotation.pos0,
            annotation.pos1,
            start.spineIndex,
            doc,
        ) !== null
    );
}

export function captureNewHighlight(
    doc: Document,
    sectionIndex: number,
    range: Range,
): PassageCapture {
    const passage = passageFromRange(doc, sectionIndex, range);
    if (!passage) {
        return { ok: false, reason: 'selection' };
    }

    return { ok: true, passage };
}

export async function captureHighlightPassage(
    view: ReaderTargetingView,
    annotation: LibraryAnnotation,
    doc: Document,
    sectionIndex: number,
    range: Range,
): Promise<PassageCapture> {
    if (!(await storedHighlightMaps(view, annotation))) {
        return { ok: false, reason: 'mismatch' };
    }

    const passage = passageFromRange(doc, sectionIndex, range);
    if (!passage) {
        return { ok: false, reason: 'selection' };
    }

    return { ok: true, passage };
}
