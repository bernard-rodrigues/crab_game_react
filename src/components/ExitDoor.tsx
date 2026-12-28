import { useContext } from "react";
import { TurnContext } from "../contexts/TurnContext";
import { BackIcon, ControlButton, ExitIcon } from "./ControlButton";

interface ExitDoorProps {
    /** In a match it reads "Exit"; on menu pages it is a "Menu" back link. */
    variant?: "game" | "page";
}

export const ExitDoor = ({ variant = "page" }: ExitDoorProps) => {
    const { handleGameStateChange } = useContext(TurnContext);

    return variant === "game"
        ? <ControlButton side="right" label="Exit" icon={<ExitIcon />} onClick={() => handleGameStateChange(0)} />
        : <ControlButton side="left" label="Menu" icon={<BackIcon />} onClick={() => handleGameStateChange(0)} />;
}
