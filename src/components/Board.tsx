import { useContext, useEffect, useRef, useState } from "react"
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react"
import { Crab } from "./Crab"
import { crabsStart, levels, messages } from "../constants/constants";
import type { CrabObject } from "../types/types";
import { TurnContext } from "../contexts/TurnContext";
import { Square } from "./Square";
import {MessageModal} from "./MessageModal";
import { useAIPlayer } from "../ai/cpu";
import { getAvailableSquares, getDestinationInDirection } from "../game/moves";
import type { BoardPosition, MoveDirection } from "../game/moves";

interface SwipeGesture {
    pointerId: number;
    crab: CrabObject;
    wasActive: boolean;
    startX: number;
    startY: number;
    availableSquares: BoardPosition[];
    direction: MoveDirection | null;
    target: BoardPosition | null;
}

export const Board = () => {
    const aiPlayer = 2;
    
    const {
        currentPlayer,
        gameState, 
        isAIMode, 
        aiLevel,
        togglePlayer, 
        handleGameStateChange, 
        handleIsAIMode,
        reset,
    } = useContext(TurnContext);
    const [currentMessage, setCurrentMessage] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    
    const [availableSquares, setAvailableSquares] = useState<BoardPosition[]>([]);
    const [swipeTarget, setSwipeTarget] = useState<BoardPosition | null>(null);
    const [winningLine, setWinningLine] = useState<BoardPosition[]>([]);
    const [crabs, setCrabs] = useState<CrabObject[]>(crabsStart);

    const swipeRef = useRef<SwipeGesture | null>(null);
    const suppressClickUntilRef = useRef(0);
    const victoryTimeoutRef = useRef<number | null>(null);
    const isGameOver = winningLine.length > 0;
    const isHumanTurn = !(isAIMode && currentPlayer === aiPlayer) && !isGameOver;

    const { scheduleAIMove } = useAIPlayer();

    // O cleanup cancela o lance pendente sempre que o tabuleiro, o jogador
    // ou a partida mudam (reset, novo jogo, saída), então um lance pensado
    // para um estado antigo nunca é aplicado.
    useEffect(() => {
        if (!isAIMode || gameState !== 2 || currentPlayer !== aiPlayer || checkWinner()) return;

        return scheduleAIMove(crabs, aiPlayer, aiLevel, move => {
            setCrabs(prevCrabs => prevCrabs.map(crab =>
                crab.id === move.crabId
                    ? { ...crab, x: move.toX, y: move.toY, active: false }
                    : crab
            ));
            togglePlayer();
        });
    }, [gameState, isAIMode, crabs, currentPlayer, aiLevel]);
    
    useEffect(() => {
        const result = findWinningLine();
        if (!result || winningLine.length > 0) return;

        // Primeiro destaca a linha vencedora e congela o tabuleiro;
        // só depois abre o modal de vitória.
        setWinningLine(result.positions);
        setAvailableSquares([]);
        setSwipeTarget(null);
        swipeRef.current = null;
        handleGameStateChange(4);

        victoryTimeoutRef.current = window.setTimeout(() => {
            handleModalMessage(
                result.winner === 1
                    ? (isAIMode ? `${messages.victoryPlayer} (${levels[aiLevel - 1]})` : messages.victoryBlue)
                    : (isAIMode ? `${messages.victoryCPU} (${levels[aiLevel - 1]})` : messages.victoryRed)
            );
        }, 1400);
    }, [crabs]);

    // Reset game board for any new game
    useEffect(() => {
        if(gameState === 1 || gameState === 2){
            if (victoryTimeoutRef.current !== null) {
                window.clearTimeout(victoryTimeoutRef.current);
                victoryTimeoutRef.current = null;
            }
            setWinningLine([]);
            setAvailableSquares([]);
            setSwipeTarget(null);
            handleModalClose();
            handleIsAIMode(gameState === 2);
            setCrabs(crabsStart);
        }
    }, [gameState, reset]);

    const selectCrab = (crab: CrabObject) => {
        const squares = getAvailableSquares(crabs, crab);
        setAvailableSquares(squares);
        setCrabs(crabs.map(currentCrab =>
            currentCrab.id === crab.id
                ? { ...currentCrab, active: true }
                : currentCrab.player === currentPlayer
                    ? { ...currentCrab, active: false }
                    : currentCrab
        ));
        return squares;
    };

    const deselectCrabs = () => {
        setCrabs(crabs.map(crab => ({ ...crab, active: false })));
        setAvailableSquares([]);
        setSwipeTarget(null);
    };

    const handleCrabSelection = (crab: CrabObject) => {
        if (Date.now() < suppressClickUntilRef.current) return;

        if (gameState === 1 || gameState === 2) {
            if (!isHumanTurn) return;

            if (crab.player === currentPlayer) {
                if (crab.active) {
                    deselectCrabs();
                } else {
                    selectCrab(crab);
                }
            } else {
                handleModalMessage(messages.notYourTurn);
            }
        }
    };

    const moveCrabTo = (
        destination: BoardPosition,
        crabId?: string,
        allowedSquares: BoardPosition[] = availableSquares,
    ): boolean => {
        const crabToMove = crabId
            ? crabs.find(crab => crab.id === crabId)
            : crabs.find(crab => crab.active);

        if (!crabToMove || crabToMove.player !== currentPlayer || !isHumanTurn) {
            return false;
        }

        if (!allowedSquares.some(square => square.x === destination.x && square.y === destination.y)) {
            return false;
        }

        setCrabs(crabs.map(crab =>
            crab.id === crabToMove.id
                ? { ...crab, x: destination.x, y: destination.y, active: false }
                : { ...crab, active: false }
        ));
        setAvailableSquares([]);
        setSwipeTarget(null);
        togglePlayer();
        return true;
    };

    const moveCrab = (squareId: number) => {
        if (!isHumanTurn) return;

        const activeCrab = crabs.find(crab => crab.active === true);
        if (activeCrab) {
            const selectedSquare = { x: squareId % 6, y: Math.floor(squareId / 6) };
            if (!moveCrabTo(selectedSquare)) {
                handleModalMessage(messages.notAllowedMove);
            }
        }
    };

    const handleCrabPointerDown = (crab: CrabObject, event: ReactPointerEvent<HTMLDivElement>) => {
        if ((gameState !== 1 && gameState !== 2) || !isHumanTurn || crab.player !== currentPlayer) {
            return;
        }

        // O gesto é tratado pelos Pointer Events; o click sintético que
        // vem depois não pode selecionar/desmarcar de novo.
        suppressClickUntilRef.current = Date.now() + 500;
        const squares = crab.active ? getAvailableSquares(crabs, crab) : selectCrab(crab);

        swipeRef.current = {
            pointerId: event.pointerId,
            crab,
            wasActive: crab.active,
            startX: event.clientX,
            startY: event.clientY,
            availableSquares: squares,
            direction: null,
            target: null,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const handleCrabPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const gesture = swipeRef.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;

        const deltaX = event.clientX - gesture.startX;
        const deltaY = event.clientY - gesture.startY;
        const distance = Math.hypot(deltaX, deltaY);
        const SWIPE_THRESHOLD = 24;

        if (distance < SWIPE_THRESHOLD) {
            gesture.direction = null;
            gesture.target = null;
            setSwipeTarget(null);
            return;
        }

        // Exige uma direção claramente dominante para um gesto diagonal
        // não virar um movimento que o jogador não pretendia.
        if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < Math.min(Math.abs(deltaX), Math.abs(deltaY)) * 1.2) {
            gesture.direction = null;
            gesture.target = null;
            setSwipeTarget(null);
            return;
        }

        const direction: MoveDirection = Math.abs(deltaX) > Math.abs(deltaY)
            ? (deltaX > 0 ? "right" : "left")
            : (deltaY > 0 ? "down" : "up");
        const target = getDestinationInDirection(
            gesture.availableSquares,
            gesture.crab,
            direction,
        ) ?? null;

        gesture.direction = direction;
        gesture.target = target;
        setSwipeTarget(target);
    };

    const finishSwipeGesture = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
        const gesture = swipeRef.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;

        swipeRef.current = null;
        suppressClickUntilRef.current = Date.now() + 500;
        setSwipeTarget(null);

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }

        if (cancelled) return;

        if (gesture.target) {
            moveCrabTo(gesture.target, gesture.crab.id, gesture.availableSquares);
        } else if (!gesture.direction && gesture.wasActive) {
            // Toque simples num caranguejo já selecionado desmarca, como
            // acontecia com o click. Toque num não selecionado apenas
            // seleciona, feito no pointerdown.
            deselectCrabs();
        }
    };

    const findWinningLine = (): { winner: number; positions: BoardPosition[] } | null => {
        const windows: BoardPosition[][] = [];

        for (let y = 0; y < 6; y++) {
            for (let x = 0; x <= 2; x++) {
                windows.push(Array.from({ length: 4 }, (_, i) => ({ x: x + i, y })));
            }
        }
        for (let x = 0; x < 6; x++) {
            for (let y = 0; y <= 2; y++) {
                windows.push(Array.from({ length: 4 }, (_, i) => ({ x, y: y + i })));
            }
        }

        for (const player of [1, 2]) {
            const positions = new Map<string, BoardPosition>();

            for (const windowPositions of windows) {
                const isWinningWindow = windowPositions.every(position =>
                    crabs.some(crab =>
                        crab.x === position.x &&
                        crab.y === position.y &&
                        crab.player === player
                    )
                );

                if (isWinningWindow) {
                    // Coleta todas as casas vencedoras, inclusive quando
                    // cinco em linha formam duas janelas sobrepostas.
                    windowPositions.forEach(position =>
                        positions.set(`${position.x},${position.y}`, position)
                    );
                }
            }

            if (positions.size > 0) {
                return { winner: player, positions: [...positions.values()] };
            }
        }

        return null;
    };

    const checkWinner = (): number => findWinningLine()?.winner ?? 0;

    const checkAvailability = (squareId: number) => {
        return availableSquares.some(
            square =>
                square.x === (squareId % 6) &&
                square.y === Math.floor(squareId / 6)
        )
    };

    const handleModalOpen = () => setModalOpen(true);
    const handleModalClose = () => setModalOpen(false);

    const handleModalMessage = (message: string) => {
        setCurrentMessage(message);
        handleModalOpen();
    };
    
    return(
        <div
            className="
                board-frame aspect-square
                absolute left-1/2 top-[57%] md:top-[55%] lg:top-1/2 -translate-x-1/2
                w-[min(94vw,66dvh)] md:w-[min(80vw,68dvh)] lg:w-[min(80dvh,56vw)]
                touch-none select-none animate-appear-from-up-to-center
            "
            style={{
                "--hint-color": currentPlayer === 1 ? "var(--color-crab-blue)" : "var(--color-crab-red)",
            } as CSSProperties}
        >
        <div
            id="board"
            className="board-grid grid grid-cols-6 grid-rows-6 w-full h-full"
        >
            {[...Array(36)].map((_, squareId) => (
                <Square
                    key={squareId}
                    squareId={squareId}
                    moveCrabFunction={moveCrab}
                    isAvailable={checkAvailability(squareId)}
                    isSwipeTarget={
                        swipeTarget?.x === squareId % 6 &&
                        swipeTarget?.y === Math.floor(squareId / 6)
                    }
                    isWinningSquare={winningLine.some(position =>
                        position.x === squareId % 6 &&
                        position.y === Math.floor(squareId / 6)
                    )}
                />
            ))}
            
            {/* Crabs distribution on the board */}
            {crabs.map(crab => (
                <Crab 
                    key={crab.id}
                    crab={crab}
                    isWinningCrab={winningLine.some(position =>
                        position.x === crab.x && position.y === crab.y
                    )}
                    isGameOver={isGameOver}
                    handleCrabActiveFunction={handleCrabSelection}
                    handlePointerDownFunction={handleCrabPointerDown}
                    handlePointerMoveFunction={handleCrabPointerMove}
                    handlePointerUpFunction={(event) => finishSwipeGesture(event)}
                    handlePointerCancelFunction={(event) => finishSwipeGesture(event, true)}
                />
            ))}

            <MessageModal 
                isOpen={modalOpen} 
                message={currentMessage} 
                closeModalFunction={handleModalClose}
            />
        </div>
        </div>
    );
};