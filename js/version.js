/* Версия сайта. Обновляйте вручную перед релизом: number — семантическая версия, sha — короткий SHA коммита. */
var VERSION = { number: "1.4.0", sha: "e3fc22c" };

if (typeof module !== "undefined" && module.exports) {
  module.exports = { VERSION: VERSION };
}
