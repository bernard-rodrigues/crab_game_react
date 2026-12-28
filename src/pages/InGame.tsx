import { useContext } from "react";
import { Board } from "../components/Board"
import { TurnTextbox } from "../components/TurnTextbox"
import { TurnContext } from "../contexts/TurnContext";
import { ExitButton } from "../components/ExitButton";
import { NewGameButton } from "../components/NewGameButton";
import { isPlayingState } from "../constants/constants";

export const InGame = () => {
    const {currentPlayer, gameState} = useContext(TurnContext);

    return(
        <>
            <NewGameButton />
            <ExitButton variant="game" />
            {isPlayingState(gameState) && <>
                <TurnTextbox currentPlayer={currentPlayer} textBoxOwner={1}/>
                <TurnTextbox currentPlayer={currentPlayer} textBoxOwner={2}/>
            </>}
            <Board />
        </>
    );
}
