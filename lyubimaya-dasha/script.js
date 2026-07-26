const revealItems = document.querySelectorAll("[data-reveal]");

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      entry.target.setAttribute("data-revealed", "");
      observer.unobserve(entry.target);
    });
  },
  { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
);

revealItems.forEach((el) => observer.observe(el));

document.querySelectorAll(".bubble--echo").forEach((el) => {
  el.addEventListener("mouseenter", () => {
    el.style.transform = "scale(1.02)";
    el.style.opacity = "1";
  });
  el.addEventListener("mouseleave", () => {
    el.style.transform = "";
    el.style.opacity = "";
  });
});

/* —— Mini-game: catch flowers for Dasha —— */
(() => {
  const stage = document.getElementById("game-stage");
  const table = document.getElementById("game-table");
  const overlay = document.getElementById("game-overlay");
  const startBtn = document.getElementById("game-start");
  const scoreEl = document.getElementById("game-score");
  const livesEl = document.getElementById("game-lives");
  const noteEl = document.getElementById("game-note");

  if (!stage || !table || !overlay || !startBtn) return;

  const TARGET = 12;
  const flowers = ["🌸", "💐", "🌷", "🌹", "🌺"];
  const bad = ["🥟"];

  let running = false;
  let score = 0;
  let lives = 3;
  let tableX = 0.5;
  let keys = { left: false, right: false };
  let spawnTimer = 0;
  let lastTs = 0;
  let raf = 0;
  let items = [];
  let pointerActive = false;

  function setHud() {
    scoreEl.textContent = String(score);
    livesEl.textContent = String(lives);
  }

  function showOverlay(title, hint, btnText) {
    overlay.classList.remove("is-hidden");
    overlay.querySelector(".game__title").textContent = title;
    overlay.querySelector(".game__hint").textContent = hint;
    startBtn.textContent = btnText;
  }

  function clearItems() {
    items.forEach((item) => item.el.remove());
    items = [];
  }

  function spawn() {
    const rect = stage.getBoundingClientRect();
    const isBad = Math.random() < 0.22;
    const el = document.createElement("div");
    el.className = "game__item" + (isBad ? " is-bad" : "");
    el.textContent = isBad
      ? bad[0]
      : flowers[Math.floor(Math.random() * flowers.length)];
    const x = 0.08 + Math.random() * 0.84;
    stage.appendChild(el);
    items.push({
      el,
      x,
      y: -40,
      speed: (isBad ? 160 : 120) + Math.random() * 90 + score * 4,
      bad: isBad,
      size: 36,
    });
    el.style.transform = `translate(${x * rect.width}px, ${-40}px) translateX(-50%)`;
  }

  function endGame(won) {
    running = false;
    cancelAnimationFrame(raf);
    clearItems();
    if (won) {
      noteEl.textContent = "ЭТО ОЧЕНЬ МИЛО, СПАСИБО 🫶";
      showOverlay("Доставлено 💐", "Цветочки красуются на милом столике", "Ещё раз");
    } else {
      noteEl.textContent = "Пельмени победили… но Даша всё равно ждёт дома";
      showOverlay("Почти…", "Пельмени снова устроили хаос", "Попробовать ещё");
    }
  }

  function tick(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.033, (ts - lastTs) / 1000);
    lastTs = ts;

    const rect = stage.getBoundingClientRect();
    const speed = 1.35;

    if (keys.left) tableX -= speed * dt;
    if (keys.right) tableX += speed * dt;
    tableX = Math.max(0.08, Math.min(0.92, tableX));
    table.style.left = `${tableX * 100}%`;

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawn();
      spawnTimer = Math.max(0.45, 1.05 - score * 0.04);
    }

    const tableHalf = (table.offsetWidth * 0.55) / rect.width;
    const catchY = rect.height - 70;

    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      item.y += item.speed * dt;
      item.el.style.transform = `translate(${item.x * rect.width}px, ${item.y}px) translateX(-50%)`;

      const caught =
        item.y >= catchY &&
        item.y <= catchY + 50 &&
        Math.abs(item.x - tableX) < tableHalf;

      if (caught) {
        item.el.remove();
        items.splice(i, 1);
        if (item.bad) {
          lives -= 1;
          setHud();
          if (lives <= 0) {
            endGame(false);
            return;
          }
        } else {
          score += 1;
          setHud();
          if (score >= TARGET) {
            endGame(true);
            return;
          }
        }
        continue;
      }

      if (item.y > rect.height + 20) {
        item.el.remove();
        items.splice(i, 1);
        if (!item.bad) {
          lives -= 1;
          setHud();
          if (lives <= 0) {
            endGame(false);
            return;
          }
        }
      }
    }

    raf = requestAnimationFrame(tick);
  }

  function startGame() {
    score = 0;
    lives = 3;
    tableX = 0.5;
    spawnTimer = 0.4;
    lastTs = 0;
    clearItems();
    setHud();
    table.style.left = "50%";
    overlay.classList.add("is-hidden");
    noteEl.textContent = "Лови цветочки. Пельмени — мимо!";
    running = true;
    stage.focus({ preventScroll: true });
    raf = requestAnimationFrame(tick);
  }

  startBtn.addEventListener("click", startGame);

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      keys.left = true;
      if (running) e.preventDefault();
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      keys.right = true;
      if (running) e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  });

  function pointerToX(clientX) {
    const rect = stage.getBoundingClientRect();
    tableX = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
    table.style.left = `${tableX * 100}%`;
  }

  stage.addEventListener("pointerdown", (e) => {
    if (!running && e.target === startBtn) return;
    pointerActive = true;
    stage.setPointerCapture(e.pointerId);
    pointerToX(e.clientX);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!pointerActive) return;
    pointerToX(e.clientX);
  });

  stage.addEventListener("pointerup", () => {
    pointerActive = false;
  });
  stage.addEventListener("pointercancel", () => {
    pointerActive = false;
  });
})();
