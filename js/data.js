/* Вопросы тренажёра по алгоритмам. */
var QUESTIONS = [
  {
    id: 1,
    text: "x = 3, затем x = x + 2. Чему равно x?",
    options: ["3", "5", "6"],
    correct: 1,
    explanation: "К прежнему значению 3 прибавили 2."
  },
  {
    id: 2,
    text: "Сколько раз прозвучит сигнал по команде «повторить 4 раза: подать сигнал»?",
    options: ["1", "3", "4"],
    correct: 2,
    explanation: "На каждом из четырёх повторов звучит один сигнал."
  },
  {
    id: 3,
    text: "Зачёт дают при балле ≥ 70. Что получит ученик с 70 баллами?",
    options: ["Зачёт", "Незачёт"],
    correct: 0,
    explanation: "Знак ≥ включает равенство."
  }
];

if (typeof module !== "undefined" && module.exports) {
  module.exports = { QUESTIONS: QUESTIONS };
}
