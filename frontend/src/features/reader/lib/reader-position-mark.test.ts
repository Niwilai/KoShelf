import { describe, expect, it } from 'vitest';

import {
    readingPositionMarkCfi,
    positionMarkRange,
} from './reader-position-mark';

function paragraph(text: string): { doc: Document; node: Text } {
    const doc = new DOMParser().parseFromString(
        `<html><body><p>${text}</p></body></html>`,
        'text/html',
    );
    const node = doc.querySelector('p')?.firstChild;
    if (!(node instanceof Text)) {
        throw new Error('expected a text node');
    }

    return { doc, node };
}

function marked(text: string, offset: number): string {
    const { doc, node } = paragraph(text);
    return positionMarkRange(doc, node, offset)?.toString() ?? '';
}

describe('positionMarkRange', () => {
    const sentence =
        'The quick brown fox jumps over the dog. Next sentence here.';

    it('marks the sentence from its start', () => {
        expect(marked(sentence, 0)).toBe(
            'The quick brown fox jumps over the dog.',
        );
    });

    it('marks from the saved spot through the end of the sentence', () => {
        const offset = sentence.indexOf('fox');
        expect(marked(sentence, offset)).toBe('fox jumps over the dog.');
    });

    it('includes the words before a spot at the end of a sentence', () => {
        const text =
            'abcdefghijklmnopqrstuvwxyz ends here. The next sentence follows.';
        const offset = text.indexOf('ends');
        expect(marked(text, offset)).toBe(
            'abcdefghijklmnopqrstuvwxyz ends here.',
        );
    });

    it('stays inside the paragraph that holds the spot', () => {
        const doc = new DOMParser().parseFromString(
            '<html><body><p>First paragraph stays put.</p><p>Second one is here. And more.</p></body></html>',
            'text/html',
        );
        const node = doc.querySelectorAll('p')[1]?.firstChild;
        if (!(node instanceof Text)) {
            throw new Error('expected a text node');
        }

        expect(positionMarkRange(doc, node, 0)?.toString()).toBe(
            'Second one is here.',
        );
    });
});

describe('readingPositionMarkCfi', () => {
    it('marks the paragraph a sidecar xpointer points at', async () => {
        const doc = new DOMParser().parseFromString(
            '<html><body><section><p>first</p><p>second paragraph is here. Later.</p></section></body></html>',
            'text/html',
        );
        const view = {
            book: {
                sections: [{ createDocument: () => doc }],
            },
            getCFI: (_index: number, range: Range) => range.toString(),
            resolveNavigation: () => undefined,
        };

        await expect(
            readingPositionMarkCfi(view as never, {
                type: 'xpointer',
                xpointer: '/body/DocFragment[1]/body/section/p[2]',
            }),
        ).resolves.toEqual({
            sectionIndex: 0,
            cfi: 'second paragraph is here.',
        });
    });

    it('leaves a highlight or bookmark link unmarked', async () => {
        await expect(
            readingPositionMarkCfi({} as never, { type: 'annotation' }),
        ).resolves.toBeNull();
    });
});
