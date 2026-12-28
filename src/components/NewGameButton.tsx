import { useContext } from "react";
import { TurnContext } from "../contexts/TurnContext";
import { ControlButton, RestartIcon } from "./ControlButton";

/** Restarts the current mode; like "Play again", it re-draws the first player. */
export const NewGameButton = () => {
    const { startNewGame } = useContext(TurnContext);

    return <ControlButton side="left" label="New game" icon={<RestartIcon />} onClick={startNewGame} />;
}
