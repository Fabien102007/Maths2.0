/* Transition courte après chaque clic sur un bouton : seul ce qui apparaît à l'écran est animé,
   ce qui ne change pas reste immobile. Désactivée avec les animations (Paramètres ou appareil). */
(() => {
  "use strict";
  const TRIGGER = "button,summary,.btn,[role=button],a[href^='#']";
  // Le laboratoire se redessine en continu et MathJax insère ses formules après coup.
  const INSIDE = "#view-visuals .lab-stage,mjx-container,canvas,svg,.toast,.chat-message-content";
  const IGNORE = INSIDE + ",.course-page";
  let until = 0;
  document.addEventListener("click", event => { if (event.target.closest?.(TRIGGER)) until = performance.now() + 500; }, true);

  function animate(element) {
    if (document.documentElement.dataset.motion === "off" || element.matches(IGNORE) || element.closest(INSIDE) || element.classList.contains("content-enter")) return;
    element.classList.add("content-enter");
    element.addEventListener("animationend", () => element.classList.remove("content-enter"), { once: true });
  }

  new MutationObserver(records => {
    if (performance.now() > until) return;
    const shown = new Set();
    for (const record of records) {
      const target = record.target;
      if (record.type === "childList") record.addedNodes.forEach(node => { if (node.nodeType === 1) shown.add(node); });
      else if (record.attributeName === "hidden") { if (!target.hidden && record.oldValue !== null) shown.add(target); }
      else if (target.classList.contains("view") && target.classList.contains("active") && !/\bactive\b/.test(record.oldValue || "")) shown.add(target);
      else if (target.tagName === "DETAILS" && target.open) [...target.children].slice(1).forEach(child => shown.add(child));
    }
    shown.forEach(element => {
      // Un élément dont le parent apparaît déjà n'est pas animé une seconde fois.
      for (let parent = element.parentElement; parent; parent = parent.parentElement) if (shown.has(parent)) return;
      if (element.isConnected) animate(element);
    });
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ["hidden", "class", "open"] });
})();
