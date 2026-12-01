/* Révisions pédagogiques des cours, chargées après data.js et curriculum.js.
   C'est la version de référence des démonstrations : chaque paragraphe est une étape
   titrée, et tout résultat utilisé sans preuve est annoncé comme « admis ».
   Relecture par un enseignant : à faire. */
(() => {
"use strict";
const R = String.raw;
const topic = id => {
  const found = window.TOPICS.find(t => t.id === id);
  if (!found) throw new Error("Notion inconnue : " + id);
  return found;
};
// Remplace la preuve (et au besoin le titre ou l'énoncé) d'un théorème repéré par son titre.
function revise(id, title, proof, changes = {}) {
  const theorem = topic(id).theorems.find(x => x.title === title);
  if (!theorem) throw new Error(id + " : théorème introuvable « " + title + " »");
  Object.assign(theorem, { proof: proof.trim() }, changes);
}

/* ---------- Analyse ---------- */
revise("limits", "Unicité de la limite", R`
**Cadre.** On suppose que $u_n\to\ell$ et $u_n\to m$, et l'on veut montrer que $\ell=m$.

**Majoration.** Pour tout $n\in\mathbb N$, l'inégalité triangulaire donne $|\ell-m|\leq|\ell-u_n|+|u_n-m|$.

**Choix des rangs.** Soit $\varepsilon>0$. Il existe $N_1$ et $N_2$ tels que $|u_n-\ell|<\varepsilon/2$ pour $n\geq N_1$ et $|u_n-m|<\varepsilon/2$ pour $n\geq N_2$. Pour $n=\max(N_1,N_2)$, on obtient $|\ell-m|<\varepsilon$.

**Conclusion.** Le réel positif $|\ell-m|$ est strictement inférieur à tout $\varepsilon>0$ : il est nul. Donc $\ell=m$.`);

revise("limits", "Une suite convergente est bornée", R`
**Utiliser la convergence.** Notons $\ell$ la limite. Avec $\varepsilon=1$, il existe $N$ tel que $|u_n-\ell|<1$ pour tout $n\geq N$.

**Borner la fin de la suite.** Pour $n\geq N$, $|u_n|\leq|u_n-\ell|+|\ell|<1+|\ell|$.

**Borner le début.** Les termes $u_0,\ldots,u_{N-1}$ sont en nombre fini.

**Conclusion.** Le réel $M=\max(1+|\ell|,|u_0|,\ldots,|u_{N-1}|)$ vérifie $|u_n|\leq M$ pour tout $n$.`);

revise("limits", "Théorème de convergence monotone (version croissante)", R`
**Introduire la borne supérieure.** L'ensemble $A=\{u_n : n\in\mathbb N\}$ est non vide et majoré. La propriété de la borne supérieure de $\mathbb R$ (admise) fournit $\ell=\sup A$.

**Approcher le supremum.** Soit $\varepsilon>0$. Le réel $\ell-\varepsilon$ n'est pas un majorant de $A$ : il existe $N$ tel que $u_N>\ell-\varepsilon$.

**Utiliser la croissance.** Pour tout $n\geq N$, on a $\ell-\varepsilon<u_N\leq u_n\leq\ell$.

**Conclusion.** Ainsi $|u_n-\ell|<\varepsilon$ pour tout $n\geq N$ : la suite converge vers $\sup A$.`);

revise("limits", "Théorème des gendarmes", R`
**Cadre.** Soit $\varepsilon>0$, et $N_0$ un rang à partir duquel $u_n\leq v_n\leq w_n$.

**Minorer.** Puisque $u_n\to\ell$, il existe $N_1$ tel que $u_n>\ell-\varepsilon$ pour $n\geq N_1$.

**Majorer.** Puisque $w_n\to\ell$, il existe $N_2$ tel que $w_n<\ell+\varepsilon$ pour $n\geq N_2$.

**Conclusion.** Pour $n\geq\max(N_0,N_1,N_2)$, on a $\ell-\varepsilon<u_n\leq v_n\leq w_n<\ell+\varepsilon$, donc $|v_n-\ell|<\varepsilon$. Ainsi $v_n\to\ell$.`);

revise("continuity", "Caractérisation séquentielle de la continuité", R`
**Sens direct.** Supposons $f$ continue en $a$ et soit $(x_n)$ une suite du domaine telle que $x_n\to a$. Soit $\varepsilon>0$ : il existe $\delta>0$ tel que $|x-a|<\delta$ entraîne $|f(x)-f(a)|<\varepsilon$ pour $x$ dans le domaine.

**Conclure le sens direct.** Il existe un rang à partir duquel $|x_n-a|<\delta$, donc $|f(x_n)-f(a)|<\varepsilon$. Ainsi $f(x_n)\to f(a)$.

**Réciproque par contraposée.** Supposons $f$ non continue en $a$. Il existe $\varepsilon_0>0$ tel que, pour tout $\delta>0$, un point $x$ du domaine vérifie $|x-a|<\delta$ et $|f(x)-f(a)|\geq\varepsilon_0$.

**Construire la suite.** En prenant $\delta=1/(n+1)$, on choisit $x_n$ tel que $|x_n-a|<1/(n+1)$ et $|f(x_n)-f(a)|\geq\varepsilon_0$.

**Conclusion.** On a $x_n\to a$ alors que $(f(x_n))$ ne converge pas vers $f(a)$. La contraposée est établie.`);

revise("continuity", "Théorème des bornes atteintes", R`
**Résultat admis.** Théorème de Bolzano-Weierstrass : toute suite bornée de réels admet une sous-suite convergente.

**La fonction est majorée.** Sinon, pour tout $n$ il existe $x_n\in[a,b]$ tel que $f(x_n)>n$. On extrait $x_{\varphi(n)}\to c$. Comme $a\leq x_{\varphi(n)}\leq b$, on a $c\in[a,b]$. Par continuité $f(x_{\varphi(n)})\to f(c)$, ce qui contredit $f(x_{\varphi(n)})>\varphi(n)\to+\infty$.

**Le maximum est atteint.** Posons $M=\sup f([a,b])$. Pour tout $n$, il existe $y_n$ tel que $M-\frac1{n+1}<f(y_n)\leq M$. On extrait $y_{\psi(n)}\to d\in[a,b]$. Par continuité et encadrement, $f(d)=M$.

**Le minimum.** On applique ce qui précède à $-f$.

**Conclusion.** $f$ est bornée sur $[a,b]$ et atteint son minimum et son maximum.`);

revise("continuity", "Continuité d'une composée", R`
**Hypothèse de domaine.** On suppose que $g$ est définie sur un ensemble contenant les valeurs de $f$, de sorte que $g\circ f$ a un sens au voisinage de $a$.

**Continuité de g.** Soit $\varepsilon>0$. Il existe $\eta>0$ tel que $|y-f(a)|<\eta$ entraîne $|g(y)-g(f(a))|<\varepsilon$.

**Continuité de f.** Pour ce $\eta$, il existe $\delta>0$ tel que $|x-a|<\delta$ entraîne $|f(x)-f(a)|<\eta$.

**Conclusion.** Si $|x-a|<\delta$, on enchaîne les deux implications : $|g(f(x))-g(f(a))|<\varepsilon$. Donc $g\circ f$ est continue en $a$.`);

revise("derivative", "Théorème des accroissements finis", R`
**Étape préliminaire : le théorème de Rolle.** Soit $g$ continue sur $[a,b]$, dérivable sur $]a,b[$, avec $g(a)=g(b)$. D'après le théorème des bornes atteintes, $g$ a un minimum et un maximum sur $[a,b]$.

**Preuve de Rolle.** Si ces deux extremums sont atteints seulement aux extrémités, ils valent tous deux $g(a)$ : $g$ est constante et $g'=0$. Sinon, un extremum est atteint en $c\in]a,b[$, et le théorème de Fermat donne $g'(c)=0$.

**Fonction auxiliaire.** Posons $g(x)=f(x)-f(a)-\frac{f(b)-f(a)}{b-a}(x-a)$. Elle est continue sur $[a,b]$, dérivable sur $]a,b[$, et $g(a)=g(b)=0$.

**Conclusion.** Rolle fournit $c\in]a,b[$ tel que $g'(c)=0$, c'est-à-dire $f'(c)=\frac{f(b)-f(a)}{b-a}$.`);

revise("series", "Critère de Riemann", R`
**Cas $p\leq0$.** Le terme $n^{-p}$ ne tend pas vers 0 : la série diverge grossièrement.

**Résultat admis.** Pour $f$ positive, continue et décroissante sur $[1,+\infty[$, la série $\sum f(n)$ et l'intégrale $\int_1^{+\infty}f$ ont la même nature.

**Cas $p>0$.** La fonction $x\mapsto x^{-p}$ vérifie ces hypothèses.

**Calcul pour $p\neq1$.** On a $\int_1^A x^{-p}\,dx=\frac{A^{1-p}-1}{1-p}$. Cette quantité a une limite finie quand $A\to+\infty$ si et seulement si $p>1$.

**Calcul pour $p=1$.** On a $\int_1^A \frac{dx}{x}=\ln A\to+\infty$.

**Conclusion.** La série converge si et seulement si $p>1$.`);

revise("taylor", "Formule de Taylor-Young en 0", topic("taylor").theorems[0].proof);

revise("compactness", "Théorème des bornes atteintes", R`
**Définition utilisée.** $K$ est compact : toute suite de points de $K$ admet une sous-suite convergeant vers un point de $K$.

**La fonction est majorée.** Sinon, il existe $x_n\in K$ avec $f(x_n)>n$. On extrait $x_{\varphi(n)}\to x\in K$. La continuité donne $f(x_{\varphi(n)})\to f(x)$, ce qui est impossible puisque $f(x_{\varphi(n)})\to+\infty$.

**La borne supérieure est atteinte.** $K$ étant non vide, $M=\sup f(K)$ existe. On choisit $y_n\in K$ tel que $M-\frac1{n+1}<f(y_n)\leq M$, puis $y_{\psi(n)}\to y\in K$. Par continuité, $f(y)=M$.

**Conclusion.** Le même raisonnement appliqué à $-f$ montre que le minimum est atteint ; $f$ est donc bornée.`);

revise("multivariable", "Condition nécessaire au premier ordre", R`
**Se ramener à une variable.** Soit $a=(a_1,a_2)$ un extremum local intérieur. Les fonctions $g_1(t)=f(a_1+t,a_2)$ et $g_2(t)=f(a_1,a_2+t)$ sont définies au voisinage de 0.

**Dérivabilité.** $f$ étant différentiable en $a$, $g_1$ et $g_2$ sont dérivables en 0, avec $g_1'(0)=\partial_x f(a)$ et $g_2'(0)=\partial_y f(a)$.

**Théorème de Fermat.** Chacune admet un extremum local en 0, donc $g_1'(0)=g_2'(0)=0$.

**Conclusion.** $\nabla f(a)=0$. La réciproque est fausse : $(x,y)\mapsto x^2-y^2$ a un gradient nul en $(0,0)$, qui est un point selle.`);

revise("trigonometry", "Identité fondamentale", R`
**Définition.** Pour un réel $x$, le point $M(x)$ du cercle trigonométrique a pour coordonnées $(\cos x,\sin x)$ : c'est la définition choisie ici du cosinus et du sinus.

**Équation du cercle.** Un point $(X,Y)$ est à distance 1 de l'origine si et seulement si $X^2+Y^2=1$ (théorème de Pythagore).

**Conclusion.** En appliquant cette équation à $M(x)$, on obtient $\cos^2x+\sin^2x=1$.`);

revise("differential-equations", "Solutions de y'=ay", R`
**Vérification.** Si $y(x)=Ce^{ax}$, alors $y'(x)=aCe^{ax}=ay(x)$ : ces fonctions sont solutions.

**Fonction auxiliaire.** Réciproquement, soit $y$ une solution sur un intervalle $I$. Posons $g(x)=e^{-ax}y(x)$.

**Dérivée.** $g'(x)=e^{-ax}\bigl(y'(x)-ay(x)\bigr)=0$ sur $I$.

**Conclusion.** Sur un intervalle, une fonction de dérivée nulle est constante : $g=C$, donc $y(x)=Ce^{ax}$.`);

/* ---------- Algèbre ---------- */
revise("vector-spaces", "Critère de sous-espace vectoriel", R`
**Sens direct.** Si $F$ est un sous-espace, il est stable par multiplication scalaire et par addition. Donc $\lambda x$ et $\mu y$ sont dans $F$, puis $\lambda x+\mu y\in F$.

**Réciproque : le vecteur nul.** $F$ étant non vide, choisissons $x\in F$. Avec $\lambda=\mu=0$ et $y=x$, on obtient $0_E\in F$.

**Stabilités.** Le choix $\lambda=\mu=1$ donne $x+y\in F$ ; le choix $\mu=0$ donne $\lambda x\in F$.

**Conclusion.** $F$ contient $0_E$ et est stable par les deux lois : les axiomes sont hérités de $E$, et $F$ est un sous-espace.`);

revise("basis", "Caractérisation d'une base en dimension n", R`
**Résultat admis (lemme d'échange).** Dans un espace engendré par $n$ vecteurs, toute famille de $n+1$ vecteurs est liée.

**Une base est libre et génératrice.** Les deux sens « base entraîne libre » et « base entraîne génératrice » découlent de la définition.

**Libre entraîne génératrice.** Soit $(v_1,\ldots,v_n)$ libre et $x\in E$. La famille $(v_1,\ldots,v_n,x)$ est liée : il existe une relation non triviale $\sum a_iv_i+bx=0$. Si $b=0$, la liberté impose tous les $a_i$ nuls, ce qui est exclu. Donc $b\neq0$ et $x=-\sum\frac{a_i}{b}v_i$.

**Génératrice entraîne libre.** Soit $(v_1,\ldots,v_n)$ génératrice, et supposons-la liée. L'un des vecteurs est combinaison des autres : les $n-1$ vecteurs restants engendrent $E$. D'après le lemme, toute famille de $n$ vecteurs est alors liée, ce qui contredit l'existence d'une base de $n$ vecteurs.

**Conclusion.** Pour une famille de $n$ vecteurs en dimension $n$, être libre, génératrice ou une base sont équivalents.`);

revise("linear-maps", "Théorème du rang", R`
**Choisir des bases adaptées.** $\ker f$ est de dimension finie $k$. On prend une base $(e_1,\ldots,e_k)$ de $\ker f$ (vide si $k=0$) et on la complète en une base $(e_1,\ldots,e_n)$ de $E$ (théorème de la base incomplète, admis).

**Famille génératrice de l'image.** Pour $x=\sum_{i=1}^n x_ie_i$, la linéarité donne $f(x)=\sum_{i=k+1}^n x_if(e_i)$, car $f(e_i)=0$ pour $i\leq k$.

**Liberté.** Supposons $\sum_{i=k+1}^n a_if(e_i)=0$. Alors $z=\sum_{i=k+1}^n a_ie_i$ est dans $\ker f$, donc $z=\sum_{i=1}^k b_ie_i$. La liberté de la base de $E$ impose tous les $a_i$ nuls.

**Conclusion.** $(f(e_{k+1}),\ldots,f(e_n))$ est une base de $\operatorname{Im}f$, donc $\dim\operatorname{Im}f=n-k$, soit $\dim E=\dim\ker f+\dim\operatorname{Im}f$.`);

revise("matrices", "Critère du déterminant", R`
**Résultats admis.** Pour des matrices carrées de taille $n$ : $\det(AB)=\det A\,\det B$, et la formule de la comatrice $A\,{}^t\mathrm{com}(A)={}^t\mathrm{com}(A)\,A=\det(A)\,I_n$.

**Inversible entraîne déterminant non nul.** Si $AA^{-1}=I_n$, alors $\det A\cdot\det(A^{-1})=\det I_n=1$. Un produit égal à 1 a ses facteurs non nuls, donc $\det A\neq0$.

**Déterminant non nul entraîne inversible.** Posons $B=\frac1{\det A}\,{}^t\mathrm{com}(A)$. La formule de la comatrice donne $AB=BA=I_n$.

**Conclusion.** $A$ est inversible si et seulement si $\det A\neq0$, et alors $A^{-1}=\frac1{\det A}\,{}^t\mathrm{com}(A)$.`);

revise("eigenvalues", "Indépendance des vecteurs propres associés à des valeurs propres distinctes", R`
**Initialisation.** Un vecteur propre est non nul : la famille qu'il forme à lui seul est libre.

**Hérédité : écrire une relation.** Supposons le résultat vrai pour $n-1$ vecteurs, avec $n\geq2$, et soit $(1)$ la relation $\sum_{i=1}^n a_iv_i=0$.

**Éliminer le dernier vecteur.** En appliquant $u$ à $(1)$ on obtient $\sum a_i\lambda_iv_i=0$. On retranche $\lambda_n$ fois $(1)$ : $\sum_{i=1}^{n-1}a_i(\lambda_i-\lambda_n)v_i=0$.

**Appliquer la récurrence.** Les $v_1,\ldots,v_{n-1}$ forment une famille libre, donc $a_i(\lambda_i-\lambda_n)=0$. Comme $\lambda_i\neq\lambda_n$, on a $a_i=0$ pour $i<n$.

**Conclusion.** La relation $(1)$ devient $a_nv_n=0$ avec $v_n\neq0$, donc $a_n=0$. La famille est libre.`);

revise("polynomials", "Théorème du facteur", R`
**Résultat admis.** La division euclidienne par $X-a$ : il existe $Q\in\mathbb R[X]$ et $r\in\mathbb R$ tels que $P=(X-a)Q+r$.

**Identifier le reste.** En évaluant en $a$, on obtient $P(a)=r$.

**Sens direct.** Si $P(a)=0$, alors $r=0$ et $P=(X-a)Q$.

**Réciproque.** Si $P=(X-a)Q$, l'évaluation en $a$ donne $P(a)=0$.`);

revise("linear-systems", "Critère d'inversibilité", R`
**Inversible et déterminant.** L'équivalence entre « $A$ inversible » et « $\det A\neq0$ » est le critère du déterminant.

**Inversible entraîne solution unique.** Si $A$ est inversible, $AX=b$ équivaut à $X=A^{-1}b$ : il y a existence et unicité.

**Réciproque : construire un inverse à droite.** Supposons que, pour tout $b$, le système ait une unique solution. Pour chaque vecteur $e_j$ de la base canonique, soit $X_j$ tel que $AX_j=e_j$. La matrice $B$ de colonnes $X_j$ vérifie $AB=I_n$.

**Conclure.** L'égalité $AB=I_n$ donne $\det A\cdot\det B=1$ (multiplicativité du déterminant, admise), donc $\det A\neq0$.

**Conclusion.** Les trois propriétés sont équivalentes.`);

revise("euclidean", "Inégalité de Cauchy-Schwarz", R`
**Cas $y=0$.** Les deux membres sont nuls et la famille $(x,y)$ est liée.

**Positivité.** Supposons $y\neq0$. Pour tout réel $t$, $0\leq\|x-ty\|^2=\|x\|^2-2t\langle x,y\rangle+t^2\|y\|^2$.

**Choisir le bon t.** Avec $t=\frac{\langle x,y\rangle}{\|y\|^2}$, on obtient $0\leq\|x\|^2-\frac{\langle x,y\rangle^2}{\|y\|^2}$.

**Inégalité.** Comme $\|y\|^2>0$, il vient $\langle x,y\rangle^2\leq\|x\|^2\|y\|^2$, puis le résultat par croissance de la racine carrée.

**Cas d'égalité.** S'il y a égalité, alors $\|x-ty\|^2=0$ pour ce $t$, donc $x=ty$. Réciproquement, si $x=ty$, les deux membres valent $|t|\,\|y\|^2$.`);

/* ---------- Terminale et lycée ---------- */
revise("term-sequences", "Limite d'une suite géométrique", R`
**Cas $q=0$.** Pour $n\geq1$, $u_n=0$.

**Réécrire.** Si $0<|q|<1$, alors $\frac1{|q|}>1$ : il existe $h>0$ tel que $\frac1{|q|}=1+h$.

**Inégalité de Bernoulli.** Par récurrence sur $n$, $(1+h)^n\geq1+nh$. En effet, si c'est vrai au rang $n$, alors $(1+h)^{n+1}\geq(1+nh)(1+h)$. Or ce produit vaut $1+(n+1)h+nh^2$. Comme $nh^2\geq0$, il est au moins égal à $1+(n+1)h$.

**Encadrer.** On en déduit $0\leq|q|^n\leq\frac1{1+nh}$, et $\frac1{1+nh}\to0$.

**Conclusion.** Par le théorème des gendarmes, $|q|^n\to0$, donc $u_n=u_0q^n\to0$.`);

revise("term-functions", "Théorème de Fermat", R`
**Cadre.** Supposons que $a$ soit un minimum local en un point intérieur : pour $h$ assez petit, $f(a+h)-f(a)\geq0$.

**À droite.** Pour $h>0$, le taux $\frac{f(a+h)-f(a)}h$ est positif ou nul ; sa limite $f'(a)$ l'est donc aussi.

**À gauche.** Pour $h<0$, ce taux est négatif ou nul ; donc $f'(a)\leq0$.

**Conclusion.** $f'(a)=0$. Pour un maximum, on applique le résultat à $-f$. La réciproque est fausse : $x\mapsto x^3$ en 0.`);

revise("term-probability", "Formule de la loi binomiale", R`
**Décrire l'événement.** $\{X=k\}$ est la réunion des issues comportant exactement $k$ succès parmi les $n$ épreuves.

**Probabilité d'une issue.** Par indépendance, une issue donnée avec $k$ succès a pour probabilité $p^k(1-p)^{n-k}$.

**Compter les issues.** Choisir une telle issue revient à choisir les positions des $k$ succès : il y a $\binom nk$ choix.

**Conclusion.** Ces issues sont deux à deux incompatibles : on additionne, d'où $P(X=k)=\binom nkp^k(1-p)^{n-k}$.`);

revise("term-complex", "Module d'un produit", R`
**Passer au carré.** On utilise $|u|^2=u\overline u$ pour tout complexe $u$.

**Conjuguer le produit.** $\overline{zw}=\overline z\,\overline w$.

**Calculer.** $|zw|^2=zw\,\overline z\,\overline w=(z\overline z)(w\overline w)=|z|^2|w|^2$.

**Conclusion.** Les modules étant positifs, on prend la racine carrée : $|zw|=|z|\,|w|$.`);

revise("term-vectors", "Équation d'un plan", R`
**Caractériser le plan.** $M(x,y,z)$ appartient au plan si et seulement si $\overrightarrow{AM}$ est orthogonal à $n$.

**Traduire.** Cette condition s'écrit $n\cdot\overrightarrow{AM}=0$.

**Passer aux coordonnées.** $\overrightarrow{AM}$ a pour coordonnées $(x-x_A,\,y-y_A,\,z-z_A)$.

**Conclusion.** On obtient $a(x-x_A)+b(y-y_A)+c(z-z_A)=0$ ; chaque étape étant une équivalence, c'est une équation du plan.`);

revise("term-equations", "Formule des racines", R`
**Normaliser.** Comme $a\neq0$, l'équation équivaut à $x^2+\frac ba x+\frac ca=0$.

**Forme canonique.** Elle s'écrit $\left(x+\frac b{2a}\right)^2=\frac{\Delta}{4a^2}$ avec $\Delta=b^2-4ac$.

**Cas $\Delta<0$.** Le membre de droite est strictement négatif : aucune solution réelle.

**Cas $\Delta=0$.** La seule solution est $x=-\frac b{2a}$.

**Cas $\Delta>0$.** On obtient $x+\frac b{2a}=\pm\frac{\sqrt\Delta}{2a}$ (le signe $\pm$ absorbe celui de $a$), d'où $x=\frac{-b\pm\sqrt\Delta}{2a}$.`);

revise("complex", "Formule de De Moivre", R`
**Résultat admis.** Pour tous réels $\theta,\varphi$ : $e^{i\theta}e^{i\varphi}=e^{i(\theta+\varphi)}$, avec $e^{i\theta}=\cos\theta+i\sin\theta$.

**Entiers naturels.** Par récurrence : le cas $n=0$ est clair, et $(e^{i\theta})^{n+1}=e^{in\theta}e^{i\theta}=e^{i(n+1)\theta}$.

**Entiers négatifs.** $e^{i\theta}e^{-i\theta}=1$, donc $(e^{i\theta})^{-1}=e^{-i\theta}$ ; on applique le cas précédent à $-\theta$.

**Conclusion.** Pour tout $n\in\mathbb Z$, $(\cos\theta+i\sin\theta)^n=\cos(n\theta)+i\sin(n\theta)$.`);

revise("probability", "Formule des probabilités totales", R`
**Découper A.** Les $B_i$ formant une partition de $\Omega$, $A$ est la réunion des $A\cap B_i$.

**Disjonction.** Les $A\cap B_i$ sont deux à deux disjoints, car les $B_i$ le sont.

**Additivité.** $P(A)=\sum_{i=1}^nP(A\cap B_i)$.

**Conclusion.** Comme $P(B_i)>0$, $P(A\cap B_i)=P(A|B_i)P(B_i)$, d'où la formule.`);

/* ---------- Théorèmes déjà réécrits au lot 1 : découpage en étapes titrées ---------- */
function title(id, name, titles) {
  const theorem = topic(id).theorems.find(x => x.title === name);
  const paragraphs = theorem.proof.split(/\n\s*\n/);
  if (paragraphs.length !== titles.length) throw new Error(id + " : " + paragraphs.length + " étapes dans « " + name + " »");
  theorem.proof = paragraphs.map((p, i) => "**" + titles[i] + ".** " + p).join("\n\n");
}
title("continuity", "Théorème des valeurs intermédiaires", ["Construction par dichotomie", "Suites adjacentes", "Passage à la limite"]);
title("integrals", "Théorème fondamental de l'analyse", ["Taux d'accroissement", "Dérivabilité de G", "Lien avec toute primitive"]);
{
  const theorem = topic("taylor").theorems[0];
  if (!theorem.proof.startsWith("**")) title("taylor", theorem.title, ["Se ramener au reste", "Initialisation", "Hérédité"]);
}

/* ---------- Corrections du texte des cours ---------- */
// Limites : définitions et propriétés répétées, et LaTeX doublement échappé.
{
  const t = topic("limits");
  t.definitions = t.definitions.filter((d, i, all) => i !== 6 && all.findIndex(x => x[0] === d[0] && x[1] === d[1]) === i);
  t.properties = [t.properties[0], t.properties[1], t.properties[2], t.properties[3], t.properties[4], t.properties[5], t.properties[7], t.properties[11]];
  t.lessonSections.forEach(s => { delete s.definitions; delete s.properties; s.body = s.body.replace(/\\\\(?=[a-zA-Z])/g, "\\"); });
}
// Compacité : la définition est séquentielle ; « fermé et borné » est un théorème.
{
  const t = topic("compactness");
  t.definitions[0] = ["Partie compacte de ℝ", R`Une partie $K$ de $\mathbb R$ est compacte si toute suite d'éléments de $K$ admet une sous-suite qui converge vers un élément de $K$.`];
  t.properties.unshift(R`Théorème de Borel-Lebesgue dans $\mathbb R$ (admis, souvent appelé Heine-Borel) : une partie de $\mathbb R$ est compacte si et seulement si elle est fermée et bornée.`);
  t.lessonSections.forEach(s => { delete s.definitions; delete s.properties; });
}
// Diagonalisation : le critère complet exige un polynôme caractéristique scindé.
{
  const section = topic("eigenvalues").lessonSections.find(s => s.title === "Critères pratiques");
  section.body = R`Une matrice $n\times n$ qui a $n$ valeurs propres deux à deux distinctes dans le corps de travail est diagonalisable. Dans le cas général, elle est diagonalisable sur ce corps **si et seulement si** son polynôme caractéristique y est scindé **et** si, pour chaque valeur propre, la dimension de l'espace propre est égale à la multiplicité algébrique. Le corps compte : une rotation d'angle droit n'a aucune valeur propre réelle, mais elle est diagonalisable sur $\mathbb C$. Enfin, toute matrice symétrique **réelle** est diagonalisable dans une base orthonormée.`;
}

/* ---------- Contre-exemples ---------- */
const counterExamples = {
  limits: [R`Bornée mais divergente : $u_n=(-1)^n$.`, R`Croissante mais non convergente : $u_n=n$. La majoration est indispensable.`],
  continuity: [R`Sans continuité, les valeurs intermédiaires peuvent manquer : $f=-1$ sur $[-1,0[$ et $f=1$ sur $[0,1]$ ne s'annule jamais.`, R`Sur un intervalle ouvert, les bornes peuvent ne pas être atteintes : $x\mapsto x$ sur $]0,1[$.`],
  derivative: [R`Continue mais non dérivable : $x\mapsto|x|$ en 0 (taux à droite 1, à gauche $-1$).`, R`Point critique sans extremum : $x\mapsto x^3$ en 0.`, R`Strictement croissante avec une dérivée qui s'annule : $x\mapsto x^3$.`],
  integrals: [R`Intégrale nulle sans fonction nulle : $\int_{-1}^1x\,dx=0$. La positivité de $f$ est nécessaire pour conclure $f=0$.`],
  series: [R`Terme général tendant vers 0 et série divergente : $\sum 1/n$.`],
  "vector-spaces": [R`La réunion de deux sous-espaces n'en est pas un en général : dans $\mathbb R^2$, $(1,0)+(0,1)$ n'appartient à aucun des deux axes.`, R`La droite d'équation $y=x+1$ ne contient pas 0 : ce n'est pas un sous-espace.`],
  basis: [R`Génératrice mais non libre : $((1,0),(0,1),(1,1))$ dans $\mathbb R^2$.`, R`Libres deux à deux ne suffit pas : cette même famille est liée.`],
  "linear-maps": [R`$f(0)=0$ sans linéarité : $f(x)=x^2$ sur $\mathbb R$.`, R`En dimension infinie, injective n'entraîne pas surjective : sur $\mathbb R[X]$, $P\mapsto XP$.`],
  matrices: [R`$AB=0$ avec $A\neq0$ et $B\neq0$ : $A=B=\begin{pmatrix}0&1\\0&0\end{pmatrix}$.`, R`$\det(A+B)\neq\det A+\det B$ en général : prendre $A=B=I_2$ donne $4\neq2$.`],
  eigenvalues: [R`Polynôme caractéristique scindé mais non diagonalisable : $\begin{pmatrix}1&1\\0&1\end{pmatrix}$.`],
  compactness: [R`Borné non compact : $]0,1[$. Fermé non compact : $[0,+\infty[$.`],
  multivariable: [R`Dérivées partielles en $(0,0)$ sans continuité : $f(x,y)=\frac{xy}{x^2+y^2}$, avec $f(0,0)=0$. On a $f(t,t)=1/2$ pour $t\neq0$.`],
  taylor: [R`On ne somme pas des équivalents : $x+x^2\sim x$ et $-x\sim -x$, mais la somme $x^2$ n'est pas équivalente à 0.`],
  "term-sequences": [R`$u_{n+1}-u_n\to0$ ne prouve pas la convergence : $u_n=\sqrt n$.`],
  "term-functions": [R`$f'(a)=0$ sans extremum : $x\mapsto x^3$ en 0.`],
  trigonometry: [R`$\cos a=\cos b$ n'entraîne pas $a=b$ : $\cos(-\pi/3)=\cos(\pi/3)$.`],
  probability: [R`Incompatibles n'est pas indépendants : si $P(A)>0$, $P(B)>0$ et $A\cap B=\emptyset$, alors $P(A\cap B)=0\neq P(A)P(B)$.`],
  "term-probability": [R`Des tirages sans remise ne sont pas indépendants : le nombre de succès ne suit alors pas, en général, une loi binomiale.`],
  complex: [R`$|z+w|\neq|z|+|w|$ en général : prendre $z=1$ et $w=-1$.`],
  "term-complex": [R`$z^2\geq0$ n'a pas de sens ni n'est vrai en général : $i^2=-1$.`],
  polynomials: [R`Un polynôme réel de degré 2 peut n'avoir aucune racine réelle : $X^2+1$.`],
  "linear-systems": [R`Autant d'équations que d'inconnues sans solution unique : $x+y=1$ et $2x+2y=3$.`],
  "differential-equations": [R`Sur une réunion de deux intervalles, une dérivée nulle n'impose pas une même constante : prendre 0 sur $]-\infty,0[$ et 1 sur $]0,+\infty[$.`],
  euclidean: [R`Orthogonale mais non libre si un vecteur est nul : $(0,e_1)$.`],
  "term-equations": [R`Élever au carré n'est pas une équivalence : $x=-2$ vérifie $x^2=4$ mais pas $x=2$.`],
  "term-vectors": [R`Dans l'espace, deux droites orthogonales à une même droite ne sont pas forcément parallèles : les axes $(Ox)$ et $(Oy)$ sont orthogonaux à $(Oz)$.`]
};
for (const [id, list] of Object.entries(counterExamples)) topic(id).counterExamples = list;
})();
