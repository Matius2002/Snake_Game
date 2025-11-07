/* ====== Snake Game - Vanilla JS ====== */
(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  // --- Configuración del tablero ---
  const TILE = 24;                     // Tamaño de celda (px)
  const COLS = canvas.width / TILE;    // 480 / 24 = 20
  const ROWS = canvas.height / TILE;   // 480 / 24 = 20

  // --- Estado del juego ---
  let snake = [];
  let dir = { x: 1, y: 0 };            // Dirección actual (comienza hacia la derecha)
  let nextDir = { x: 1, y: 0 };        // Dirección que se aplicará en el siguiente tick
  let food = { x: 10, y: 10 };
  let score = 0;
  let highScore = Number(localStorage.getItem("snake_highScore") || 0);
  let running = false;
  let gameOver = false;

  // Velocidad en FPS (frames/ticks por segundo)
  let fps = 8; // mostrado en HUD
  let accumulator = 0;
  let lastTime = 0;

  // UI
  const elScore = document.getElementById("score");
  const elHigh = document.getElementById("highScore");
  const elSpeed = document.getElementById("speed");
  const btnStartPause = document.getElementById("btnStartPause");
  const btnReset = document.getElementById("btnReset");

  elHigh.textContent = highScore.toString();
  elSpeed.textContent = fps.toString();

  // Inicialización
  function initSnake() {
    const startX = Math.floor(COLS / 2);
    const startY = Math.floor(ROWS / 2);
    snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
    ];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    gameOver = false;
    updateScore(0);
    placeFood();
  }

  function updateScore(delta) {
    score += delta;
    elScore.textContent = score.toString();
    if (score > highScore) {
      highScore = score;
      localStorage.setItem("snake_highScore", String(highScore));
      elHigh.textContent = highScore.toString();
    }
  }

  function placeFood() {
    do {
      food.x = Math.floor(Math.random() * COLS);
      food.y = Math.floor(Math.random() * ROWS);
    } while (snake.some(s => s.x === food.x && s.y === food.y));
  }

  // Cambio de dirección (evita 180°)
  function setDirection(nx, ny) {
    // no permitir invertir en el mismo eje
    if (nx === -dir.x && ny === -dir.y) return;
    nextDir = { x: nx, y: ny };
  }

  // Entrada por teclado
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "arrowup" || k === "w") setDirection(0, -1);
    else if (k === "arrowdown" || k === "s") setDirection(0, 1);
    else if (k === "arrowleft" || k === "a") setDirection(-1, 0);
    else if (k === "arrowright" || k === "d") setDirection(1, 0);
    else if (k === " ") togglePause();
  });

  // Controles táctiles
  document.querySelectorAll(".touch-controls [data-dir]").forEach(btn => {
    btn.addEventListener("click", () => {
      const d = btn.getAttribute("data-dir");
      if (d === "up") setDirection(0, -1);
      if (d === "down") setDirection(0, 1);
      if (d === "left") setDirection(-1, 0);
      if (d === "right") setDirection(1, 0);
    });
  });

  // Botones
  btnStartPause.addEventListener("click", togglePause);
  btnReset.addEventListener("click", resetGame);

  function togglePause() {
    if (gameOver) {
      resetGame();
      return;
    }
    running = !running;
    btnStartPause.textContent = running ? "Pausar" : "Iniciar";
  }

  function resetGame() {
    initSnake();
    running = true;
    btnStartPause.textContent = "Pausar";
  }

  // Lógica de actualización por tick
  function tick() {
    // aplicar la dirección solicitada en el último frame
    dir = nextDir;

    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    // colisión con paredes
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
      return endGame();
    }
    // colisión consigo mismo
    if (snake.some(seg => seg.x === head.x && seg.y === head.y)) {
      return endGame();
    }

    snake.unshift(head);

    // comer
    if (head.x === food.x && head.y === food.y) {
      updateScore(10);
      // aumentar ligeramente la velocidad cada comida (máx 20 FPS)
      if (fps < 20) {
        fps += 0.5;
        elSpeed.textContent = Math.round(fps * 10) / 10;
      }
      placeFood();
    } else {
      snake.pop();
    }
  }

  function endGame() {
    gameOver = true;
    running = false;
    btnStartPause.textContent = "Iniciar";
    toast("💥 ¡Perdiste! Presiona Iniciar para jugar de nuevo.");
  }

  // Render
  function draw() {
    // fondo
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // cuadricula sutil
    ctx.strokeStyle = getComputedStyle(document.documentElement)
      .getPropertyValue("--grid").trim();
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.3;
    for (let x = TILE; x < canvas.width; x += TILE) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = TILE; y < canvas.height; y += TILE) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // comida
    drawCell(food.x, food.y, getCss("--food"));

    // snake
    snake.forEach((seg, i) => {
      if (i === 0) {
        drawRoundedCell(seg.x, seg.y, getCss("--snake-head"));
      } else {
        drawCell(seg.x, seg.y, getCss("--snake"));
      }
    });
  }

  function drawCell(cx, cy, color) {
    ctx.fillStyle = color;
    ctx.fillRect(cx * TILE + 1, cy * TILE + 1, TILE - 2, TILE - 2);
  }

  function drawRoundedCell(cx, cy, color) {
    const x = cx * TILE + 1;
    const y = cy * TILE + 1;
    const w = TILE - 2;
    const r = 6;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + w, r);
    ctx.arcTo(x + w, y + w, x, y + w, r);
    ctx.arcTo(x, y + w, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  function getCss(varName){
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  }

  // Loop con requestAnimationFrame + acumulador para respetar FPS
  function loop(timestamp) {
    const dt = (timestamp - lastTime) / 1000; // segundos
    lastTime = timestamp;

    if (running && !gameOver) {
      accumulator += dt;
      const step = 1 / fps;
      while (accumulator >= step) {
        tick();
        accumulator -= step;
      }
    }

    draw();
    requestAnimationFrame(loop);
  }

  // Mini toast
  let toastTimer = null;
  function toast(msg){
    clearTimeout(toastTimer);
    let el = document.getElementById("toast");
    if (!el){
      el = document.createElement("div");
      el.id = "toast";
      Object.assign(el.style, {
        position:"fixed", left:"50%", bottom:"22px", transform:"translateX(-50%)",
        background:"#111827", color:"#e5e7eb", border:"1px solid #374151",
        padding:"10px 14px", borderRadius:"10px", zIndex:9999, fontWeight:"700",
        boxShadow:"0 10px 20px rgba(0,0,0,.35)"
      });
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    toastTimer = setTimeout(() => el.style.opacity = "0", 2200);
  }

  // Comienza listo para iniciar
  initSnake();
  draw();
  requestAnimationFrame(loop);
})();