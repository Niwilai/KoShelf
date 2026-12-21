import { describe, expect, it, vi } from 'vitest';
import { weekComparison } from './your-week';

vi.mock('../../../shared/i18n', () => ({
    translation: {
        get: (key: string) => key,
        getLanguage: () => 'en-US',
    },
}));

describe('weekComparison', () => {
    it('compares this week with the week before', () => {
        expect(weekComparison(7200, 3600)).toEqual({
            key: 'more',
            difference: 3600,
        });
        expect(weekComparison(3600, 7200)).toEqual({
            key: 'less',
            difference: 3600,
        });
    });

    it('reads a difference under a minute as the same', () => {
        expect(weekComparison(3659, 3600)).toEqual({
            key: 'same',
            difference: 59,
        });
    });

    it('compares nothing with a week that had no reading', () => {
        expect(weekComparison(3600, 0)).toBeNull();
    });
});
