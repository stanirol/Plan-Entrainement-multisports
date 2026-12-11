/* Logique pure du contrôle d’ouverture des blocs HIIT, partageable avec les tests Node. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.HIITCollapse = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  function allOpen(openStates) { return openStates.length > 0 && openStates.every(Boolean); }
  function nextOpen(openStates) { return openStates.some(open => !open); }
  function label(openStates) { return allOpen(openStates) ? "Tout replier" : "Tout déplier"; }
  function read(storage, key, names, defaultOpen = false) {
    let saved = {};
    try { saved = JSON.parse(storage.getItem(key) || "{}"); } catch {}
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
    return Object.fromEntries(names.map(name => [name,
      Object.prototype.hasOwnProperty.call(saved, name) ? saved[name] !== false : defaultOpen]));
  }
  function write(storage, key, states) {
    try { storage.setItem(key, JSON.stringify(states)); return true; } catch { return false; }
  }
  return { allOpen, nextOpen, label, read, write };
});
