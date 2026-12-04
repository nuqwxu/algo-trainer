/*
 * Интерфейс: render() перерисовывает экран по trainer.getState().
 * Каждое действие пользователя → метод тренажёра → render().
 */
(function () {
  var trainer = createTrainer(QUESTIONS);

  var screenEl = document.getElementById("screen");
  var historyEl = document.getElementById("history");
  var liveEl = document.getElementById("live");
  var restartBtn = document.getElementById("restart");

  var LETTERS = ["А", "Б", "В", "Г", "Д", "Е"];
  var lastPhaseKey = "";

  // Подсказки — состояние экрана, а не тренажёра: на баллы не влияют
  var MAX_HINTS = 3;
  var hintLevel = 0;
  var hintKey = null;

  function hintsFor(id) {
    for (var i = 0; i < QUESTIONS.length; i++) {
      if (QUESTIONS[i].id === id) return (QUESTIONS[i].hints || []).slice(0, MAX_HINTS);
    }
    return [];
  }

  function restartAll() {
    hintKey = null;
    trainer.restart();
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        var v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === "className") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k.indexOf("on") === 0) node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? "" : v);
      }
    }
    (children || []).forEach(function (c) {
      if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function act(fn) {
    return function () { fn(); render(); };
  }

  function roundLabel(round) {
    return round.type === "main" ? "Основная попытка" : "Повтор № " + round.number;
  }

  function announce(text) {
    liveEl.textContent = "";
    // небольшая задержка, чтобы скринридер заметил смену текста
    setTimeout(function () { liveEl.textContent = text; }, 30);
  }

  function renderMeta(st) {
    var pct = Math.round((st.round.index + (st.phase === "feedback" ? 1 : 0)) / st.round.total * 100);
    return [
      el("div", { className: "meta" }, [
        el("span", { className: "chip" + (st.round.type === "retry" ? " chip--retry" : ""), text: roundLabel(st.round) }),
        el("span", { className: "progress-text", text: "Вопрос " + (st.round.index + 1) + " из " + st.round.total })
      ]),
      el("div", {
        className: "progress", role: "progressbar", "aria-label": "Прогресс раунда",
        "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct)
      }, [el("div", { className: "progress__bar", style: "width:" + pct + "%" })])
    ];
  }

  function renderOptions(st) {
    var isFeedback = st.phase === "feedback";
    var items = st.question.options.map(function (opt, i) {
      var cls = "option";
      var mark = "";
      if (isFeedback) {
        if (i === st.feedback.correctOption) { cls += " is-correct"; mark = "✓ верный"; }
        else if (i === st.selected) { cls += " is-wrong"; mark = "✗ ваш ответ"; }
        else cls += " is-dim";
      } else if (i === st.selected) {
        cls += " is-selected";
      }
      var btn = el("button", {
        type: "button",
        className: cls,
        "aria-pressed": isFeedback ? null : String(i === st.selected),
        disabled: isFeedback,
        "data-index": String(i),
        onclick: isFeedback ? null : act(function () { trainer.select(i); })
      }, [
        el("span", { className: "option__key", "aria-hidden": "true", text: LETTERS[i] || String(i + 1) }),
        el("span", { className: "option__text", text: opt }),
        mark ? el("span", { className: "option__mark", text: mark }) : null
      ]);
      return el("li", null, [btn]);
    });
    return el("ul", { className: "options", role: "list", "aria-label": "Варианты ответа" }, items);
  }

  function renderQuestion(st) {
    var nodes = renderMeta(st);
    nodes.push(el("h1", { id: "screen-title", className: "question", text: st.question.text }));
    nodes.push(renderOptions(st));

    if (st.phase === "question") {
      nodes.push(el("div", { className: "actions" }, [
        el("button", {
          type: "button", id: "confirm", className: "btn btn--primary",
          disabled: st.selected === null,
          onclick: act(trainer.confirm)
        }, ["Подтвердить"])
      ]));
      if (st.selected === null) {
        nodes.push(el("p", { className: "hint", text: "Выберите вариант ответа, чтобы подтвердить." }));
      }
      var hints = hintsFor(st.question.id);
      if (hints.length) nodes.push(renderHints(hints));
    } else {
      var ok = st.feedback.isCorrect;
      var hasVisual = typeof Visuals !== "undefined" && Visuals.has(st.question.id);
      var visualBox = hasVisual ? el("div", { className: "feedback__visual", id: "visual" }) : null;
      var showBtn = hasVisual ? el("button", {
        type: "button", id: "show-visual", className: "btn-visual", "aria-controls": "visual"
      }, ["▶ Покажи наглядно"]) : null;
      if (showBtn) {
        var qid = st.question.id;
        // Анимация — локальное состояние экрана, тренажёр не меняется, render() не нужен
        showBtn.addEventListener("click", function () {
          Visuals.play(qid, visualBox);
          showBtn.textContent = "↻ Показать ещё раз";
        });
      }
      nodes.push(el("div", { className: "feedback " + (ok ? "feedback--ok" : "feedback--bad") }, [
        el("p", { className: "feedback__title", text: ok ? "Верно!" : "Неверно" }),
        el("div", { className: "feedback__row" }, [
          el("p", { className: "feedback__text", text: st.feedback.explanation }),
          showBtn
        ]),
        visualBox
      ]));
      var isLast = st.round.index === st.round.total - 1;
      nodes.push(el("div", { className: "actions" }, [
        el("button", {
          type: "button", id: "next", className: "btn btn--primary",
          onclick: act(trainer.next)
        }, [isLast ? "Дальше: итог раунда" : "Дальше"])
      ]));
    }
    return nodes;
  }

  function renderHints(hints) {
    var levels = ["Намёк", "Наводящий вопрос", "Разбор"];
    var all = hintLevel >= hints.length;
    var btn = el("button", {
      type: "button", id: "hint-btn", className: "btn-hint", "aria-controls": "hints",
      disabled: all,
      onclick: function () {
        if (hintLevel < hints.length) hintLevel++;
        render();
        var b = document.getElementById("hint-btn");
        var last = document.getElementById("hint-" + hintLevel);
        if (b && !b.disabled) b.focus(); else if (last) last.focus();
      }
    }, [all ? "💡 Все подсказки открыты" : "💡 Подсказка"]);
    var count = el("span", { className: "hints__count", text: hintLevel + " из " + hints.length });

    var list = el("ol", { className: "hints__list", id: "hints", "aria-live": "polite" },
      hints.slice(0, hintLevel).map(function (text, i) {
        return el("li", { className: "hints__item", id: "hint-" + (i + 1), tabindex: "-1" }, [
          el("span", { className: "hints__level", text: "Подсказка " + (i + 1) + " · " + (levels[i] || "") }),
          el("p", { className: "hints__text", text: text })
        ]);
      }));
    return el("div", { className: "hints" }, [
      el("div", { className: "hints__bar" }, [btn, count]),
      list
    ]);
  }

  function renderRoundResult(st) {
    var r = st.roundResult;
    var mistakes = r.total - r.correct;
    return [
      el("div", { className: "result" }, [
        el("p", { className: "result__label", text: "Итог: " + roundLabel(st.round) }),
        el("h1", { id: "screen-title", className: "result__score" }, [
          String(r.correct), el("small", { text: " из " }), String(r.total)
        ]),
        el("p", { className: "result__text", text: "Ошибок: " + mistakes + ". Повторите только те вопросы, где ошиблись." }),
        el("div", { className: "actions" }, [
          st.canRetry ? el("button", {
            type: "button", id: "retry", className: "btn btn--primary",
            onclick: act(trainer.startRetry)
          }, ["Повторить ошибки"]) : null
        ])
      ])
    ];
  }

  function renderFinished(st) {
    var r = st.roundResult;
    var attempts = st.history.length;
    var text = attempts === 1
      ? "Все ответы верны с первой попытки. Отличная работа!"
      : "Вы исправили все ошибки. Попыток: " + attempts + ". Отличная работа!";
    return [
      el("div", { className: "result" }, [
        typeof Visuals !== "undefined" ? Visuals.confetti() : null,
        el("p", { className: "result__emoji", "aria-hidden": "true", text: "🎉" }),
        el("h1", { id: "screen-title", className: "finished-title", text: "Поздравляем! Тренажёр пройден" }),
        r ? el("p", { className: "result__score" }, [
          String(r.correct), el("small", { text: " из " }), String(r.total)
        ]) : null,
        el("p", { className: "result__text", text: text }),
        el("div", { className: "actions" }, [
          el("button", { type: "button", id: "again", className: "btn btn--primary", onclick: act(restartAll) }, ["Пройти ещё раз"])
        ])
      ])
    ];
  }

  function renderHistory(st) {
    historyEl.textContent = "";
    if (st.history.length === 0) {
      historyEl.appendChild(el("p", { className: "history__empty", text: "Пока нет завершённых раундов." }));
      return;
    }
    historyEl.appendChild(el("ol", { className: "history__list", role: "list" }, st.history.map(function (h) {
      return el("li", { className: "history__item" }, [
        el("span", { text: h.label }),
        el("span", {
          className: "history__score" + (h.correct === h.total ? " is-full" : ""),
          text: h.correct + "/" + h.total,
          "aria-label": h.correct + " из " + h.total
        })
      ]);
    })));
  }

  function moveFocus(st, phaseKey) {
    var target = null;
    if (st.phase === "question") {
      target = phaseKey === lastPhaseKey
        ? screenEl.querySelector('.option[data-index="' + st.selected + '"]')
        : screenEl.querySelector(".option");
    } else if (st.phase === "feedback") target = document.getElementById("next");
    else if (st.phase === "roundResult") target = document.getElementById("retry");
    else if (st.phase === "finished") target = document.getElementById("again");
    if (target) target.focus();
  }

  function render() {
    if (typeof Visuals !== "undefined") Visuals.stop();
    var st = trainer.getState();
    var qKey = st.round.type + st.round.number + "|" + st.round.index;
    if (qKey !== hintKey) { hintKey = qKey; hintLevel = 0; } // новый вопрос — подсказки сброшены
    var phaseKey = st.phase + "|" + st.round.type + st.round.number + "|" + st.round.index;
    var nodes;

    if (st.phase === "question" || st.phase === "feedback") nodes = renderQuestion(st);
    else if (st.phase === "roundResult") nodes = renderRoundResult(st);
    else nodes = renderFinished(st);

    screenEl.textContent = "";
    nodes.forEach(function (n) { if (n) screenEl.appendChild(n); });
    renderHistory(st);

    if (phaseKey !== lastPhaseKey) {
      if (st.phase === "feedback") {
        announce((st.feedback.isCorrect ? "Верно! " : "Неверно. ") + st.feedback.explanation);
      } else if (st.phase === "roundResult") {
        announce("Результат раунда: " + st.roundResult.correct + " из " + st.roundResult.total + ".");
      } else if (st.phase === "finished") {
        announce("Поздравляем! Тренажёр пройден. Результат: " + st.roundResult.correct + " из " + st.roundResult.total + ".");
      }
    }

    if (lastPhaseKey !== "") moveFocus(st, phaseKey);
    lastPhaseKey = phaseKey;
  }

  restartBtn.addEventListener("click", act(restartAll));

  // Быстрые клавиши: 1–9 — выбрать вариант
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (screenEl.closest("[hidden]")) return; // тренажёр сейчас не на экране
    var st = trainer.getState();
    if (st.phase !== "question") return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= st.question.options.length) {
      trainer.select(n - 1);
      render();
    }
  });

  render();
})();
