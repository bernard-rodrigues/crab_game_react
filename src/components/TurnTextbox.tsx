import { useContext } from "react";
import { TurnContext } from "../contexts/TurnContext";
import { levels } from "../constants/constants";

interface TurnTextboxProps {
    currentPlayer: number;
    textBoxOwner: number;
    screenWidth: number;
}

// Heading indicating whose turn it is ("Blue's turn" or "Red's turn").
// The position and visibility of the text change based on screen size,
// current player and textbox ownership.
export const TurnTextbox = (props: TurnTextboxProps) => {
    const {aiLevel, isAIMode, isIdleMode} = useContext(TurnContext);
    const isVisible = props.currentPlayer === props.textBoxOwner;

    return (
        <h2
            aria-hidden={!isVisible}
            className="
                font-display text-ink text-center animate-appear
                fixed top-[15dvh] md:top-[11dvh] whitespace-nowrap
                text-4xl md:text-6xl lg:text-[clamp(2.5rem,3.4vw,4.5rem)]
                flex flex-col items-center lg:items-start gap-1
                transition-[left,right] duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]
                lg:translate-x-0 lg:top-1/2 lg:-translate-y-1/2
            "
            style={
                props.screenWidth < 1024 ? (
                    props.textBoxOwner === 1
                        // Center when it's this player's turn, otherwise off-screen.
                        ? { left: isVisible ? "50%" : "-100%", transform: "translateX(-50%)" }
                        : { right: isVisible ? "50%" : "-100%", transform: "translateX(50%)" }
                ) : (
                    props.textBoxOwner === 1
                        ? { left: isVisible ? "5vw" : "-100%" }
                        : { right: isVisible ? "5vw" : "-100%" }
                )
            }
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
