/*
 * Наглядные объяснения к вопросам и конфетти.
 * Без библиотек: DOM + CSS-классы + setTimeout, звук — Web Audio API.
 *
 * API (глобальная переменная Visuals):
 *   Visuals.has(id)              — есть ли анимация для вопроса
 *   Visuals.play(id, container)  — показать анимацию в контейнере (повторный вызов — заново)
 *   Visuals.stop()               — остановить таймеры (вызывается перед перерисовкой)
 *   Visuals.confetti()           — элемент с конфетти (~2,5 с)
 *   Visuals.isSoundOn() / setSound(on)
 * При prefers-reduced-motion анимации сразу показывают итоговое состояние.
 */
var Visuals = (function () {
  var timers = [];
  var soundOn = true;
  var audioCtx = null;

  function reducedMotion() {
    return typeof window !== "undefined" && window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function later(ms, fn) {
    timers.push(setTimeout(fn, ms));
  }

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  // Шаги анимации: при reduced motion выполняются сразу все
  function sequence(steps) {
    var instant = reducedMotion();
    var t = 0;
    steps.forEach(function (s) {
      t += s.delay;
      if (instant) s.run(true);
      else later(t, function () { s.run(false); });
    });
  }

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function show(node) { node.classList.add("is-on"); }

  /* ---------- Звук ---------- */
  function beep(freq) {
    if (!soundOn) return;
    var AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try {
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq || 880, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) { /* звук не обязателен */ }
  }

  function soundToggle() {
    var btn = h("button", "v-sound");
    btn.type = "button";
    function sync() {
      btn.textContent = soundOn ? "🔊 Звук включён" : "🔇 Звук выключен";
      btn.setAttribute("aria-pressed", String(soundOn));
    }
    btn.addEventListener("click", function () { soundOn = !soundOn; sync(); });
    sync();
    return btn;
  }

  /* ---------- id 1: таблица трассировки ---------- */
  function traceTable(box) {
    var table = h("table", "v-trace");
    table.innerHTML =
      "<caption class=\"visually-hidden\">Трассировка значения переменной x</caption>" +
      "<thead><tr><th scope=\"col\">Шаг</th><th scope=\"col\">Команда</th><th scope=\"col\">x</th></tr></thead>";
    var tbody = h("tbody");

    var r1 = h("tr", "v-step");
    r1.appendChild(h("td", "v-trace__n", "1"));
    var c1 = h("td"); c1.appendChild(h("code", null, "x = 3")); r1.appendChild(c1);
    var x1 = h("td", "v-trace__x", "3"); r1.appendChild(x1);

    var r2 = h("tr", "v-step");
    r2.appendChild(h("td", "v-trace__n", "2"));
    var c2 = h("td");
    var cmd = h("code", null, "x = x + 2");
    var p1 = h("span", "v-part", " → 3 + 2");
    var p2 = h("span", "v-part", " = 5");
    c2.appendChild(cmd); c2.appendChild(p1); c2.appendChild(p2);
    r2.appendChild(c2);
    var x2 = h("td", "v-trace__x", "5"); r2.appendChild(x2);
    var x2old = h("span", "v-old", "3");
    x2.textContent = "";
    x2.appendChild(x2old);
    var x2new = h("span", "v-part v-new", "5");
    x2.appendChild(x2new);

    tbody.appendChild(r1); tbody.appendChild(r2);
    table.appendChild(tbody);
    box.appendChild(table);

    sequence([
      { delay: 150, run: function () { show(r1); x1.classList.add("is-flash"); } },
      { delay: 900, run: function () { show(r2); } },
      { delay: 700, run: function () { show(p1); } },
      { delay: 700, run: function () { show(p2); } },
      { delay: 400, run: function (instant) {
        x2old.classList.add("is-gone"); show(x2new); if (!instant) x2.classList.add("is-flash");
      } }
    ]);
  }

  /* ---------- id 2: четыре сигнала ---------- */
  function bells(box) {
    var row = h("div", "v-bells");
    row.setAttribute("aria-hidden", "true");
    var items = [];
    for (var i = 0; i < 4; i++) {
      var b = h("span", "v-bell");
      b.appendChild(h("span", "v-bell__icon", "🔔"));
      b.appendChild(h("span", "v-bell__n", String(i + 1)));
      row.appendChild(b);
      items.push(b);
    }
    var counter = h("p", "v-counter", "Сигнал 0 из 4");
    counter.setAttribute("role", "status");
    var bar = h("div", "v-tools");
    bar.appendChild(soundToggle());

    box.appendChild(row);
    box.appendChild(counter);
    box.appendChild(bar);

    var instant = reducedMotion();
    var steps = items.map(function (b, i) {
      return {
        delay: i === 0 ? 300 : 500,
        run: function () {
          show(b);
          counter.textContent = "Сигнал " + (i + 1) + " из 4";
        }
      };
    });
    steps.push({ delay: 500, run: function () {
      counter.textContent = "Повторов: 4 → сигналов: 4";
      counter.classList.add("is-done");
    } });
    sequence(steps);

    // Звук — по одному сигналу на повтор (и без анимации тоже, с теми же паузами)
    [0, 1, 2, 3].forEach(function (i) {
      var at = 300 + i * 500;
      if (instant) later(i * 500, function () { beep(880); });
      else later(at, function () { beep(880); });
    });
  }

  /* ---------- id 3: числовая прямая ---------- */
  function numberLine(box) {
    var wrap = h("div", "v-line");
    wrap.setAttribute("role", "img");
    wrap.setAttribute("aria-label", "Числовая прямая: точки 69, 70 и 71. Зона от 70 и больше — «Зачёт». 70 ≥ 70 — верно.");

    var track = h("div", "v-line__track");
    var zone = h("div", "v-line__zone");
    zone.appendChild(h("span", "v-line__zone-label", "Зачёт (≥ 70)"));
    wrap.appendChild(zone);
    wrap.appendChild(track);

    var pts = [69, 70, 71].map(function (v, i) {
      var p = h("div", "v-pt" + (v === 70 ? " v-pt--key" : ""));
      p.style.left = (20 + i * 30) + "%";
      p.appendChild(h("span", "v-pt__dot"));
      p.appendChild(h("span", "v-pt__val", String(v)));
      wrap.appendChild(p);
      return p;
    });
    var note = h("div", "v-line__note", "70 ≥ 70 — верно");
    wrap.appendChild(note);
    box.appendChild(wrap);

    sequence([
      { delay: 100, run: function () { show(track); } },
      { delay: 450, run: function () { show(pts[0]); } },
      { delay: 180, run: function () { show(pts[1]); } },
      { delay: 180, run: function () { show(pts[2]); } },
      { delay: 450, run: function () { show(zone); } },
      { delay: 800, run: function () { pts[1].classList.add("is-hit"); show(note); } }
    ]);
  }

  var builders = { 1: traceTable, 2: bells, 3: numberLine };

  function has(id) { return Object.prototype.hasOwnProperty.call(builders, id); }

  function play(id, container) {
    stop();
    container.textContent = "";
    if (!has(id)) return;
    var box = h("div", "v-box");
    container.appendChild(box);
    builders[id](box);
  }

  /* ---------- Конфетти (2–3 с) ---------- */
  function confetti() {
    var colors = ["#4f46e5", "#7c3aed", "#db2777", "#10b981", "#f59e0b", "#0ea5e9"];
    var box = h("div", "confetti");
    box.setAttribute("aria-hidden", "true");
    if (reducedMotion()) return box;
    for (var i = 0; i < 40; i++) {
      var piece = h("i");
      var delay = Math.random() * 0.5;
      var dur = 1.8 + Math.random() * 0.7; // итого не больше ~3 с
      piece.style.left = (Math.random() * 100).toFixed(1) + "%";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = delay.toFixed(2) + "s";
      piece.style.animationDuration = dur.toFixed(2) + "s";
      piece.style.setProperty("--drift", ((Math.random() - 0.5) * 120).toFixed(0) + "px");
      if (i % 3 === 0) piece.style.borderRadius = "50%";
      box.appendChild(piece);
    }
    later(3200, function () { if (box.parentNode) box.parentNode.removeChild(box); });
    return box;
  }

  return {
    has: has,
    play: play,
    stop: stop,
    confetti: confetti,
    isSoundOn: function () { return soundOn; },
    setSound: function (on) { soundOn = !!on; }
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = { Visuals: Visuals };
}
