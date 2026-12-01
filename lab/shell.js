/* Interface du labo : catalogue, contrôles, animation, formules synchronisées. */
(function (root) {
  "use strict";
  const registry = [];
  const register = experience => registry.push(experience);

  function create({ host, esc, typeset }) {
    const { Plot2D, Plot3D, format } = root.MathEvoPlot;
    let current = null, state = null, plot = null, canvas = null, frame = 0, formulaTimer = 0, animation = null, category = "Analyse", observer = null, lastWidth = 0;
    const $ = selector => host.querySelector(selector);

    const defaults = experience => {
      const s = {};
      experience.controls.forEach(c => { if (c.key) s[c.key] = Array.isArray(c.value) ? c.value.slice() : c.value; });
      return Object.assign(s, experience.state ? experience.state() : {});
    };

    function catalogue() {
      close();
      const chapters = new Map();
      registry.filter(e => e.category === category).forEach(e => { if (!chapters.has(e.chapter)) chapters.set(e.chapter, []); chapters.get(e.chapter).push(e); });
      host.innerHTML = '<div class="lab-tabs" role="tablist">' + ["Analyse", "Algèbre"].map(name => '<button type="button" role="tab" aria-selected="' + (name === category) + '" class="lab-tab' + (name === category ? " active" : "") + '" data-lab-category="' + name + '">' + name + ' <small>' + registry.filter(e => e.category === name).length + '</small></button>').join("") + '</div>' +
        '<input type="search" class="lab-search" placeholder="Rechercher une expérience…" aria-label="Rechercher une expérience">' +
        '<div class="lab-catalogue">' + [...chapters].map(([chapter, list]) => '<section class="lab-chapter"><h3>' + esc(chapter) + '</h3><div class="lab-cards">' + list.map(e => '<button type="button" class="lab-card" data-lab-open="' + e.id + '"><b>' + esc(e.title) + '</b><small>' + esc(e.desc) + '</small><i>' + esc(e.level) + (e.three ? " · 3D" : "") + '</i></button>').join("") + '</div></section>').join("") + '</div>';
      host.querySelectorAll("[data-lab-category]").forEach(b => b.onclick = () => { category = b.dataset.labCategory; catalogue(); });
      host.querySelectorAll("[data-lab-open]").forEach(b => b.onclick = () => open(b.dataset.labOpen));
      $(".lab-search").oninput = event => {
        const wanted = event.target.value.trim().toLowerCase();
        host.querySelectorAll(".lab-card").forEach(card => { card.hidden = !!wanted && !card.textContent.toLowerCase().includes(wanted); });
        host.querySelectorAll(".lab-chapter").forEach(section => { section.hidden = ![...section.querySelectorAll(".lab-card")].some(card => !card.hidden); });
      };
    }

    function controlHtml(c) {
      const id = "lab-" + c.key;
      if (c.type === "range") return '<div class="lab-control" data-control="' + c.key + '"><label for="' + id + '">' + esc(c.label) + '</label><output data-output="' + c.key + '"></output><input id="' + id + '" type="range" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" data-key="' + c.key + '">' + (c.animate ? '<button type="button" class="lab-play" data-play="' + c.key + '" aria-label="Animer ' + esc(c.label) + '">▶ Animer</button>' : "") + '</div>';
      if (c.type === "select") return '<div class="lab-control" data-control="' + c.key + '"><label for="' + id + '">' + esc(c.label) + '</label><select id="' + id + '" data-key="' + c.key + '">' + c.options.map(([v, label]) => '<option value="' + esc(v) + '">' + esc(label) + '</option>').join("") + '</select></div>';
      if (c.type === "toggle") return '<div class="lab-control lab-toggle" data-control="' + c.key + '"><label><input type="checkbox" id="' + id + '" data-key="' + c.key + '"> ' + esc(c.label) + '</label></div>';
      if (c.type === "text") return '<div class="lab-control" data-control="' + c.key + '"><label for="' + id + '">' + esc(c.label) + '</label><input id="' + id + '" type="text" maxlength="120" autocomplete="off" spellcheck="false" data-key="' + c.key + '"><small class="lab-error" data-error="' + c.key + '" role="status"></small></div>';
      if (c.type === "matrix") return '<fieldset class="lab-control lab-matrix" data-control="' + c.key + '"><legend>' + esc(c.label) + '</legend><div class="lab-matrix-grid">' + [0, 1, 2, 3].map(i => '<input type="number" step="0.5" min="-9" max="9" inputmode="decimal" data-key="' + c.key + '" data-index="' + i + '" aria-label="Coefficient ligne ' + (1 + (i >> 1)) + ', colonne ' + (1 + (i % 2)) + '">').join("") + '</div>' + (c.presets ? '<select data-preset="' + c.key + '" aria-label="Exemples de matrices"><option value="">Exemples…</option>' + c.presets.map((p, i) => '<option value="' + i + '">' + esc(p[0]) + '</option>').join("") + '</select>' : "") + '</fieldset>';
      return "";
    }

    function syncControls(skip) {
      current.controls.forEach(c => {
        if (!c.key) return;
        const box = $('[data-control="' + c.key + '"]');
        if (!box) return;
        box.hidden = !!c.visible && !c.visible(state);
        box.querySelectorAll("[data-key]").forEach(input => {
          if (input === skip) return;
          if (c.type === "toggle") input.checked = !!state[c.key];
          else if (c.type === "matrix") input.value = Math.round(state[c.key][Number(input.dataset.index)] * 100) / 100;
          else input.value = state[c.key];
        });
        const output = box.querySelector("[data-output]");
        if (output) output.textContent = c.format ? c.format(state[c.key], state) : format(Number(state[c.key]), 3);
      });
    }

    const handles = () => current && current.handles ? current.handles(state) : [];

    function draw() {
      frame = 0;
      if (!current || !canvas.isConnected) return;
      const started = performance.now();
      plot.begin();
      current.draw(plot, state);
      if (!current.three) handles().forEach(h => plot.handle(h));
      api.lastDrawTime = performance.now() - started;
      canvas.dataset.draws = String(Number(canvas.dataset.draws || 0) + 1);
    }

    // Les formules sont recomposées au plus toutes les 120 ms pendant un geste ou une animation.
    function renderInfo() {
      formulaTimer = 0;
      if (!current) return;
      const info = current.info(state);
      const status = $("#labStatus");
      status.hidden = !info.status;
      if (info.status) { status.textContent = info.status.text; status.dataset.ok = info.status.ok === true ? "1" : info.status.ok === false ? "0" : ""; }
      const target = $("#labInfo");
      const html = '<div class="lab-formulas">' + (info.formulas || []).map(f => '<div class="lab-formula">\\[' + esc(f) + '\\]</div>').join("") + '</div>' +
        '<ol class="lab-calc">' + (info.steps || []).map(s => "<li>" + esc(s) + "</li>").join("") + "</ol>";
      if (target.dataset.html === html) return;
      target.dataset.html = html; target.innerHTML = html;
      typeset(target);
    }

    function refresh(fromHandle, skip) {
      if (!current) return;
      if (!frame) frame = requestAnimationFrame(draw);
      if (!formulaTimer) formulaTimer = setTimeout(renderInfo, 120);
      if (fromHandle !== false) syncControls(skip);
    }
    // Rendu immédiat, aussi utilisé par les tests (le navigateur suspend les images d'un onglet masqué).
    function flush() { if (frame) cancelAnimationFrame(frame); clearTimeout(formulaTimer); frame = 0; formulaTimer = 0; syncControls(); draw(); renderInfo(); }

    function set(key, value, source) {
      const control = current.controls.find(c => c.key === key);
      state[key] = value;
      if (control?.onChange) control.onChange(state);
      if (control?.resetView) applyView();
      refresh(true, source);
    }
    function applyView() { if (!current.three) plot.setView(current.view(state)); }

    function stopAnimation() {
      if (!animation) return;
      cancelAnimationFrame(animation.frame); animation.button.textContent = "▶ Animer"; animation = null;
    }
    // Aller-retour entre les bornes du curseur ; l'élève lance, interrompt et règle la vitesse.
    function toggleAnimation(key, button) {
      if (animation) { const same = animation.key === key; stopAnimation(); if (same) return; }
      const control = current.controls.find(c => c.key === key);
      button.textContent = "⏸ Pause";
      animation = { key, button, direction: 1, previous: null, value: Number(state[key]), frame: 0 };
      const step = now => {
        if (!animation || !canvas.isConnected) return;
        const elapsed = animation.previous === null ? 0 : Math.min(0.05, (now - animation.previous) / 1000);
        animation.previous = now;
        const speed = Number($("#labSpeed").value), span = control.max - control.min;
        animation.value += animation.direction * speed * span / (control.duration || 8) * elapsed;
        if (animation.value >= control.max) { animation.value = control.max; animation.direction = -1; }
        if (animation.value <= control.min) { animation.value = control.min; animation.direction = 1; }
        const snapped = Number((Math.round(animation.value / control.step) * control.step).toFixed(6));
        if (snapped !== state[key]) set(key, snapped);
        animation.frame = requestAnimationFrame(step);
      };
      animation.frame = requestAnimationFrame(step);
    }

    function open(id) {
      const experience = registry.find(e => e.id === id);
      if (!experience) return false;
      close();
      current = experience; category = experience.category; state = defaults(experience);
      host.innerHTML = '<button type="button" class="course-back" id="labBack">← Toutes les expériences</button>' +
        '<div class="lab-head"><div><div class="eyebrow">' + esc(experience.category + " · " + experience.level + " · " + experience.chapter) + '</div><h2>' + esc(experience.title) + '</h2><p>' + esc(experience.desc) + '</p></div></div>' +
        '<div class="lab-layout"><div class="lab-stage"><div class="lab-toolbar" aria-label="Affichage"><button type="button" data-view-action="in" aria-label="Zoom avant">＋</button><button type="button" data-view-action="out" aria-label="Zoom arrière">－</button>' +
        (experience.three ? '<button type="button" data-view-action="left" aria-label="Tourner à gauche">⟲</button><button type="button" data-view-action="right" aria-label="Tourner à droite">⟳</button><button type="button" data-view-action="up" aria-label="Voir de plus haut">↑</button><button type="button" data-view-action="down" aria-label="Voir de plus bas">↓</button>' : "") +
        '<button type="button" data-view-action="reset">Recentrer</button></div><div class="lab-canvas-wrap"><canvas class="lab-canvas" id="labGraph" tabindex="0" role="img" aria-label="' + esc("Graphique interactif : " + experience.title) + '"></canvas></div>' +
        '<p class="lab-gesture">' + esc(experience.gesture || (experience.three ? "Glisse pour tourner · molette ou deux doigts pour zoomer" : "Glisse les points cerclés · molette ou deux doigts pour zoomer · glisse le fond pour déplacer")) + '</p>' +
        (experience.legend ? '<ul class="lab-key">' + experience.legend.map(([color, label]) => '<li><i style="background:' + color + '"></i>' + esc(label) + '</li>').join("") + '</ul>' : "") +
        '<p class="lab-status" id="labStatus" role="status" hidden></p></div>' +
        '<aside class="lab-panel"><div class="lab-controls">' + experience.controls.map(controlHtml).join("") +
        (experience.controls.some(c => c.animate) ? '<div class="lab-control"><label for="labSpeed">Vitesse d’animation</label><select id="labSpeed"><option value="0.4">Lente</option><option value="1" selected>Normale</option><option value="2">Rapide</option></select></div>' : "") +
        '<button type="button" class="btn ghost" id="labReset">Réinitialiser l’expérience</button></div></aside></div>' +
        '<div class="lab-below"><section class="panel"><div class="eyebrow">CALCULS EN DIRECT</div><div id="labInfo"></div></section>' +
        '<section class="panel lab-guide"><div class="eyebrow">À TOI DE CHERCHER</div><p class="lab-question">' + esc(experience.question) + '</p><details><summary>Voir l’idée clé</summary><p>' + esc(experience.insight) + '</p></details></section></div>' +
        (experience.video ? '<section class="panel lab-video"><div class="eyebrow">ANIMATION MANIM</div><video controls preload="none" playsinline><source src="' + esc(experience.video) + '" type="video/mp4"></video></section>' : "");
      canvas = $("#labGraph");
      const hooks = { changed: fromHandle => { if (fromHandle) refresh(true); else if (!frame) frame = requestAnimationFrame(draw); }, handles };
      plot = experience.three ? Plot3D(canvas, hooks) : Plot2D(canvas, hooks);
      applyView();
      typeset($(".lab-guide"));
      $("#labBack").onclick = catalogue;
      $("#labReset").onclick = () => open(id);
      host.querySelectorAll("[data-view-action]").forEach(button => button.onclick = () => view(button.dataset.viewAction));
      host.querySelectorAll("[data-key]").forEach(input => {
        const control = current.controls.find(c => c.key === input.dataset.key);
        const event = control.type === "range" || control.type === "text" || control.type === "matrix" ? "input" : "change";
        input.addEventListener(event, () => {
          stopAnimation();
          if (control.type === "matrix") {
            const number = Number(input.value);
            if (input.value === "" || !Number.isFinite(number)) return;
            const next = state[control.key].slice(); next[Number(input.dataset.index)] = Math.max(-9, Math.min(9, number));
            set(control.key, next, input);
          } else if (control.type === "toggle") set(control.key, input.checked, input);
          else if (control.type === "range") set(control.key, Number(input.value), input);
          else set(control.key, input.value, input);
        });
      });
      host.querySelectorAll("[data-preset]").forEach(select => select.onchange = () => {
        const control = current.controls.find(c => c.key === select.dataset.preset);
        if (select.value !== "") set(control.key, control.presets[Number(select.value)][1].slice());
        select.value = "";
      });
      host.querySelectorAll("[data-play]").forEach(button => button.onclick = () => toggleAnimation(button.dataset.play, button));
      // La page peut être redimensionnée ou pivotée : le graphique suit la largeur disponible.
      if (root.ResizeObserver) { lastWidth = 0; observer = new ResizeObserver(() => { const width = canvas.parentElement.clientWidth; if (width && width !== lastWidth) { lastWidth = width; refresh(false); } }); observer.observe(canvas.parentElement); }
      flush();
      return true;
    }

    function view(action) {
      if (!plot) return;
      if (action === "reset") plot.reset();
      else if (action === "in" || action === "out") plot.zoom(action === "in" ? 1 / 1.25 : 1.25);
      else if (action === "left" || action === "right") plot.rotate(action === "left" ? -0.25 : 0.25, 0);
      else plot.rotate(0, action === "up" ? 0.18 : -0.18);
    }

    function close() {
      stopAnimation();
      if (frame) cancelAnimationFrame(frame);
      clearTimeout(formulaTimer); frame = 0; formulaTimer = 0;
      observer?.disconnect(); observer = null;
      plot?.destroy(); plot = null; current = null; state = null;
      host.querySelector("video")?.pause();
    }

    const api = {
      lastDrawTime: 0,
      catalogue, open, close, flush, view, stopAnimation,
      show() { if (current && canvas?.isConnected) flush(); else catalogue(); },
      set: (key, value) => { set(key, value); flush(); },
      get state() { return state; },
      get plot() { return plot; },
      get canvas() { return canvas; },
      get current() { return current; },
      handles,
      animating: () => !!animation,
      list: () => registry.map(e => ({ id: e.id, category: e.category, level: e.level, chapter: e.chapter, title: e.title }))
    };
    return api;
  }

  root.MathEvoLab = Object.freeze({ register, create, experiences: registry });
})(typeof globalThis !== "undefined" ? globalThis : this);
