import { useContext, useState } from "react";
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

export const Crab = (props: CrabProps) => {
    const {currentPlayer, gameState} = useContext(TurnContext);
    
    const [isHovered, setIsHovered] = useState(false);
    
    const crabStyle = {
        left: `${(props.crab.x/6)*100}%`,
        top: `${(props.crab.y/6)*100}%`,
        transform: `scale(${props.isWinningCrab ? 0.92 : props.crab.active ? 1 : 0.8})`,
        animation: props.isWinningCrab
            ? "winningPulse 0.7s ease-in-out infinite"
            : props.isGameOver
                ? "none"
                : props.crab.player === currentPlayer ? "bounce 0.75s infinite" : "none",
        outline: props.crab.active && !props.isWinningCrab ? `2px solid ${
                props.crab.player === 1 ?
                "hsla(211, 100%, 50%, 50%)" :
                "hsla(354, 70%, 53%, 50%)"
            }` : `0px solid transparent`,
        outlineOffset: props.crab.active && !props.isWinningCrab ? "16px" : "0px",
        filter: props.isWinningCrab
            ? "brightness(125%) saturate(140%)"
            : props.isGameOver
                ? "grayscale(35%) opacity(55%)"
                : props.crab.active ? "brightness(125%)" : "none",
        zIndex: props.isWinningCrab ? 2 : 1,
    }

    const hoverStyle = {
        filter: "brightness(125%)",
        cursor: "pointer",
    }
    
    return(
        <div
            className={`
                absolute w-1/6 h-1/6 rounded-full touch-none select-none shadow-md shadow-zinc-600 transition-all duration-300 ease-out
                bg-linear-to-r ${props.crab.player === 1 ? "from-crab-blue-left to-crab-blue-right" : "from-crab-red-left to-crab-red-right"}
            `}
            style={isHovered && !props.isGameOver && currentPlayer === props.crab.player ? { ...crabStyle, ...hoverStyle } : crabStyle}
            onClick={() => props.handleCrabActiveFunction(props.crab)}
            onPointerDown={(event) => props.handlePointerDownFunction(props.crab, event)}
            onPointerMove={props.handlePointerMoveFunction}
            onPointerUp={props.handlePointerUpFunction}
            onPointerCancel={props.handlePointerCancelFunction}
            onMouseEnter={() => setIsHovered(gameState === 1 || gameState === 2 ? true : false)}
            onMouseLeave={() => setIsHovered(false)}
        />
    );
}