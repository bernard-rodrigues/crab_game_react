import { useCallback, useMemo } from "react";
import type { CrabObject } from "../types/types";
import { BOARD_SIZE, DIRECTIONS, WIN_WINDOWS, WINDOWS_BY_CELL } from "../game/moves";

export interface Move {
    crabId: string;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
}

/**
 * Estado interno da busca. Em vez de um array de objetos copiado a cada
 * lance, o tabuleiro é um array de 36 casas (0 = vazia, 1/2 = jogador) e
 * cada peça guarda só o índice da casa onde está. Os lances são aplicados
 * e desfeitos no próprio estado (make/unmake), sem alocar nada.
 *
 * A ordem das peças é a mesma do array `crabs` recebido, e a ordem das
 * direções é a mesma de `getAvailableSquares`, então os lances são
 * gerados exatamente na mesma ordem da implementação anterior. Isso
 * preserva desempates e o consumo do gerador aleatório.
 */
interface SearchState {
    cells: Int8Array;      // casa -> dono (0, 1, 2)
    position: Int8Array;   // peça -> casa
    owner: Int8Array;      // peça -> dono
    ids: string[];         // peça -> id do caranguejo
}

/** Lance interno: peça (índice) e casas de origem/destino. */
interface SearchMove {
    piece: number;
    from: number;
    to: number;
}

const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

const opponentOf = (player: number) => (player === 1 ? 2 : 1);

export class CrabMinimaxAI {
    // Pesos para a função de avaliação
    private readonly WEIGHTS = {
        WIN: 100000,
        IMMEDIATE_WIN: 50000,
        BLOCK_OPPONENT_WIN: 25000,
        THREE_IN_ROW: 500,
        BLOCK_THREE: 400,
        TWO_IN_ROW: 50,
        BLOCK_TWO: 25,
        MOBILITY: 5
    };

    /**
     * Função principal que retorna o melhor movimento para a IA
     * Agora com verificação prioritária de vitórias imediatas
     */
    public getBestMove(
        crabs: CrabObject[],
        aiPlayer: number,
        level: number,
        random: () => number = Math.random
    ): Move | null {
        // Níveis pensados para humanos, não para IA vs IA. Além da
        // profundidade, cada nível tem uma chance de não ver a vitória,
        // não bloquear e jogar um lance distraído. O Expert usa a mesma
        // profundidade do Hard, só erra menos.
        const profiles = {
            2: { depth: 2, takeWin: 0.85, blockWin: 0.65, distracted: 0.10, candidates: 4, temperature: 120 },
            3: { depth: 3, takeWin: 0.92, blockWin: 0.80, distracted: 0.05, candidates: 3, temperature: 80 },
            4: { depth: 3, takeWin: 0.97, blockWin: 0.95, distracted: 0.025, candidates: 2, temperature: 40 },
        } as const;
        const profile = profiles[Math.min(Math.max(level, 2), 4) as 2 | 3 | 4];

        const state = this.toSearchState(crabs);
        const toMove = (move: SearchMove) => this.toMove(state, move);

        if (level <= 1) {
            const move = this.getEasyMove(state, aiPlayer, random);
            return move && toMove(move);
        }

        // Primeiro, verifica se há uma vitória imediata disponível
        const possibleMoves = this.getAllPossibleMoves(state, aiPlayer);

        for (const move of possibleMoves) {
            if (this.winnerAfter(state, move) === aiPlayer) {
                if (random() < profile.takeWin) return toMove(move);
                break;
            }
        }

        // Se o oponente ameaça vencer no próximo lance, procura qualquer
        // movimento que elimine todas as vitórias imediatas dele. Bloquear
        // nem sempre é ocupar a casa de destino: mover a peça que serve de
        // apoio ou entrar no caminho do deslizamento também pode funcionar.
        const opponent = opponentOf(aiPlayer);

        if (this.hasWinningMove(state, opponent)) {
            const blockingMoves = possibleMoves.filter(move => {
                this.makeMove(state, move);
                const stillLoses = this.hasWinningMove(state, opponent);
                this.unmakeMove(state, move);
                return !stillLoses;
            });

            if (blockingMoves.length > 0 && random() < profile.blockWin) {
                const scoreOf = (move: SearchMove) => {
                    this.makeMove(state, move);
                    const score = this.evaluatePosition(state, aiPlayer, opponent);
                    this.unmakeMove(state, move);
                    return score;
                };
                return toMove(blockingMoves.reduce((best, move) =>
                    scoreOf(move) > scoreOf(best) ? move : best
                ));
            }
        }

        // Lance distraído: qualquer movimento legal, sem olhar a posição.
        if (random() < profile.distracted) {
            return toMove(possibleMoves[Math.floor(random() * possibleMoves.length)]);
        }

        // Se não há jogadas críticas, usa o algoritmo Minimax normal.
        // Pontuar os lances da raiz permite escolher, ocasionalmente,
        // uma jogada boa em vez da melhor, conforme o nível.
        const scoredMoves = possibleMoves
            .map(move => {
                this.makeMove(state, move);
                const score = this.minimax(
                    state,
                    opponent,
                    aiPlayer,
                    profile.depth - 1,
                    -Infinity,
                    Infinity
                );
                this.unmakeMove(state, move);
                return { move, score };
            })
            .sort((a, b) => b.score - a.score);

        const candidates = scoredMoves.slice(0, profile.candidates);
        const bestScore = candidates[0].score;
        const weights = candidates.map(({ score }) =>
            Math.exp((Math.max(score, bestScore - 600) - bestScore) / profile.temperature)
        );
        const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
        let draw = random() * totalWeight;

        for (let i = 0; i < candidates.length; i++) {
            draw -= weights[i];
            if (draw <= 0) return toMove(candidates[i].move);
        }

        return toMove(candidates[0].move);
    }

    private getEasyMove(
        state: SearchState,
        aiPlayer: number,
        random: () => number
    ): SearchMove | null {
        const possibleMoves = this.getAllPossibleMoves(state, aiPlayer);
        if (possibleMoves.length === 0) return null;

        const opponent = opponentOf(aiPlayer);
        const winningMoves = possibleMoves.filter(move =>
            this.winnerAfter(state, move) === aiPlayer
        );

        // Vê a vitória na maioria das vezes, mas pode deixar passar.
        if (winningMoves.length > 0 && random() < 0.75) {
            return winningMoves[Math.floor(random() * winningMoves.length)];
        }

        if (this.hasWinningMove(state, opponent) && random() < 0.55) {
            const blockingMoves = possibleMoves.filter(move => {
                this.makeMove(state, move);
                const stillLoses = this.hasWinningMove(state, opponent);
                this.unmakeMove(state, move);
                return !stillLoses;
            });

            if (blockingMoves.length > 0) {
                return blockingMoves[Math.floor(random() * blockingMoves.length)];
            }
        }

        // De vez em quando simplesmente joga qualquer movimento legal,
        // como alguém distraído aprendendo o jogo.
        if (random() < 0.15) {
            return possibleMoves[Math.floor(random() * possibleMoves.length)];
        }

        // Fora dos lances críticos, pontua só a posição resultante e
        // sorteia entre as jogadas razoáveis. Limitar a pontuação evita
        // que ameaças imediatas dominem todas as escolhas do Easy; a
        // temperatura alta evita aquela sensação de CPU sempre
        // escolhendo a linha mais agressiva.
        const scoredMoves = possibleMoves
            .map(move => {
                this.makeMove(state, move);
                const rawScore = this.evaluatePosition(state, aiPlayer, opponent);
                this.unmakeMove(state, move);
                return {
                    move,
                    score: Math.sign(rawScore) * Math.min(Math.abs(rawScore), 350),
                };
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, 8);

        const bestScore = scoredMoves[0].score;
        const weights = scoredMoves.map(({ score }) =>
            Math.exp((score - bestScore) / 220)
        );
        const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
        let draw = random() * totalWeight;

        for (let i = 0; i < scoredMoves.length; i++) {
            draw -= weights[i];
            if (draw <= 0) return scoredMoves[i].move;
        }

        return scoredMoves[0].move;
    }

    /**
     * Algoritmo Minimax com poda Alfa-Beta. Devolve a pontuação da posição,
     * sempre da perspectiva da IA: positivo é bom para ela, negativo é bom
     * para o oponente. O jogador da vez só decide se o nó maximiza ou
     * minimiza.
     */
    private minimax(
        state: SearchState,
        playerToMove: number,
        aiPlayer: number,
        depth: number,
        alpha: number,
        beta: number
    ): number {
        const winner = this.checkWinner(state.cells);
        if (winner !== 0) {
            // Somar a profundidade restante faz a IA preferir vencer
            // mais cedo e adiar uma derrota inevitável.
            return winner === aiPlayer
                ? this.WEIGHTS.WIN + depth
                : -(this.WEIGHTS.WIN + depth);
        }

        if (depth === 0) {
            return this.evaluatePosition(state, aiPlayer, playerToMove);
        }

        const possibleMoves = this.getAllPossibleMoves(state, playerToMove);

        if (possibleMoves.length === 0) {
            return 0;
        }

        const nextPlayer = opponentOf(playerToMove);
        const maximizing = playerToMove === aiPlayer;
        let best = maximizing ? -Infinity : Infinity;

        for (const move of possibleMoves) {
            this.makeMove(state, move);
            const score = this.minimax(state, nextPlayer, aiPlayer, depth - 1, alpha, beta);
            this.unmakeMove(state, move);

            if (maximizing) {
                if (score > best) best = score;
                alpha = Math.max(alpha, score);
            } else {
                if (score < best) best = score;
                beta = Math.min(beta, score);
            }

            if (beta <= alpha) {
                break; // Poda Alfa-Beta
            }
        }

        return best;
    }

    /**
     * Função de avaliação da posição - mais agressiva e focada
     */
    private evaluatePosition(state: SearchState, player: number, playerToMove: number = player): number {
        return this.evaluateImmediateThreats(state, player, playerToMove)
            + this.evaluateLines(state.cells, player)
            + this.evaluateMobility(state, player);
    }

    /**
     * Avalia ameaças imediatas - vitórias e bloqueios críticos
     */
    private evaluateImmediateThreats(state: SearchState, player: number, playerToMove: number): number {
        const opponent = opponentOf(player);
        const playerWinningMoves = this.countWinningMoves(state, player);
        const opponentWinningMoves = this.countWinningMoves(state, opponent);

        // Uma vitória imediata só é decisiva para quem joga agora. Se é a
        // vez do outro, ela ainda é uma ameaça forte, mas pode ser
        // bloqueada. Sem essa distinção, a avaliação muda conforme a
        // paridade da profundidade e níveis ímpares jogam pior.
        if (playerToMove === player) {
            return playerWinningMoves * this.WEIGHTS.IMMEDIATE_WIN
                - opponentWinningMoves * this.WEIGHTS.BLOCK_OPPONENT_WIN;
        }

        return playerWinningMoves * this.WEIGHTS.BLOCK_OPPONENT_WIN
            - opponentWinningMoves * this.WEIGHTS.IMMEDIATE_WIN;
    }

    /**
     * Avalia cada janela de quatro casas uma única vez, sempre da
     * perspectiva de `player`.
     */
    private evaluateLines(cells: Int8Array, player: number): number {
        let score = 0;

        for (const window of WIN_WINDOWS) {
            let playerCount = 0;
            let opponentCount = 0;

            for (const cell of window) {
                const occupant = cells[cell];
                if (occupant === player) playerCount++;
                else if (occupant !== 0) opponentCount++;
            }

            // Uma janela com peças dos dois lados nunca vira quatro em linha.
            if (playerCount > 0 && opponentCount > 0) continue;

            if (playerCount === 3) score += this.WEIGHTS.THREE_IN_ROW;
            else if (playerCount === 2) score += this.WEIGHTS.TWO_IN_ROW;
            else if (playerCount === 1) score += 5;
            else if (opponentCount === 3) score -= this.WEIGHTS.BLOCK_THREE;
            else if (opponentCount === 2) score -= this.WEIGHTS.BLOCK_TWO;
            else if (opponentCount === 1) score -= 4;
        }

        return score;
    }

    /**
     * Avalia mobilidade (reduzida importância)
     */
    private evaluateMobility(state: SearchState, player: number): number {
        const playerMoves = this.countMoves(state, player);
        const opponentMoves = this.countMoves(state, opponentOf(player));

        return (playerMoves - opponentMoves) * this.WEIGHTS.MOBILITY;
    }

    // ---------- Regras sobre o estado interno ----------

    private toSearchState(crabs: CrabObject[]): SearchState {
        const cells = new Int8Array(CELL_COUNT);
        const position = new Int8Array(crabs.length);
        const owner = new Int8Array(crabs.length);

        crabs.forEach((crab, piece) => {
            const cell = crab.y * BOARD_SIZE + crab.x;
            cells[cell] = crab.player;
            position[piece] = cell;
            owner[piece] = crab.player;
        });

        return { cells, position, owner, ids: crabs.map(crab => crab.id) };
    }

    private toMove(state: SearchState, move: SearchMove): Move {
        return {
            crabId: state.ids[move.piece],
            fromX: move.from % BOARD_SIZE,
            fromY: Math.floor(move.from / BOARD_SIZE),
            toX: move.to % BOARD_SIZE,
            toY: Math.floor(move.to / BOARD_SIZE),
        };
    }

    private makeMove(state: SearchState, move: SearchMove) {
        state.cells[move.to] = state.cells[move.from];
        state.cells[move.from] = 0;
        state.position[move.piece] = move.to;
    }

    private unmakeMove(state: SearchState, move: SearchMove) {
        state.cells[move.from] = state.cells[move.to];
        state.cells[move.to] = 0;
        state.position[move.piece] = move.from;
    }

    /**
     * Para cada direção, a casa onde a peça para ao deslizar, ou -1 se ela
     * não sai do lugar. Mesma regra de `getAvailableSquares`.
     */
    private slideDestination(cells: Int8Array, from: number, dx: number, dy: number): number {
        let x = from % BOARD_SIZE;
        let y = Math.floor(from / BOARD_SIZE);

        while (true) {
            const nextX = x + dx;
            const nextY = y + dy;
            if (
                nextX < 0 || nextX >= BOARD_SIZE ||
                nextY < 0 || nextY >= BOARD_SIZE ||
                cells[nextY * BOARD_SIZE + nextX] !== 0
            ) {
                const to = y * BOARD_SIZE + x;
                return to === from ? -1 : to;
            }
            x = nextX;
            y = nextY;
        }
    }

    /**
     * Obtém todos os movimentos possíveis para um jogador
     */
    private getAllPossibleMoves(state: SearchState, player: number): SearchMove[] {
        const moves: SearchMove[] = [];

        for (let piece = 0; piece < state.owner.length; piece++) {
            if (state.owner[piece] !== player) continue;
            const from = state.position[piece];

            for (const { dx, dy } of DIRECTIONS) {
                const to = this.slideDestination(state.cells, from, dx, dy);
                if (to !== -1) moves.push({ piece, from, to });
            }
        }

        return moves;
    }

    private countMoves(state: SearchState, player: number): number {
        let count = 0;

        for (let piece = 0; piece < state.owner.length; piece++) {
            if (state.owner[piece] !== player) continue;
            const from = state.position[piece];

            for (const { dx, dy } of DIRECTIONS) {
                if (this.slideDestination(state.cells, from, dx, dy) !== -1) count++;
            }
        }

        return count;
    }

    /** Quantos lances de `player` vencem imediatamente. */
    private countWinningMoves(state: SearchState, player: number): number {
        const boardWinner = this.checkWinner(state.cells);
        let count = 0;

        for (const move of this.getAllPossibleMoves(state, player)) {
            if (this.winnerAfter(state, move, boardWinner) === player) count++;
        }

        return count;
    }

    private hasWinningMove(state: SearchState, player: number): boolean {
        const boardWinner = this.checkWinner(state.cells);
        return this.getAllPossibleMoves(state, player).some(move =>
            this.winnerAfter(state, move, boardWinner) === player
        );
    }

    /**
     * Vencedor do tabuleiro depois de `move`, igual a aplicar o lance e
     * chamar `checkWinner`. Se ainda não havia vencedor, sair de uma casa
     * nunca cria uma linha, então basta olhar as janelas que passam pelo
     * destino. Se já havia (o que só acontece fora da busca), faz a
     * varredura completa para manter o mesmo resultado.
     */
    private winnerAfter(
        state: SearchState,
        move: SearchMove,
        boardWinner: number = this.checkWinner(state.cells),
    ): number {
        this.makeMove(state, move);
        let winner = 0;

        if (boardWinner !== 0) {
            winner = this.checkWinner(state.cells);
        } else {
            const mover = state.cells[move.to];
            for (const window of WINDOWS_BY_CELL[move.to]) {
                if (window.every(cell => state.cells[cell] === mover)) {
                    winner = mover;
                    break;
                }
            }
        }

        this.unmakeMove(state, move);
        return winner;
    }

    /**
     * Verifica se há um vencedor. Varre as janelas na mesma ordem de
     * antes (linhas, depois colunas), então o resultado é idêntico.
     */
    private checkWinner(cells: Int8Array): number {
        for (const window of WIN_WINDOWS) {
            const first = cells[window[0]];
            if (
                first !== 0 &&
                cells[window[1]] === first &&
                cells[window[2]] === first &&
                cells[window[3]] === first
            ) {
                return first;
            }
        }

        return 0; // Sem vencedor
    }
}

// Hook para usar a IA no componente Board. Só escolhe o lance; o ritmo
// visível (pensar, mostrar a peça, mover) fica com o tabuleiro.
export const useAIPlayer = () => {
    const ai = useMemo(() => new CrabMinimaxAI(), []);

    const chooseAIMove = useCallback(
        (crabs: CrabObject[], aiPlayer: number, level: number) => ai.getBestMove(crabs, aiPlayer, level),
        [ai],
    );

    return { chooseAIMove };
};
