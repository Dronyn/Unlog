// Langue des nouvelles pages : ?lang=, puis le choix enregistré, puis celle du navigateur. Même clé que beta.html.
(function () {
  var root = document.documentElement;
  var titles = { fr: document.title, en: root.getAttribute("data-title-en") };
  function apply(lang, save) {
    root.lang = lang;
    document.title = titles[lang] || titles.fr;
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-set-lang") === lang));
    });
    if (save) { try { localStorage.setItem("unlog-lang", lang); } catch (e) {} }
  }
  var lang = new URLSearchParams(location.search).get("lang");
  if (lang !== "fr" && lang !== "en") { try { lang = localStorage.getItem("unlog-lang"); } catch (e) {} }
  if (lang !== "fr" && lang !== "en") { lang = /^fr\b/i.test(navigator.language || "") ? "fr" : "en"; }
  apply(lang, false);
  document.addEventListener("DOMContentLoaded", function () {
    apply(lang, false);
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.addEventListener("click", function () { apply(b.getAttribute("data-set-lang"), true); });
    });
  });
})();
