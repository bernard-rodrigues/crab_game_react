import { useContext } from "react";
import { TurnContext } from "../contexts/TurnContext";
import { ControlButton, RestartIcon } from "./ControlButton";

export const Repeat = () => {
    const { handleReset, gameState, handleGameStateChange, isAIMode, randomizePlayer } = useContext(TurnContext);

    const startNewGame = () => {
        if (gameState === 4) {
            handleGameStateChange(isAIMode ? 2 : 1);
        } else {
            // Same rule as "Play again": a fresh game draws the first player.
            randomizePlayer();
            handleReset();
        }
    };

    return <ControlButton side="left" label="New game" icon={<RestartIcon />} onClick={startNewGame} />;
}
