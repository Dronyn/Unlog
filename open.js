// Pages /invite et /pair : affichées seulement quand Unlog n'est pas installé (sinon le lien universel ouvre l'app).
// Le fragment (#…) reste dans le navigateur : il n'est ni envoyé, ni enregistré, ni écrit ailleurs que dans le lien unlog://.
(function () {
  var root = document.documentElement;
  root.lang = /^fr\b/i.test(navigator.language || "") ? "fr" : "en";

  var kind = document.currentScript.getAttribute("data-kind");
  var allowed = kind === "invite" ? /^[A-Za-z0-9_-]{16,4096}$/ : /^[A-Za-z0-9%&=._~-]{16,1024}$/;

  function update() {
    var fragment = location.hash.slice(1);
    var valid = allowed.test(fragment);
    document.getElementById("open").href = valid ? "unlog://" + kind + "#" + fragment : "#";
    root.classList.toggle("no-payload", !valid);
  }
  update();
  // Même page rouverte avec un autre fragment (nouveau scan) : Safari ne la recharge pas.
  window.addEventListener("hashchange", update);

  var links = window.UNLOG_LINKS || {};
  if (links.testflight) { document.getElementById("install").href = links.testflight; }
})();
