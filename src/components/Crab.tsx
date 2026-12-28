import { useContext } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { CrabObject } from "../types/types"
import { TurnContext } from "../contexts/TurnContext";
import { isPlayingState } from "../constants/constants";

interface CrabProps{
    crab: CrabObject
    /** Selected by the player, or chosen by the CPU and about to move. */
    isSelected: boolean
    isWinningCrab?: boolean
    isGameOver?: boolean
    /** Not on the board yet: the setup animation has not reached it. */
    isHidden: boolean
    handleCrabActiveFunction: (crab: CrabObject) => void
    handlePointerDownFunction: (crab: CrabObject, event: ReactPointerEvent<HTMLDivElement>) => void
    handlePointerMoveFunction: (event: ReactPointerEvent<HTMLDivElement>) => void
    handlePointerUpFunction: (event: ReactPointerEvent<HTMLDivElement>) => void
    handlePointerCancelFunction: (event: ReactPointerEvent<HTMLDivElement>) => void
}

/**
 * A flat game piece. The visual states (turn, selected, winning, dimmed)
 * live in global.css and are driven by data attributes; each nested layer
 * animates its own property so position, idle float and selection never
 * overwrite each other.
 */
export const Crab = (props: CrabProps) => {
    const {currentPlayer, gameState, isBoardReady} = useContext(TurnContext);

    const isTurn = isPlayingState(gameState) && isBoardReady && !props.isGameOver && props.crab.player === currentPlayer;
    const isActive = props.isSelected && !props.isWinningCrab;

    return(
        <div
            className="crab"
            data-player={props.crab.player}
            data-turn={isTurn || undefined}
            data-active={isActive || undefined}
            data-winning={props.isWinningCrab || undefined}
            data-dim={(props.isGameOver && !props.isWinningCrab) || undefined}
            data-hidden={props.isHidden || undefined}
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
            <div className="crab-float">
                <div className="crab-ring" />
                <div className="crab-token" />
            </div>
        </div>
    );
}
