import { buttonVariants as shadcnButtonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'outline' | 'neutral' | 'gradient' | 'ghost';
export type ButtonColor =
    'primary' | 'secondary' | 'danger' | 'purple' | 'blue' | 'green';
type ButtonSize = 'sm' | 'compact' | 'xs';

const DEFAULT_COLORS: Record<ButtonVariant, ButtonColor> = {
    outline: 'primary',
    neutral: 'secondary',
    gradient: 'primary',
    ghost: 'secondary',
};

const OUTLINE_ACCENT: Partial<Record<ButtonColor, string>> = {
    primary:
        'border-primary/40 text-primary hover:bg-accent hover:text-accent-foreground',
    danger: 'border-destructive/40 text-destructive hover:bg-destructive/10',
    purple: 'border-purple-300/70 text-purple-700 hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-950/40',
    blue: 'border-blue-300/70 text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40',
    green: 'border-green-300/70 text-green-700 hover:bg-green-50 dark:text-green-300 dark:hover:bg-green-950/40',
};

function mapVariant(
    variant: ButtonVariant,
    color: ButtonColor,
): 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' {
    if (color === 'danger') {
        return 'destructive';
    }
    switch (variant) {
        case 'gradient':
            return 'default';
        case 'neutral':
            return 'secondary';
        case 'ghost':
            return 'ghost';
        case 'outline':
            return 'outline';
    }
}

function mapSize(size: ButtonSize): 'default' | 'xs' | 'icon' {
    switch (size) {
        case 'xs':
            return 'xs';
        case 'compact':
            return 'icon';
        case 'sm':
            return 'default';
    }
}

export type ButtonVariantsOptions = {
    variant?: ButtonVariant | null;
    color?: ButtonColor;
    size?: ButtonSize;
    active?: boolean;
    fullWidth?: boolean;
    className?: string;
};

export function buttonVariants({
    variant = 'outline',
    color,
    size = 'sm',
    active = false,
    fullWidth = false,
    className,
}: ButtonVariantsOptions = {}): string {
    const resolvedVariant = variant ?? 'outline';
    const resolvedColor = color ?? DEFAULT_COLORS[resolvedVariant];
    const accent =
        resolvedVariant === 'outline' || resolvedVariant === 'ghost'
            ? OUTLINE_ACCENT[resolvedColor]
            : undefined;

    return shadcnButtonVariants({
        variant: mapVariant(resolvedVariant, resolvedColor),
        size: mapSize(size),
        className: cn(
            accent,
            active && 'bg-accent text-accent-foreground',
            fullWidth && 'w-full',
            className,
        ),
    });
}
