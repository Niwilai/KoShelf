import type { FoliateView } from '../model/reader-model';
import { sectionDocumentAt } from './reader-cfi-resolution';
import type { ReaderStart } from './reader-open-position';
import {
    parseKoReaderOpenPosition,
    resolveTextNodeForPath,
} from './reader-position-parser';

/** Keep the mark to the sentence around the saved spot, not the whole page. */
const MAX_MARK_CHARS = 180;
const MIN_MARK_CHARS = 16;

const BLOCK_TAGS = new Set([
    'P',
    'DIV',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'LI',
    'BLOCKQUOTE',
    'SECTION',
    'BODY',
    'ARTICLE',
    'TD',
    'FIGCAPTION',
]);

function blockRoot(node: Node): Node {
    let current = node.parentNode;
    while (current) {
        if (
            current.nodeType === Node.ELEMENT_NODE &&
            BLOCK_TAGS.has(current.nodeName.toUpperCase())
        ) {
            return current;
        }
        current = current.parentNode;
    }

    return node.parentNode ?? node;
}

function textNodesIn(root: Node): Text[] {
    const document = root.ownerDocument;
    if (!document) {
        return [];
    }

    const nodes: Text[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    while (current) {
        nodes.push(current as Text);
        current = walker.nextNode();
    }

    return nodes;
}

function charIndex(texts: Text[], node: Text, offset: number): number {
    let cursor = 0;
    for (const text of texts) {
        const value = text.nodeValue ?? '';
        if (text === node) {
            return cursor + Math.max(0, Math.min(offset, value.length));
        }
        cursor += value.length;
    }

    return -1;
}

function pointAt(
    texts: Text[],
    index: number,
): { node: Text; offset: number } | null {
    let cursor = 0;
    for (const text of texts) {
        const value = text.nodeValue ?? '';
        if (index <= cursor + value.length) {
            return { node: text, offset: index - cursor };
        }
        cursor += value.length;
    }

    const last = texts[texts.length - 1];
    if (!last) {
        return null;
    }

    return { node: last, offset: last.nodeValue?.length ?? 0 };
}

/**
 * The passage to mark: from the saved spot through the end of its sentence.
 * A spot near the end of a sentence includes the words just before it.
 */
export function positionMarkRange(
    doc: Document,
    startNode: Text,
    startOffset: number,
): Range | null {
    const texts = textNodesIn(blockRoot(startNode));
    const startChar = charIndex(texts, startNode, startOffset);
    if (startChar < 0) {
        return null;
    }

    const combined = texts.map((text) => text.nodeValue ?? '').join('');
    const forward = combined.slice(startChar, startChar + MAX_MARK_CHARS);
    const sentence = forward.match(/^[^.!?]*[.!?]+(?:["'”’)\]]+)?/);
    let endChar = startChar + (sentence ? sentence[0].length : forward.length);
    if (!sentence && forward.length === MAX_MARK_CHARS) {
        const space = forward.lastIndexOf(' ');
        if (space >= MIN_MARK_CHARS) {
            endChar = startChar + space;
        }
    }

    let markStart = startChar;
    if (endChar - startChar < MIN_MARK_CHARS) {
        markStart = Math.max(0, endChar - MIN_MARK_CHARS);
        if (
            markStart > 0 &&
            markStart < startChar &&
            /\S/.test(combined[markStart - 1] ?? '')
        ) {
            const wordStart = combined.lastIndexOf(' ', markStart - 1);
            markStart = wordStart === -1 ? 0 : wordStart + 1;
        }
    }

    if (
        endChar <= markStart ||
        combined.slice(markStart, endChar).trim() === ''
    ) {
        return null;
    }

    const start = pointAt(texts, markStart);
    const end = pointAt(texts, endChar);
    if (!start || !end) {
        return null;
    }

    const range = doc.createRange();
    try {
        range.setStart(start.node, start.offset);
        range.setEnd(end.node, end.offset);
    } catch {
        return null;
    }

    return range;
}

function textPoint(range: Range): { node: Text; offset: number } | null {
    const container = range.startContainer;
    if (container.nodeType === Node.TEXT_NODE) {
        return { node: container as Text, offset: range.startOffset };
    }

    if (container.nodeType !== Node.ELEMENT_NODE) {
        return null;
    }

    const child = container.childNodes[range.startOffset] ?? container;
    const texts = textNodesIn(child);
    const first = texts[0];
    if (!first) {
        return null;
    }

    return { node: first, offset: 0 };
}

/** A CFI covering the sentence at the position the book just opened to. */
export async function readingPositionMarkCfi(
    view: FoliateView,
    step: ReaderStart,
): Promise<{ sectionIndex: number; cfi: string } | null> {
    try {
        if (step.type === 'xpointer') {
            const parsed = parseKoReaderOpenPosition(step.xpointer);
            if (!parsed) {
                return null;
            }

            const doc = await sectionDocumentAt(view, parsed.spineIndex);
            if (!doc) {
                return null;
            }

            const node = resolveTextNodeForPath(doc, parsed.nodePath);
            if (!node) {
                return null;
            }

            const range = positionMarkRange(doc, node, parsed.offset);
            if (!range) {
                return null;
            }

            return {
                sectionIndex: parsed.spineIndex,
                cfi: view.getCFI(parsed.spineIndex, range),
            };
        }

        if (step.type !== 'fraction' && step.type !== 'saved') {
            return null;
        }

        const source = view.lastLocation?.range;
        const locationCfi = view.lastLocation?.cfi;
        if (!source || !locationCfi) {
            return null;
        }

        const sectionIndex = view.resolveNavigation(locationCfi)?.index;
        const point = textPoint(source);
        const doc = source.startContainer.ownerDocument;
        if (typeof sectionIndex !== 'number' || !point || !doc) {
            return null;
        }

        const range = positionMarkRange(doc, point.node, point.offset);
        if (!range) {
            return null;
        }

        return { sectionIndex, cfi: view.getCFI(sectionIndex, range) };
    } catch {
        return null;
    }
}
