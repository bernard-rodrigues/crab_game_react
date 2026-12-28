import type { CrabObject } from "../types/types";

export const BOARD_SIZE = 6;
export const WIN_LENGTH = 4;

export interface BoardPosition {
    x: number;
    y: number;
}

export type MoveDirection = "left" | "right" | "up" | "down";

// The order matters: the AI generates moves in this order, which decides
// ties between equally scored moves.
export const DIRECTIONS: readonly { direction: MoveDirection; dx: number; dy: number }[] = [
    { direction: "left", dx: -1, dy: 0 },
    { direction: "right", dx: 1, dy: 0 },
    { direction: "up", dx: 0, dy: -1 },
    { direction: "down", dx: 0, dy: 1 },
];

/**
 * A crab slides orthogonally until the last free square before the edge
 * of the board or another crab. Each direction therefore has at most one
 * legal destination.
 */
export const getAvailableSquares = (
    crabs: CrabObject[],
    crabPosition: BoardPosition,
): BoardPosition[] => {
    const availableSquares: BoardPosition[] = [];

    for (const { dx, dy } of DIRECTIONS) {
        let currentX = crabPosition.x;
        let currentY = crabPosition.y;

        while (true) {
            const nextX = currentX + dx;
            const nextY = currentY + dy;

            if (
                nextX < 0 ||
                nextX >= BOARD_SIZE ||
                nextY < 0 ||
                nextY >= BOARD_SIZE ||
                crabs.some((crab) => crab.x === nextX && crab.y === nextY)
            ) {
                if (currentX !== crabPosition.x || currentY !== crabPosition.y) {
                    availableSquares.push({ x: currentX, y: currentY });
                }
                break;
            }

            currentX = nextX;
            currentY = nextY;
        }
    }

    return availableSquares;
};

export const getDestinationInDirection = (
    availableSquares: BoardPosition[],
    crabPosition: BoardPosition,
    direction: MoveDirection,
): BoardPosition | undefined =>
    availableSquares.find((square) => {
        switch (direction) {
            case "left":
                return square.x < crabPosition.x && square.y === crabPosition.y;
            case "right":
                return square.x > crabPosition.x && square.y === crabPosition.y;
            case "up":
                return square.y < crabPosition.y && square.x === crabPosition.x;
            case "down":
                return square.y > crabPosition.y && square.x === crabPosition.x;
        }
    });

/**
 * Every run of four cells that wins, as cell indexes (y * BOARD_SIZE + x).
 * Rows first, then columns, the scan order winner checks rely on.
 * Computed once instead of on every check.
 */
export const WIN_WINDOWS: readonly (readonly number[])[] = (() => {
    const windows: number[][] = [];
    const last = BOARD_SIZE - WIN_LENGTH;

    for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x <= last; x++) {
            windows.push(Array.from({ length: WIN_LENGTH }, (_, i) => y * BOARD_SIZE + x + i));
        }
    }
    for (let x = 0; x < BOARD_SIZE; x++) {
        for (let y = 0; y <= last; y++) {
            windows.push(Array.from({ length: WIN_LENGTH }, (_, i) => (y + i) * BOARD_SIZE + x));
        }
    }

    return windows;
})();

/** For each cell, the winning windows that pass through it. */
export const WINDOWS_BY_CELL: readonly (readonly (readonly number[])[])[] =
    Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, cell) =>
        WIN_WINDOWS.filter(window => window.includes(cell))
    );

export interface WinningLine {
    winner: number;
    /** Every winning square, including both windows of a five in a row. */
    positions: BoardPosition[];
}

/** The winner and its winning squares, or null. Player 1 is checked first. */
export const findWinningLine = (crabs: CrabObject[]): WinningLine | null => {
    const owners = new Int8Array(BOARD_SIZE * BOARD_SIZE);
    for (const crab of crabs) owners[crab.y * BOARD_SIZE + crab.x] = crab.player;

    for (const player of [1, 2]) {
        const cells = new Set<number>();

        for (const window of WIN_WINDOWS) {
            if (window.every(cell => owners[cell] === player)) {
                window.forEach(cell => cells.add(cell));
            }
        }

        if (cells.size > 0) {
            return {
                winner: player,
                positions: [...cells].map(cell => ({ x: cell % BOARD_SIZE, y: Math.floor(cell / BOARD_SIZE) })),
            };
        }
    }

    return null;
};
