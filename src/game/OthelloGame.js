// src/game/OthelloGame.js
const { GAME_CONFIG } = require("../config/config");

class OthelloGame {
  constructor() {
    this.board = this.createInitialBoard();
    this.currentPlayer = 1; // 1 for purple, 2 for cyan
    this.validMoves = [];
    this.gameOver = false;
    this.winner = 0; // 0 for tie, 1 for purple, 2 for cyan
    this.calculateValidMoves();
  }

  createInitialBoard() {
    const size = GAME_CONFIG.BOARD_SIZE;
    const board = Array(size)
      .fill(0)
      .map(() => Array(size).fill(0));

    // Set up the initial four pieces in the center
    const center = size / 2;
    board[center - 1][center - 1] = 2; // Cyan
    board[center - 1][center] = 1; // Purple
    board[center][center - 1] = 1; // Purple
    board[center][center] = 2; // Cyan

    return board;
  }

  isValidMove(row, col) {
    const size = GAME_CONFIG.BOARD_SIZE;

    // Can't place on an occupied cell
    if (
      row < 0 ||
      row >= size ||
      col < 0 ||
      col >= size ||
      this.board[row][col] !== 0
    ) {
      return false;
    }

    const directions = [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ];

    for (const [dx, dy] of directions) {
      if (this.hasValidDirection(row, col, dx, dy)) {
        return true;
      }
    }

    return false;
  }

  hasValidDirection(row, col, dx, dy) {
    const size = GAME_CONFIG.BOARD_SIZE;
    let x = row + dx;
    let y = col + dy;
    let foundOpponent = false;

    // Check if adjacent cell has opponent's piece
    while (x >= 0 && x < size && y >= 0 && y < size && this.board[x][y] !== 0) {
      if (this.board[x][y] !== this.currentPlayer) {
        foundOpponent = true;
      } else if (foundOpponent) {
        // Found our piece after opponent pieces
        return true;
      } else {
        // Found our piece immediately (no opponents in between)
        break;
      }
      x += dx;
      y += dy;
    }

    return false;
  }

  calculateValidMoves() {
    const size = GAME_CONFIG.BOARD_SIZE;
    const moves = [];

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        if (this.isValidMove(row, col)) {
          moves.push([row, col]);
        }
      }
    }

    this.validMoves = moves;
    return moves;
  }

  makeMove(row, col) {
    if (!this.isValidMove(row, col) || this.gameOver) {
      return false;
    }

    // Clone the board
    const newBoard = this.board.map((row) => [...row]);
    newBoard[row][col] = this.currentPlayer;

    // Flip pieces in all valid directions
    this.flipPieces(newBoard, row, col);

    this.board = newBoard;
    this.switchPlayer();
    this.calculateValidMoves();
    this.checkGameEnd();

    return true;
  }

  flipPieces(board, row, col) {
    const size = GAME_CONFIG.BOARD_SIZE;
    const directions = [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ];

    for (const [dx, dy] of directions) {
      const toFlip = [];
      let x = row + dx;
      let y = col + dy;

      // Collect opponent pieces in this direction
      while (
        x >= 0 &&
        x < size &&
        y >= 0 &&
        y < size &&
        board[x][y] !== 0 &&
        board[x][y] !== this.currentPlayer
      ) {
        toFlip.push([x, y]);
        x += dx;
        y += dy;
      }

      // If we found our piece at the end, flip all collected pieces
      if (
        x >= 0 &&
        x < size &&
        y >= 0 &&
        y < size &&
        board[x][y] === this.currentPlayer &&
        toFlip.length > 0
      ) {
        for (const [fx, fy] of toFlip) {
          board[fx][fy] = this.currentPlayer;
        }
      }
    }
  }

  switchPlayer() {
    this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
  }

  checkGameEnd() {
    const currentPlayerHasMoves = this.validMoves.length > 0;

    if (!currentPlayerHasMoves) {
      // Switch to other player and check if they have moves
      this.switchPlayer();
      this.calculateValidMoves();

      if (this.validMoves.length === 0) {
        // Neither player has moves - game over
        this.gameOver = true;
        this.determineWinner();
      }
      // If other player has moves, game continues with them
    }
  }

  determineWinner() {
    const scores = this.getScores();

    if (scores.purple > scores.cyan) {
      this.winner = 1; // Purple wins
    } else if (scores.cyan > scores.purple) {
      this.winner = 2; // Cyan wins
    } else {
      this.winner = 0; // Tie
    }
  }

  getScores() {
    return this.board.reduce(
      (acc, row) => {
        row.forEach((cell) => {
          if (cell === 1) acc.purple++;
          if (cell === 2) acc.cyan++;
        });
        return acc;
      },
      { purple: 0, cyan: 0 }
    );
  }

  reset() {
    this.board = this.createInitialBoard();
    this.currentPlayer = 1;
    this.validMoves = [];
    this.gameOver = false;
    this.winner = 0;
    this.calculateValidMoves();
  }

  getGameState() {
    return {
      board: this.board,
      currentPlayer: this.currentPlayer,
      validMoves: this.validMoves,
      gameOver: this.gameOver,
      winner: this.winner,
      scores: this.getScores(),
    };
  }

  // Get a serializable version of the game state
  toJSON() {
    return this.getGameState();
  }
}

module.exports = OthelloGame;
