/* Notification générique des erreurs globales : ne journalise aucun détail de données utilisateur. */
(() => {
  const message = "Une erreur inattendue est survenue. Tu peux continuer, mais certaines fonctions peuvent être indisponibles.";
  let timer = null;
  function notifier() {
    let el = document.getElementById("notification-erreur-globale");
    if (!el) {
      el = document.createElement("div");
      el.id = "notification-erreur-globale";
      el.className = "notification-erreur-globale";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { el.hidden = true; }, 5000);
  }
  window.addEventListener("error", event => { event.preventDefault(); notifier(); });
  window.addEventListener("unhandledrejection", event => { event.preventDefault(); notifier(); });
})();
