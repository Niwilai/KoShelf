import { describe, expect, it } from 'vitest';

import {
    captureNewHighlight,
    passageFromRange,
    xpointerFromTextBoundary,
} from './reader-xpointer';
import {
    parseKoReaderPosition,
    resolveTextNodeForPath,
} from './reader-position-parser';

function bookDocument(): Document {
    const doc = document.implementation.createHTMLDocument('book');
    doc.body.innerHTML =
        '<p>Hello <em>brave</em> world</p><p>Second paragraph</p>';
    return doc;
}

describe('reader xpointer', () => {
    it('round-trips a text boundary through the KOReader path', () => {
        const doc = bookDocument();
        const paragraph = doc.body.querySelector('p');
        const text = paragraph?.firstChild as Text;
        const xpointer = xpointerFromTextBoundary(doc, 4, text, 1);

        expect(xpointer).toBe('/body/DocFragment[5]/body/p/text().1');

        const parsed = parseKoReaderPosition(xpointer!);
        expect(parsed?.spineIndex).toBe(4);
        expect(resolveTextNodeForPath(doc, parsed!.nodePath)).toBe(text);
    });

    it('builds a passage from a selection inside one paragraph', () => {
        const doc = bookDocument();
        const text = doc.body.querySelector('p')?.firstChild as Text;
        const range = doc.createRange();
        range.setStart(text, 0);
        range.setEnd(text, 5);

        expect(passageFromRange(doc, 0, range)).toEqual({
            text: 'Hello',
            pos0: '/body/DocFragment[1]/body/p/text().0',
            pos1: '/body/DocFragment[1]/body/p/text().5',
        });
    });

    it('keeps a later text node index when markup splits the paragraph', () => {
        const doc = bookDocument();
        const paragraph = doc.body.querySelector('p');
        const tail = paragraph?.lastChild as Text;
        const range = doc.createRange();
        range.setStart(tail, 1);
        range.setEnd(tail, 6);

        expect(passageFromRange(doc, 0, range)?.pos0).toBe(
            '/body/DocFragment[1]/body/p/text()[2].1',
        );
        expect(passageFromRange(doc, 0, range)?.text).toBe('world');
    });

    it('accepts a new highlight selection that maps back to the same quote', () => {
        const doc = bookDocument();
        const text = doc.body.querySelector('p')?.firstChild as Text;
        const range = doc.createRange();
        range.setStart(text, 0);
        range.setEnd(text, 5);

        expect(captureNewHighlight(doc, 0, range)).toEqual({
            ok: true,
            passage: {
                text: 'Hello',
                pos0: '/body/DocFragment[1]/body/p/text().0',
                pos1: '/body/DocFragment[1]/body/p/text().5',
            },
        });
    });
});
