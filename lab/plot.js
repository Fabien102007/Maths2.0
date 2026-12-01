/* Moteur graphique du labo : plan 2D (zoom, déplacement, points à glisser) et vue 3D (rotation, zoom). */
(function (root) {
  "use strict";
  const M = root.MathEvoLabMath;
  const COLORS = Object.freeze({ background: "#081120", grid: "#1c2c45", axis: "#8a9dbd", text: "#c3d0e8", muted: "#8ea0bf", blue: "#6cb2ff", amber: "#f4bd62", green: "#55d6a8", red: "#ff8294", violet: "#b3a2ff", white: "#f2f6ff" });
  const FONT = '"DM Sans", system-ui, sans-serif';
  const format = (value, digits = 2) => {
    if (!Number.isFinite(value)) return "non défini";
    const rounded = Math.abs(value) < 0.5 * Math.pow(10, -digits) ? 0 : value;
    return rounded.toLocaleString("fr-FR", { maximumFractionDigits: digits }).replace(/[  ]/g, " ");
  };

  function prepare(canvas, minHeight, maxHeight, ratio) {
    const width = Math.max(260, Math.round(canvas.parentElement.clientWidth || 800));
    const height = Math.round(Math.max(minHeight, Math.min(maxHeight, width * ratio)));
    const density = Math.min(root.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
      canvas.width = Math.round(width * density); canvas.height = Math.round(height * density);
    }
    canvas.style.height = height + "px";
    const context = canvas.getContext("2d");
    context.setTransform(density, 0, 0, density, 0, 0);
    context.fillStyle = COLORS.background; context.fillRect(0, 0, width, height);
    return { context, width, height };
  }

  /* ---------- Plan ---------- */
  function Plot2D(canvas, hooks) {
    let view = { cx: 0, cy: 0, spanX: 10, spanY: 6 }, initial = null, equal = false;
    let width = 800, height = 450, ctx = null;
    const pointers = new Map();
    let dragging = null, pinch = null;

    const scaleX = () => equal ? Math.min(width / view.spanX, height / view.spanY) : width / view.spanX;
    const scaleY = () => equal ? scaleX() : height / view.spanY;
    const X = x => width / 2 + (x - view.cx) * scaleX();
    const Y = y => height / 2 - (y - view.cy) * scaleY();
    const fromScreen = (px, py) => [view.cx + (px - width / 2) / scaleX(), view.cy - (py - height / 2) / scaleY()];
    const bounds = () => { const [xmin, ymax] = fromScreen(0, 0), [xmax, ymin] = fromScreen(width, height); return { xmin, xmax, ymin, ymax }; };

    function setView(next) {
      equal = !!next.equal;
      view = { cx: (next.x[0] + next.x[1]) / 2, cy: (next.y[0] + next.y[1]) / 2, spanX: next.x[1] - next.x[0], spanY: next.y[1] - next.y[0] };
      initial = { ...view };
    }
    function zoomAt(factor, px = width / 2, py = height / 2) {
      const spanX = view.spanX * factor, spanY = view.spanY * factor;
      if (spanX < 1e-4 || spanX > 2000) return;
      const [x, y] = fromScreen(px, py);
      view = { cx: x + (view.cx - x) * factor, cy: y + (view.cy - y) * factor, spanX, spanY };
      hooks.changed();
    }
    const reset = () => { view = { ...initial }; hooks.changed(); };
    const panBy = (dx, dy) => { view.cx -= dx / scaleX(); view.cy += dy / scaleY(); hooks.changed(); };

    /* Dessin */
    function begin() { const p = prepare(canvas, 300, 540, 0.62); ctx = p.context; width = p.width; height = p.height; }
    const path = points => { ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); };
    function stroke(style) { ctx.strokeStyle = style.color || COLORS.blue; ctx.lineWidth = style.width || 2; ctx.setLineDash(style.dash || []); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); ctx.setLineDash([]); }
    function line(a, b, style = {}) { path([a, b]); stroke(style); }
    function polyline(points, style = {}) { if (points.length < 2) return; path(points); stroke(style); }
    function polygon(points, style = {}) { path(points); ctx.closePath(); if (style.fill) { ctx.fillStyle = style.fill; ctx.fill(); } if (style.color) stroke(style); }
    function text(position, value, style = {}) {
      ctx.font = (style.bold ? "700 " : "500 ") + (style.size || 12) + "px " + FONT; ctx.textAlign = style.align || "left"; ctx.textBaseline = "middle";
      const x = (style.screen ? position[0] : X(position[0])) + (style.dx || 0), y = (style.screen ? position[1] : Y(position[1])) + (style.dy || 0);
      ctx.lineWidth = 3; ctx.strokeStyle = COLORS.background; ctx.strokeText(value, x, y);
      ctx.fillStyle = style.color || COLORS.text; ctx.fillText(value, x, y);
    }
    function point(p, style = {}) {
      if (!p.every(Number.isFinite)) return;
      ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), style.r || 5, 0, Math.PI * 2);
      ctx.fillStyle = style.hollow ? COLORS.background : style.color || COLORS.blue; ctx.fill();
      ctx.strokeStyle = style.hollow ? style.color || COLORS.blue : COLORS.background; ctx.lineWidth = 2; ctx.stroke();
    }
    function arrow(from, to, style = {}) {
      const dx = X(to[0]) - X(from[0]), dy = Y(to[1]) - Y(from[1]), length = Math.hypot(dx, dy);
      if (length < 2) { point(to, { color: style.color, r: 4 }); return; }
      line(from, to, { width: 3, ...style });
      const angle = Math.atan2(dy, dx), size = Math.min(12, length * 0.4), x = X(to[0]), y = Y(to[1]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - size * Math.cos(angle - 0.42), y - size * Math.sin(angle - 0.42)); ctx.lineTo(x - size * Math.cos(angle + 0.42), y - size * Math.sin(angle + 0.42)); ctx.closePath();
      ctx.fillStyle = style.color || COLORS.blue; ctx.fill();
      if (style.label) text(to, style.label, { color: style.color, bold: true, dx: 9, dy: -9 });
    }
    // Courbe échantillonnée à la précision de l'écran ; elle est interrompue aux sauts et hors du domaine.
    function fn(f, style = {}) {
      const b = bounds(), from = Math.max(b.xmin, style.from ?? -Infinity), to = Math.min(b.xmax, style.to ?? Infinity);
      if (!(to > from)) return;
      const samples = Math.max(2, Math.ceil((X(to) - X(from)) * 1.5)), limit = (b.ymax - b.ymin) * 3;
      let segment = [], previous = null;
      const flush = () => { polyline(segment, style); segment = []; };
      for (let i = 0; i <= samples; i++) {
        const x = from + (to - from) * i / samples, y = f(x);
        if (!Number.isFinite(y) || Math.abs(y - view.cy) > limit) { flush(); previous = null; continue; }
        if (previous !== null && Math.abs(y - previous.y) > (b.ymax - b.ymin) * 0.08) {
          // Un vrai saut ne se réduit pas quand on prend le milieu ; une pente raide, si.
          const middle = f((x + previous.x) / 2);
          if (!Number.isFinite(middle) || Math.min(Math.abs(middle - y), Math.abs(middle - previous.y)) < Math.abs(y - previous.y) * 0.02) flush();
        }
        segment.push([x, y]); previous = { x, y };
      }
      flush();
    }
    function axes(options = {}) {
      const b = bounds();
      const stepX = options.piX ? Math.PI / (view.spanX > 14 ? 1 : 2) : M.niceStep(b.xmax - b.xmin, Math.max(3, width / 85));
      const stepY = M.niceStep(b.ymax - b.ymin, Math.max(3, height / 60));
      const axisY = Math.max(14, Math.min(height - 14, Y(0))), axisX = Math.max(34, Math.min(width - 12, X(0)));
      const piLabel = k => { const halves = Math.round(k * stepX / (Math.PI / 2)); if (!halves) return "0"; const sign = halves < 0 ? "−" : "", n = Math.abs(halves); return sign + (n % 2 ? (n === 1 ? "" : n) + "π/2" : (n === 2 ? "" : n / 2) + "π"); };
      const digits = step => Math.max(0, Math.min(6, -Math.floor(Math.log10(step) + 1e-9)));
      for (let k = Math.ceil(b.xmin / stepX); k * stepX <= b.xmax; k++) {
        const x = k * stepX; line([x, b.ymin], [x, b.ymax], { color: COLORS.grid, width: 1 });
        if (k !== 0 && options.xTicks !== false) text([X(x), axisY + 11], options.piX ? piLabel(k) : format(x, digits(stepX)), { screen: true, align: "center", color: COLORS.muted, size: 11 });
      }
      for (let k = Math.ceil(b.ymin / stepY); k * stepY <= b.ymax; k++) {
        const y = k * stepY; line([b.xmin, y], [b.xmax, y], { color: COLORS.grid, width: 1 });
        if (k !== 0) text([axisX - 6, Y(y)], format(y, digits(stepY)), { screen: true, align: "right", color: COLORS.muted, size: 11 });
      }
      line([b.xmin, 0], [b.xmax, 0], { color: COLORS.axis, width: 1.4 }); line([0, b.ymin], [0, b.ymax], { color: COLORS.axis, width: 1.4 });
      text([width - 8, axisY - 10], options.xLabel || "x", { screen: true, align: "right", color: COLORS.muted });
      text([axisX + 8, 12], options.yLabel || "y", { screen: true, color: COLORS.muted });
    }
    function handle(h) {
      ctx.beginPath(); ctx.arc(X(h.x), Y(h.y), 11, 0, Math.PI * 2); ctx.fillStyle = (h.color || COLORS.amber) + "33"; ctx.fill();
      ctx.strokeStyle = h.color || COLORS.amber; ctx.lineWidth = 2; ctx.stroke();
      point([h.x, h.y], { color: h.color || COLORS.amber, r: 4.5 });
    }

    /* Souris, stylet et doigt */
    const position = event => { const r = canvas.getBoundingClientRect(); return [(event.clientX - r.left) * width / (r.width || width), (event.clientY - r.top) * height / (r.height || height)]; };
    const handleAt = ([px, py]) => hooks.handles().map(h => ({ h, d: Math.hypot(X(h.x) - px, Y(h.y) - py) })).filter(o => o.d <= 24).sort((a, b) => a.d - b.d)[0]?.h || null;
    function onDown(event) {
      const p = position(event);
      pointers.set(event.pointerId, p);
      try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* pointeur simulé */ }
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { distance: Math.hypot(a[0] - b[0], a[1] - b[1]) }; dragging = null; return; }
      const hit = handleAt(p);
      dragging = hit ? { id: hit.id } : { pan: p };
    }
    function onMove(event) {
      const p = position(event);
      if (!pointers.has(event.pointerId)) { canvas.style.cursor = handleAt(p) ? "grab" : "move"; return; }
      pointers.set(event.pointerId, p);
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()], distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (distance > 10) { zoomAt(pinch.distance / distance, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch.distance = distance; }
        return;
      }
      if (!dragging) return;
      if (dragging.id) {
        const target = hooks.handles().find(h => h.id === dragging.id);
        if (target) { const [x, y] = fromScreen(...p); target.move(x, y); hooks.changed(true); }
      } else { panBy(p[0] - dragging.pan[0], event.pointerType === "touch" ? 0 : p[1] - dragging.pan[1]); dragging.pan = p; }
    }
    function onUp(event) { pointers.delete(event.pointerId); if (pointers.size < 2) pinch = null; if (!pointers.size) dragging = null; }
    // Au doigt : saisir un point ou pincer bloque le défilement ; sinon la page défile verticalement.
    function onTouch(event) {
      const touch = event.touches[0];
      if (event.touches.length > 1 || (touch && handleAt(position(touch)))) event.preventDefault();
    }
    const onWheel = event => { event.preventDefault(); zoomAt(event.deltaY > 0 ? 1.12 : 1 / 1.12, ...position(event)); };
    const listeners = [["pointerdown", onDown], ["pointermove", onMove], ["pointerup", onUp], ["pointercancel", onUp], ["wheel", onWheel], ["touchstart", onTouch], ["touchmove", onTouch]];
    listeners.forEach(([name, f]) => canvas.addEventListener(name, f, { passive: false }));
    canvas.style.touchAction = "pan-y";

    return {
      COLORS, format, setView, reset, zoom: zoomAt, pan: panBy, begin, axes, fn, line, polyline, polygon, point, arrow, text, handle, bounds,
      screen: (x, y) => [X(x), Y(y)], fromScreen, size: () => ({ width, height }), getView: () => ({ ...view }),
      destroy: () => listeners.forEach(([name, f]) => canvas.removeEventListener(name, f))
    };
  }

  /* ---------- Espace : z est la verticale, repère direct ---------- */
  function Plot3D(canvas, hooks) {
    const start = { azimuth: -0.65, elevation: 0.5, zoom: 1 };
    let camera = { ...start }, width = 800, height = 450, ctx = null;
    const pointers = new Map();
    let pinch = null;

    function project([x, y, z]) {
      const ca = Math.cos(camera.azimuth), sa = Math.sin(camera.azimuth), ce = Math.cos(camera.elevation), se = Math.sin(camera.elevation);
      const xr = x * ca - y * sa, yr = x * sa + y * ca, unit = Math.min(width / 8, height / 6) * camera.zoom;
      return { x: width / 2 + xr * unit, y: height * 0.55 - (z * ce + yr * se) * unit, depth: yr * ce - z * se };
    }
    function begin() { const p = prepare(canvas, 300, 540, 0.66); ctx = p.context; width = p.width; height = p.height; }
    function line(points, style = {}) {
      ctx.beginPath(); points.forEach((p, i) => { const q = project(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
      ctx.strokeStyle = style.color || COLORS.blue; ctx.lineWidth = style.width || 2; ctx.setLineDash(style.dash || []); ctx.stroke(); ctx.setLineDash([]);
    }
    function point(p, style = {}) { const q = project(p); ctx.beginPath(); ctx.arc(q.x, q.y, style.r || 6, 0, Math.PI * 2); ctx.fillStyle = style.color || COLORS.white; ctx.fill(); ctx.strokeStyle = COLORS.background; ctx.lineWidth = 2; ctx.stroke(); }
    function text(p, value, style = {}) {
      const q = style.screen ? { x: p[0], y: p[1] } : project(p);
      ctx.font = (style.bold === false ? "500 " : "700 ") + (style.size || 12) + "px " + FONT; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.lineWidth = 3; ctx.strokeStyle = COLORS.background; ctx.strokeText(value, q.x + 5, q.y); ctx.fillStyle = style.color || COLORS.text; ctx.fillText(value, q.x + 5, q.y);
    }
    function surface(f, range, cells = 30, alpha = 0.9) {
      const step = (range[1] - range[0]) / cells, faces = [];
      let top = 0.2;
      for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
        const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const x = range[0] + (i + a) * step, y = range[0] + (j + b) * step; return [x, y, f(x, y)]; });
        if (!corners.every(c => Number.isFinite(c[2]))) continue;
        const projected = corners.map(project), z = corners.reduce((s, c) => s + c[2], 0) / 4;
        top = Math.max(top, Math.abs(z));
        faces.push({ projected, z, depth: projected.reduce((s, p) => s + p.depth, 0) / 4 });
      }
      faces.sort((a, b) => b.depth - a.depth);
      for (const face of faces) {
        const q = face.z / top;
        ctx.beginPath(); face.projected.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
        ctx.fillStyle = "hsla(" + (205 - 80 * q) + ",68%," + (46 + 9 * q) + "%," + alpha + ")"; ctx.fill();
        ctx.strokeStyle = "rgba(220,235,255,.2)"; ctx.lineWidth = 0.6; ctx.stroke();
      }
    }
    function axes(labels = ["x", "y", "z"], length = 2.6) {
      [[length, 0, 0], [0, length, 0], [0, 0, length * 0.9]].forEach((end, i) => { line([[0, 0, 0], end], { color: COLORS.axis, width: 1.5 }); text(end, labels[i]); });
    }
    const rotate = (da, de) => { camera.azimuth += da; camera.elevation = Math.max(-0.1, Math.min(1.5, camera.elevation + de)); hooks.changed(); };
    const zoom = factor => { camera.zoom = Math.max(0.4, Math.min(3, camera.zoom / factor)); hooks.changed(); };
    const reset = () => { camera = { ...start }; hooks.changed(); };

    const onDown = e => { pointers.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (error) { /* pointeur simulé */ } if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
    const onMove = e => {
      const previous = pointers.get(e.pointerId);
      if (!previous) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2 && pinch) { const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > 10) { zoom(pinch / d); pinch = d; } return; }
      rotate((e.clientX - previous[0]) * 0.01, (e.clientY - previous[1]) * 0.008);
    };
    const onUp = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; };
    const onWheel = e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1); };
    const listeners = [["pointerdown", onDown], ["pointermove", onMove], ["pointerup", onUp], ["pointercancel", onUp], ["wheel", onWheel]];
    listeners.forEach(([name, f]) => canvas.addEventListener(name, f, { passive: false }));
    // La vue 3D capte les gestes ; la page se fait défiler en dehors du graphique.
    canvas.style.touchAction = "none"; canvas.style.cursor = "grab";
    return {
      COLORS, format, begin, line, point, text, surface, axes, rotate, zoom, reset, project, getView: () => ({ ...camera }),
      destroy: () => listeners.forEach(([name, f]) => canvas.removeEventListener(name, f))
    };
  }

  root.MathEvoPlot = Object.freeze({ Plot2D, Plot3D, COLORS, format });
})(typeof globalThis !== "undefined" ? globalThis : this);
