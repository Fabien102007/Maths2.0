/* Interface du diagnostic ciblé, de la question de compréhension et des révisions de compréhension.
   Les questions et les règles viennent de skills.js. */
window.MathEvoSkillsUI = function (deps) {
  "use strict";
  const S = window.MathEvoSkills;
  const { esc, typeset, record, events, openCourse, openLab, nextExercise } = deps;

  const shuffled = list => {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Affiche une question ; « answered » reçoit (réussite, type d'erreur) une seule fois.
  function question(host, heading, item, chapter, answered, next) {
    const choices = shuffled(item.choices);
    host.hidden = false;
    host.innerHTML = '<div class="skill-card"><div class="eyebrow">' + esc(heading) + '</div><p class="skill-question">' + esc(item.q) + '</p>' +
      '<div class="skill-choices">' + choices.map((c, i) => '<button type="button" class="skill-choice" data-skill-choice="' + i + '"' + (c.correct ? ' data-correct="1"' : '') + '>' + esc(c.text) + '</button>').join("") + '</div>' +
      '<div class="skill-feedback" role="status" hidden></div></div>';
    const buttons = [...host.querySelectorAll("[data-skill-choice]")];
    buttons.forEach(button => button.onclick = () => {
      const chosen = choices[Number(button.dataset.skillChoice)];
      buttons.forEach((b, i) => {
        b.disabled = true;
        if (choices[i].correct) b.classList.add("is-right");
      });
      if (!chosen.correct) button.classList.add("is-wrong");
      record(chapter, item.id, chosen.correct, chosen.error);
      const right = choices.find(c => c.correct);
      const feedback = host.querySelector(".skill-feedback");
      feedback.hidden = false;
      feedback.innerHTML = '<b>' + (chosen.correct ? "Juste." : "Pas encore.") + '</b> <span>' + esc(chosen.note) + '</span>' +
        (chosen.correct ? '' : '<p>' + esc(right.note) + '</p>') + '<div class="skill-actions"></div>';
      answered(chosen.correct, chosen.error);
      if (next) {
        const go = document.createElement("button");
        go.type = "button"; go.className = "btn primary"; go.dataset.skillNext = "1"; go.textContent = "Continuer →";
        go.onclick = next;
        feedback.querySelector(".skill-actions").append(go);
      }
      typeset(feedback);
    });
    typeset(host);
  }

  function diagnose(host, chapter) {
    const steps = S.CHAPTERS[chapter];
    if (!steps) return;
    const results = {}, asked = new Set();
    let index = 0, retry = false;
    const ask = () => {
      const step = steps[index];
      const item = S.pick(events(), step, asked);
      asked.add(item.id);
      question(host, "DIAGNOSTIC · ÉTAPE " + (index + 1) + " / " + steps.length + " · " + step.title.toUpperCase(), item, chapter, correct => {
        // Une seule erreur peut être une étourderie : une seconde question confirme avant de conclure.
        if (!retry && !correct && step.questions.length > 1) { retry = true; return; }
        results[step.id] = retry ? (correct ? "unsure" : false) : correct;
        retry = false;
        index++;
      }, () => index < steps.length ? ask() : summary());
    };
    const summary = () => {
      const { blocking, unsure } = S.conclude(chapter, results);
      const target = blocking || unsure[0] || null;
      const label = step => results[step.id] === true ? "Réussie" : results[step.id] === "unsure" ? "Hésitation" : "À travailler";
      host.innerHTML = '<div class="skill-card"><div class="eyebrow">RÉSULTAT DU DIAGNOSTIC</div><h3>' +
        esc(blocking ? "Le blocage probable : " + blocking.title.toLowerCase() : unsure.length ? "À consolider : " + unsure[0].title.toLowerCase() : "Aucun blocage repéré sur ces questions") + '</h3>' +
        '<ul class="skill-steps">' + steps.map(step => '<li class="skill-' + (results[step.id] === true ? "ok" : results[step.id] === "unsure" ? "unsure" : "work") + '"><span>' + esc(step.title) + '</span><b>' + label(step) + '</b></li>').join("") + '</ul>' +
        (target ? '<p class="skill-remedy">' + esc(target.remedy) + '</p>' : '<p class="subtle">Quelques questions ne prouvent pas la maîtrise : confirme-la sur un exercice rédigé.</p>') +
        '<div class="skill-actions"><button type="button" class="btn primary" data-skill-exercise>Vérifier sur un exercice →</button>' +
        (target ? '<button type="button" class="btn ghost" data-skill-course>Revoir le cours</button>' : '') +
        (target?.lab ? '<button type="button" class="btn ghost" data-skill-lab>Manipuler dans le labo</button>' : '') + '</div></div>';
      host.querySelector("[data-skill-exercise]").onclick = () => nextExercise(chapter);
      const course = host.querySelector("[data-skill-course]");
      if (course) course.onclick = () => openCourse(chapter);
      const lab = host.querySelector("[data-skill-lab]");
      if (lab) lab.onclick = () => openLab(target.lab);
      typeset(host);
    };
    ask();
  }

  // Une question avant de considérer un exercice réussi seul comme terminé.
  function check(host, chapter, done) {
    const choice = S.checkQuestion(events(), chapter);
    if (!choice) return false;
    question(host, "VÉRIFIE QUE TU AS COMPRIS · " + choice.step.title.toUpperCase(), choice.question, chapter, (correct, error) => {
      done(correct, error);
      const note = document.createElement("p");
      note.className = "subtle";
      note.textContent = correct
        ? "Compréhension confirmée sur ce point du chapitre."
        : "Ta réussite est enregistrée comme « avec aide » : revois ce point, puis refais un autre exercice. " + choice.step.remedy;
      host.querySelector(".skill-actions").before(note);
    }, null);
    return true;
  }

  // Série de questions pour les révisions : erreurs d'abord, puis jamais vues, puis les plus anciennes.
  function practice(host, chapters, finished, limit) {
    const latest = S.answers(events());
    const rank = q => { const e = latest.get(S.itemId(q)); return !e ? [1, 0] : [e.correct ? 2 : 0, Date.parse(e.timestamp)]; };
    const queue = chapters.filter(S.has).flatMap(chapter => S.CHAPTERS[chapter].flatMap(step => step.questions.map(item => ({ chapter, step, item }))))
      .sort((a, b) => rank(a.item)[0] - rank(b.item)[0] || rank(a.item)[1] - rank(b.item)[1])
      .slice(0, limit || 8);
    if (!queue.length) return false;
    let index = 0, right = 0;
    const ask = () => {
      const entry = queue[index];
      question(host, "COMPRÉHENSION · " + (index + 1) + " / " + queue.length + " · " + entry.step.title.toUpperCase(), entry.item, entry.chapter,
        correct => { if (correct) right++; index++; },
        () => index < queue.length ? ask() : finished(right, queue.length));
    };
    ask();
    return true;
  }

  return Object.freeze({ diagnose, check, practice });
};
