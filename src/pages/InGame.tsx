import { useContext } from "react";
import { Board } from "../components/Board"
import { TurnTextbox } from "../components/TurnTextbox"
import { TurnContext } from "../contexts/TurnContext";
import { NewGameButton } from "../components/NewGameButton";
import { isPlayingState } from "../constants/constants";

export const InGame = () => {
    const {currentPlayer, gameState, isBoardReady, reset} = useContext(TurnContext);

    return(
        <>
            <NewGameButton />
            {isPlayingState(gameState) && isBoardReady && <>
                <TurnTextbox currentPlayer={currentPlayer} textBoxOwner={1}/>
                <TurnTextbox currentPlayer={currentPlayer} textBoxOwner={2}/>
            </>}
            {/* A new key per game: the board starts over from scratch, and
                anything still pending from the previous game is cancelled. */}
            <Board key={reset} />
        </>
    );
}
