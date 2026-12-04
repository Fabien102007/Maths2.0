/* Découpe une fiche de cours en pages courtes avec « Précédent » et « Suivant ».
   Agit sur la fiche déjà construite : aucun contenu n'est modifié, seulement réparti. */
(function (root) {
  "use strict";
  // Quantité de texte visible qu'une page peut contenir (les démonstrations repliées ne comptent pas).
  const ROOM = 800;
  const current = new Map();

  function size(node) {
    if (node.querySelector?.("video")) return ROOM;
    let total = node.textContent.length;
    node.querySelectorAll?.("details").forEach(details => [...details.children].slice(1).forEach(child => { total -= child.textContent.length; }));
    return total;
  }

  // Une section trop longue devient plusieurs pages, chacune reprenant son titre.
  function split(section) {
    const content = section.querySelector(".lesson-section-content");
    if (!content) return [section];
    const heading = content.querySelector("h3");
    const parts = [section];
    let body = content, used = 0;
    for (const item of [...content.children].filter(child => child !== heading)) {
      const wanted = size(item);
      if (used && used + wanted > ROOM) {
        const next = section.cloneNode(false);
        body = content.cloneNode(false);
        if (heading) body.append(heading.cloneNode(true));
        next.append(body);
        parts.push(next);
        used = 0;
      }
      if (body !== content) body.append(item);
      used += wanted;
    }
    return parts;
  }

  // Les pages très courtes sont réunies tant qu'elles restent lisibles d'un coup d'œil.
  const weight = page => page.nodes.reduce((sum, node) => sum + size(node), 0);
  function merge(pages) {
    const out = [];
    for (const page of pages) {
      const last = out[out.length - 1];
      if (last && weight(last) + weight(page) <= ROOM) last.nodes.push(...page.nodes);
      else out.push(page);
    }
    return out;
  }

  function group(nodes) {
    const pages = [], intro = [], asides = [];
    for (const node of nodes) {
      if (node.matches(".course-prerequisites,.lesson-reading-note")) intro.push(node);
      else if (node.matches("section.lesson-section")) split(node).forEach(part => pages.push({ nodes: [part], title: part.querySelector("h3")?.textContent || "Voir l’idée en mouvement" }));
      else if (node.matches("aside")) asides.push(node);
      else if (pages.length) pages[pages.length - 1].nodes.push(node);
      else intro.push(node);
    }
    const methods = asides.filter(a => a.matches(".lesson-summary"));
    const warnings = asides.filter(a => !a.matches(".lesson-summary"));
    if (methods.length) pages.push({ nodes: methods, title: "Méthodes à maîtriser" });
    if (warnings.length) pages.push({ nodes: warnings, title: "Pièges à éviter" });
    if (pages.length) pages[0].nodes.unshift(...intro);
    return merge(pages);
  }

  const button = (direction, text) => {
    const element = root.document.createElement("button");
    element.type = "button";
    element.className = "btn " + (direction > 0 ? "primary" : "ghost") + " course-page-" + (direction > 0 ? "next" : "prev");
    element.textContent = text;
    return element;
  };

  function paginate(host, topicId) {
    const actions = host.querySelector(".detail-actions");
    const anchor = host.querySelector(".prepa-rigor-note") || host.querySelector(".course-meta");
    if (!actions || !anchor) return;
    const nodes = [];
    for (let node = anchor.nextElementSibling; node && node !== actions; node = node.nextElementSibling) nodes.push(node);
    const pages = group(nodes);
    if (pages.length < 2) return;

    const doc = root.document, book = doc.createElement("div");
    book.className = "course-book";
    const head = doc.createElement("div");
    head.className = "course-page-head";
    const count = doc.createElement("span");
    count.className = "course-page-count";
    count.setAttribute("aria-live", "polite");
    const dots = doc.createElement("div");
    dots.className = "course-page-dots";
    head.append(count, dots);
    book.append(head);

    const sheets = pages.map((page, i) => {
      const sheet = doc.createElement("div");
      sheet.className = "course-page";
      sheet.append(...page.nodes);
      book.append(sheet);
      const dot = doc.createElement("button");
      dot.type = "button";
      dot.className = "course-page-dot";
      dot.setAttribute("aria-label", "Page " + (i + 1));
      dot.title = page.title;
      dot.onclick = () => show(i, true);
      dots.append(dot);
      return sheet;
    });

    const foot = doc.createElement("div");
    foot.className = "course-page-foot";
    const previous = button(-1, "← Précédent"), next = button(1, "Suivant →");
    previous.onclick = () => show(index - 1, true);
    next.onclick = () => show(index + 1, true);
    foot.append(previous, next);
    book.append(foot);
    anchor.after(book);

    let index = 0;
    function show(wanted, byUser) {
      const target = Math.max(0, Math.min(pages.length - 1, wanted));
      const backwards = target < index;
      index = target;
      current.set(topicId, index);
      sheets.forEach((sheet, i) => {
        sheet.hidden = i !== index;
        sheet.classList.remove("page-from-left", "page-from-right");
        if (i !== index) sheet.querySelectorAll("video").forEach(video => video.pause());
      });
      if (byUser) {
        void sheets[index].offsetWidth;
        sheets[index].classList.add(backwards ? "page-from-left" : "page-from-right");
        head.scrollIntoView({ behavior: root.MathEvoPrefs?.scrollBehavior() || "smooth", block: "nearest" });
      }
      count.textContent = "Page " + (index + 1) + " / " + pages.length;
      dots.querySelectorAll("button").forEach((dot, i) => dot.classList.toggle("active", i === index));
      previous.disabled = index === 0;
      next.disabled = index === pages.length - 1;
    }
    show(current.get(topicId) || 0, false);
  }

  root.MathEvoCoursePages = { paginate, reset: topicId => current.delete(topicId) };
})(typeof globalThis !== "undefined" ? globalThis : this);
