export function createScreen(canvas, player, onRestart = () => {}) {
  const overlay = document.getElementById("overlay");
  const hud = document.getElementById("hud");
  const start = document.getElementById("start");
  const pointerStart = document.getElementById("pointer-start");
  const title = document.getElementById("screen-title");
  const intro = document.getElementById("screen-intro");
  const status = document.getElementById("status");
  let mode = null;
  let pendingPointer = false;
  let finished = false;

  function enter(nextMode) {
    if (finished) { onRestart(); finished = false; }
    mode = nextMode;
    player.setMode(mode);
    overlay.hidden = true;
    hud.hidden = false;
  }
  function pause() {
    mode = null;
    pendingPointer = false;
    player.setMode(null);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    overlay.hidden = false;
    hud.hidden = true;
    title.textContent = "Пауза";
    intro.textContent = "Игра приостановлена. Выбери способ управления, чтобы продолжить.";
    start.textContent = "Продолжить с клавиатурой";
    pointerStart.textContent = "Продолжить с мышью или трекпадом";
    status.textContent = "Стрелки работают в обоих режимах.";
    start.focus();
  }
  start.addEventListener("click", () => enter("keyboard"));
  pointerStart.addEventListener("click", async () => {
    try {
      if (!canvas.requestPointerLock) throw new Error("Pointer lock unavailable");
      pendingPointer = true;
      await canvas.requestPointerLock();
    } catch (_) {
      pendingPointer = false;
      status.textContent = "Не удалось захватить указатель. Можно играть клавиатурой.";
    }
  });
  document.addEventListener("pointerlockerror", () => {
    pendingPointer = false;
    status.textContent = "Не удалось захватить указатель. Можно играть клавиатурой.";
  });
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === canvas) {
      if (pendingPointer && document.hasFocus() && !document.hidden) {
        pendingPointer = false;
        enter("pointer");
      } else {
        document.exitPointerLock();
      }
    } else {
      pendingPointer = false;
      if (mode === "pointer") pause();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.code === "Escape" && mode) {
      event.preventDefault();
      pause();
    }
  });
  window.addEventListener("blur", () => { if (mode || pendingPointer) pause(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (mode || pendingPointer)) pause();
  });
  return {
    isPlaying: () => mode !== null,
    pause: () => { if (mode) pause(); },
    startTest() {
      onRestart();
      finished = false;
      enter("keyboard");
    },
    finish(result) {
      finished = true;
      mode = null;
      pendingPointer = false;
      player.setMode(null);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      overlay.hidden = false;
      hud.hidden = true;
      title.textContent = result.won ? "Победа" : "Игра окончена";
      intro.textContent = "Счёт " + result.score + " · Рекорд " + result.best;
      status.textContent = "Начни новую игру с первой волны.";
      start.textContent = "Ещё раз";
      pointerStart.textContent = "Ещё раз с мышью или трекпадом";
      start.focus();
    },
    fail(message) {
      status.textContent = message;
      start.disabled = true;
      pointerStart.disabled = true;
    }
  };
}
