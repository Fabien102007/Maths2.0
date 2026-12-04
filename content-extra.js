/* Exercices et flashcards ajoutés aux chapitres les moins fournis.
   Chargé après exercise-revisions.js. Relecture par un enseignant : à faire. */
(() => {
"use strict";
const R = String.raw;
const LEVELS = { F: "Facile", I: "Intermédiaire", A: "Avancé" };

// [chapitre, difficulté F/I/A, énoncé, indice 1, indice 2, étape 1, étape 2, conclusion, vérification]
const add = (topicId, code, question, hint1, hint2, step1, step2, answer, check) => {
  const topic = window.TOPICS.find(t => t.id === topicId);
  if (!topic) throw new Error("Chapitre inconnu : " + topicId);
  const number = window.EXERCISES.filter(e => e.topic === topicId).length + 1;
  const difficulty = LEVELS[code];
  window.EXERCISES.push({
    id: "x-" + topicId + "-" + number, topic: topicId, category: topic.category, level: topic.level, difficulty,
    title: topic.title + " — " + difficulty + " · Exercice " + String(number).padStart(2, "0"),
    question, hints: [hint1, hint2], answer, check,
    solutionSteps: ["**Méthode.** " + step1, "**Calcul.** " + step2, "**Conclusion.** " + answer]
  });
};

/* Bases et dimension */
add("basis", "F", R`Dans la base $B=\big((1,2),(3,1)\big)$ de $\mathbb R^2$, déterminer les coordonnées de $v=(7,4)$.`,
  R`Cherchez $a$ et $b$ tels que $v=a(1,2)+b(3,1)$.`, R`Écrivez un système de deux équations.`,
  R`On cherche $a,b$ tels que $a(1,2)+b(3,1)=(7,4)$.`,
  R`$a+3b=7$ et $2a+b=4$. De la seconde, $b=4-2a$ ; la première donne $a+12-6a=7$, donc $a=1$ puis $b=2$.`,
  R`Les coordonnées de $v$ dans $B$ sont $(1,2)$.`, R`Contrôle : $1\cdot(1,2)+2\cdot(3,1)=(7,4)$.`);
add("basis", "I", R`Donner une base et la dimension de $H=\{(x,y,z)\in\mathbb R^3\mid x+2y-z=0\}$.`,
  R`Exprimez une variable en fonction des deux autres.`, R`Mettez ensuite $x$ et $y$ en facteur.`,
  R`L'équation s'écrit $z=x+2y$.`,
  R`$(x,y,z)=(x,y,x+2y)=x(1,0,1)+y(0,1,2)$. Les vecteurs $(1,0,1)$ et $(0,1,2)$ engendrent $H$ et ne sont pas colinéaires.`,
  R`$\big((1,0,1),(0,1,2)\big)$ est une base de $H$ et $\dim H=2$.`, R`Il faut les deux propriétés : famille libre et génératrice.`);
add("basis", "A", R`Montrer que $\big(1,\,X-1,\,(X-1)^2\big)$ est une base de $\mathbb R_2[X]$ et donner les coordonnées de $X^2$.`,
  R`Les degrés des trois polynômes sont deux à deux distincts.`, R`Écrivez $X=(X-1)+1$.`,
  R`Les trois polynômes ont des degrés distincts $0,1,2$ : la famille est libre. Elle compte $3=\dim\mathbb R_2[X]$ éléments, c'est donc une base.`,
  R`$X^2=\big((X-1)+1\big)^2=1+2(X-1)+(X-1)^2$.`,
  R`Les coordonnées de $X^2$ sont $(1,2,1)$.`, R`En $X=1$, les deux membres valent $1$.`);

/* Suites numériques (Terminale) */
add("term-sequences", "F", R`$(u_n)$ est arithmétique avec $u_0=3$ et de raison $4$. Calculer $u_{10}$ puis $u_0+u_1+\dots+u_{10}$.`,
  R`$u_n=u_0+nr$.`, R`Somme = nombre de termes × moyenne du premier et du dernier.`,
  R`Pour une suite arithmétique, $u_n=u_0+nr$.`,
  R`$u_{10}=3+40=43$. Il y a $11$ termes : la somme vaut $11\times\dfrac{3+43}{2}=253$.`,
  R`$u_{10}=43$ et la somme vaut $253$.`, R`De $u_0$ à $u_{10}$, il y a $11$ termes et non $10$.`);
add("term-sequences", "I", R`$(u_n)$ est géométrique avec $u_0=2$ et de raison $3$. Calculer $S=u_0+u_1+\dots+u_5$.`,
  R`Utilisez la formule de la somme géométrique.`, R`$S=u_0\dfrac{1-q^{6}}{1-q}$.`,
  R`La raison $q=3$ est différente de $1$ et la somme compte $6$ termes.`,
  R`$S=2\times\dfrac{1-3^6}{1-3}=3^6-1=728$.`,
  R`$S=728$.`, R`Contrôle : $2+6+18+54+162+486=728$.`);
add("term-sequences", "I", R`Déterminer la limite de $u_n=\dfrac{3n^2+1}{n^2+n}$ pour $n\geq1$.`,
  R`C'est une forme indéterminée $\infty/\infty$.`, R`Factorisez par $n^2$ au numérateur et au dénominateur.`,
  R`On factorise par le terme dominant $n^2$.`,
  R`$u_n=\dfrac{3+1/n^2}{1+1/n}$. Or $1/n\to0$ et $1/n^2\to0$.`,
  R`$u_n\to3$.`, R`Le dénominateur tend vers $1$, qui n'est pas nul.`);

/* Dérivation et étude de fonctions (Terminale) */
add("term-functions", "F", R`Dériver $f(x)=(2x+1)e^{x}$ sur $\mathbb R$.`,
  R`C'est un produit.`, R`$(uv)'=u'v+uv'$.`,
  R`On pose $u(x)=2x+1$ et $v(x)=e^x$.`,
  R`$f'(x)=2e^x+(2x+1)e^x$.`,
  R`$f'(x)=(2x+3)e^x$.`, R`$e^x>0$ : le signe de $f'$ est celui de $2x+3$.`);
add("term-functions", "I", R`Étudier les variations de $f(x)=xe^{-x}$ et donner son maximum.`,
  R`Dérivez le produit $x\times e^{-x}$.`, R`Étudiez le signe de $1-x$.`,
  R`$f'(x)=e^{-x}-xe^{-x}=(1-x)e^{-x}$.`,
  R`Comme $e^{-x}>0$, $f'(x)$ a le signe de $1-x$ : positif avant $1$, négatif après.`,
  R`$f$ croît sur $]-\infty,1]$, décroît sur $[1,+\infty[$ ; son maximum est $f(1)=e^{-1}$.`, R`Un maximum se lit sur un changement de signe de $f'$.`);
add("term-functions", "I", R`Résoudre $\ln x+\ln(x-2)=\ln 3$.`,
  R`Commencez par l'ensemble de définition.`, R`$\ln a+\ln b=\ln(ab)$.`,
  R`Il faut $x>0$ et $x-2>0$, donc $x>2$.`,
  R`L'équation devient $\ln\big(x(x-2)\big)=\ln3$, soit $x^2-2x-3=0$, de racines $3$ et $-1$.`,
  R`Seule $x=3$ appartient à $]2,+\infty[$ : $S=\{3\}$.`, R`$-1$ doit être rejeté.`);

/* Probabilités et loi binomiale (Terminale) */
add("term-probability", "F", R`Une urne contient $3$ boules rouges et $2$ noires. On tire deux boules avec remise. Quelle est la probabilité d'obtenir deux rouges ?`,
  R`Avec remise, les deux tirages sont indépendants.`, R`Multipliez les probabilités.`,
  R`À chaque tirage, la probabilité d'une rouge est $\dfrac35$.`,
  R`Les tirages étant indépendants : $\dfrac35\times\dfrac35=\dfrac9{25}$.`,
  R`La probabilité vaut $\dfrac{9}{25}$.`, R`Sans remise, le résultat serait différent.`);
add("term-probability", "I", R`$X$ suit la loi binomiale $\mathcal B(4,\,1/2)$. Calculer $P(X\geq1)$.`,
  R`Passez par l'événement contraire.`, R`Calculez $P(X=0)$.`,
  R`$P(X\geq1)=1-P(X=0)$.`,
  R`$P(X=0)=\left(\dfrac12\right)^4=\dfrac1{16}$.`,
  R`$P(X\geq1)=\dfrac{15}{16}$.`, R`Le contraire de « au moins un » est « aucun ».`);
add("term-probability", "I", R`On lance un dé équilibré. On gagne $6$ € si on obtient $6$, sinon on perd $1$ €. Calculer l'espérance du gain.`,
  R`Dressez la loi du gain $G$.`, R`$E(G)=\sum g\,P(G=g)$.`,
  R`$G=6$ avec probabilité $\dfrac16$ et $G=-1$ avec probabilité $\dfrac56$.`,
  R`$E(G)=6\times\dfrac16-1\times\dfrac56=\dfrac16$.`,
  R`L'espérance du gain est $\dfrac16$ € par partie.`, R`Une perte se compte négativement.`);

/* Calcul avec les complexes (Terminale) */
add("term-complex", "F", R`Soit $z=3+2i$. Calculer $z\,\overline z$.`,
  R`$\overline z=3-2i$.`, R`$z\overline z=|z|^2$.`,
  R`Le conjugué de $z$ est $3-2i$.`,
  R`$(3+2i)(3-2i)=9-4i^2=9+4$.`,
  R`$z\overline z=13$.`, R`Le résultat est un réel positif.`);
add("term-complex", "I", R`Résoudre dans $\mathbb C$ : $z^2+2z+5=0$.`,
  R`Calculez le discriminant.`, R`Si $\Delta<0$, les racines sont conjuguées.`,
  R`$\Delta=4-20=-16=(4i)^2$.`,
  R`$z=\dfrac{-2\pm4i}{2}$.`,
  R`$S=\{-1+2i,\,-1-2i\}$.`, R`La somme des racines vaut $-2$ et leur produit $5$.`);
add("term-complex", "I", R`Écrire $\dfrac{1+2i}{1-i}$ sous forme algébrique.`,
  R`Multipliez par le conjugué du dénominateur.`, R`$(1-i)(1+i)=2$.`,
  R`On multiplie numérateur et dénominateur par $1+i$.`,
  R`$(1+2i)(1+i)=1+3i+2i^2=-1+3i$, et le dénominateur vaut $2$.`,
  R`$\dfrac{1+2i}{1-i}=-\dfrac12+\dfrac32i$.`, R`Le dénominateur doit devenir réel.`);

/* Géométrie vectorielle (Terminale) */
add("term-vectors", "F", R`Avec $A(1,0,2)$ et $B(3,1,5)$, calculer $\overrightarrow{AB}$ puis la distance $AB$.`,
  R`Soustrayez les coordonnées de $A$ à celles de $B$.`, R`$AB=\sqrt{x^2+y^2+z^2}$.`,
  R`$\overrightarrow{AB}=B-A$ coordonnée par coordonnée.`,
  R`$\overrightarrow{AB}=(2,1,3)$ et $AB=\sqrt{4+1+9}$.`,
  R`$\overrightarrow{AB}=(2,1,3)$ et $AB=\sqrt{14}$.`, R`L'ordre est $B-A$.`);
add("term-vectors", "I", R`La droite $d$ passe par $A(1,2,-1)$ et a pour vecteur directeur $u(2,0,3)$. Le point $M(5,2,5)$ appartient-il à $d$ ?`,
  R`Écrivez la représentation paramétrique.`, R`Cherchez un même paramètre $t$ pour les trois coordonnées.`,
  R`$d$ : $x=1+2t,\ y=2,\ z=-1+3t$.`,
  R`$1+2t=5$ donne $t=2$. Alors $y=2$ et $z=-1+6=5$ : les trois équations sont vérifiées.`,
  R`Oui, $M$ appartient à $d$ (pour $t=2$).`, R`Une seule valeur de $t$ doit convenir aux trois coordonnées.`);
add("term-vectors", "I", R`Déterminer l'intersection de la droite $x=t,\ y=1+t,\ z=2-t$ avec le plan $x+y+z=6$.`,
  R`Remplacez $x,y,z$ dans l'équation du plan.`, R`Résolvez en $t$.`,
  R`On substitue la représentation paramétrique dans $x+y+z=6$.`,
  R`$t+(1+t)+(2-t)=t+3=6$, donc $t=3$.`,
  R`Le point d'intersection est $(3,4,-1)$.`, R`Contrôle : $3+4-1=6$.`);

/* Second degré (Terminale) */
add("term-equations", "F", R`Résoudre $x^2-4x-12=0$.`,
  R`Calculez $\Delta=b^2-4ac$.`, R`$\Delta$ est un carré parfait.`,
  R`$\Delta=16+48=64>0$.`,
  R`$x=\dfrac{4\pm8}{2}$.`,
  R`$S=\{-2,\,6\}$.`, R`Somme des racines $4$, produit $-12$.`);
add("term-equations", "I", R`Résoudre $x^4-5x^2+4=0$.`,
  R`Posez $X=x^2$.`, R`N'oubliez pas les deux racines carrées.`,
  R`Avec $X=x^2$, l'équation devient $X^2-5X+4=0$.`,
  R`$X=1$ ou $X=4$, donc $x^2=1$ ou $x^2=4$.`,
  R`$S=\{-2,-1,1,2\}$.`, R`Chaque valeur positive de $X$ donne deux solutions.`);
add("term-equations", "I", R`Résoudre $2x^2+3x-2>0$.`,
  R`Trouvez d'abord les racines.`, R`Un trinôme est du signe de $a$ à l'extérieur des racines.`,
  R`$\Delta=9+16=25$, les racines sont $-2$ et $\dfrac12$.`,
  R`Le coefficient $a=2$ est positif : le trinôme est positif à l'extérieur des racines.`,
  R`$S=\,]-\infty,-2[\,\cup\,]\tfrac12,+\infty[$.`, R`L'inégalité est stricte : les racines sont exclues.`);

/* Nombres complexes (Lycée) */
add("complex", "F", R`Calculer le module de $\dfrac{3+4i}{5i}$.`,
  R`Le module d'un quotient est le quotient des modules.`, R`$|a+ib|=\sqrt{a^2+b^2}$.`,
  R`$\left|\dfrac{z}{z'}\right|=\dfrac{|z|}{|z'|}$ pour $z'\neq0$.`,
  R`$|3+4i|=5$ et $|5i|=5$.`,
  R`Le module vaut $1$.`, R`Inutile de calculer le quotient.`);
add("complex", "I", R`Écrire $z=-2+2i$ sous forme exponentielle.`,
  R`Calculez d'abord le module.`, R`Le point est dans le deuxième quadrant.`,
  R`$|z|=\sqrt{4+4}=2\sqrt2$.`,
  R`$\cos\theta=-\dfrac{\sqrt2}{2}$ et $\sin\theta=\dfrac{\sqrt2}{2}$, donc $\theta=\dfrac{3\pi}{4}$ à $2\pi$ près.`,
  R`$z=2\sqrt2\,e^{3i\pi/4}$.`, R`Vérifiez le signe du cosinus et du sinus.`);

/* Polynômes */
add("polynomials", "F", R`Effectuer la division euclidienne de $X^3+2X-1$ par $X-1$.`,
  R`Le reste est un nombre.`, R`Il est égal à la valeur du polynôme en $1$.`,
  R`Le diviseur est de degré $1$, donc le reste est constant et vaut $P(1)=2$.`,
  R`$X^3+2X-3=(X-1)(X^2+X+3)$.`,
  R`$X^3+2X-1=(X-1)(X^2+X+3)+2$.`, R`Développez pour contrôler.`);
add("polynomials", "I", R`Factoriser $P(X)=X^3-7X+6$.`,
  R`Cherchez une racine évidente.`, R`$P(1)=0$.`,
  R`$P(1)=1-7+6=0$, donc $X-1$ divise $P$.`,
  R`$P(X)=(X-1)(X^2+X-6)$ et $X^2+X-6=(X-2)(X+3)$.`,
  R`$P(X)=(X-1)(X-2)(X+3)$.`, R`La somme des trois racines est nulle, comme le coefficient de $X^2$.`);

/* Systèmes linéaires */
add("linear-systems", "F", R`Résoudre $\begin{cases}3x+2y=12\\x-y=-1\end{cases}$.`,
  R`Isolez $x$ dans la seconde équation.`, R`Substituez dans la première.`,
  R`La seconde équation donne $x=y-1$.`,
  R`$3(y-1)+2y=12$, donc $y=3$ puis $x=2$.`,
  R`$S=\{(2,3)\}$.`, R`Contrôle : $6+6=12$ et $2-3=-1$.`);
add("linear-systems", "I", R`Résoudre $\begin{cases}x+y+z=6\\2x-y+z=3\\x+2y-z=2\end{cases}$.`,
  R`Éliminez une inconnue à l'aide de la première équation.`, R`Vous obtenez un système de deux équations.`,
  R`$L_2-2L_1$ donne $-3y-z=-9$ et $L_3-L_1$ donne $y-2z=-4$.`,
  R`De la seconde, $y=2z-4$ ; alors $-3(2z-4)-z=-9$, donc $z=3$, puis $y=2$ et $x=1$.`,
  R`$S=\{(1,2,3)\}$.`, R`Vérifiez dans les trois équations.`);

/* Probabilités (Lycée) */
add("probability", "F", R`$P(A)=0{,}5$, $P(B)=0{,}4$ et $P(A\cap B)=0{,}2$. Calculer $P(A\cup B)$. $A$ et $B$ sont-ils indépendants ?`,
  R`$P(A\cup B)=P(A)+P(B)-P(A\cap B)$.`, R`Comparez $P(A\cap B)$ et $P(A)P(B)$.`,
  R`On applique la formule de la réunion.`,
  R`$P(A\cup B)=0{,}5+0{,}4-0{,}2=0{,}7$ et $P(A)P(B)=0{,}2$.`,
  R`$P(A\cup B)=0{,}7$ et $A$, $B$ sont indépendants.`, R`Indépendants ne veut pas dire incompatibles.`);
add("probability", "I", R`On lance trois fois une pièce équilibrée. Quelle est la probabilité d'obtenir exactement deux « pile » ?`,
  R`Comptez les issues favorables.`, R`Il y a $2^3$ issues équiprobables.`,
  R`Les $8$ issues sont équiprobables.`,
  R`Les issues favorables sont PPF, PFP et FPP : il y en a $3$.`,
  R`La probabilité vaut $\dfrac38$.`, R`$\binom32=3$ donne le même nombre.`);

/* Équations différentielles */
add("differential-equations", "F", R`Résoudre $y'+2y=0$ avec $y(0)=3$.`,
  R`Les solutions de $y'=ay$ sont $x\mapsto Ce^{ax}$.`, R`Utilisez la condition initiale pour trouver $C$.`,
  R`L'équation s'écrit $y'=-2y$, donc $y(x)=Ce^{-2x}$.`,
  R`$y(0)=C=3$.`,
  R`$y(x)=3e^{-2x}$.`, R`Dérivez pour contrôler.`);
add("differential-equations", "I", R`Résoudre $y'=2y+4$ avec $y(0)=1$.`,
  R`Cherchez d'abord une solution constante.`, R`Ajoutez-y les solutions de $y'=2y$.`,
  R`La constante $y=-2$ est solution. La solution générale est $y(x)=Ce^{2x}-2$.`,
  R`$y(0)=C-2=1$ donne $C=3$.`,
  R`$y(x)=3e^{2x}-2$.`, R`$y'=6e^{2x}$ et $2y+4=6e^{2x}$.`);

/* Valeurs propres */
add("eigenvalues", "F", R`Donner les valeurs propres et des vecteurs propres de $A=\begin{pmatrix}4&0\\0&-1\end{pmatrix}$.`,
  R`La matrice est diagonale.`, R`Calculez $Ae_1$ et $Ae_2$.`,
  R`Pour une matrice diagonale, les valeurs propres sont les coefficients diagonaux.`,
  R`$Ae_1=4e_1$ et $Ae_2=-e_2$.`,
  R`Les valeurs propres sont $4$ (vecteur $e_1$) et $-1$ (vecteur $e_2$).`, R`Un vecteur propre est non nul.`);
add("eigenvalues", "F", R`Le vecteur $v=(1,1)$ est-il un vecteur propre de $A=\begin{pmatrix}2&1\\1&2\end{pmatrix}$ ?`,
  R`Calculez $Av$.`, R`Cherchez $\lambda$ tel que $Av=\lambda v$.`,
  R`On calcule le produit $Av$.`,
  R`$Av=(2+1,\,1+2)=(3,3)=3v$ et $v\neq0$.`,
  R`Oui : $v$ est un vecteur propre associé à la valeur propre $3$.`, R`Il n'est pas nécessaire de calculer le polynôme caractéristique.`);

/* Intégration */
add("integrals", "F", R`Calculer $\displaystyle\int_1^{e}\frac{dx}{x}$.`,
  R`Quelle est une primitive de $1/x$ sur $]0,+\infty[$ ?`, R`$\ln e=1$.`,
  R`Une primitive de $x\mapsto1/x$ sur $[1,e]$ est $\ln$.`,
  R`$\big[\ln x\big]_1^e=\ln e-\ln1=1-0$.`,
  R`L'intégrale vaut $1$.`, R`La fonction est continue sur $[1,e]$.`);
add("integrals", "I", R`Calculer $\displaystyle\int_0^{\pi/2}\cos x\,\sin x\,dx$.`,
  R`Reconnaissez la forme $u'u$.`, R`Une primitive de $u'u$ est $u^2/2$.`,
  R`Avec $u=\sin$, on a $u'=\cos$.`,
  R`$\left[\dfrac{\sin^2x}{2}\right]_0^{\pi/2}=\dfrac12-0$.`,
  R`L'intégrale vaut $\dfrac12$.`, R`La valeur est positive, comme la fonction intégrée.`);

/* Flashcards : une ligne = chapitre | question | réponse. */
const cards = `
trigonometry|Valeurs de cos et sin en π/3|cos(π/3)=1/2 et sin(π/3)=√3/2.
trigonometry|Formule d'addition du cosinus|cos(a+b)=cos a·cos b − sin a·sin b.
trigonometry|Formule de duplication du sinus|sin(2x)=2 sin x·cos x.
trigonometry|Solutions de cos x = cos a|x=a+2kπ ou x=−a+2kπ, avec k entier.
taylor|DL de sin x à l'ordre 3 en 0|sin x = x − x³/6 + o(x³).
taylor|DL de cos x à l'ordre 4 en 0|cos x = 1 − x²/2 + x⁴/24 + o(x⁴).
taylor|DL de ln(1+x) à l'ordre 3 en 0|ln(1+x) = x − x²/2 + x³/3 + o(x³).
taylor|Formule de Taylor-Young à l'ordre 2|f(x)=f(a)+f′(a)(x−a)+f″(a)(x−a)²/2+o((x−a)²), si f est deux fois dérivable en a.
compactness|Compacts de ℝ|Ce sont les parties fermées et bornées.
compactness|Image continue d'un compact|Elle est compacte.
compactness|Théorème des bornes atteintes|Une fonction réelle continue sur un compact non vide est bornée et atteint ses bornes.
compactness|Bolzano-Weierstrass|Toute suite réelle bornée admet une sous-suite convergente.
complex|Module d'un produit||zz′|=|z|·|z′|.
complex|Formule d'Euler pour le cosinus|cos θ = (e^{iθ}+e^{−iθ})/2.
complex|Formule de Moivre|(cos θ + i sin θ)ⁿ = cos(nθ) + i sin(nθ).
complex|Argument d'un produit|arg(zz′)=arg z + arg z′ (à 2π près), pour z et z′ non nuls.
polynomials|a racine de P|P(a)=0, ce qui équivaut à : X−a divise P.
polynomials|Racine double|a est racine double si P(a)=P′(a)=0 et P″(a)≠0.
polynomials|Degré d'un produit|deg(PQ)=deg P + deg Q.
polynomials|Nombre de racines|Un polynôme non nul de degré n a au plus n racines.
linear-systems|Nombre de solutions possibles|Aucune, une seule, ou une infinité.
linear-systems|Opérations élémentaires autorisées|Échanger deux lignes, multiplier une ligne par un réel non nul, ajouter un multiple d'une autre ligne.
linear-systems|Système carré à solution unique|Sa matrice est inversible, c'est-à-dire de déterminant non nul.
linear-systems|Système homogène|Il admet toujours la solution nulle.
probability|Probabilité de l'événement contraire|P(Ā)=1−P(A).
probability|Probabilité conditionnelle|P(A|B)=P(A∩B)/P(B), avec P(B)>0.
probability|Événements indépendants|P(A∩B)=P(A)·P(B).
probability|Formule des probabilités totales|Si B₁,…,Bₙ partitionnent l'univers (P(Bᵢ)>0), P(A)=ΣP(Bᵢ)·P(A|Bᵢ).
differential-equations|Solutions de y′=ay|y(x)=C·e^{ax}, C réel.
differential-equations|Solutions de y′=ay+b (a≠0)|y(x)=C·e^{ax} − b/a.
differential-equations|Rôle de la condition initiale|Elle fixe la constante et désigne une seule solution.
differential-equations|Structure des solutions d'une équation linéaire|Une solution particulière plus les solutions de l'équation homogène.
euclidean|Norme associée au produit scalaire|‖x‖=√⟨x,x⟩.
euclidean|Inégalité de Cauchy-Schwarz|Dans un espace préhilbertien réel : |⟨x,y⟩| ≤ ‖x‖·‖y‖.
euclidean|Théorème de Pythagore|x et y orthogonaux ⇔ ‖x+y‖²=‖x‖²+‖y‖² (cas réel).
euclidean|Projection sur la droite dirigée par u≠0|p(x)=(⟨x,u⟩/‖u‖²)·u.
continuity|Théorème des valeurs intermédiaires|Si f est continue sur [a,b], toute valeur comprise entre f(a) et f(b) est atteinte.
continuity|Caractérisation séquentielle|f est continue en a ⇔ pour toute suite xₙ→a du domaine, f(xₙ)→f(a).
derivative|Théorème des accroissements finis|f continue sur [a,b], dérivable sur ]a,b[ : il existe c avec f(b)−f(a)=f′(c)(b−a).
derivative|Dérivée d'une composée|(g∘f)′=(g′∘f)·f′.
integrals|Intégration par parties|∫ₐᵇu′v = [uv]ₐᵇ − ∫ₐᵇuv′, avec u et v de classe C¹.
integrals|Valeur moyenne de f sur [a,b]|(1/(b−a))·∫ₐᵇf(x)dx.
series|Condition nécessaire de convergence|Si Σuₙ converge, alors uₙ→0. La réciproque est fausse.
series|Série géométrique|Σqⁿ converge ⇔ |q|<1, de somme 1/(1−q) à partir de n=0.
vector-spaces|Trois tests pour un sous-espace|Il contient 0, il est stable par somme et par multiplication par un scalaire.
vector-spaces|Supplémentaires|E=F⊕G ⇔ tout x s'écrit de façon unique x=f+g avec f∈F, g∈G.
basis|Théorème de la dimension|Toutes les bases d'un espace de dimension finie ont le même nombre de vecteurs.
basis|Famille libre de n vecteurs en dimension n|C'est une base.
linear-maps|Théorème du rang|dim E = dim Ker f + rg f, avec E de dimension finie.
linear-maps|Injectivité et noyau|f linéaire est injective ⇔ Ker f = {0}.
matrices|Déterminant d'un produit|det(AB)=det A · det B.
matrices|Inverse d'une matrice 2×2|Si ad−bc≠0 : A⁻¹=(1/(ad−bc))·[[d,−b],[−c,a]].
eigenvalues|Polynôme caractéristique|χ(λ)=det(A−λI) ; ses racines sont les valeurs propres.
eigenvalues|Critère suffisant de diagonalisation|n valeurs propres distinctes en dimension n ⇒ diagonalisable.
continuity|Image d'un segment par une fonction continue|C'est un segment.
integrals|Positivité de l'intégrale|Si f≥0 est continue sur [a,b] avec a≤b, alors ∫ₐᵇf ≥ 0.
linear-maps|Image d'une application linéaire|C'est un sous-espace vectoriel de l'espace d'arrivée.
linear-maps|Isomorphisme en dimension finie égale|Si dim E = dim F : f linéaire injective ⇔ surjective ⇔ bijective.
linear-maps|Image du vecteur nul|f(0)=0 pour toute application linéaire f.
matrices|Transposée d'un produit|ᵗ(AB)=ᵗB·ᵗA.
term-sequences|Terme général d'une suite arithmétique|uₙ=u₀+n·r.
term-functions|Dérivée de e^{u}|(e^{u})′=u′·e^{u}, pour u dérivable.
term-probability|Variance d'une loi binomiale B(n,p)|V(X)=n·p·(1−p).
term-complex|Conjugué d'une somme et d'un produit|Le conjugué d'une somme (d'un produit) est la somme (le produit) des conjugués.
term-vectors|Norme d'un vecteur de l'espace|‖u‖=√(x²+y²+z²), en repère orthonormé.
term-equations|Somme et produit des racines|Pour ax²+bx+c : somme −b/a et produit c/a.
complex|Module du conjugué|Le conjugué de z a le même module que z.
probability|Réunion de deux événements|P(A∪B)=P(A)+P(B)−P(A∩B).
probability|Équiprobabilité|P(A) = nombre d'issues favorables / nombre total d'issues.
`;
const known = new Set(window.FLASHCARDS.map(c => c.front));
for (const line of cards.split("\n")) {
  if (!line.trim()) continue;
  const first = line.indexOf("|"), second = line.indexOf("|", first + 1);
  const card = { topic: line.slice(0, first), front: line.slice(first + 1, second), back: line.slice(second + 1) };
  if (!window.TOPICS.some(t => t.id === card.topic)) throw new Error("Flashcard sans chapitre : " + card.front);
  if (!known.has(card.front)) window.FLASHCARDS.push(card);
}
})();
