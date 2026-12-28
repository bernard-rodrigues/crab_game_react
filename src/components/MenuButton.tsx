import { useContext } from "react";
import { TurnContext } from "../contexts/TurnContext";
import type { GameState } from "../constants/constants";
import { playSound } from "../audio/sounds";

interface MenuButtonProps {
    gameState: GameState
    title: string
    isModal: boolean
}

export const MenuButton = (props: MenuButtonProps) => {
    const { handleGameStateChange } = useContext(TurnContext);

    return (
        <button
            type="button"
            className={`
                btn btn-paper
                ${props.isModal
                    ? "px-6 text-base"
                    : "w-full px-8 py-3.5 text-lg md:text-xl"}
            `}
            onClick={() => {
                playSound("click");
                handleGameStateChange(props.gameState);
            }}
        >
            {props.title}
        </button>
    );
}
