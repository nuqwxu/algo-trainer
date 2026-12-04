/*
 * Логика тренажёра без DOM.
 * createTrainer(questions) возвращает объект с действиями и getState().
 */
function createTrainer(questions) {
  var source = questions.slice();
  var s; // внутреннее состояние

  function startRound(type, number, list) {
    s.phase = "question";
    s.roundType = type;
    s.roundNumber = number;
    s.list = list;
    s.index = 0;
    s.selected = null;
    s.feedback = null;
    s.correctCount = 0;
    s.wrong = [];
    s.roundResult = null;
  }

  function restart() {
    s = { history: [], retryCount: 0 };
    startRound("main", 0, source.slice());
  }

  function current() {
    return s.list[s.index] || null;
  }

  function select(i) {
    if (s.phase !== "question") return;
    var q = current();
    if (!q || typeof i !== "number" || i < 0 || i >= q.options.length || i % 1 !== 0) return;
    s.selected = i;
  }

  function confirm() {
    if (s.phase !== "question" || s.selected === null) return;
    var q = current();
    var isCorrect = s.selected === q.correct;
    if (isCorrect) s.correctCount++;
    else s.wrong.push(q);
    s.feedback = {
      isCorrect: isCorrect,
      correctOption: q.correct,
      explanation: q.explanation
    };
    s.phase = "feedback";
  }

  function next() {
    if (s.phase !== "feedback") return;
    if (s.index < s.list.length - 1) {
      s.index++;
      s.selected = null;
      s.feedback = null;
      s.phase = "question";
      return;
    }
    s.roundResult = { correct: s.correctCount, total: s.list.length };
    s.history.push({
      label: s.roundType === "main" ? "Основная попытка" : "Повтор № " + s.roundNumber,
      correct: s.correctCount,
      total: s.list.length
    });
    s.selected = null;
    s.feedback = null;
    s.phase = s.wrong.length > 0 ? "roundResult" : "finished";
  }

  function startRetry() {
    if (s.phase !== "roundResult" || s.wrong.length === 0) return;
    s.retryCount++;
    startRound("retry", s.retryCount, s.wrong.slice());
  }

  function getState() {
    var inRound = s.phase === "question" || s.phase === "feedback";
    var q = inRound ? current() : null;
    return {
      phase: s.phase,
      round: {
        type: s.roundType,
        number: s.roundNumber,
        index: s.index,
        total: s.list.length
      },
      question: q ? { id: q.id, text: q.text, options: q.options.slice() } : null,
      selected: s.selected,
      feedback: s.feedback ? {
        isCorrect: s.feedback.isCorrect,
        correctOption: s.feedback.correctOption,
        explanation: s.feedback.explanation
      } : null,
      roundResult: s.roundResult ? { correct: s.roundResult.correct, total: s.roundResult.total } : null,
      canRetry: s.phase === "roundResult" && s.wrong.length > 0,
      history: s.history.map(function (h) {
        return { label: h.label, correct: h.correct, total: h.total };
      })
    };
  }

  restart();

  return {
    restart: restart,
    select: select,
    confirm: confirm,
    next: next,
    startRetry: startRetry,
    getState: getState
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { createTrainer: createTrainer };
}
