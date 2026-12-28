import { useContext } from "react";
import { TurnContext } from "../contexts/TurnContext";

interface MenuButtonProps {
    gameState: number
    title: string
    isModal: boolean
    variant?: "paper" | "ink"
}

export const MenuButton = ({ variant = "paper", ...props }: MenuButtonProps) => {
    const { handleGameStateChange } = useContext(TurnContext);

    return (
        <button
            type="button"
            className={`
                btn ${variant === "ink" ? "btn-ink" : "btn-paper"}
                ${props.isModal
                    ? "px-6 text-base"
                    : "w-full px-8 py-3.5 text-lg md:text-xl"}
            `}
            onClick={() => handleGameStateChange(props.gameState)}
        >
            {props.title}
        </button>
    );
}
