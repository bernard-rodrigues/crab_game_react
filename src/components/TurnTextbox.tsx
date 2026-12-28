import { useContext } from "react";
import { TurnContext } from "../contexts/TurnContext";
import { levels } from "../constants/constants";

interface TurnTextboxProps {
    currentPlayer: number;
    textBoxOwner: number;
}

// Where each heading sits, in CSS only (no resize listener). Below lg it is
// centered at the top; from lg up it sits beside the board on its owner's
// side. Off-turn, it slides off-screen toward its owner's side.
const POSITION = {
    1: {
        shared: "-translate-x-1/2 lg:translate-x-0",
        visible: "left-1/2 lg:left-[5vw]",
        hidden: "left-[-100%]",
    },
    2: {
        shared: "translate-x-1/2 lg:translate-x-0",
        visible: "right-1/2 lg:right-[5vw]",
        hidden: "right-[-100%]",
    },
} as const;

// Heading indicating whose turn it is ("Blue's turn" or "Red's turn").
export const TurnTextbox = (props: TurnTextboxProps) => {
    const {aiLevel, isAIMode, isIdleMode} = useContext(TurnContext);
    const isVisible = props.currentPlayer === props.textBoxOwner;
    const position = POSITION[props.textBoxOwner === 1 ? 1 : 2];

    return (
        <h2
            aria-hidden={!isVisible}
            className={`
                font-display text-ink text-center animate-appear
                fixed top-[15dvh] md:top-[11dvh] whitespace-nowrap
                text-4xl md:text-6xl lg:text-[clamp(2.5rem,3.4vw,4.5rem)]
                flex flex-col items-center lg:items-start gap-1
                transition-[left,right] duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]
                lg:top-1/2 lg:-translate-y-1/2
                ${position.shared} ${isVisible ? position.visible : position.hidden}
            `}
        >
            <span>{props.textBoxOwner === 1 ? "Blue" : "Red"}'s turn</span>
            {isAIMode && (isIdleMode || props.textBoxOwner === 2) &&
                <span className="font-body text-sm md:text-base font-semibold uppercase tracking-[0.16em] text-ink/60">
                    CPU · {levels[aiLevel - 1]}
                    {isVisible && <>
                        {" · thinking"}
                        <span aria-hidden className="inline-flex">
                            {[0, 1, 2].map(dot => (
                                <span
                                    key={dot}
                                    className="animate-[thinkingDot_1.2s_ease-in-out_infinite]"
                                    style={{ animationDelay: `${dot * 0.18}s` }}
                                >.</span>
                            ))}
                        </span>
                    </>}
                </span>
            }
        </h2>
    )
}
