/* Révisions des exercices, chargées après course-revisions.js.
   1. Difficultés surévaluées ramenées à leur niveau réel.
   2. Nouveaux exercices avancés avec correction justifiée. Relecture par un enseignant : à faire. */
(() => {
"use strict";
const R = String.raw;

const reclassified = {
  "m4-73": "Facile", "m4-76": "Facile", "m4-79": "Facile", "m4-82": "Facile", "m4-85": "Facile",
  "m4-64": "Intermédiaire", "m4-67": "Intermédiaire", "m4-70": "Intermédiaire", "m4-88": "Intermédiaire",
  "l1-basis-3": "Intermédiaire", "l1-matrix-3": "Intermédiaire", "l2-multi-3": "Intermédiaire", "term-ex-16": "Intermédiaire"
};
for (const [id, difficulty] of Object.entries(reclassified)) {
  const exercise = window.EXERCISES.find(e => e.id === id);
  if (!exercise) throw new Error("Exercice inconnu : " + id);
  exercise.difficulty = difficulty;
  exercise.title = exercise.title.replace(/Facile|Intermédiaire|Avancé/, difficulty);
}

function add(id, topicId, name, question, hints, steps, answer, check) {
  const topic = window.TOPICS.find(t => t.id === topicId);
  if (!topic || window.EXERCISES.some(e => e.id === id)) throw new Error("Exercice invalide : " + id);
  window.EXERCISES.push({
    id, topic: topicId, category: topic.category, level: topic.level, difficulty: "Avancé",
    title: topic.title + " — Avancé · " + name, question, hints, solutionSteps: steps, answer, check
  });
}

add("adv-deriv-ln", "derivative", "Encadrer le logarithme",
  R`Démontrer que pour tout $x>0$ : $\dfrac{x}{1+x}<\ln(1+x)<x$.`,
  [R`Quel théorème relie $\ln(1+x)-\ln 1$ à une valeur de la dérivée ?`, R`Écrivez $\ln(1+x)=\dfrac{x}{1+c}$ avec $c\in\,]0,x[$, puis encadrez $1+c$.`],
  [R`**Vérifier les hypothèses.** Soit $x>0$ et $f(t)=\ln(1+t)$. La fonction $f$ est continue sur $[0,x]$ et dérivable sur $]0,x[$.`,
   R`**Appliquer les accroissements finis.** Il existe $c\in\,]0,x[$ tel que $f(x)-f(0)=f'(c)\,x$, soit $\ln(1+x)=\dfrac{x}{1+c}$.`,
   R`**Encadrer.** De $0<c<x$ on tire $1<1+c<1+x$. L'inverse est strictement décroissant sur les réels positifs : $\dfrac1{1+x}<\dfrac1{1+c}<1$.`,
   R`**Conclure.** On multiplie par $x>0$, ce qui conserve le sens : $\dfrac{x}{1+x}<\ln(1+x)<x$.`],
  R`Accroissements finis appliqués à $t\mapsto\ln(1+t)$ sur $[0,x]$.`, R`Les inégalités sont strictes parce que $c$ est strictement entre 0 et $x$.`);

add("adv-int-riemann", "integrals", "Limite d'une somme",
  R`Déterminer la limite de $S_n=\displaystyle\sum_{k=1}^{n}\frac{n}{n^2+k^2}$.`,
  [R`Mettez $\dfrac1n$ en facteur.`, R`Reconnaissez une somme de Riemann de $t\mapsto\dfrac1{1+t^2}$ sur $[0,1]$.`],
  [R`**Transformer la somme.** Pour $n\geq1$ : $\dfrac{n}{n^2+k^2}=\dfrac1n\cdot\dfrac{1}{1+(k/n)^2}$.`,
   R`**Reconnaître une somme de Riemann.** $S_n=\dfrac1n\sum_{k=1}^n f(k/n)$ avec $f(t)=\dfrac1{1+t^2}$ : subdivision régulière de $[0,1]$, points à droite.`,
   R`**Justifier la convergence.** $f$ est continue sur $[0,1]$, donc ces sommes convergent vers $\int_0^1 f$.`,
   R`**Calculer.** $\int_0^1\dfrac{dt}{1+t^2}=\arctan 1-\arctan0=\dfrac\pi4$.`],
  R`$S_n\to\pi/4$.`, R`La continuité de $f$ sur le segment doit être citée.`);

add("adv-series-telescope", "series", "Nature par équivalent",
  R`Étudier la nature de la série $\displaystyle\sum_{n\geq1}\frac{\sqrt{n+1}-\sqrt n}{n}$.`,
  [R`Multipliez par la quantité conjuguée.`, R`Cherchez un équivalent, après avoir vérifié le signe du terme général.`],
  [R`**Transformer.** $\sqrt{n+1}-\sqrt n=\dfrac1{\sqrt{n+1}+\sqrt n}$, donc $u_n=\dfrac{1}{n(\sqrt{n+1}+\sqrt n)}$.`,
   R`**Signe.** $u_n>0$ pour tout $n\geq1$ : le critère des équivalents est applicable.`,
   R`**Équivalent.** $\sqrt{n+1}+\sqrt n\sim2\sqrt n$, donc $u_n\sim\dfrac{1}{2n^{3/2}}$.`,
   R`**Conclure.** La série de Riemann d'exposant $3/2>1$ converge. Les deux séries à termes positifs ont la même nature : $\sum u_n$ converge.`],
  R`La série converge.`, R`Sans la positivité, un équivalent ne suffit pas.`);

add("adv-taylor-limit", "taylor", "Lever une indétermination",
  R`Déterminer $\displaystyle\lim_{x\to0}\frac{e^x-1-x-\frac{x^2}{2}}{x-\sin x}$.`,
  [R`À quel ordre apparaît le premier terme non nul du numérateur ? et du dénominateur ?`, R`Développez les deux à l'ordre 3.`],
  [R`**Numérateur.** $e^x=1+x+\dfrac{x^2}2+\dfrac{x^3}6+o(x^3)$, donc le numérateur vaut $\dfrac{x^3}{6}+o(x^3)$.`,
   R`**Dénominateur.** $\sin x=x-\dfrac{x^3}6+o(x^3)$, donc $x-\sin x=\dfrac{x^3}6+o(x^3)$ ; il est non nul pour $x\neq0$ assez petit.`,
   R`**Quotient.** Après division par $x^3$ : $\dfrac{1/6+o(1)}{1/6+o(1)}$.`,
   R`**Conclure.** La limite du dénominateur est non nulle, donc le quotient tend vers $1$.`],
  R`La limite vaut 1.`, R`Un développement à l'ordre 2 ne permet pas de conclure.`);

add("adv-compact-infini", "compactness", "Borne atteinte sur un non-compact",
  R`Soit $f:[0,+\infty[\to\mathbb R$ continue avec $\lim_{x\to+\infty}f(x)=0$. Montrer que $|f|$ atteint un maximum.`,
  [R`$[0,+\infty[$ n'est pas compact : ramenez-vous à un segment.`, R`S'il existe $x_0$ avec $f(x_0)\neq0$, au-delà de quel rang a-t-on $|f(x)|<|f(x_0)|$ ?`],
  [R`**Cas trivial.** Si $f=0$, le maximum $0$ est atteint partout.`,
   R`**Choisir un seuil.** Sinon, soit $x_0$ avec $|f(x_0)|>0$. Comme $f\to0$, il existe $A\geq x_0$ tel que $|f(x)|<|f(x_0)|$ pour tout $x>A$.`,
   R`**Utiliser la compacité.** $[0,A]$ est un segment et $|f|$ est continue : elle y atteint un maximum $m$ en un point $c$. Comme $x_0\in[0,A]$, on a $m\geq|f(x_0)|$.`,
   R`**Conclure.** Pour $x>A$, $|f(x)|<|f(x_0)|\leq m$. Donc $m=|f(c)|$ est le maximum de $|f|$ sur $[0,+\infty[$.`],
  R`On se ramène à un segment $[0,A]$ contenant un point où $|f|$ est non nulle.`, R`Il faut imposer $A\geq x_0$.`);

add("adv-compact-point-fixe", "compactness", "Point fixe sur un compact",
  R`Soit $K\subset\mathbb R$ compact non vide et $f:K\to K$ telle que $|f(x)-f(y)|<|x-y|$ pour tous $x\neq y$. Montrer que $f$ a un unique point fixe.`,
  [R`Étudiez la fonction $g(x)=|f(x)-x|$.`, R`Si le minimum de $g$ en $c$ n'est pas nul, comparez $g(f(c))$ à $g(c)$.`],
  [R`**Continuité.** L'inégalité donne $|f(x)-f(y)|\leq|x-y|$ pour tous $x,y$ : $f$ est continue, donc $g$ aussi.`,
   R`**Minimum.** $K$ est compact non vide : $g$ atteint son minimum en un point $c\in K$.`,
   R`**Raisonner par l'absurde.** Si $f(c)\neq c$, alors $f(c)\in K$ et $g(f(c))=|f(f(c))-f(c)|<|f(c)-c|=g(c)$, ce qui contredit la minimalité. Donc $f(c)=c$.`,
   R`**Unicité.** Si $a\neq b$ sont deux points fixes, $|a-b|=|f(a)-f(b)|<|a-b|$ : contradiction.`],
  R`Le minimum de $x\mapsto|f(x)-x|$ est nul.`, R`L'hypothèse $f(K)\subset K$ permet d'évaluer $g$ en $f(c)$.`);

add("adv-linmap-carre-nul", "linear-maps", "Endomorphisme de carré nul",
  R`Soit $E$ de dimension finie $n$ et $f\in\mathcal L(E)$ tel que $f\circ f=0$. Montrer que $\operatorname{rg}f\leq n/2$.`,
  [R`Que dit $f\circ f=0$ sur l'image de $f$ ?`, R`Combinez l'inclusion obtenue avec le théorème du rang.`],
  [R`**Inclusion.** Soit $y\in\operatorname{Im}f$ : $y=f(x)$. Alors $f(y)=f(f(x))=0$, donc $y\in\ker f$. Ainsi $\operatorname{Im}f\subset\ker f$.`,
   R`**Comparer les dimensions.** On en déduit $\operatorname{rg}f\leq\dim\ker f$.`,
   R`**Théorème du rang.** $E$ est de dimension finie : $\dim\ker f=n-\operatorname{rg}f$.`,
   R`**Conclure.** $\operatorname{rg}f\leq n-\operatorname{rg}f$, donc $2\operatorname{rg}f\leq n$.`],
  R`$\operatorname{Im}f\subset\ker f$ puis théorème du rang.`, R`La dimension finie sert au théorème du rang.`);

add("adv-eigen-uns", "eigenvalues", "Matrice formée de 1",
  R`Soit $J\in M_3(\mathbb R)$ dont tous les coefficients valent 1. Diagonaliser $J$ et calculer $J^n$ pour $n\geq1$.`,
  [R`Quel est le rang de $J$ ? Qu'en déduit-on pour la valeur propre 0 ?`, R`Calculez $J\,(1,1,1)^T$, puis $J^2$.`],
  [R`**Noyau.** $J$ est de rang 1, donc $\dim\ker J=2$. Une base est $(1,-1,0)$ et $(1,0,-1)$ : $0$ est valeur propre.`,
   R`**Autre valeur propre.** $J(1,1,1)^T=3(1,1,1)^T$ : $3$ est valeur propre.`,
   R`**Diagonaliser.** Les espaces propres sont de dimensions 2 et 1, de somme 3 : $J$ est diagonalisable, semblable à $\operatorname{diag}(0,0,3)$.`,
   R`**Puissances.** $J^2=3J$. Par récurrence, si $J^n=3^{n-1}J$, alors $J^{n+1}=3^{n-1}J^2=3^nJ$. Donc $J^n=3^{n-1}J$ pour tout $n\geq1$.`],
  R`$J\sim\operatorname{diag}(0,0,3)$ et $J^n=3^{n-1}J$.`, R`La formule n'est pas affirmée pour $n=0$.`);

add("adv-eucl-moyennes", "euclidean", "Une inégalité par Cauchy-Schwarz",
  R`Soient $a_1,\dots,a_n>0$. Montrer que $\left(\sum a_i\right)\left(\sum\dfrac1{a_i}\right)\geq n^2$ et caractériser l'égalité.`,
  [R`Écrivez $1=\sqrt{a_i}\cdot\dfrac1{\sqrt{a_i}}$.`, R`Appliquez Cauchy-Schwarz dans $\mathbb R^n$ à deux vecteurs bien choisis.`],
  [R`**Choisir les vecteurs.** Soient $x=(\sqrt{a_i})_i$ et $y=(1/\sqrt{a_i})_i$, bien définis car $a_i>0$.`,
   R`**Calculer.** $\langle x,y\rangle=n$, $\|x\|^2=\sum a_i$ et $\|y\|^2=\sum 1/a_i$.`,
   R`**Appliquer.** Cauchy-Schwarz donne $n^2\leq\left(\sum a_i\right)\left(\sum 1/a_i\right)$.`,
   R`**Égalité.** Elle équivaut à $x$ et $y$ liés : $\sqrt{a_i}=\lambda/\sqrt{a_i}$, soit $a_i=\lambda$. L'égalité a lieu exactement si tous les $a_i$ sont égaux.`],
  R`Cauchy-Schwarz avec $(\sqrt{a_i})$ et $(1/\sqrt{a_i})$.`, R`Le cas d'égalité doit être traité dans les deux sens.`);

add("adv-multi-extrema", "multivariable", "Nature des points critiques",
  R`Étudier les extremums de $f(x,y)=x^3+y^3-3xy$ sur $\mathbb R^2$.`,
  [R`Résolvez d'abord $\nabla f=0$.`, R`Utilisez la hessienne en chaque point critique, puis distinguez local et global.`],
  [R`**Points critiques.** $\nabla f=0$ équivaut à $x^2=y$ et $y^2=x$. Alors $x^4=x$, donc $x\in\{0,1\}$ : points $(0,0)$ et $(1,1)$.`,
   R`**Hessienne.** $f$ est de classe $C^2$ et $H=\begin{pmatrix}6x&-3\\-3&6y\end{pmatrix}$.`,
   R`**En $(0,0)$.** $\det H=-9<0$ : point selle.`,
   R`**En $(1,1)$.** $\det H=27>0$ et $6>0$ : minimum local strict, de valeur $-1$.`,
   R`**Global ?** $f(x,0)=x^3\to-\infty$ quand $x\to-\infty$ : $f$ n'a ni minimum ni maximum global.`],
  R`Selle en $(0,0)$, minimum local non global en $(1,1)$.`, R`Un minimum local n'est pas forcément global.`);

add("adv-trig-equation", "trigonometry", "Combinaison de sinus et cosinus",
  R`Résoudre dans $\mathbb R$ : $\cos x+\sqrt3\,\sin x=1$.`,
  [R`Factorisez par $2$.`, R`Reconnaissez $\cos(x-\pi/3)$.`],
  [R`**Normaliser.** L'équation équivaut à $\dfrac12\cos x+\dfrac{\sqrt3}{2}\sin x=\dfrac12$.`,
   R`**Reconnaître.** Comme $\cos(\pi/3)=1/2$ et $\sin(\pi/3)=\sqrt3/2$, le membre de gauche vaut $\cos(x-\pi/3)$.`,
   R`**Résoudre.** $\cos(x-\pi/3)=\cos(\pi/3)$ équivaut à $x-\pi/3=\pm\pi/3+2k\pi$, $k\in\mathbb Z$.`,
   R`**Conclure.** Les solutions sont $x=2k\pi$ ou $x=\dfrac{2\pi}{3}+2k\pi$, $k\in\mathbb Z$.`],
  R`$x=2k\pi$ ou $x=2\pi/3+2k\pi$.`, R`Toutes les transformations sont des équivalences.`);

add("adv-complex-somme", "complex", "Somme de cosinus",
  R`Pour $n\in\mathbb N$ et $\theta\notin2\pi\mathbb Z$, calculer $C_n=\displaystyle\sum_{k=0}^n\cos(k\theta)$.`,
  [R`Écrivez $C_n$ comme la partie réelle d'une somme géométrique.`, R`Factorisez $e^{it}-1$ par l'angle moitié $e^{it/2}$.`],
  [R`**Passer aux complexes.** $C_n=\operatorname{Re}\left(\sum_{k=0}^n e^{ik\theta}\right)$.`,
   R`**Somme géométrique.** La raison $e^{i\theta}$ est différente de 1 car $\theta\notin2\pi\mathbb Z$ : la somme vaut $\dfrac{e^{i(n+1)\theta}-1}{e^{i\theta}-1}$.`,
   R`**Angle moitié.** $e^{it}-1=2i\,e^{it/2}\sin(t/2)$. La somme vaut donc $e^{in\theta/2}\,\dfrac{\sin((n+1)\theta/2)}{\sin(\theta/2)}$, avec $\sin(\theta/2)\neq0$.`,
   R`**Partie réelle.** Le quotient de sinus est réel, donc $C_n=\cos\!\left(\dfrac{n\theta}{2}\right)\dfrac{\sin((n+1)\theta/2)}{\sin(\theta/2)}$.`],
  R`$C_n=\cos(n\theta/2)\sin((n+1)\theta/2)/\sin(\theta/2)$.`, R`Contrôle : pour $n=0$, la formule donne 1.`);

add("adv-poly-multiplicite", "polynomials", "Multiplicité d'une racine",
  R`Pour $n\geq1$, soit $P=nX^{n+1}-(n+1)X^n+1$. Déterminer la multiplicité de la racine 1.`,
  [R`Comment la multiplicité se lit-elle sur les dérivées successives ?`, R`Calculez $P(1)$, $P'(1)$ puis $P''(1)$.`],
  [R`**Critère utilisé (admis).** Sur $\mathbb R$, $a$ est racine de multiplicité exactement $m$ si $P(a)=\dots=P^{(m-1)}(a)=0$ et $P^{(m)}(a)\neq0$.`,
   R`**Valeur.** $P(1)=n-(n+1)+1=0$.`,
   R`**Dérivée première.** $P'=n(n+1)(X^n-X^{n-1})$, donc $P'(1)=0$.`,
   R`**Dérivée seconde.** Pour $n\geq2$, $P''=n(n+1)\left(nX^{n-1}-(n-1)X^{n-2}\right)$, donc $P''(1)=n(n+1)\neq0$. Pour $n=1$, $P=(X-1)^2$ et $P''(1)=2$.`,
   R`**Conclure.** La multiplicité de 1 est exactement 2.`],
  R`1 est racine double.`, R`Montrer que $P''(1)\neq0$ est indispensable.`);

add("adv-systeme-parametre", "linear-systems", "Discussion selon un paramètre",
  R`Discuter selon $m\in\mathbb R$ : $\begin{cases}mx+y+z=1\\x+my+z=1\\x+y+mz=1\end{cases}$.`,
  [R`Calculez le déterminant et factorisez-le.`, R`Traitez séparément chaque valeur qui l'annule.`],
  [R`**Déterminant.** On trouve $m^3-3m+2=(m-1)^2(m+2)$.`,
   R`**Cas général.** Si $m\neq1$ et $m\neq-2$, la solution est unique. Le triplet $x=y=z=\dfrac1{m+2}$ vérifie le système : c'est donc la solution.`,
   R`**Cas $m=1$.** Les trois équations sont $x+y+z=1$ : les solutions sont les triplets $(1-y-z,\,y,\,z)$, avec $y,z\in\mathbb R$.`,
   R`**Cas $m=-2$.** En additionnant les trois équations, le membre de gauche est nul et celui de droite vaut 3 : aucune solution.`],
  R`Unique si $m\notin\{1,-2\}$ ; un plan de solutions si $m=1$ ; aucune si $m=-2$.`, R`Un déterminant nul ne dit pas à lui seul s'il y a zéro ou une infinité de solutions.`);

add("adv-proba-bayes", "probability", "Deux tests positifs",
  R`Une maladie touche 1 % d'une population. Un test est positif chez 99 % des malades et chez 5 % des non-malades. Calculer la probabilité d'être malade après un test positif, puis après deux positifs, les deux résultats étant supposés indépendants conditionnellement à l'état de la personne.`,
  [R`Nommez les événements et écrivez la formule de Bayes.`, R`Pour deux tests, multipliez les probabilités conditionnellement à « malade » puis à « non malade ».`],
  [R`**Notations.** $M$ : malade ; $T$ : test positif. $P(M)=0{,}01$, $P(T|M)=0{,}99$, $P(T|\overline M)=0{,}05$.`,
   R`**Un test.** $P(T)=0{,}01\times0{,}99+0{,}99\times0{,}05=0{,}0594$ (probabilités totales). Donc $P(M|T)=\dfrac{0{,}0099}{0{,}0594}=\dfrac16$.`,
   R`**Deux tests.** Par indépendance conditionnelle, les numérateurs sont $0{,}01\times0{,}99^2=0{,}009801$ et $0{,}99\times0{,}05^2=0{,}002475$.`,
   R`**Conclure.** $P(M|T_1\cap T_2)=\dfrac{0{,}009801}{0{,}012276}\approx0{,}798$.`],
  R`Environ 16,7 % après un positif et 79,8 % après deux.`, R`L'indépendance conditionnelle est une hypothèse forte, à énoncer.`);

add("adv-edo-second-membre", "differential-equations", "Équation avec second membre",
  R`Résoudre $y'-2y=e^x$ sur $\mathbb R$ avec $y(0)=0$.`,
  [R`Multipliez l'équation par $e^{-2x}$.`, R`Reconnaissez la dérivée de $e^{-2x}y(x)$, puis intégrez.`],
  [R`**Facteur intégrant.** $e^{-2x}>0$, donc l'équation équivaut à $e^{-2x}y'-2e^{-2x}y=e^{-x}$.`,
   R`**Reconnaître une dérivée.** Le membre de gauche est $\left(e^{-2x}y\right)'$.`,
   R`**Intégrer.** Sur l'intervalle $\mathbb R$ : $e^{-2x}y=-e^{-x}+C$, donc $y=Ce^{2x}-e^x$.`,
   R`**Condition initiale.** $y(0)=C-1=0$ donne $C=1$.`],
  R`$y(x)=e^{2x}-e^x$.`, R`Vérification : $y'-2y=2e^{2x}-e^x-2e^{2x}+2e^x=e^x$.`);
})();
