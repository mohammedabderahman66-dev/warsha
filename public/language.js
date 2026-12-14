(function () {
  "use strict";
  var key = "warsha-language";
  var language = "ar";
  try { language = localStorage.getItem(key) === "en" ? "en" : "ar"; } catch (_) {}

  function apply(next, save) {
    language = next === "en" ? "en" : "ar";
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-ar][data-en]").forEach(function (node) {
      node.textContent = node.getAttribute("data-" + language);
    });
    document.querySelectorAll("[data-ar-placeholder][data-en-placeholder]").forEach(function (node) {
      node.placeholder = node.getAttribute("data-" + language + "-placeholder");
    });
    document.querySelectorAll("[data-language]").forEach(function (node) {
      node.hidden = node.getAttribute("data-language") !== language;
    });
    document.querySelectorAll("[data-ar-alt][data-en-alt]").forEach(function (node) {
      node.alt = node.getAttribute("data-" + language + "-alt");
    });
    var title = document.querySelector("title[data-ar][data-en]");
    if (title) document.title = title.getAttribute("data-" + language);
    var description = document.querySelector('meta[name="description"][data-ar][data-en]');
    if (description) description.content = description.getAttribute("data-" + language);
    document.querySelectorAll("[data-lang-toggle]").forEach(function (button) {
      button.textContent = language === "ar" ? "English" : "العربية";
      button.setAttribute("aria-label", language === "ar" ? "التبديل إلى الإنجليزية" : "Switch to Arabic");
    });
    if (save) {
      try { localStorage.setItem(key, language); } catch (_) {}
    }
    document.dispatchEvent(new CustomEvent("warsha:languagechange", { detail: { language: language } }));
  }

  document.querySelectorAll("[data-lang-toggle]").forEach(function (button) {
    button.addEventListener("click", function () { apply(language === "ar" ? "en" : "ar", true); });
  });
  apply(language, false);
}());
