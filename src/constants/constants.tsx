import type { CrabObject } from "../types/types"

/** Screens and phases of the app. */
export const GAME_STATE = {
    MENU: 0,
    LOCAL: 1,
    CPU: 2,
    HOW_TO_PLAY: 3,
    GAME_OVER: 4,
    LEVEL_SELECT: 5,
} as const;

export type GameState = typeof GAME_STATE[keyof typeof GAME_STATE];

export const isPlayingState = (state: GameState) =>
    state === GAME_STATE.LOCAL || state === GAME_STATE.CPU;

export const crabsStart: CrabObject[] = [
    {x: 0, y: 0, player: 1, id: "11"},
    {x: 3, y: 0, player: 1, id: "12"},
    {x: 5, y: 2, player: 1, id: "13"},
    {x: 0, y: 3, player: 1, id: "14"},
    {x: 2, y: 5, player: 1, id: "15"},
    {x: 5, y: 5, player: 1, id: "16"},

    {x: 2, y: 0, player: 2, id: "21"},
    {x: 5, y: 0, player: 2, id: "22"},
    {x: 0, y: 2, player: 2, id: "23"},
    {x: 5, y: 3, player: 2, id: "24"},
    {x: 0, y: 5, player: 2, id: "25"},
    {x: 3, y: 5, player: 2, id: "26"},
];

export const levels = ["Easy", "Normal", "Hard", "Expert"];

/** Level both CPUs play at in Idle mode (CPU vs CPU). */
export const IDLE_LEVEL = 4;

export const rules = [
        {
            title: "Objective",
            content: <p>The goal of the game is to align four dots of your color in a row either vertically or horizontally.</p>
        },
        {
            title: "Setup",
            content: (
                <>
                    <p>The game board is a 6x6 grid.</p>
                    <p>Each player has six pieces represented by colored dots.</p>
                </>
            )
        },
        {
            title: "How to Move",
            content: (
                <>
                    <p>On their turn, a player must move one of their dots.</p>
                    <p>Dots can move in straight lines (vertically or horizontally) as far as possible.</p>
                </>
            )
        },
        {
            title: "Movement Limits",
            content: (
                <>
                    <p>Movement stops when the dot reaches:</p>
                    <ul className="mx-auto w-fit list-disc pl-5 text-left marker:text-ink/40">
                        <li>The edge of the board</li>
                        <li>Another dot (regardless of the owner).</li>
                    </ul>
                </>
            )
        },
        {
            title: "Winning the Game",
            content: (
                <>
                    <p>The first player to align four dots in a row (vertically or horizontally) wins!</p>
                    <p>Diagonal lines do not count.</p>
                </>
            )
        },
        {
            title: "Game Flow",
            content: (
                <>
                    <p>Players take turns moving one dot at a time.</p>
                    <p>If no player aligns four dots, the game continues until a winner emerges.</p>
                </>
            )
        },
    ];

export const messages = {
    victoryBlue: "Blue wins!",
    victoryRed: "Red wins!",
    victoryPlayer: "You win!",
    victoryCPU: "You lose…",
    notAllowedMove: "Oops! This move is not allowed.",
    notYourTurn: "Hey! This is not your color!"
}