/*
 * Минимальная замена модуля assert для браузера (tests.html).
 * Поддерживает то, что используют сценарии: ok, strictEqual, deepStrictEqual.
 */
var assertLite = (function () {
  function fail(message, fallback) {
    var e = new Error(message || fallback);
    e.name = "AssertionError";
    throw e;
  }

  function show(v) {
    try { return JSON.stringify(v); } catch (e) { return String(v); }
  }

  function deepEqual(a, b) {
    if (a === b) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) {
      return a !== a && b !== b; // NaN
    }
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var i = 0; i < ka.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(b, ka[i])) return false;
      if (!deepEqual(a[ka[i]], b[ka[i]])) return false;
    }
    return true;
  }

  return {
    ok: function (value, message) {
      if (!value) fail(message, "Ожидалось истинное значение, получено " + show(value));
    },
    strictEqual: function (actual, expected, message) {
      if (actual !== expected) fail(message, "Ожидалось " + show(expected) + ", получено " + show(actual));
    },
    deepStrictEqual: function (actual, expected, message) {
      if (!deepEqual(actual, expected)) fail(message, "Ожидалось " + show(expected) + ",\nполучено " + show(actual));
    }
  };
})();
