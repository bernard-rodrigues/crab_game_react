import type { CrabObject } from "../types/types";

export const BOARD_SIZE = 6;

export interface BoardPosition {
    x: number;
    y: number;
}

export type MoveDirection = "left" | "right" | "up" | "down";

const DIRECTIONS: { direction: MoveDirection; dx: number; dy: number }[] = [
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
