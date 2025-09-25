(() => {
  'use strict';

  // Game configuration
  const DIFFICULTIES = {
    beginner: { cols: 9, rows: 9, mines: 10 },
    intermediate: { cols: 16, rows: 16, mines: 40 },
    expert: { cols: 30, rows: 16, mines: 99 },
  };

  // Elements
  const boardEl = document.getElementById('board');
  const diffEl = document.getElementById('difficulty');
  const resetBtn = document.getElementById('reset');
  const customColsEl = document.getElementById('custom-cols');
  const customRowsEl = document.getElementById('custom-rows');
  const customMinesEl = document.getElementById('custom-mines');
  const applyCustomBtn = document.getElementById('apply-custom');
  const minesEl = document.getElementById('mines');
  const flagsEl = document.getElementById('flags');
  const remainingEl = document.getElementById('remaining');
  const timerEl = document.getElementById('timer');
  const bestEl = document.getElementById('best');

  // Game state
  let cols = 9, rows = 9, totalMines = 10;
  let grid = []; // cells: {mine, open, flag, count}
  let firstClickDone = false;
  let flags = 0;
  let opened = 0;
  let timerId = null, elapsed = 0, gameOver = false;
  let focusX = 0, focusY = 0; // keyboard focus

  function resetTimer() {
    if (timerId) clearInterval(timerId);
    elapsed = 0;
    timerEl.textContent = `时间: 00:00`;
  }

  function startTimer() {
    if (timerId) return;
    const start = Date.now();
    timerId = setInterval(() => {
      elapsed = Math.floor((Date.now() - start) / 1000);
      const m = String(Math.floor(elapsed / 60)).padStart(2, '0');
      const s = String(elapsed % 60).padStart(2, '0');
      timerEl.textContent = `时间: ${m}:${s}`;
    }, 250);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function initGrid() {
    grid = new Array(rows * cols).fill(0).map(() => ({ mine: false, open: false, flag: false, count: 0 }));
    firstClickDone = false;
    flags = 0; opened = 0; gameOver = false;
    updateStatus();
  }

  function idx(x, y) { return y * cols + x; }
  function inBounds(x, y) { return x >= 0 && x < cols && y >= 0 && y < rows; }
  const neighbors = (x, y) => [
    [x-1,y-1],[x,y-1],[x+1,y-1],
    [x-1,y],[x+1,y],
    [x-1,y+1],[x,y+1],[x+1,y+1],
  ].filter(([cx, cy]) => inBounds(cx, cy));

  function placeMines(safeX, safeY) {
    // Ensure first click never hits a mine, and open area around may be safe
    const safeSet = new Set([idx(safeX, safeY), ...neighbors(safeX, safeY).map(([x,y]) => idx(x,y))]);
    let minesPlaced = 0;
    while (minesPlaced < totalMines) {
      const x = Math.floor(Math.random() * cols);
      const y = Math.floor(Math.random() * rows);
      const i = idx(x, y);
      if (safeSet.has(i) || grid[i].mine) continue;
      grid[i].mine = true;
      minesPlaced++;
    }
    // counts
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = idx(x, y);
        if (grid[i].mine) continue;
        grid[i].count = neighbors(x, y).reduce((acc, [nx, ny]) => acc + (grid[idx(nx, ny)].mine ? 1 : 0), 0);
      }
    }
  }

  function render() {
    boardEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    boardEl.setAttribute('aria-rowcount', String(rows));
    boardEl.setAttribute('aria-colcount', String(cols));
    boardEl.innerHTML = '';

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = document.createElement('button');
        c.className = 'cell';
        c.setAttribute('role', 'gridcell');
        c.setAttribute('data-x', String(x));
        c.setAttribute('data-y', String(y));
        c.setAttribute('aria-label', `(${x+1},${y+1})`);
        addCellEvents(c);
        c.addEventListener('focus', () => { focusX = x; focusY = y; updateFocus(); });
        boardEl.appendChild(c);
      }
    }
    updateAllCells();
    updateFocus();
  }

  function updateAllCells() {
    for (const c of boardEl.children) updateCell(c);
  }

  function updateCell(el) {
    const x = Number(el.getAttribute('data-x'));
    const y = Number(el.getAttribute('data-y'));
    const cell = grid[idx(x, y)];
    el.className = 'cell';
    el.disabled = false;
    el.textContent = '';

    if (cell.flag && !cell.open) el.classList.add('flag');
    if (cell.open) {
      el.classList.add('open');
      el.disabled = true;
      if (cell.mine) {
        el.classList.add('mine', 'revealed');
      } else if (cell.count > 0) {
        el.textContent = String(cell.count);
        el.classList.add(`num-${cell.count}`);
      }
    }
  }

  function revealAllMines() {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = idx(x, y);
        if (grid[i].mine) grid[i].open = true;
      }
    }
    updateAllCells();
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function loadBest(key) {
    try {
      const v = localStorage.getItem(`minesweeper_best_${key}`);
      return v ? Number(v) : null;
    } catch { return null; }
  }

  function saveBest(key, sec) {
    try { localStorage.setItem(`minesweeper_best_${key}`, String(sec)); } catch {}
  }

  function updateBestLabel() {
    const key = diffEl.value || 'beginner';
    const best = loadBest(key);
    bestEl.textContent = `最佳: ${best != null ? formatTime(best) : '--:--'}`;
  }

  function updateStatus() {
    minesEl.textContent = `雷: ${totalMines}`;
    flagsEl.textContent = `旗: ${flags}`;
    remainingEl.textContent = `剩余: ${Math.max(0, totalMines - flags)}`;
    updateBestLabel();
  }

  function checkWin() {
    const totalCells = rows * cols;
    if (!gameOver && opened === totalCells - totalMines) {
      gameOver = true;
      stopTimer();
      resetBtn.textContent = '😎';
      // Disable further actions
      for (const c of boardEl.children) c.disabled = true;
      // Best time
      const key = diffEl.value || 'beginner';
      const prev = loadBest(key);
      if (prev == null || elapsed < prev) {
        saveBest(key, elapsed);
        updateBestLabel();
      }
      alert(`恭喜通关！用时 ${formatTime(elapsed)}`);
    }
  }

  function floodOpen(sx, sy) {
    const q = [[sx, sy]];
    const seen = new Set();
    while (q.length) {
      const [x, y] = q.shift();
      const i = idx(x, y);
      if (seen.has(i)) continue;
      seen.add(i);
      const cell = grid[i];
      if (cell.open || cell.flag) continue;
      cell.open = true; opened++;
      if (cell.count === 0) {
        for (const [nx, ny] of neighbors(x, y)) q.push([nx, ny]);
      }
    }
  }

  function openCell(x, y) {
    if (gameOver) return;
    const i = idx(x, y);
    const cell = grid[i];
    if (cell.open || cell.flag) return;

    if (!firstClickDone) {
      placeMines(x, y);
      firstClickDone = true;
      startTimer();
    }

    cell.open = true; opened++;
    if (cell.mine) {
      gameOver = true;
      stopTimer();
      revealAllMines();
      resetBtn.textContent = '😵';
      // Mark wrong flags
      for (let y2 = 0; y2 < rows; y2++) {
        for (let x2 = 0; x2 < cols; x2++) {
          const j = idx(x2, y2);
          if (grid[j].flag && !grid[j].mine) {
            const el = queryCell(x2, y2);
            el.classList.add('wrong-flag');
          }
        }
      }
      alert('踩到雷了 😵');
      return;
    }

    if (cell.count === 0) floodOpen(x, y);
    updateAllCells();
    checkWin();
  }

  function toggleFlag(x, y) {
    if (gameOver) return;
    const i = idx(x, y);
    const cell = grid[i];
    if (cell.open) return;
    cell.flag = !cell.flag;
    flags += cell.flag ? 1 : -1;
    updateStatus();
    updateCell(queryCell(x, y));
  }

  function chordOpen(x, y) {
    // If number cell has exact flags around, open others
    const i = idx(x, y);
    const cell = grid[i];
    if (!cell.open || cell.count === 0) return;
    const neigh = neighbors(x, y);
    const flagged = neigh.filter(([nx, ny]) => grid[idx(nx, ny)].flag).length;
    if (flagged !== cell.count) return;
    for (const [nx, ny] of neigh) {
      if (!grid[idx(nx, ny)].flag && !grid[idx(nx, ny)].open) openCell(nx, ny);
    }
  }

  function queryCell(x, y) {
    return boardEl.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
  }

  function updateFocus() {
    for (const el of boardEl.children) el.classList.remove('focused');
    const el = queryCell(focusX, focusY);
    if (el) el.classList.add('focused');
  }

  // Input handling
  function addCellEvents(el) {
    let pressTimer = null;
    let longPressed = false;

    const getXY = () => [Number(el.getAttribute('data-x')), Number(el.getAttribute('data-y'))];

    // Left click open
    el.addEventListener('click', (e) => {
      if (longPressed) { longPressed = false; return; }
      const [x, y] = getXY();
      openCell(x, y);
    });

    // Right click to flag
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const [x, y] = getXY();
      toggleFlag(x, y);
    });

    // Middle click / chord
    el.addEventListener('auxclick', (e) => {
      if (e.button === 1) {
        const [x, y] = getXY();
        chordOpen(x, y);
      }
    });

    // Touch: long press to flag
    el.addEventListener('touchstart', (e) => {
      longPressed = false;
      pressTimer = setTimeout(() => {
        const [x, y] = getXY();
        toggleFlag(x, y);
        longPressed = true;
      }, 350);
    }, { passive: true });

    el.addEventListener('touchend', () => {
      if (pressTimer) clearTimeout(pressTimer);
    });
    el.addEventListener('touchmove', () => {
      if (pressTimer) clearTimeout(pressTimer);
    });
  }

  function setDifficulty(key) {
    const cfg = DIFFICULTIES[key] || DIFFICULTIES.beginner;
    cols = cfg.cols; rows = cfg.rows; totalMines = cfg.mines;
    minesEl.textContent = `雷: ${totalMines}`;
    resetBtn.textContent = '😊';
    stopTimer();
    resetTimer();
    initGrid();
    render();
    updateBestLabel();
  }

  function applyCustom() {
    let c = Number(customColsEl.value);
    let r = Number(customRowsEl.value);
    let m = Number(customMinesEl.value);
    c = Math.max(5, Math.min(40, isFinite(c) ? c : 9));
    r = Math.max(5, Math.min(30, isFinite(r) ? r : 9));
    const maxMines = Math.max(1, c * r - 9); // 留出首点+邻域安全空间
    m = Math.max(1, Math.min(999, isFinite(m) ? m : 10));
    m = Math.min(m, maxMines);
    DIFFICULTIES.custom = { cols: c, rows: r, mines: m };
    diffEl.value = 'custom';
    setDifficulty('custom');
  }

  // Controls
  diffEl.addEventListener('change', (e) => setDifficulty(diffEl.value));
  resetBtn.addEventListener('click', () => setDifficulty(diffEl.value));
  applyCustomBtn.addEventListener('click', applyCustom);

  // Keyboard controls
  document.addEventListener('keydown', (e) => {
    if (!boardEl.children.length) return;
    const move = (dx, dy) => {
      focusX = Math.max(0, Math.min(cols - 1, focusX + dx));
      focusY = Math.max(0, Math.min(rows - 1, focusY + dy));
      updateFocus();
    };
    switch (e.key) {
      case 'ArrowLeft': case 'a': case 'A': move(-1, 0); break;
      case 'ArrowRight': case 'd': case 'D': move(1, 0); break;
      case 'ArrowUp': case 'w': case 'W': move(0, -1); break;
      case 'ArrowDown': case 's': case 'S': move(0, 1); break;
      case ' ': // space to open
        e.preventDefault();
        openCell(focusX, focusY);
        break;
      case 'f': case 'F': // flag
        e.preventDefault();
        toggleFlag(focusX, focusY);
        break;
      case 'Enter':
        chordOpen(focusX, focusY);
        break;
    }
  });

  // Initialize
  setDifficulty('beginner');
})();
