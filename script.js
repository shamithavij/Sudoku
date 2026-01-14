const board = document.getElementById("board");
const difficultySelect = document.getElementById("difficulty");
const timerEl = document.getElementById("timer");
const mistakesEl = document.getElementById("mistakes");
const statusEl = document.getElementById("status");
const bestTimesList = document.getElementById("bestTimesList");

let cells = [];
let solution = [];
let puzzle = [];
let selectedCell = null;
let timerInterval;
let seconds = 0;
let mistakes = 0;

document.getElementById("newGameBtn").addEventListener("click", newGame);
document.getElementById("hintBtn").addEventListener("click", showHint);
document.getElementById("checkBtn").addEventListener("click", checkBoard);
document.getElementById("solveBtn").addEventListener("click", solvePuzzle);
document.getElementById("eraseBtn").addEventListener("click", eraseCell);
document.querySelectorAll(".key").forEach(k =>
  k.addEventListener("click", () => handleInput(Number(k.dataset.key)))
);

// Load leaderboard initially
loadBestTimes();

function newGame() {
  stopTimer();
  seconds = 0;
  mistakes = 0;
  updateStats();

  // Generate new Sudoku puzzle
  solution = generateFullSolution();
  puzzle = createPuzzle(solution, difficultySelect.value);
  renderBoard(puzzle);

  startTimer();
  statusEl.textContent = "Playing";
}

function renderBoard(boardData) {
  board.innerHTML = "";
  cells = [];

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const cell = document.createElement("div");
      cell.classList.add("cell");
      cell.dataset.row = r;
      cell.dataset.col = c;

      const value = boardData[r][c];
      if (value !== 0) {
        cell.textContent = value;
        cell.classList.add("prefilled");
      }

      cell.addEventListener("click", () => selectCell(cell));
      board.appendChild(cell);
      cells.push(cell);
    }
  }
}

function selectCell(cell) {
  if (cell.classList.contains("prefilled")) return;
  cells.forEach(c => c.classList.remove("selected"));
  cell.classList.add("selected");
  selectedCell = cell;
}

function handleInput(num) {
  if (!selectedCell) return;
  const r = selectedCell.dataset.row;
  const c = selectedCell.dataset.col;
  if (puzzle[r][c] !== 0) return;

  if (solution[r][c] === num) {
    selectedCell.textContent = num;
    puzzle[r][c] = num;
    selectedCell.classList.remove("selected");
    selectedCell = null;
    checkWin();
  } else {
    mistakes++;
    updateStats();
  }
}

function eraseCell() {
  if (!selectedCell) return;
  const r = selectedCell.dataset.row;
  const c = selectedCell.dataset.col;
  if (!selectedCell.classList.contains("prefilled")) {
    selectedCell.textContent = "";
    puzzle[r][c] = 0;
  }
}

function checkBoard() {
  let correct = 0;
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 9; c++)
      if (puzzle[r][c] === solution[r][c]) correct++;

  statusEl.textContent =
    correct === 81 ? "Perfect!" : `${correct}/81 cells correct`;
}

function showHint() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (puzzle[r][c] === 0) {
        puzzle[r][c] = solution[r][c];
        renderBoard(puzzle);
        return;
      }
    }
  }
}

function solvePuzzle() {
  puzzle = solution.map(row => [...row]);
  renderBoard(puzzle);
  statusEl.textContent = "Solved!";
  stopTimer();
}

function checkWin() {
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 9; c++)
      if (puzzle[r][c] === 0) return false;

  statusEl.textContent = "You Won 🎉";
  stopTimer();

  // ✅ Save best time to leaderboard
  saveBestTime(seconds);
  loadBestTimes();

  return true;
}

// Leaderboard functions
function saveBestTime(time) {
  let bestTimes = JSON.parse(localStorage.getItem("bestTimes") || "[]");
  bestTimes.push(time);
  bestTimes.sort((a, b) => a - b);
  if (bestTimes.length > 5) bestTimes = bestTimes.slice(0, 5);
  localStorage.setItem("bestTimes", JSON.stringify(bestTimes));
}

function loadBestTimes() {
  const bestTimes = JSON.parse(localStorage.getItem("bestTimes") || "[]");
  bestTimesList.innerHTML = "";

  if (bestTimes.length === 0) {
    bestTimesList.innerHTML = "<li>No records yet</li>";
  } else {
    bestTimes.forEach(t => {
      const m = String(Math.floor(t / 60)).padStart(2, "0");
      const s = String(t % 60).padStart(2, "0");
      const li = document.createElement("li");
      li.textContent = `${m}:${s}`;
      bestTimesList.appendChild(li);
    });
  }
}

// Sudoku logic (same as before)
function generateFullSolution() {
  const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
  fillGrid(grid);
  return grid;
}

function fillGrid(grid) {
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) {
        shuffle(numbers);
        for (let num of numbers) {
          if (isSafe(grid, row, col, num)) {
            grid[row][col] = num;
            if (fillGrid(grid)) return true;
            grid[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function isSafe(grid, row, col, num) {
  for (let i = 0; i < 9; i++)
    if (grid[row][i] === num || grid[i][col] === num) return false;
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      if (grid[startRow + r][startCol + c] === num) return false;
  return true;
}

function createPuzzle(solution, difficulty) {
  const puzzle = solution.map(row => [...row]);
  let removeCount = difficulty === "easy" ? 36 : difficulty === "medium" ? 46 : 54;
  while (removeCount > 0) {
    let r = Math.floor(Math.random() * 9);
    let c = Math.floor(Math.random() * 9);
    if (puzzle[r][c] !== 0) {
      puzzle[r][c] = 0;
      removeCount--;
    }
  }
  return puzzle;
}

// Timer
function startTimer() {
  stopTimer();
  timerInterval = setInterval(() => {
    seconds++;
    const m = String(Math.floor(seconds / 60)).padStart(2, "0");
    const s = String(seconds % 60).padStart(2, "0");
    timerEl.textContent = `${m}:${s}`;
  }, 1000);
}

function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
}

function updateStats() {
  mistakesEl.textContent = mistakes;
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  timerEl.textContent = `${m}:${s}`;
}

newGame();
