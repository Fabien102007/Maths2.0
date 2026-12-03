/* Outils du tuteur, sans interface ni réseau, testés par tests/tutor.test.cjs :
   - messages d'erreur compréhensibles à partir de la réponse du service ;
   - historique envoyé à l'IA, sans les messages d'erreur ni les générations de sujets ;
   - verdict « résultat » et « raisonnement » séparés ;
   - contrôle numérique des calculs que l'IA affirme. Un contrôle numérique n'est PAS une démonstration. */
(function (root) {
  "use strict";

  /* ---------- Erreurs du service ---------- */
  const PROBLEMS = {
    auth: { title: "Connexion nécessaire", message: "Connecte-toi à ton compte MathEvo pour utiliser le tuteur. Ton message est conservé.", action: "account" },
    premium: { title: "Accès non inclus", message: "Le service indique que cette demande n'est pas incluse dans ton offre. Ton message est conservé.", action: "account" },
    credits: { title: "Crédits du service IA épuisés", message: "Le service IA refuse la demande pour une question de crédits ou de quota. Aucun paiement n'est déclenché depuis cet écran. Réessaie plus tard ou signale-le.", action: "retry" },
    rate: { title: "Trop de demandes", message: "Le tuteur reçoit trop de demandes. Attends une minute avant de réessayer.", action: "retry" },
    large: { title: "Message trop volumineux", message: "Raccourcis ton message ou envoie une photo plus petite.", action: null },
    missing: { title: "Service introuvable", message: "L'adresse du tuteur ne répond pas (erreur 404). Le problème vient de MathEvo, pas de toi.", action: "retry" },
    server: { title: "Tuteur momentanément en panne", message: "Le service a rencontré une erreur. Réessaie dans quelques instants.", action: "retry" },
    network: { title: "Connexion au tuteur impossible", message: "Vérifie ta connexion Internet puis réessaie.", action: "retry" },
    timeout: { title: "Réponse trop longue à venir", message: "Le tuteur n'a pas répondu à temps. Réessaie, éventuellement avec une question plus courte.", action: "retry" },
    refused: { title: "Demande refusée", message: "Le service n'a pas accepté cette demande.", action: "retry" }
  };
  const CODES = { auth: "auth", premium: "premium", service_credits: "credits", credits: "credits", rate: "rate", busy: "rate", quota_reached: "rate", too_large: "large", config: "server", upstream: "server", timeout: "timeout" };

  // Le service actuel répond souvent 400 avec un texte : on lit donc le code, puis le texte, puis le statut.
  function classifyProblem({ status, code, error, kind } = {}) {
    const text = String(error || "");
    let key = kind || CODES[code];
    if (!key) {
      if (status === 401 || /connecte-toi|session (invalide|expir)|authentification|non authentifi/i.test(text)) key = "auth";
      else if (status === 402 || /cr[ée]dits?\b|insufficient|billing|solde|balance|quota exceeded|exceeded your current quota/i.test(text)) key = "credits";
      else if (status === 429 || /trop de (demandes|requ)|rate limit|limite (quotidienne|atteinte)/i.test(text)) key = "rate";
      else if (status === 403 || /premium|abonnement|r[ée]serv[ée]/i.test(text)) key = "premium";
      else if (status === 413) key = "large";
      else if (status === 404) key = "missing";
      else if (status >= 500) key = "server";
      else if (status >= 400) key = "refused";
      else key = "server";
    }
    const detail = [status ? "HTTP " + status : "", text.slice(0, 200)].filter(Boolean).join(" · ");
    // Pour un refus, le texte du service est la seule explication disponible.
    const own = ["credits", "premium", "refused", "rate"].includes(key) && text && !/^HTTP /.test(text);
    return { key, ...PROBLEMS[key], serviceText: own ? text.slice(0, 200) : "", detail };
  }

  /* ---------- Historique ---------- */
  const LIMITS = { input: 20000, message: 6000, history: 24000, turns: 10 };

  function buildHistory(history) {
    const kept = [];
    let total = 0;
    for (let i = history.length - 1; i >= 0 && kept.length < LIMITS.turns; i--) {
      const turn = history[i];
      if (!turn || turn.local || turn.isolated) continue;
      const text = String(turn.text || "").slice(0, LIMITS.message);
      if (total + text.length > LIMITS.history && kept.length) break;
      total += text.length;
      kept.unshift({ role: turn.role, text });
    }
    return kept;
  }

  /* ---------- Verdict et lignes de contrôle ---------- */
  const plain = value => String(value || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[*`.]/g, "");
  const RESULTS = ["juste", "faux", "absent"], REASONINGS = ["valide", "incomplet", "invalide", "absent"];
  const KINDS = { egal: 2, derivee: 2, primitive: 2, limite: 3, integrale: 4 };

  function parseReply(reply) {
    let verdict = null;
    const checks = [], kept = [];
    for (const line of String(reply || "").split(/\r?\n/)) {
      const bare = line.trim().replace(/^[>\-*\s`]+/, "").replace(/[`*\s]+$/, "");
      const v = bare.match(/^VERDICT\s*\|\s*r[ée]sultat\s*:\s*([^|]+)\|\s*raisonnement\s*:\s*(.+)$/i);
      if (v) {
        const result = plain(v[1]), reasoning = plain(v[2]);
        if (RESULTS.includes(result) && REASONINGS.includes(reasoning)) {
          // Un résultat juste obtenu par un raisonnement non valide n'est pas une réussite complète.
          verdict = { result, reasoning, complete: result === "juste" && reasoning === "valide" };
          continue;
        }
      }
      const c = bare.match(/^CONTROLE\s*\|\s*(\w+)\s*\|(.+)$/i);
      if (c) {
        const kind = plain(c[1]), args = c[2].split("|").map(a => a.trim());
        if (KINDS[kind] === args.length && args.every(Boolean)) { if (checks.length < 6) checks.push({ kind, args }); }
        else if (checks.length < 6) checks.push({ kind: "illisible", args });
        continue;
      }
      kept.push(line);
    }
    return { text: kept.join("\n").replace(/\n{3,}/g, "\n\n").trim(), verdict, checks };
  }

  const clean = source => String(source).replace(/^\$+|\$+$/g, "").replace(/\*\*/g, "^").trim();
  const POINTS = [-3.7, -2.3, -1.4, -0.6, -0.2, 0.15, 0.35, 0.8, 1.3, 1.9, 2.6, 4.2, 7.3];
  const close = (a, b, tolerance) => Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b));
  const number = value => String(Number(value.toPrecision(5))).replace(".", ",");

  function compare(left, right, tolerance) {
    let tested = 0;
    for (const x of POINTS) {
      const a = left(x), b = right(x);
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      tested++;
      if (!close(a, b, tolerance)) return { status: "contradiction", note: "en x = " + number(x) + " : " + number(a) + " contre " + number(b) };
    }
    return tested >= 5 ? { status: "ok", note: "accord en " + tested + " points" } : { status: "unknown", note: "pas assez de points calculables" };
  }

  const slope = f => x => {
    const h = 1e-5 * Math.max(1, Math.abs(x));
    return (f(x + h) - f(x - h)) / (2 * h);
  };

  function parseBound(source, evaluate) {
    const text = plain(source).replace(/\s/g, "").replace("∞", "inf").replace("infini", "inf");
    if (text === "+inf" || text === "inf") return Infinity;
    if (text === "-inf") return -Infinity;
    const value = evaluate(clean(source))(0);
    if (!Number.isFinite(value)) throw new Error("borne");
    return value;
  }

  // Prudent : on ne contredit que si les valeurs se stabilisent nettement ailleurs.
  function checkLimit(f, a, expected) {
    const approach = a === Infinity ? [1e2, 1e3, 1e4, 1e5] : a === -Infinity ? [-1e2, -1e3, -1e4, -1e5] : null;
    const sides = approach ? [approach] : [1, -1].map(side => [1e-2, 1e-3, 1e-4, 1e-5].map(d => a + side * d));
    let agreed = 0;
    for (const side of sides) {
      const values = side.map(f);
      if (values.every(v => !Number.isFinite(v))) continue;
      const last = values[3], previous = values[2];
      if (!Number.isFinite(last) || !Number.isFinite(previous)) return { status: "unknown", note: "valeurs non calculables près du point" };
      if (!Number.isFinite(expected)) {
        const sign = Math.sign(expected);
        // La croissance ne doit pas s'essouffler : une fonction qui plafonne très haut n'est pas infinie.
        const steps = values.slice(1).map((v, i) => sign * (v - values[i]));
        if (steps.every((step, i) => step > 0 && (i === 0 || step >= steps[i - 1])) && sign * last > 1000) { agreed++; continue; }
        return { status: "unknown", note: "un contrôle numérique ne permet pas de conclure pour une limite infinie" };
      }
      const settled = Math.abs(last - previous) <= 2e-3 * (1 + Math.abs(last));
      if (settled && Math.abs(last - expected) <= 2e-3 * (1 + Math.abs(expected))) agreed++;
      else if (settled && Math.abs(last - expected) > 2e-2 * (1 + Math.abs(expected))) return { status: "contradiction", note: "près du point, les valeurs approchent " + number(last) };
      else return { status: "unknown", note: "convergence trop lente ou irrégulière pour conclure" };
    }
    return agreed ? { status: "ok", note: "les valeurs proches du point concordent" } : { status: "unknown", note: "aucune valeur calculable" };
  }

  function simpson(f, a, b, n) {
    const h = (b - a) / n;
    let sum = f(a) + f(b);
    for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h);
    return sum * h / 3;
  }

  const LABELS = {
    egal: a => a[0] + " = " + a[1],
    derivee: a => "dérivée de " + a[0] + " = " + a[1],
    primitive: a => a[1] + " est une primitive de " + a[0],
    limite: a => "limite de " + a[0] + " en " + a[1] + " = " + a[2],
    integrale: a => "intégrale de " + a[0] + " de " + a[1] + " à " + a[2] + " = " + a[3]
  };

  // compile : analyseur de formules du labo (lab/math.js), sans eval.
  function runCheck(check, compile) {
    const label = LABELS[check.kind] ? LABELS[check.kind](check.args) : check.args.join(" | ");
    const done = result => ({ label, ...result });
    if (!LABELS[check.kind] || typeof compile !== "function") return done({ status: "unknown", note: "forme non vérifiable" });
    const fn = source => {
      const compiled = compile(clean(source), ["x"]);
      return x => compiled({ x });
    };
    const constant = source => {
      const compiled = compile(clean(source), ["x"]);
      return () => compiled({ x: NaN });
    };
    const [p, q, r, s] = check.args;
    try {
      if (check.kind === "egal") return done(compare(fn(p), fn(q), 1e-7));
      if (check.kind === "derivee") return done(compare(slope(fn(p)), fn(q), 2e-4));
      if (check.kind === "primitive") return done(compare(slope(fn(q)), fn(p), 2e-4));
      if (check.kind === "limite") return done(checkLimit(fn(p), parseBound(q, constant), parseBound(r, constant)));
      const f = fn(p), a = parseBound(q, constant), b = parseBound(r, constant), expected = parseBound(s, constant);
      if (![a, b, expected].every(Number.isFinite)) return done({ status: "unknown", note: "intégrale impropre : non vérifiée" });
      const coarse = simpson(f, a, b, 1000), fine = simpson(f, a, b, 2000);
      if (!Number.isFinite(fine) || !close(coarse, fine, 1e-5)) return done({ status: "unknown", note: "calcul numérique instable sur cet intervalle" });
      return done(close(fine, expected, 1e-5) ? { status: "ok", note: "valeur numérique " + number(fine) } : { status: "contradiction", note: "valeur numérique " + number(fine) });
    } catch (error) {
      return done({ status: "unknown", note: "formule non lisible par le contrôleur" });
    }
  }

  const api = Object.freeze({ PROBLEMS, LIMITS, classifyProblem, buildHistory, parseReply, runCheck });
  root.MathEvoTutorTools = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
