import { useContext, useEffect, useMemo, useRef, useState } from "react"
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react"
import { Crab } from "./Crab"
import { crabsStart, GAME_STATE, isPlayingState, levels, messages } from "../constants/constants";
import type { CrabObject } from "../types/types";
import { TurnContext } from "../contexts/TurnContext";
import { Square } from "./Square";
import { MessageModal } from "./MessageModal";
import { useAIPlayer } from "../ai/cpu";
import { playSound } from "../audio/sounds";
import { BOARD_SIZE, findWinningLine, getAvailableSquares, getDestinationInDirection } from "../game/moves";
import type { BoardPosition, MoveDirection } from "../game/moves";

interface LastMove {
    from: BoardPosition;
    to: BoardPosition;
    player: number;
}

/** CPU piece already chosen, shown selected before it moves. */
interface AIPreview {
    crabId: string;
    target: BoardPosition;
}

interface SwipeGesture {
    pointerId: number;
    crab: CrabObject;
    wasSelected: boolean;
    startX: number;
    startY: number;
    availableSquares: BoardPosition[];
    direction: MoveDirection | null;
    target: BoardPosition | null;
}

const AI_PLAYER = 2;

// Ritmo da CPU, pensado para o jogador acompanhar o lance.
const AI_THINK_BASE_MS = [1100, 1300, 1500, 1700];
const AI_THINK_JITTER_MS = 500;
const AI_SHOW_CHOICE_MS = 700;
const AI_PASS_TURN_MS = 500;

// Destaca a linha vencedora antes de abrir o modal de vitória.
const VICTORY_MODAL_DELAY_MS = 1400;

// Montagem do tabuleiro no início de cada partida: as peças surgem uma a
// uma, em ordem aleatória. O primeiro pop espera o tabuleiro quase terminar
// de entrar; o intervalo varia um pouco para soar orgânico (e fica acima
// dos 60ms em que o som repetido é descartado).
const SETUP_FIRST_POP_MS = 450;
const SETUP_POP_MIN_MS = 70;
const SETUP_POP_JITTER_MS = 30;
const SETUP_SETTLE_MS = 450;

const shuffle = <T,>(items: T[]) => {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};

const SWIPE_THRESHOLD = 24;

const SQUARE_IDS = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, id) => id);

const isAt = (position: BoardPosition | null | undefined, squareId: number) =>
    position?.x === squareId % BOARD_SIZE && position?.y === Math.floor(squareId / BOARD_SIZE);

const samePosition = (a: BoardPosition | null, b: BoardPosition | null) =>
    a?.x === b?.x && a?.y === b?.y;

export const Board = () => {
    const {
        currentPlayer,
        gameState,
        isAIMode,
        aiLevel,
        isIdleMode,
        togglePlayer,
        handleGameStateChange,
        isBoardReady,
        handleBoardReady,
    } = useContext(TurnContext);

    const [currentMessage, setCurrentMessage] = useState("");
    const [modalOpen, setModalOpen] = useState(false);

    const [crabs, setCrabs] = useState<CrabObject[]>(crabsStart);
    const [selectedCrabId, setSelectedCrabId] = useState<string | null>(null);
    const [availableSquares, setAvailableSquares] = useState<BoardPosition[]>([]);
    const [swipeTarget, setSwipeTarget] = useState<BoardPosition | null>(null);
    const [lastMove, setLastMove] = useState<LastMove | null>(null);
    const [aiPreview, setAIPreview] = useState<AIPreview | null>(null);

    // Ordem (sorteada por partida) em que as peças surgem, e quantas já surgiram.
    const [popOrder] = useState(() => shuffle(crabsStart));
    const [poppedCount, setPoppedCount] = useState(0);

    // A vitória é consequência das posições; derivá-la evita guardar o
    // mesmo fato em dois estados que podem divergir.
    const winningLine = useMemo(() => findWinningLine(crabs), [crabs]);
    const isGameOver = winningLine !== null;

    // Lido pelos timeouts da CPU no momento em que disparam, para que
    // sempre vejam o tabuleiro atual (inclusive logo após um reset).
    const crabsRef = useRef(crabs);
    crabsRef.current = crabs;

    const swipeRef = useRef<SwipeGesture | null>(null);
    const suppressClickUntilRef = useRef(0);

    // No modo Idle os dois lados são CPU; nos demais, só o vermelho.
    const isCPUTurn = isAIMode && (isIdleMode || currentPlayer === AI_PLAYER);
    const isHumanTurn = isPlayingState(gameState) && isBoardReady && !isCPUTurn && !isGameOver;

    const { chooseAIMove } = useAIPlayer();

    const showMessage = (message: string) => {
        setCurrentMessage(message);
        setModalOpen(true);
    };

    const clearSelection = () => {
        setSelectedCrabId(null);
        setAvailableSquares([]);
        setSwipeTarget(null);
    };

    // Montagem: cada nova partida monta um Board novo (key no InGame), que
    // faz as peças surgirem e só então libera o primeiro turno. Sair ou
    // começar outra partida no meio desmonta o Board e cancela o restante.
    useEffect(() => {
        const timeouts: number[] = [];
        let time = SETUP_FIRST_POP_MS;

        popOrder.forEach((_crab, index) => {
            timeouts.push(window.setTimeout(() => {
                setPoppedCount(index + 1);
                playSound("pop");
            }, time));
            time += SETUP_POP_MIN_MS + Math.random() * SETUP_POP_JITTER_MS;
        });

        timeouts.push(window.setTimeout(() => {
            handleBoardReady();
            playSound("start");
        }, time - SETUP_POP_MIN_MS + SETUP_SETTLE_MS));

        return () => timeouts.forEach(id => window.clearTimeout(id));
    }, [popOrder, handleBoardReady]);

    const poppedIds = useMemo(
        () => new Set(popOrder.slice(0, poppedCount).map(crab => crab.id)),
        [popOrder, poppedCount],
    );

    // Turno da CPU em etapas visíveis: pensa, mostra a peça escolhida e o
    // destino, move e só então passa a vez. O cleanup cancela tudo que
    // estiver pendente quando a partida muda (reset, novo jogo, vitória,
    // saída), então um lance pensado para um estado antigo nunca é aplicado.
    useEffect(() => {
        if (gameState !== GAME_STATE.CPU || !isBoardReady || !isCPUTurn) return;
        const cpuPlayer = currentPlayer;

        const timeouts: number[] = [];
        const later = (callback: () => void, delay: number) => {
            timeouts.push(window.setTimeout(callback, delay));
        };

        const thinkTime = AI_THINK_BASE_MS[aiLevel - 1] + Math.random() * AI_THINK_JITTER_MS;

        later(() => {
            const board = crabsRef.current;
            if (findWinningLine(board)) return;

            const move = chooseAIMove(board, cpuPlayer, aiLevel);
            if (!move) return;

            setAIPreview({ crabId: move.crabId, target: { x: move.toX, y: move.toY } });
            playSound("select", cpuPlayer);

            later(() => {
                setAIPreview(null);
                setCrabs(prevCrabs => prevCrabs.map(crab =>
                    crab.id === move.crabId ? { ...crab, x: move.toX, y: move.toY } : crab
                ));
                setLastMove({
                    from: { x: move.fromX, y: move.fromY },
                    to: { x: move.toX, y: move.toY },
                    player: cpuPlayer,
                });
                playSound("move", cpuPlayer);

                // Espera a peça chegar antes de virar o fundo para o jogador.
                later(togglePlayer, AI_PASS_TURN_MS);
            }, AI_SHOW_CHOICE_MS);
        }, thinkTime);

        return () => {
            timeouts.forEach(id => window.clearTimeout(id));
            setAIPreview(null);
        };
    }, [gameState, isBoardReady, isCPUTurn, currentPlayer, aiLevel, chooseAIMove, togglePlayer]);

    // Fim de jogo: congela o tabuleiro, destaca a linha vencedora e só
    // depois abre o modal. Um reset limpa as peças e cancela o modal.
    useEffect(() => {
        if (!winningLine) return;

        swipeRef.current = null;
        setSelectedCrabId(null);
        setAvailableSquares([]);
        setSwipeTarget(null);
        handleGameStateChange(GAME_STATE.GAME_OVER);

        // Losing to the CPU gets a gentle "aww" instead of a fanfare.
        const cpuWon = isAIMode && !isIdleMode && winningLine.winner === AI_PLAYER;
        playSound(cpuWon ? "defeat" : "victory");

        const level = levels[aiLevel - 1];
        const message = isIdleMode || !isAIMode
            ? (winningLine.winner === 1 ? messages.victoryBlue : messages.victoryRed)
            : winningLine.winner === 1
                ? `${messages.victoryPlayer} (${level})`
                : `${messages.victoryCPU} (${level})`;

        const timeout = window.setTimeout(() => {
            setCurrentMessage(message);
            setModalOpen(true);
        }, VICTORY_MODAL_DELAY_MS);
        return () => window.clearTimeout(timeout);
    }, [winningLine, handleGameStateChange, aiLevel, isAIMode, isIdleMode]);

    const selectCrab = (crab: CrabObject) => {
        const squares = getAvailableSquares(crabs, crab);
        setSelectedCrabId(crab.id);
        setAvailableSquares(squares);
        playSound("select", crab.player);
        return squares;
    };

    const handleCrabSelection = (crab: CrabObject) => {
        if (Date.now() < suppressClickUntilRef.current) return;
        if (!isHumanTurn) return;

        if (crab.player !== currentPlayer) {
            showMessage(messages.notYourTurn);
        } else if (crab.id === selectedCrabId) {
            clearSelection();
        } else {
            selectCrab(crab);
        }
    };

    const moveCrabTo = (
        destination: BoardPosition,
        crabId: string | null = selectedCrabId,
        allowedSquares: BoardPosition[] = availableSquares,
    ): boolean => {
        const crabToMove = crabs.find(crab => crab.id === crabId);

        if (!crabToMove || crabToMove.player !== currentPlayer || !isHumanTurn) {
            return false;
        }

        if (!allowedSquares.some(square => samePosition(square, destination))) {
            return false;
        }

        setCrabs(crabs.map(crab =>
            crab.id === crabToMove.id ? { ...crab, x: destination.x, y: destination.y } : crab
        ));
        setLastMove({
            from: { x: crabToMove.x, y: crabToMove.y },
            to: destination,
            player: crabToMove.player,
        });
        playSound("move", crabToMove.player);
        clearSelection();
        togglePlayer();
        return true;
    };

    const moveCrab = (squareId: number) => {
        if (!isHumanTurn || !selectedCrabId) return;

        const selectedSquare = { x: squareId % BOARD_SIZE, y: Math.floor(squareId / BOARD_SIZE) };
        if (!moveCrabTo(selectedSquare)) {
            showMessage(messages.notAllowedMove);
        }
    };

    const updateSwipeTarget = (target: BoardPosition | null) => {
        // Pointer move dispara dezenas de vezes por segundo; só re-renderiza
        // o tabuleiro quando o alvo realmente muda.
        setSwipeTarget(current => samePosition(current, target) ? current : target);
    };

    const handleCrabPointerDown = (crab: CrabObject, event: ReactPointerEvent<HTMLDivElement>) => {
        if (!isHumanTurn || crab.player !== currentPlayer) return;

        // O gesto é tratado pelos Pointer Events; o click sintético que
        // vem depois não pode selecionar/desmarcar de novo.
        suppressClickUntilRef.current = Date.now() + 500;
        const wasSelected = crab.id === selectedCrabId;
        const squares = wasSelected ? availableSquares : selectCrab(crab);

        swipeRef.current = {
            pointerId: event.pointerId,
            crab,
            wasSelected,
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
        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);

        // Abaixo do limiar, ou sem uma direção claramente dominante (para um
        // gesto diagonal não virar um movimento que o jogador não pretendia).
        if (Math.hypot(deltaX, deltaY) < SWIPE_THRESHOLD || Math.max(absX, absY) < Math.min(absX, absY) * 1.2) {
            gesture.direction = null;
            gesture.target = null;
            updateSwipeTarget(null);
            return;
        }

        const direction: MoveDirection = absX > absY
            ? (deltaX > 0 ? "right" : "left")
            : (deltaY > 0 ? "down" : "up");
        const target = getDestinationInDirection(gesture.availableSquares, gesture.crab, direction) ?? null;

        gesture.direction = direction;
        gesture.target = target;
        updateSwipeTarget(target);
    };

    const finishSwipeGesture = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
        const gesture = swipeRef.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;

        swipeRef.current = null;
        suppressClickUntilRef.current = Date.now() + 500;
        updateSwipeTarget(null);

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }

        if (cancelled) return;

        if (gesture.target) {
            moveCrabTo(gesture.target, gesture.crab.id, gesture.availableSquares);
        } else if (!gesture.direction && gesture.wasSelected) {
            // Toque simples num caranguejo já selecionado desmarca, como
            // acontecia com o click. Toque num não selecionado apenas
            // seleciona, feito no pointerdown.
            clearSelection();
        }
    };

    const highlightedCrabId = aiPreview?.crabId ?? selectedCrabId;
    const winningPositions = winningLine?.positions ?? [];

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
                "--last-color": lastMove?.player === 1 ? "var(--color-crab-blue)" : "var(--color-crab-red)",
            } as CSSProperties}
        >
        <div
            id="board"
            className="board-grid grid grid-cols-6 grid-rows-6 w-full h-full"
        >
            {SQUARE_IDS.map(squareId => (
                <Square
                    key={squareId}
                    squareId={squareId}
                    moveCrabFunction={moveCrab}
                    isAvailable={availableSquares.some(square => isAt(square, squareId))}
                    isSwipeTarget={isAt(swipeTarget ?? aiPreview?.target, squareId)}
                    isLastFrom={!isGameOver && isAt(lastMove?.from, squareId)}
                    isLastTo={!isGameOver && isAt(lastMove?.to, squareId)}
                    isWinningSquare={winningPositions.some(position => isAt(position, squareId))}
                />
            ))}

            {/* Crabs distribution on the board */}
            {crabs.map(crab => (
                <Crab
                    key={crab.id}
                    crab={crab}
                    isSelected={crab.id === highlightedCrabId}
                    isWinningCrab={winningPositions.some(position => samePosition(position, crab))}
                    isGameOver={isGameOver}
                    isHidden={!poppedIds.has(crab.id)}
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
                closeModalFunction={() => setModalOpen(false)}
            />
        </div>
        </div>
    );
};
