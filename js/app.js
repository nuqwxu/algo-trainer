/*
 * Навигация по сайту: главное меню и переключение экранов по адресу (#trainer).
 * Хэш-маршруты работают и при открытии файла двойным кликом, и на GitHub Pages.
 */
(function () {
  var views = {
    home: document.getElementById("view-home"),
    trainer: document.getElementById("view-trainer")
  };
  var toggle = document.getElementById("nav-toggle");
  var header = document.querySelector(".site-header");
  var links = document.querySelectorAll(".site-nav__link");
  var current = null;

  function setMenu(open) {
    header.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  function route() {
    var hash = location.hash.replace(/^#\/?/, "");
    var name = hash === "trainer" ? "trainer" : "home";
    var changed = name !== current;

    Object.keys(views).forEach(function (k) { views[k].hidden = k !== name; });
    document.title = name === "trainer" ? "Тренажёр — АлгоТренажёр" : "Тренажёр по алгоритмам";

    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute("href").slice(1);
      var active = name === "trainer" ? href === "trainer" : href === hash;
      if (active) links[i].setAttribute("aria-current", "page");
      else links[i].removeAttribute("aria-current");
    }

    setMenu(false);

    if (name === "trainer") {
      window.scrollTo(0, 0);
      if (changed && current !== null) document.getElementById("screen").focus();
    } else {
      var target = hash ? document.getElementById(hash) : null;
      if (target) {
        target.scrollIntoView();
        var heading = target.querySelector("h2");
        if (heading && current !== null) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
      } else {
        window.scrollTo(0, 0);
        if (changed && current !== null) document.getElementById("main").focus({ preventScroll: true });
      }
    }
    current = name;
  }

  toggle.addEventListener("click", function () {
    setMenu(!header.classList.contains("is-open"));
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  // Повторный клик по той же ссылке (хэш не меняется) — всё равно прокрутить
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute("href") === (location.hash || "#")) route();
  });

  window.addEventListener("hashchange", route);
  route();
})();
