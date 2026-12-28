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

    return(
        <button
            type="button"
            className={`
                btn ${props.direction === "right" ? "btn-ink" : "btn-paper"}
                w-36 md:w-44 py-3 text-base md:text-lg
                transition-opacity duration-300 animate-appear-from-down
                ${isAtEdge ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto"}
            `}
            aria-hidden={isAtEdge}
            tabIndex={isAtEdge ? -1 : 0}
            onClick={() => props.handleStepChange(props.direction)}
        >
            {props.direction === "left" ? <><span aria-hidden>←</span> Previous</> : <>Next <span aria-hidden>→</span></>}
        </button>
    )
}
