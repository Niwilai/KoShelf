import { LuChevronDown } from 'react-icons/lu';

const selectClassName =
    'h-10 w-full appearance-none rounded-lg border border-input bg-background pl-3 pr-10 text-sm font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';

type SettingsSelectProps = {
    children: React.ReactNode;
    className?: string;
} & Omit<
    React.SelectHTMLAttributes<HTMLSelectElement>,
    'children' | 'className'
>;

export function SettingsSelect({
    children,
    className,
    ...props
}: SettingsSelectProps) {
    const resolvedClassName = className
        ? `${selectClassName} ${className}`
        : selectClassName;

    return (
        <div className="relative">
            <select {...props} className={resolvedClassName}>
                {children}
            </select>
            <LuChevronDown
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                aria-hidden="true"
            />
        </div>
    );
}
