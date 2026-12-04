/*
 * Навигация по сайту: главное меню и переключение экранов по адресу (#trainer).
 * Хэш-маршруты работают и при открытии файла двойным кликом, и на GitHub Pages.
 */
(function () {
  document.documentElement.classList.add("js");

  // Плавное появление блоков при прокрутке
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    for (var r = 0; r < revealEls.length; r++) io.observe(revealEls[r]);
  } else {
    for (var r2 = 0; r2 < revealEls.length; r2++) revealEls[r2].classList.add("is-visible");
  }

  // Версия в подвале (константа VERSION из js/version.js)
  var versionEl = document.getElementById("app-version");
  if (versionEl && typeof VERSION !== "undefined") {
    var link = document.createElement("a");
    link.href = "https://github.com/nuqwxu/algo-trainer/commit/" + VERSION.sha;
    link.textContent = VERSION.sha;
    versionEl.appendChild(document.createTextNode("Версия " + VERSION.number + " · "));
    versionEl.appendChild(link);
  }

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
    document.title = name === "trainer"
      ? "Тренажёр — АлгоТренажёр"
      : "АлгоТренажёр — алгоритмы для школьников: переменные, циклы, условия";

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

  // Волна от точки нажатия на кнопках (делегирование: работает и для перерисованных кнопок)
  var RIPPLE = ".btn, .option, .btn-visual, .btn-hint, .v-sound, .nav-toggle";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("pointerdown", function (e) {
    if (reduce && reduce.matches) return;
    var host = e.target.closest && e.target.closest(RIPPLE);
    if (!host || host.disabled) return;
    var rect = host.getBoundingClientRect();
    var size = Math.max(rect.width, rect.height) * 2;
    var x = (e.clientX || rect.left + rect.width / 2) - rect.left - size / 2;
    var y = (e.clientY || rect.top + rect.height / 2) - rect.top - size / 2;
    var wave = document.createElement("span");
    wave.className = "ripple";
    wave.setAttribute("aria-hidden", "true");
    wave.style.cssText = "width:" + size + "px;height:" + size + "px;left:" + x + "px;top:" + y + "px";
    host.appendChild(wave);
    setTimeout(function () { if (wave.parentNode) wave.parentNode.removeChild(wave); }, 650);
  });

  window.addEventListener("hashchange", route);
  route();
})();
