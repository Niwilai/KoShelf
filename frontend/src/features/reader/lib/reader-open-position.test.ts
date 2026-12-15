import { describe, expect, it } from 'vitest';

import { resolveCfiFromOpenPosition } from './reader-cfi-resolution';
import { readerOpenPlan } from './reader-open-position';

const XPOINTER = '/body/DocFragment[8]/body/section/p[4]/text().12';
const CHAPTER = '/body/DocFragment[3]/body';

describe('readerOpenPlan', () => {
    it('opens a highlight or bookmark link before the saved position', () => {
        expect(
            readerOpenPlan({
                hasAnnotationTarget: true,
                lastXpointer: XPOINTER,
                savedCfi: 'epubcfi(/6/4!/4)',
                progress: 0.4,
            }),
        ).toEqual([{ type: 'annotation' }]);
    });

    it('prefers a resolvable xpointer over progress and this tab', () => {
        expect(
            readerOpenPlan({
                hasAnnotationTarget: false,
                lastXpointer: `  ${XPOINTER}  `,
                savedCfi: 'epubcfi(/6/4!/4)',
                progress: 0.4,
            }),
        ).toEqual([
            { type: 'xpointer', xpointer: XPOINTER },
            { type: 'fraction', fraction: 0.4 },
            { type: 'saved', cfi: 'epubcfi(/6/4!/4)' },
            { type: 'start' },
        ]);
    });

    it('tries a paragraph or chapter xpointer before progress', () => {
        expect(
            readerOpenPlan({
                hasAnnotationTarget: false,
                lastXpointer: CHAPTER,
                savedCfi: 'epubcfi(/6/2!/4)',
                progress: 0.62,
            }),
        ).toEqual([
            { type: 'xpointer', xpointer: CHAPTER },
            { type: 'fraction', fraction: 0.62 },
            { type: 'saved', cfi: 'epubcfi(/6/2!/4)' },
            { type: 'start' },
        ]);

        expect(
            readerOpenPlan({
                hasAnnotationTarget: false,
                lastXpointer:
                    '/body/DocFragment[9]/body/section/section[5]/p[4]',
                progress: 0.2,
            }).map((step) => step.type),
        ).toEqual(['xpointer', 'fraction', 'start']);
    });

    it('clamps a finished book and ignores a barely started one', () => {
        expect(
            readerOpenPlan({
                hasAnnotationTarget: false,
                progress: 1,
            }),
        ).toEqual([{ type: 'fraction', fraction: 0.999 }, { type: 'start' }]);

        expect(
            readerOpenPlan({
                hasAnnotationTarget: false,
                progress: 0.005,
                savedCfi: 'epubcfi(/6/2!/4)',
            }),
        ).toEqual([
            { type: 'saved', cfi: 'epubcfi(/6/2!/4)' },
            { type: 'start' },
        ]);
    });

    it('opens a paragraph xpointer that has no character offset', async () => {
        const doc = new DOMParser().parseFromString(
            '<html><body><section><p>first</p><p>second paragraph</p></section></body></html>',
            'text/html',
        );
        const view = {
            book: {
                sections: [{ createDocument: () => doc }],
            },
            getCFI: (_index: number, range: Range) =>
                `${range.startContainer.textContent}@${range.startOffset}`,
            resolveNavigation: () => undefined,
        };

        await expect(
            resolveCfiFromOpenPosition(
                view,
                '/body/DocFragment[1]/body/section/p[2]',
            ),
        ).resolves.toBe('second paragraph@0');
    });

    it('opens at the start when the sidecar and this tab have no position', () => {
        expect(
            readerOpenPlan({
                hasAnnotationTarget: false,
                lastXpointer: '   ',
                savedCfi: '  ',
                progress: 0,
            }),
        ).toEqual([{ type: 'start' }]);
    });
});
