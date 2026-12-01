const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const context = vm.createContext({ window: {}, console });
for (const file of ["data.js", "curriculum.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
}

const topics = context.window.TOPICS || [];
const exercises = context.window.EXERCISES || [];
const flashcards = context.window.FLASHCARDS || [];
const unique = (items, label) => {
  const values = items.map(x => x.id);
  assert.equal(new Set(values).size, values.length, label + " : identifiants dupliqués");
};

assert.ok(topics.length >= 26, "Le catalogue doit contenir au moins 26 notions.");
assert.ok(exercises.length >= 117, "Le catalogue doit contenir au moins 117 exercices.");
assert.ok(flashcards.length >= 64, "Le catalogue doit contenir au moins 64 flashcards.");
unique(topics, "Notions");
unique(exercises, "Exercices");

const topicIds = new Set(topics.map(t => t.id));
for (const t of topics) {
  assert.ok(t.title && t.summary, "Notion sans titre ou résumé : " + t.id);
  assert.ok(t.definitions?.length, "Définitions manquantes : " + t.id);
  assert.ok(t.properties?.length, "Propriétés manquantes : " + t.id);
  assert.ok(t.example, "Exemple manquant : " + t.id);
  assert.ok(t.lessonSections?.length >= 3, "Cours insuffisamment structuré : " + t.id);
  for (const section of t.lessonSections) {
    assert.ok(section.title && section.body && section.body.trim().length >= 80, "Section de cours trop courte ou incomplète : " + t.id);
  }
  assert.ok(t.methods?.length, "Méthodes manquantes : " + t.id);
  assert.ok(t.commonErrors?.length, "Erreurs classiques manquantes : " + t.id);
  assert.ok(t.theorems?.length, "Théorèmes manquants : " + t.id);
  for (const prerequisite of t.prerequisites || []) {
    assert.ok(topicIds.has(prerequisite), "Prérequis inconnu " + prerequisite + " pour " + t.id);
  }
  for (const theorem of t.theorems || []) {
    assert.ok(theorem.title && theorem.statement && theorem.proof, "Théorème incomplet : " + t.id);
  }
}

for (const t of topics) {
  assert.ok(exercises.some(e => e.topic === t.id), "Aucun exercice associé à la notion : " + t.id);
}
assert.ok(exercises.filter(e => e.level === "L2").length >= 5, "Le parcours L2 doit proposer au moins cinq exercices.");
assert.ok(topics.some(t => t.level === "Prépa") && exercises.some(e => topics.find(t => t.id === e.topic)?.level === "Prépa"), "Le parcours approfondissement doit contenir cours et exercices.");

for (const e of exercises) {
  assert.ok(topicIds.has(e.topic), "Exercice sans notion associée : " + e.id);
  assert.ok(e.title && e.question, "Énoncé incomplet : " + e.id);
  assert.ok(e.answer && e.answer.trim(), "Correction manquante : " + e.id);
  assert.ok(e.solutionSteps?.length, "Correction non découpée : " + e.id);
  assert.ok(e.solutionSteps.every(step => typeof step === "string" && step.trim().length > 0), "Étape de correction vide : " + e.id);
  assert.ok(e.hints?.length >= 2, "Moins de deux indices : " + e.id);
}

const htmlFiles = ["app.html", "index.html", "landing.html", "privacy.html", "legal.html"];
for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const ref = match[1];
    if (!ref || ref.startsWith("#") || /^(?:https?:|data:|mailto:|tel:|javascript:)/i.test(ref)) continue;
    const local = decodeURIComponent(ref.split("?")[0].split("#")[0]);
    if (!local) continue;
    assert.ok(fs.existsSync(path.join(root, local)), file + " référence une ressource absente : " + ref);
  }
}

const appScript = fs.readFileSync(path.join(root, "app.js"), "utf8");
assert.ok(appScript.includes("async function sendChat(){"), "Le tuteur doit conserver son gestionnaire de requête asynchrone.");
assert.ok(appScript.includes("function openTutorWithContext(message,context=null){"), "Les cours et exercices doivent pouvoir ouvrir le tuteur contextuel.");
assert.ok(appScript.includes('$$("#tutorModes .mode").forEach'), "Le changement de mode du tuteur doit cibler tous les boutons.");
assert.ok(appScript.includes('labType==="trig"?[-1,0,1]'), "Le cercle trigonométrique doit conserver des graduations dans le cadre.");
assert.ok(appScript.includes('const base=[.65,.38],image=[base[0]*v,base[1]*v]'), "La visualisation des valeurs propres doit montrer Av = λv.");
assert.ok(appScript.includes('"fourier","eigen"].includes(labType)'), "Les légendes propres des visualisations doivent être préservées.");
assert.ok(appScript.includes("function scheduleCardReview(card,quality){") && appScript.includes("state.cardReviews[key]="), "Chaque flashcard doit conserver son propre calendrier de révision.");
assert.ok(appScript.includes('go("home");typeset(document.body);'), "L'application doit s'ouvrir sur la vue d'ensemble.");
assert.ok(appScript.includes('listHost.hidden=!!activeTopic') && appScript.includes('course-detail-open'), "La fiche d'un cours doit s'afficher seule après sélection.");
assert.ok(appScript.includes('id="courseBackList"'), "La fiche de cours doit proposer un retour à la liste.");
assert.ok(appScript.includes('<b>Correction rédigée</b>'), "Les corrections doivent être présentées sans étiquettes Étape 1, Étape 2, etc.");
assert.ok(!appScript.includes('<b>Étape ${i+1}</b>'), "Le rendu des corrections ne doit plus générer de numérotation par étapes.");
assert.ok(appScript.includes('$("#courseDetail [data-course-anchor]").forEach'), "Le sommaire des cours doit utiliser une sélection multiple.");
assert.ok(appScript.includes('typeset($("#courseDetail"))'), "Les formules LaTeX des fiches cours doivent être composées.");

// Garde-fous : sélection multiple écrite avec $() et fonctions redéclarées (la dernière écrase la première).
assert.ok(!/(^|[^$])\$\((?:"[^"]*"|'[^']*')\)\.forEach/.test(appScript), "Utiliser $$() pour parcourir plusieurs éléments.");
const declared = [...appScript.matchAll(/^(?:async )?function ([A-Za-z0-9_]+)\(/gm)].map(m => m[1]);
assert.deepEqual(declared.filter((name, i) => declared.indexOf(name) !== i), [], "Fonctions déclarées deux fois dans app.js.");
for (const [source, copy] of [["app.js", "app-notebook-tools.js"], ["style.css", "style-notebook-tools.css"]]) {
  assert.equal(fs.readFileSync(path.join(root, copy), "utf8"), fs.readFileSync(path.join(root, source), "utf8"), copy + " doit rester identique à " + source);
}
for (const file of ["app.html", "app-notebook.html"]) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  const order = ["adaptive-engine/engine.js", "adaptive-engine/mathevo-adapter.js", "adaptive-engine/proof.js", "adaptive-ui.js", "app-notebook-tools.js"].map(name => html.indexOf('src="' + name));
  assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), file + " : scripts adaptatifs absents ou mal ordonnés.");
}

// Chaque renvoi d'une section vers un théorème existe ; les cas corrigés restent affichés au bon endroit.
for (const t of topics) for (const section of t.lessonSections || []) {
  if (section.theorem !== undefined) assert.ok(t.theorems?.[section.theorem], t.id + " : renvoi vers un théorème inexistant (" + section.title + ")");
}
const shown = (id, sectionStart) => { const t = topics.find(x => x.id === id); return t.theorems[t.lessonSections.find(s => s.title.startsWith(sectionStart)).theorem]?.title; };
assert.equal(shown("continuity", "Le théorème des valeurs intermédiaires"), "Théorème des valeurs intermédiaires");
assert.equal(shown("continuity", "Sur un segment"), "Théorème des bornes atteintes");
assert.equal(shown("integrals", "Primitives"), "Théorème fondamental de l'analyse");
assert.equal(shown("taylor", "Formule de Taylor-Young"), "Formule de Taylor-Young en 0");

const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
assert.equal(manifest.start_url, "./app.html", "La PWA doit ouvrir directement l'espace de travail.");
assert.ok(fs.existsSync(path.join(root, manifest.start_url.replace(/^\.\//, ""))), "URL de démarrage PWA absente.");

for (const video of ["euler_helix.mp4", "derivative_tangent.mp4", "fourier_square.mp4", "riemann_integral.mp4", "epsilon_n_convergence.mp4", "gram_schmidt_geometry.mp4"]) {
  assert.ok(fs.existsSync(path.join(root, "assets", "manim", video)), "Vidéo Manim manquante : " + video);
}

console.log("Mathevo quality gate: OK");
console.log(topics.length + " notions · " + exercises.length + " exercices · " + flashcards.length + " flashcards");
console.log("Cours structurés, prérequis, corrections, ressources locales et manifeste PWA vérifiés.");
