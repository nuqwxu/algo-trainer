/*
 * Сценарии тестов тренажёра — общие для Node (tests/trainer.test.js)
 * и браузера (tests.html). Один источник: одинаковые проверки в обоих местах.
 *
 * defineScenarios(test, assert, QUESTIONS, createTrainer)
 *   test(name, fn)  — регистрирует проверку
 *   assert          — встроенный assert Node или совместимый tests/assert-lite.js
 */
function defineScenarios(test, assert, QUESTIONS, createTrainer) {
  // Отвечает на текущий вопрос вариантом с указанным текстом и переходит дальше.
  function answer(t, text) {
    var st = t.getState();
    assert.strictEqual(st.phase, "question", "ожидалась фаза question");
    var i = st.question.options.indexOf(text);
    assert.ok(i >= 0, "нет варианта «" + text + "»");
    t.select(i);
    t.confirm();
    t.next();
  }

  function makeTwoOfThree() {
    var t = createTrainer(QUESTIONS);
    answer(t, "5");
    answer(t, "3");
    answer(t, "Зачёт");
    return t;
  }

  test("1) «5», «3», «Зачёт» → 2 из 3, в повторе только вопрос о сигналах", function () {
    var t = makeTwoOfThree();
    var st = t.getState();
    assert.strictEqual(st.phase, "roundResult");
    assert.deepStrictEqual(st.roundResult, { correct: 2, total: 3 });
    assert.strictEqual(st.canRetry, true);
    assert.deepStrictEqual(st.history, [{ label: "Основная попытка", correct: 2, total: 3 }]);

    t.startRetry();
    st = t.getState();
    assert.strictEqual(st.phase, "question");
    assert.strictEqual(st.round.type, "retry");
    assert.strictEqual(st.round.number, 1);
    assert.strictEqual(st.round.total, 1);
    assert.strictEqual(st.question.id, 2);
  });

  test("2) в повторе «4» → 1 из 1, основная попытка в истории 2/3, finished", function () {
    var t = makeTwoOfThree();
    t.startRetry();
    answer(t, "4");
    var st = t.getState();
    assert.strictEqual(st.phase, "finished");
    assert.deepStrictEqual(st.roundResult, { correct: 1, total: 1 });
    assert.strictEqual(st.canRetry, false);
    assert.deepStrictEqual(st.history, [
      { label: "Основная попытка", correct: 2, total: 3 },
      { label: "Повтор № 1", correct: 1, total: 1 }
    ]);
  });

  test("3) restart, всё верно → 3 из 3, finished", function () {
    var t = makeTwoOfThree();
    t.restart();
    var st = t.getState();
    assert.strictEqual(st.phase, "question");
    assert.deepStrictEqual(st.history, []);
    answer(t, "5");
    answer(t, "4");
    answer(t, "Зачёт");
    st = t.getState();
    assert.strictEqual(st.phase, "finished");
    assert.deepStrictEqual(st.roundResult, { correct: 3, total: 3 });
    assert.strictEqual(st.canRetry, false);
    assert.deepStrictEqual(st.history, [{ label: "Основная попытка", correct: 3, total: 3 }]);
  });

  test("4) 2/3, повтор «3», затем «4» → история 2/3, 0/1, 1/1, finished", function () {
    var t = makeTwoOfThree();
    t.startRetry();
    answer(t, "3");
    var st = t.getState();
    assert.strictEqual(st.phase, "roundResult");
    assert.deepStrictEqual(st.roundResult, { correct: 0, total: 1 });
    assert.strictEqual(st.canRetry, true);

    t.startRetry();
    st = t.getState();
    assert.strictEqual(st.round.number, 2);
    assert.strictEqual(st.question.id, 2);
    answer(t, "4");
    st = t.getState();
    assert.strictEqual(st.phase, "finished");
    assert.deepStrictEqual(st.history, [
      { label: "Основная попытка", correct: 2, total: 3 },
      { label: "Повтор № 1", correct: 0, total: 1 },
      { label: "Повтор № 2", correct: 1, total: 1 }
    ]);
  });

  test("5) confirm без выбора не меняет состояние; двойной confirm не засчитывает дважды", function () {
    var t = createTrainer(QUESTIONS);
    var before = t.getState();
    t.confirm();
    assert.deepStrictEqual(t.getState(), before);

    t.select(1); // «5» — верно
    t.confirm();
    var afterFirst = t.getState();
    assert.strictEqual(afterFirst.phase, "feedback");
    assert.strictEqual(afterFirst.feedback.isCorrect, true);

    t.confirm();             // повторное подтверждение
    t.select(0);             // попытка сменить выбор после confirm
    assert.deepStrictEqual(t.getState(), afterFirst);

    t.next();
    answer(t, "1"); // неверно
    answer(t, "Незачёт"); // неверно
    assert.deepStrictEqual(t.getState().roundResult, { correct: 1, total: 3 });
  });

  test("next() вне фазы feedback ничего не делает", function () {
    var t = createTrainer(QUESTIONS);
    var before = t.getState();
    t.next();
    t.startRetry();
    assert.deepStrictEqual(t.getState(), before);
  });

  test("у каждого вопроса 3 подсказки, подсказки не попадают в getState", function () {
    QUESTIONS.forEach(function (q) {
      assert.ok(Array.isArray(q.hints) && q.hints.length === 3, "вопрос " + q.id);
      q.hints.forEach(function (h) { assert.ok(typeof h === "string" && h.length > 0); });
    });
    var st = createTrainer(QUESTIONS).getState();
    assert.deepStrictEqual(Object.keys(st.question).sort(), ["id", "options", "text"]);
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { defineScenarios: defineScenarios };
}
