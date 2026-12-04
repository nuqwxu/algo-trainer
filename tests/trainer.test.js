/* Запуск: node tests/trainer.test.js
 * Сценарии лежат в tests/scenarios.js — те же запускает страница tests.html.
 * Используется только встроенный модуль assert. */
var assert = require("assert");
var QUESTIONS = require("../js/data.js").QUESTIONS;
var createTrainer = require("../js/trainer.js").createTrainer;
var defineScenarios = require("./scenarios.js").defineScenarios;

var passed = 0;
var failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("  ✓ " + name);
  } catch (e) {
    failed++;
    console.log("  ✗ " + name);
    console.log("    " + e.message);
  }
}

console.log("Тесты тренажёра:");
defineScenarios(test, assert, QUESTIONS, createTrainer);

console.log("\nИтого: пройдено " + passed + ", упало " + failed);
if (failed > 0) process.exit(1);
