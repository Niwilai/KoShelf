import { LuArrowDownAZ, LuClock, LuStar } from 'react-icons/lu';

import { translation } from '../../../shared/i18n';
import { Button } from '../../../shared/ui/button/Button';
import type { LibrarySortOrder } from '../model/library-model';

type LibrarySortToggleProps = {
    value: LibrarySortOrder;
    onToggle: () => void;
};

const SORT_ICONS = {
    'last-opened': LuClock,
    alphabetical: LuArrowDownAZ,
    goodreads: LuStar,
};

const SORT_LABEL_KEYS: Record<LibrarySortOrder, string> = {
    'last-opened': 'library-sort.last-opened',
    alphabetical: 'library-sort.alphabetical',
    goodreads: 'library-sort.goodreads',
};

export function LibrarySortToggle({ value, onToggle }: LibrarySortToggleProps) {
    const Icon = SORT_ICONS[value];

    return (
        <Button
            variant="neutral"
            icon={Icon}
            label={translation.get(SORT_LABEL_KEYS[value])}
            aria-label={translation.get(SORT_LABEL_KEYS[value])}
            className="h-10!"
            onClick={onToggle}
        />
    );
}
