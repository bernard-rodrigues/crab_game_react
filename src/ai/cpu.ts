import type { CrabObject } from "../types/types";
import { getAvailableSquares } from "../game/moves";

interface Move {
    crabId: string;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
}

interface GameState {
    crabs: CrabObject[];
    currentPlayer: number;
}

export class CrabMinimaxAI {
    private readonly BOARD_SIZE = 6;
    private readonly WIN_LENGTH = 4;
    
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

        if (level <= 1) {
            return this.getEasyMove(crabs, aiPlayer, random);
        }

        // Primeiro, verifica se há uma vitória imediata disponível
        const possibleMoves = this.getAllPossibleMoves(crabs, aiPlayer);
        
        for (const move of possibleMoves) {
            const testState = this.applyMove({ crabs, currentPlayer: aiPlayer }, move);
            if (this.checkWinner(testState.crabs) === aiPlayer) {
                if (random() < profile.takeWin) return move;
                break;
            }
        }
        
        // Se o oponente ameaça vencer no próximo lance, procura qualquer
        // movimento que elimine todas as vitórias imediatas dele. Bloquear
        // nem sempre é ocupar a casa de destino: mover a peça que serve de
        // apoio ou entrar no caminho do deslizamento também pode funcionar.
        const opponent = aiPlayer === 1 ? 2 : 1;
        const opponentHasWinningMove = this.getAllPossibleMoves(crabs, opponent).some(move =>
            this.checkWinner(this.applyMove({ crabs, currentPlayer: opponent }, move).crabs) === opponent
        );

        if (opponentHasWinningMove) {
            const blockingMoves = possibleMoves.filter(move => {
                const nextCrabs = this.applyMove({ crabs, currentPlayer: aiPlayer }, move).crabs;
                return !this.getAllPossibleMoves(nextCrabs, opponent).some(opponentMove =>
                    this.checkWinner(
                        this.applyMove({ crabs: nextCrabs, currentPlayer: opponent }, opponentMove).crabs
                    ) === opponent
                );
            });

            if (blockingMoves.length > 0 && random() < profile.blockWin) {
                return blockingMoves.reduce((best, move) => {
                    const bestScore = this.evaluatePosition(
                        this.applyMove({ crabs, currentPlayer: aiPlayer }, best).crabs,
                        aiPlayer,
                        opponent
                    );
                    const moveScore = this.evaluatePosition(
                        this.applyMove({ crabs, currentPlayer: aiPlayer }, move).crabs,
                        aiPlayer,
                        opponent
                    );
                    return moveScore > bestScore ? move : best;
                });
            }
        }
        
        // Lance distraído: qualquer movimento legal, sem olhar a posição.
        if (random() < profile.distracted) {
            return possibleMoves[Math.floor(random() * possibleMoves.length)];
        }

        // Se não há jogadas críticas, usa o algoritmo Minimax normal.
        // Pontuar os lances da raiz permite escolher, ocasionalmente,
        // uma jogada boa em vez da melhor, conforme o nível.
        const scoredMoves = possibleMoves
            .map(move => {
                const nextState = this.applyMove({ crabs, currentPlayer: aiPlayer }, move);
                return {
                    move,
                    score: this.minimax(
                        nextState,
                        aiPlayer,
                        profile.depth - 1,
                        -Infinity,
                        Infinity
                    ).score,
                };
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
            if (draw <= 0) return candidates[i].move;
        }

        return candidates[0].move;
    }

    private getEasyMove(
        crabs: CrabObject[],
        aiPlayer: number,
        random: () => number
    ): Move | null {
        const possibleMoves = this.getAllPossibleMoves(crabs, aiPlayer);
        if (possibleMoves.length === 0) return null;

        const opponent = aiPlayer === 1 ? 2 : 1;
        const winningMoves = possibleMoves.filter(move =>
            this.checkWinner(
                this.applyMove({ crabs, currentPlayer: aiPlayer }, move).crabs
            ) === aiPlayer
        );

        // Vê a vitória na maioria das vezes, mas pode deixar passar.
        if (winningMoves.length > 0 && random() < 0.75) {
            return winningMoves[Math.floor(random() * winningMoves.length)];
        }

        const opponentHasWinningMove = this.getAllPossibleMoves(crabs, opponent).some(move =>
            this.checkWinner(
                this.applyMove({ crabs, currentPlayer: opponent }, move).crabs
            ) === opponent
        );

        if (opponentHasWinningMove && random() < 0.55) {
            const blockingMoves = possibleMoves.filter(move => {
                const nextCrabs = this.applyMove({ crabs, currentPlayer: aiPlayer }, move).crabs;
                return !this.getAllPossibleMoves(nextCrabs, opponent).some(opponentMove =>
                    this.checkWinner(
                        this.applyMove({ crabs: nextCrabs, currentPlayer: opponent }, opponentMove).crabs
                    ) === opponent
                );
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
                const rawScore = this.evaluatePosition(
                    this.applyMove({ crabs, currentPlayer: aiPlayer }, move).crabs,
                    aiPlayer,
                    opponent
                );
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
     * Algoritmo Minimax com poda Alfa-Beta
     */
    private minimax(
        gameState: GameState,
        aiPlayer: number,
        depth: number,
        alpha: number,
        beta: number
    ): { score: number; move: Move | null } {
        // Toda pontuação é sempre da perspectiva da IA: positivo é bom
        // para ela, negativo é bom para o oponente. O jogador da vez só
        // decide se este nó maximiza ou minimiza.
        const winner = this.checkWinner(gameState.crabs);
        if (winner !== 0) {
            return {
                // Somar a profundidade restante faz a IA preferir vencer
                // mais cedo e adiar uma derrota inevitável.
                score: winner === aiPlayer
                    ? this.WEIGHTS.WIN + depth
                    : -(this.WEIGHTS.WIN + depth),
                move: null
            };
        }

        if (depth === 0) {
            return {
                score: this.evaluatePosition(gameState.crabs, aiPlayer, gameState.currentPlayer),
                move: null
            };
        }

        const possibleMoves = this.getAllPossibleMoves(gameState.crabs, gameState.currentPlayer);
        
        if (possibleMoves.length === 0) {
            return { score: 0, move: null };
        }

        let bestMove: Move | null = null;

        if (gameState.currentPlayer === aiPlayer) {
            let maxScore = -Infinity;
            
            for (const move of possibleMoves) {
                const newGameState = this.applyMove(gameState, move);
                const result = this.minimax(newGameState, aiPlayer, depth - 1, alpha, beta);
                
                if (result.score > maxScore) {
                    maxScore = result.score;
                    bestMove = move;
                }
                
                alpha = Math.max(alpha, result.score);
                if (beta <= alpha) {
                    break; // Poda Alfa-Beta
                }
            }
            
            return { score: maxScore, move: bestMove };
        } else {
            let minScore = Infinity;
            
            for (const move of possibleMoves) {
                const newGameState = this.applyMove(gameState, move);
                const result = this.minimax(newGameState, aiPlayer, depth - 1, alpha, beta);
                
                if (result.score < minScore) {
                    minScore = result.score;
                    bestMove = move;
                }
                
                beta = Math.min(beta, result.score);
                if (beta <= alpha) {
                    break; // Poda Alfa-Beta
                }
            }
            
            return { score: minScore, move: bestMove };
        }
    }

    /**
     * Função de avaliação da posição - mais agressiva e focada
     */
    private evaluatePosition(crabs: CrabObject[], player: number, playerToMove: number = player): number {
        let score = 0;
        
        // Primeiro, verifica movimentos críticos (vitória/bloqueio imediato)
        score += this.evaluateImmediateThreats(crabs, player, playerToMove);
        
        // Avalia linhas consecutivas com mais peso
        score += this.evaluateLines(crabs, player);
        
        // Avalia mobilidade (reduzido)
        score += this.evaluateMobility(crabs, player);
        
        return score;
    }

    /**
     * Avalia ameaças imediatas - vitórias e bloqueios críticos
     */
    private evaluateImmediateThreats(crabs: CrabObject[], player: number, playerToMove: number): number {
        const opponent = player === 1 ? 2 : 1;
        const countWinningMoves = (forPlayer: number) =>
            this.getAllPossibleMoves(crabs, forPlayer).filter(move =>
                this.checkWinner(
                    this.applyMove({ crabs, currentPlayer: forPlayer }, move).crabs
                ) === forPlayer
            ).length;

        const playerWinningMoves = countWinningMoves(player);
        const opponentWinningMoves = countWinningMoves(opponent);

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
    private evaluateLines(crabs: CrabObject[], player: number): number {
        let score = 0;

        for (let y = 0; y < this.BOARD_SIZE; y++) {
            for (let x = 0; x <= this.BOARD_SIZE - this.WIN_LENGTH; x++) {
                score += this.evaluateLine(crabs, player, x, y, 1, 0);
            }
        }

        for (let x = 0; x < this.BOARD_SIZE; x++) {
            for (let y = 0; y <= this.BOARD_SIZE - this.WIN_LENGTH; y++) {
                score += this.evaluateLine(crabs, player, x, y, 0, 1);
            }
        }

        return score;
    }

    private evaluateLine(
        crabs: CrabObject[],
        player: number,
        startX: number,
        startY: number,
        deltaX: number,
        deltaY: number
    ): number {
        let playerCount = 0;
        let opponentCount = 0;

        for (let i = 0; i < this.WIN_LENGTH; i++) {
            const x = startX + i * deltaX;
            const y = startY + i * deltaY;
            const crab = crabs.find(c => c.x === x && c.y === y);

            if (crab?.player === player) {
                playerCount++;
            } else if (crab) {
                opponentCount++;
            }
        }

        // Uma janela com peças dos dois lados nunca vira quatro em linha.
        if (playerCount > 0 && opponentCount > 0) {
            return 0;
        }

        if (playerCount === 3) return this.WEIGHTS.THREE_IN_ROW;
        if (playerCount === 2) return this.WEIGHTS.TWO_IN_ROW;
        if (playerCount === 1) return 5;

        if (opponentCount === 3) return -this.WEIGHTS.BLOCK_THREE;
        if (opponentCount === 2) return -this.WEIGHTS.BLOCK_TWO;
        if (opponentCount === 1) return -4;

        return 0;
    }

    /**
     * Avalia mobilidade (reduzida importância)
     */
    private evaluateMobility(crabs: CrabObject[], player: number): number {
        const playerMoves = this.getAllPossibleMoves(crabs, player).length;
        const opponentMoves = this.getAllPossibleMoves(crabs, player === 1 ? 2 : 1).length;
        
        return (playerMoves - opponentMoves) * this.WEIGHTS.MOBILITY;
    }

    /**
     * Obtém todos os movimentos possíveis para um jogador
     */
    private getAllPossibleMoves(crabs: CrabObject[], player: number): Move[] {
        const moves: Move[] = [];
        const playerCrabs = crabs.filter(crab => crab.player === player);
        
        for (const crab of playerCrabs) {
            const availableSquares = getAvailableSquares(crabs, { x: crab.x, y: crab.y });
            
            for (const square of availableSquares) {
                moves.push({
                    crabId: crab.id,
                    fromX: crab.x,
                    fromY: crab.y,
                    toX: square.x,
                    toY: square.y
                });
            }
        }
        
        return moves;
    }

    /**
     * Aplica um movimento ao estado do jogo
     */
    private applyMove(gameState: GameState, move: Move): GameState {
        const newCrabs = gameState.crabs.map(crab => {
            if (crab.id === move.crabId) {
                return { ...crab, x: move.toX, y: move.toY };
            }
            return { ...crab };
        });

        return {
            crabs: newCrabs,
            currentPlayer: gameState.currentPlayer === 1 ? 2 : 1
        };
    }

    /**
     * Verifica se há um vencedor (baseado na lógica original)
     */
    private checkWinner(crabs: CrabObject[]): number {
        // Verifica linhas horizontais
        for (let y = 0; y < this.BOARD_SIZE; y++) {
            for (let x = 0; x <= this.BOARD_SIZE - this.WIN_LENGTH; x++) {
                const rowCrabs = crabs.filter(crab => 
                    crab.y === y && crab.x >= x && crab.x < x + this.WIN_LENGTH
                );
                if (rowCrabs.length === this.WIN_LENGTH) {
                    if (rowCrabs.every(crab => crab.player === 1)) {
                        return 1;
                    } else if (rowCrabs.every(crab => crab.player === 2)) {
                        return 2;
                    }
                }
            }
        }

        // Verifica linhas verticais
        for (let x = 0; x < this.BOARD_SIZE; x++) {
            for (let y = 0; y <= this.BOARD_SIZE - this.WIN_LENGTH; y++) {
                const colCrabs = crabs.filter(crab => 
                    crab.x === x && crab.y >= y && crab.y < y + this.WIN_LENGTH
                );
                if (colCrabs.length === this.WIN_LENGTH) {
                    if (colCrabs.every(crab => crab.player === 1)) {
                        return 1;
                    } else if (colCrabs.every(crab => crab.player === 2)) {
                        return 2;
                    }
                }
            }
        }

        return 0; // Sem vencedor
    }
}

// Hook para usar a IA no componente Board
export const useAIPlayer = () => {
    const ai = new CrabMinimaxAI();
    
    const makeAIMove = (
        crabs: CrabObject[], 
        aiPlayer: number, 
        setCrabs: (updater: (prevCrabs: CrabObject[]) => CrabObject[]) => void,
        togglePlayer: () => void,
        maxDepth: number,
        setIsAIThinking?: (isThinking: boolean) => void
    ) => {
        // Marca que a IA está "pensando" para evitar múltiplas jogadas
        if (setIsAIThinking) setIsAIThinking(true);
        
        // Adiciona um pequeno delay para simular "pensamento" da IA
        setTimeout(() => {
            const bestMove = ai.getBestMove(crabs, aiPlayer, maxDepth);
            
            if (bestMove) {
                // Aplica o movimento da IA
                setCrabs((prevCrabs: CrabObject[]) => 
                    prevCrabs.map(crab => 
                        crab.id === bestMove.crabId 
                            ? { ...crab, x: bestMove.toX, y: bestMove.toY, active: false }
                            : crab
                    )
                );
                
                // Muda para o próximo jogador após o movimento
                setTimeout(() => {
                    togglePlayer();
                    if (setIsAIThinking) setIsAIThinking(false);
                }, 100);
            } else {
                if (setIsAIThinking) setIsAIThinking(false);
            }
        }, 800);
    };
    
    return { makeAIMove };
};