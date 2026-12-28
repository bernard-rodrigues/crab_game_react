import { useContext } from "react";
import { TurnContext } from "../contexts/TurnContext";
import { GAME_STATE } from "../constants/constants";
import { BackIcon, ControlButton, ExitIcon } from "./ControlButton";

interface ExitButtonProps {
    /**
     * In a match it reads "Exit" and sits in the top-right group next to the
     * sound toggle (see App); on menu pages it is a "Menu" back link.
     */
    variant?: "game" | "page";
}

export const ExitButton = ({ variant = "page" }: ExitButtonProps) => {
    const { handleGameStateChange } = useContext(TurnContext);
    const goToMenu = () => handleGameStateChange(GAME_STATE.MENU);

    return variant === "game"
        ? <ControlButton side="right" label="Exit" icon={<ExitIcon />} onClick={goToMenu} inline />
        : <ControlButton side="left" label="Menu" icon={<BackIcon />} onClick={goToMenu} />;
}
