type CollectionGroupHeadingProps = {
    title: string;
    description: string;
};

export function CollectionGroupHeading({
    title,
    description,
}: CollectionGroupHeadingProps) {
    return (
        <header className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                {title}
            </h2>
            <div
                aria-hidden="true"
                className="mt-3 h-1 w-10 rounded-full bg-primary"
            />
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                {description}
            </p>
        </header>
    );
}
