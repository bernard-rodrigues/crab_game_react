interface RuleSectionProps {
    title: string;
    content: React.ReactNode;
    step: number;
    sectionIndex: number;
    total: number;
    dragOffset: number;
    isDragging: boolean;
}

export const RuleSection = (props: RuleSectionProps) => {
    const offsetFromCurrent = props.sectionIndex - (props.step - 1);
    const isCurrent = offsetFromCurrent === 0;

    return(
        <article
            aria-hidden={!isCurrent}
            aria-roledescription="slide"
            aria-label={`${props.sectionIndex + 1} of ${props.total}`}
            className={`
                surface fixed top-[46%] -translate-y-1/2 -translate-x-1/2
                w-[min(88vw,36rem)] rounded-[28px] px-7 py-8 md:px-12 md:py-11
                flex flex-col items-center text-center
                animate-appear
                ${props.isDragging ? "" : "transition-[left] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"}
            `}
            style={{
                left: `calc(50% + ${offsetFromCurrent * 100}vw + ${props.dragOffset}px)`,
            }}
        >
            <span className="text-xs md:text-sm font-semibold uppercase tracking-[0.16em] text-ink-soft">
                Step {props.sectionIndex + 1} of {props.total}
            </span>
            <h2 className="font-display mt-2 mb-5 text-3xl md:text-4xl font-semibold text-ink">
                {props.title}
            </h2>
            <div className="flex flex-col gap-3 text-base md:text-lg leading-relaxed text-ink-soft max-w-prose">
                {props.content}
            </div>
        </article>
    )
}
