import { useContext } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { CrabObject } from "../types/types"
import { TurnContext } from "../contexts/TurnContext";

interface CrabProps{
    crab: CrabObject
    isWinningCrab?: boolean
    isGameOver?: boolean
    handleCrabActiveFunction: (crab: CrabObject) => void
    handlePointerDownFunction: (crab: CrabObject, event: ReactPointerEvent<HTMLDivElement>) => void
    handlePointerMoveFunction: (event: ReactPointerEvent<HTMLDivElement>) => void
    handlePointerUpFunction: (event: ReactPointerEvent<HTMLDivElement>) => void
    handlePointerCancelFunction: (event: ReactPointerEvent<HTMLDivElement>) => void
}

/**
 * A game token. The visual states (turn, lifted, winning, dimmed) live in
 * global.css and are driven by data attributes; each nested layer animates
 * its own property so position, idle float and lift never overwrite each
 * other.
 */
export const Crab = (props: CrabProps) => {
    const {currentPlayer, gameState} = useContext(TurnContext);

    const isPlaying = gameState === 1 || gameState === 2;
    const isTurn = isPlaying && !props.isGameOver && props.crab.player === currentPlayer;
    const isActive = props.crab.active && !props.isWinningCrab;

    return(
        <div
            className="crab"
            data-player={props.crab.player}
            data-turn={isTurn || undefined}
            data-active={isActive || undefined}
            data-winning={props.isWinningCrab || undefined}
            data-dim={(props.isGameOver && !props.isWinningCrab) || undefined}
            style={{
                left: `${(props.crab.x / 6) * 100}%`,
                top: `${(props.crab.y / 6) * 100}%`,
            }}
            onClick={() => props.handleCrabActiveFunction(props.crab)}
            onPointerDown={(event) => props.handlePointerDownFunction(props.crab, event)}
            onPointerMove={props.handlePointerMoveFunction}
            onPointerUp={props.handlePointerUpFunction}
            onPointerCancel={props.handlePointerCancelFunction}
        >
            <div className="crab-shadow-float">
                <div className="crab-shadow" />
            </div>
            <div className="crab-float">
                <div className="crab-ring" />
                <div className="crab-token" />
            </div>
        </div>
    );
}
