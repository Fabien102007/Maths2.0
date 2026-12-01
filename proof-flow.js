/* MathEvo Proof, parcours de l'élève : retranscription, vérification par l'élève, puis analyse.
   La photo reste en mémoire le temps de la vérification ; elle n'est pas enregistrée. */
window.MathEvoProofFlow = function (deps) {
  "use strict";
  const { $, esc, typeset, toast, getState, save, persistSoon, isDemo, request, assistFor, onReport } = deps;
  const P = window.MathEvoProof;
  const photos = new Map();
  let busy = false;

  const drafts = () => { const s = getState(); s.proofDrafts = s.proofDrafts && typeof s.proofDrafts === "object" ? s.proofDrafts : {}; return s.proofDrafts; };
  const contextFor = (type, e, extra) => ({ type, exerciseId: e.id, topic: e.topic, title: e.title, question: e.question, level: e.level, difficulty: e.difficulty, category: e.category, ...extra });
  const status = text => { const node = $("#proofStatus"); if (node) node.textContent = text; };

  function open(exercise, draft) {
    drafts()[exercise.id] = { ...draft, updatedAt: Date.now() };
    save();
    render(exercise);
    $("#proofConfirm")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // Étape 1 : une photo est d'abord retranscrite ; un texte tapé passe directement à la vérification.
  async function start(exercise, { text, image }) {
    if (busy) return;
    if (!image) {
      if (!text) { toast("Écris ta démarche ou ajoute une photo."); return; }
      open(exercise, { text, origin: "typed" });
      return;
    }
    if (isDemo) { toast("Mode aperçu : aucune photo n'est lue et aucun bilan n'est produit."); return; }
    busy = true;
    status("Retranscription en cours…");
    try {
      const reply = await request({ context: contextFor("proof_transcription_exercise", exercise), text: P.TRANSCRIPTION_INSTRUCTIONS + (text ? "\n\nL'étudiant a aussi tapé des notes ; ne les mélange pas à la retranscription de la photo." : ""), image });
      const result = P.parseTranscription(reply);
      if (!result.ok) throw new Error("la réponse ne contient pas de retranscription exploitable. Réessaie avec une photo nette, ou tape ta démonstration.");
      photos.set(exercise.id, image);
      busy = false;
      open(exercise, { text: result.lines.join("\n"), origin: "photo" });
      status("");
    } catch (error) {
      busy = false;
      status("Retranscription impossible : " + error.message);
    }
  }

  // Étape 2 : l'analyse porte uniquement sur le texte confirmé.
  async function analyse(exercise) {
    const draft = drafts()[exercise.id];
    const checked = P.checkConfirmed(draft?.text);
    if (!checked.ok) { toast(checked.reason); return; }
    if (isDemo) { toast("Mode aperçu : aucune analyse n'est produite."); return; }
    if (busy) return;
    busy = true;
    const button = $("#proofAnalyse"); if (button) button.disabled = true;
    status("Analyse ligne par ligne en cours…");
    try {
      const reply = await request({ context: contextFor("proof_review_exercise", exercise, { origin: draft.origin }), text: P.analysisInstructions(checked.lines), image: null });
      const state = getState(), help = assistFor(exercise.id);
      state.proofReviews = Array.isArray(state.proofReviews) ? state.proofReviews : [];
      state.proofReviews.push({ exerciseId: exercise.id, topic: exercise.topic, reply, lines: checked.lines, origin: draft.origin, createdAt: Date.now(), status: "pending", assisted: help.hints > 0 || help.solution });
      if (state.proofReviews.length > 40) state.proofReviews = state.proofReviews.slice(-40);
      delete drafts()[exercise.id];
      photos.delete(exercise.id);
      busy = false;
      save();
      onReport(exercise.id);
    } catch (error) {
      busy = false;
      if (button) button.disabled = false;
      status("Analyse impossible : " + error.message + " Ta retranscription est conservée.");
    }
  }

  function render(exercise) {
    const host = $("#proofConfirm");
    if (!host) return;
    const draft = drafts()[exercise.id];
    host.hidden = !draft;
    if (!draft) { host.innerHTML = ""; return; }
    const photo = photos.get(exercise.id);
    host.innerHTML = '<div class="eyebrow">VÉRIFIE LA RETRANSCRIPTION</div><h3>Est-ce bien ce que tu as écrit ?</h3>' +
      '<p class="subtle">' + (draft.origin === "photo" ? "L’IA peut mal lire. Compare chaque ligne avec ta copie et corrige les erreurs de lecture, sans améliorer ta démonstration." : "Une ligne du texte correspond à une étape de ton raisonnement.") + '</p>' +
      (photo ? '<details open><summary>Ta photo</summary><img class="proof-photo" alt="Copie manuscrite envoyée" src="' + photo + '"></details>' : draft.origin === "photo" ? '<p class="ad-warning">La photo n’est plus en mémoire : compare avec ta copie papier.</p>' : '') +
      '<label class="proof-label" for="proofTranscript">Une étape par ligne</label><textarea id="proofTranscript" rows="9" spellcheck="false">' + esc(draft.text) + '</textarea>' +
      '<p id="proofDoubts" class="ad-warning" role="status" hidden></p><div id="proofPreview" class="proof-preview" aria-label="Aperçu numéroté"></div>' +
      '<label class="ad-finished"><input type="checkbox" id="proofCertify"> Cette retranscription correspond à ce que j’ai écrit</label>' +
      '<div class="ad-proof-actions"><button type="button" class="btn primary" id="proofAnalyse" disabled>Faire analyser ce texte</button><button type="button" class="btn ghost" id="proofDiscard">Abandonner</button></div>';
    const area = $("#proofTranscript"), certify = $("#proofCertify"), button = $("#proofAnalyse"), doubts = $("#proofDoubts"), preview = $("#proofPreview");
    let timer = null;
    const refresh = () => {
      const checked = P.checkConfirmed(area.value);
      doubts.hidden = checked.ok;
      doubts.textContent = checked.ok ? "" : checked.reason;
      button.disabled = !(checked.ok && certify.checked);
      clearTimeout(timer);
      timer = setTimeout(() => {
        preview.innerHTML = P.splitLines(area.value).map((line, i) => '<div class="proof-preview-line"><b>L' + (i + 1) + '</b><span>' + esc(line) + '</span></div>').join("");
        typeset(preview);
      }, 350);
    };
    // Toute modification demande une nouvelle confirmation.
    area.addEventListener("input", () => { draft.text = area.value; certify.checked = false; persistSoon(); refresh(); });
    certify.addEventListener("change", refresh);
    button.onclick = () => analyse(exercise);
    $("#proofDiscard").onclick = () => { delete drafts()[exercise.id]; photos.delete(exercise.id); save(); render(exercise); };
    refresh();
  }

  // L'IA a mal lu : le bilan est écarté et l'on revient au texte, sans rien écrire dans le profil.
  function reportMisread(exercise, review) {
    review.status = "rejected";
    open(exercise, { text: (review.lines || []).join("\n"), origin: review.origin || "typed" });
  }

  return Object.freeze({ start, render, reportMisread });
};
