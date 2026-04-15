/**
 * Tres en Raya — Lógica del juego
 *
 * Características:
 *  - Modo 2 jugadores (mismo dispositivo)
 *  - Modo vs IA (algoritmo minimax para juego perfecto)
 *  - Marcador persistente entre partidas
 *  - Detección de ganador con animación de celdas
 *  - Soporte dark mode automático
 */

"use strict";

// ─── Constantes ──────────────────────────────────────────────────────────────

const WIN_COMBOS = [
  [0, 1, 2], // fila superior
  [3, 4, 5], // fila media
  [6, 7, 8], // fila inferior
  [0, 3, 6], // columna izquierda
  [1, 4, 7], // columna central
  [2, 5, 8], // columna derecha
  [0, 4, 8], // diagonal principal
  [2, 4, 6], // diagonal secundaria
];

// ─── Estado global ────────────────────────────────────────────────────────────

let board    = Array(9).fill(null); // null | 'X' | 'O'
let current  = "X";                 // jugador actual
let gameOver = false;
let mode     = "2p";                // '2p' | 'ai'
let scores   = { X: 0, O: 0, D: 0 };

// ─── Inicialización ───────────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  renderBoard();
  updateUI();
});

// ─── Renderizado del tablero ──────────────────────────────────────────────────

/**
 * Genera las 9 celdas del tablero en el DOM.
 */
function renderBoard() {
  const boardEl = document.getElementById("board");
  boardEl.innerHTML = "";

  board.forEach((value, index) => {
    const cell = document.createElement("div");
    cell.className = "cell" + (value ? " taken filled" : "");
    cell.setAttribute("role", "button");
    cell.setAttribute("aria-label", `Celda ${index + 1}${value ? ", " + value : ", vacía"}`);
    cell.addEventListener("click", () => handleCellClick(index));

    if (value) {
      cell.innerHTML = value === "X" ? svgX() : svgO();
    }

    boardEl.appendChild(cell);
  });
}

/**
 * SVG de la ficha X.
 */
function svgX() {
  return `
    <svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <line class="x-line" x1="12" y1="12" x2="48" y2="48"/>
      <line class="x-line" x1="48" y1="12" x2="12" y2="48"/>
    </svg>`;
}

/**
 * SVG de la ficha O.
 */
function svgO() {
  return `
    <svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle class="o-circle" cx="30" cy="30" r="18"/>
    </svg>`;
}

// ─── Manejo de turnos ─────────────────────────────────────────────────────────

/**
 * Gestiona el clic en una celda.
 * @param {number} index - Índice de la celda (0–8)
 */
function handleCellClick(index) {
  if (gameOver || board[index]) return;
  // En modo IA, el jugador humano solo mueve como X
  if (mode === "ai" && current === "O") return;

  makeMove(index);

  // Si la partida sigue, deja que la IA juegue
  if (mode === "ai" && !gameOver) {
    setTimeout(aiMove, 380);
  }
}

/**
 * Registra un movimiento en el tablero.
 * @param {number} index - Índice de la celda
 */
function makeMove(index) {
  board[index] = current;

  // Actualizar celda en el DOM
  const cells = document.getElementById("board").children;
  const cell  = cells[index];
  cell.classList.add("taken", "filled");
  cell.innerHTML = current === "X" ? svgX() : svgO();

  // Comprobar resultado
  const result = checkWinner(board);

  if (result) {
    highlightWinnerCells(result.combo);
    scores[current]++;
    updateScores();
    setStatus(`¡${current} gana!`);
    endGame();
    return;
  }

  if (board.every(Boolean)) {
    scores.D++;
    updateScores();
    setStatus("¡Empate!");
    endGame();
    return;
  }

  // Cambiar turno
  current = current === "X" ? "O" : "X";
  updateTurnIndicator();
}

/**
 * Marca el fin de la partida.
 */
function endGame() {
  gameOver = true;
  document.getElementById("turnDisplay").style.visibility = "hidden";
  document.getElementById("btnNew").classList.add("visible");
}

// ─── Inteligencia Artificial (Minimax) ───────────────────────────────────────

/**
 * La IA calcula y ejecuta el mejor movimiento.
 */
function aiMove() {
  if (gameOver) return;
  const bestIndex = getBestMove(board);
  makeMove(bestIndex);
}

/**
 * Devuelve el índice del mejor movimiento para 'O' usando minimax.
 * @param {Array} boardState
 * @returns {number}
 */
function getBestMove(boardState) {
  let bestScore = -Infinity;
  let bestIndex = -1;

  boardState.forEach((cell, i) => {
    if (!cell) {
      boardState[i] = "O";
      const score = minimax(boardState, 0, false);
      boardState[i] = null;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
  });

  return bestIndex;
}

/**
 * Algoritmo minimax para evaluar el tablero.
 * @param {Array}   boardState  - Estado actual del tablero
 * @param {number}  depth       - Profundidad de recursión
 * @param {boolean} isMaximizing - true si es el turno de 'O' (IA)
 * @returns {number} Puntuación del estado
 */
function minimax(boardState, depth, isMaximizing) {
  const result = checkWinner(boardState);

  if (result) return result.winner === "O" ?  10 - depth : depth - 10;
  if (boardState.every(Boolean)) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    boardState.forEach((cell, i) => {
      if (!cell) {
        boardState[i] = "O";
        best = Math.max(best, minimax(boardState, depth + 1, false));
        boardState[i] = null;
      }
    });
    return best;
  } else {
    let best = Infinity;
    boardState.forEach((cell, i) => {
      if (!cell) {
        boardState[i] = "X";
        best = Math.min(best, minimax(boardState, depth + 1, true));
        boardState[i] = null;
      }
    });
    return best;
  }
}

// ─── Lógica de victoria ───────────────────────────────────────────────────────

/**
 * Comprueba si hay un ganador en el tablero.
 * @param {Array} boardState
 * @returns {{ winner: string, combo: number[] } | null}
 */
function checkWinner(boardState) {
  for (const combo of WIN_COMBOS) {
    const [a, b, c] = combo;
    if (boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]) {
      return { winner: boardState[a], combo };
    }
  }
  return null;
}

/**
 * Resalta las celdas ganadoras.
 * @param {number[]} combo - Índices de las 3 celdas ganadoras
 */
function highlightWinnerCells(combo) {
  const cells = document.getElementById("board").children;
  combo.forEach(i => cells[i].classList.add("winner-cell"));
}

// ─── Gestión de partidas ──────────────────────────────────────────────────────

/**
 * Inicia una nueva partida (mantiene el marcador).
 */
function newGame() {
  board    = Array(9).fill(null);
  current  = "X";
  gameOver = false;
  renderBoard();
  updateUI();
}

/**
 * Resetea el marcador y empieza una nueva partida.
 */
function resetScores() {
  scores = { X: 0, O: 0, D: 0 };
  updateScores();
  newGame();
}

/**
 * Cambia el modo de juego y comienza una nueva partida.
 * @param {string} newMode - '2p' | 'ai'
 */
function setMode(newMode) {
  mode = newMode;

  document.getElementById("btn2p").classList.toggle("active", mode === "2p");
  document.getElementById("btnAI").classList.toggle("active", mode === "ai");

  const oLabel = mode === "ai" ? "IA" : "Jugador O";
  document.getElementById("labelO").textContent = oLabel;

  newGame();
}

// ─── Actualización del DOM ────────────────────────────────────────────────────

/**
 * Refresca el indicador de turno actual.
 */
function updateTurnIndicator() {
  const symbol = document.getElementById("turnSymbol");
  symbol.textContent  = current;
  symbol.className    = "turn-symbol turn-" + current.toLowerCase();
}

/**
 * Actualiza los números del marcador.
 */
function updateScores() {
  document.getElementById("scoreX").textContent    = scores.X;
  document.getElementById("scoreO").textContent    = scores.O;
  document.getElementById("scoreDraw").textContent = scores.D;
}

/**
 * Muestra un mensaje de estado.
 * @param {string} msg
 */
function setStatus(msg) {
  document.getElementById("statusMsg").textContent = msg;
}

/**
 * Restaura la interfaz al estado inicial de una partida.
 */
function updateUI() {
  setStatus("");
  document.getElementById("turnDisplay").style.visibility = "visible";
  document.getElementById("btnNew").classList.remove("visible");
  updateTurnIndicator();
  updateScores();
}
