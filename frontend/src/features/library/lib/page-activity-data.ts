import type { PageActivityAnnotation } from '../../../shared/contracts';

export interface AggregatedPage {
    page: number;
    totalDuration: number;
    readCount: number;
}

/**
 * Build annotation lookup: page number → list of annotations on that page.
 */
export function buildAnnotationMap(
    annotations: PageActivityAnnotation[],
): Map<number, PageActivityAnnotation[]> {
    const map = new Map<number, PageActivityAnnotation[]>();
    for (const a of annotations) {
        const list = map.get(a.page);
        if (list) {
            list.push(a);
        } else {
            map.set(a.page, [a]);
        }
    }
    return map;
}
