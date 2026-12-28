import { rules } from "../constants/constants";

interface RulesButtonProps {
    handleStepChange: (direction: "left" | "right") => void;
    direction: "left" | "right";
    step: number;
}

export const RulesButton = (props: RulesButtonProps) => {
    const isAtEdge =
        (props.step === 1 && props.direction === "left") ||
        (props.step === rules.length && props.direction === "right");

    // On the first/last step there is nowhere to go: the button fades out
    // and then leaves the page (hidden, not clickable, not focusable). Each
    // button sits in its own half of the grid, so the other one keeps its
    // place next to the center divider.
    return(
        <button
            type="button"
            className={`
                btn fade-toggle ${props.direction === "right" ? "btn-ink" : "btn-paper"}
                w-36 md:w-44 py-3 text-base md:text-lg
            `}
            data-hidden={isAtEdge || undefined}
            inert={isAtEdge}
            onClick={() => props.handleStepChange(props.direction)}
        >
            {props.direction === "left" ? <><span aria-hidden>←</span> Previous</> : <>Next <span aria-hidden>→</span></>}
        </button>
    )
}
