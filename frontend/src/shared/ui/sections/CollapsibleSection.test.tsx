import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { CollapsibleSection } from './CollapsibleSection';

vi.mock('../../i18n', () => ({
    translation: { get: (key: string) => key, getLanguage: () => 'en' },
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const container = document.createElement('div');
const root = createRoot(container);
afterEach(async () => {
    await act(async () => root.render(null));
});

it('toggles from anywhere on the header row except its controls', async () => {
    const onToggle = vi.fn();
    await act(async () =>
        root.render(
            <CollapsibleSection
                sectionKey="reading"
                title="Reading"
                visible
                onToggle={onToggle}
                controls={<button type="button">Filter</button>}
            >
                <p>Books</p>
            </CollapsibleSection>,
        ),
    );

    const header = container.querySelector('[data-section-toggle-button]');
    expect(header?.className).toContain('inset-0');
    expect(header?.parentElement?.className).not.toContain('bg-card');
    expect(header?.parentElement?.querySelector('.h-px')).toBeTruthy();
    expect(header?.nextElementSibling?.className).toContain(
        'pointer-events-none',
    );
    expect(header?.getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('h2')?.textContent).toBe('Reading');
    await act(async () => {
        header?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onToggle).toHaveBeenCalledTimes(1);

    await act(async () => {
        Array.from(container.querySelectorAll('button'))
            .find((button) => button.textContent === 'Filter')
            ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onToggle).toHaveBeenCalledTimes(1);
});
