/* Automatismes : questions courtes à traiter de tête. Une ligne = chapitre ~ question ~ réponse. */
(() => {
"use strict";
const rows = String.raw`
limits~Limite de $\dfrac1n$ quand $n\to+\infty$ ?~$0$
limits~Limite de $\dfrac{2n+1}{n}$ ?~$2$
limits~Limite de $\left(\dfrac23\right)^n$ ?~$0$, car $|2/3|<1$.
limits~Limite en $0$ de $\dfrac{\sin x}{x}$ ?~$1$
continuity~$x\mapsto|x|$ est-elle continue en $0$ ?~Oui.
continuity~La partie entière est-elle continue en $1$ ?~Non : limite à gauche $0$, valeur $1$.
continuity~Limite en $2$ de $x^2-1$ ?~$3$
continuity~$f$ continue sur $[0,1]$, $f(0)<0<f(1)$ : que conclure ?~Il existe $c\in\,]0,1[$ avec $f(c)=0$.
derivative~Dérivée de $x^4$ ?~$4x^3$
derivative~Dérivée de $e^{3x}$ ?~$3e^{3x}$
derivative~Dérivée de $\ln(x^2+1)$ ?~$\dfrac{2x}{x^2+1}$
derivative~Dérivée de $\sin(2x)$ ?~$2\cos(2x)$
integrals~Une primitive de $x^2$ ?~$\dfrac{x^3}{3}$
integrals~$\displaystyle\int_0^1 2x\,dx$ ?~$1$
integrals~Une primitive de $e^{2x}$ ?~$\dfrac12e^{2x}$
integrals~$\displaystyle\int_{-1}^{1}x^3\,dx$ ?~$0$ (fonction impaire).
series~Somme de $\displaystyle\sum_{n\geq0}\left(\tfrac12\right)^n$ ?~$2$
series~$\displaystyle\sum\frac1n$ converge-t-elle ?~Non.
series~$\displaystyle\sum\frac1{n^2}$ converge-t-elle ?~Oui (Riemann, $2>1$).
series~$\displaystyle\sum(-1)^n$ converge-t-elle ?~Non : le terme général ne tend pas vers $0$.
vector-spaces~$\{(x,y):y=2x\}$ est-il un sous-espace de $\mathbb R^2$ ?~Oui.
vector-spaces~$\{(x,y):y=x+1\}$ est-il un sous-espace ?~Non : il ne contient pas $(0,0)$.
vector-spaces~Dimension de $\mathbb R_3[X]$ ?~$4$
vector-spaces~$\{(x,y):xy=0\}$ est-il un sous-espace ?~Non : $(1,0)+(0,1)$ n'y est pas.
basis~Dimension de $\mathbb R^3$ ?~$3$
basis~$\big((1,0),(1,1)\big)$ est-elle une base de $\mathbb R^2$ ?~Oui.
basis~$\big((1,2),(2,4)\big)$ est-elle libre ?~Non : le second vaut deux fois le premier.
basis~$4$ vecteurs de $\mathbb R^3$ peuvent-ils être libres ?~Non.
linear-maps~$f(x)=2x+1$ est-elle linéaire sur $\mathbb R$ ?~Non : $f(0)\neq0$.
linear-maps~Noyau de $(x,y)\mapsto x$ ?~$\{(0,y):y\in\mathbb R\}$
linear-maps~$\dim E=5$ et $\operatorname{rg}f=3$ : $\dim\ker f$ ?~$2$
linear-maps~Image de $(x,y)\mapsto(x,x)$ ?~$\operatorname{Vect}(1,1)$
matrices~$\det\begin{pmatrix}1&2\\3&4\end{pmatrix}$ ?~$-2$
matrices~Une matrice de déterminant nul est-elle inversible ?~Non.
matrices~$\det(2I_3)$ ?~$8$
matrices~Taille de $AB$ si $A$ est $2\times3$ et $B$ est $3\times4$ ?~$2\times4$
eigenvalues~Valeurs propres de $\begin{pmatrix}1&5\\0&3\end{pmatrix}$ ?~$1$ et $3$
eigenvalues~Somme des valeurs propres d'une matrice (sur $\mathbb C$) ?~Sa trace.
eigenvalues~$0$ est valeur propre de $A$ : $A$ est-elle inversible ?~Non.
eigenvalues~Valeurs propres de $I_3$ ?~$1$, de multiplicité $3$.
term-sequences~$u_0=5$, raison arithmétique $-2$ : $u_4$ ?~$-3$
term-sequences~$u_0=3$, raison géométrique $2$ : $u_4$ ?~$48$
term-sequences~$1+2+\dots+100$ ?~$5050$
term-sequences~Limite de $5\times(0{,}9)^n$ ?~$0$
term-functions~Dérivée de $x\ln x$ ?~$\ln x+1$
term-functions~$e^{\ln 7}$ ?~$7$
term-functions~Limite de $e^{-x}$ en $+\infty$ ?~$0$
term-functions~Résoudre $e^{x}=1$.~$x=0$
term-probability~$\mathcal B(10,\,0{,}3)$ : espérance ?~$3$
term-probability~$\mathcal B(10,\,0{,}5)$ : variance ?~$2{,}5$
term-probability~$\dbinom52$ ?~$10$
term-probability~$P(A)=0{,}2$ : probabilité de $\overline A$ ?~$0{,}8$
term-complex~$i^2$ ?~$-1$
term-complex~$(1+i)^2$ ?~$2i$
term-complex~Conjugué de $4-5i$ ?~$4+5i$
term-complex~$i^4$ ?~$1$
term-vectors~$(1,0,2)\cdot(3,4,1)$ ?~$5$
term-vectors~$(1,2,2)$ : norme ?~$3$
term-vectors~Vecteur normal au plan $2x-y+z=4$ ?~$(2,-1,1)$
term-vectors~$(1,1,0)$ et $(1,-1,5)$ sont-ils orthogonaux ?~Oui : leur produit scalaire est nul.
term-equations~Discriminant de $x^2+2x+3$ ?~$-8$
term-equations~Racines de $x^2-9$ ?~$-3$ et $3$
term-equations~Produit des racines de $x^2-5x+4$ ?~$4$
term-equations~Factoriser $x^2+6x+9$.~$(x+3)^2$
trigonometry~$\cos(\pi)$ ?~$-1$
trigonometry~$\sin(\pi/6)$ ?~$\dfrac12$
trigonometry~$\cos(\pi/4)$ ?~$\dfrac{\sqrt2}{2}$
trigonometry~Période de $x\mapsto\sin(3x)$ ?~$\dfrac{2\pi}{3}$
taylor~DL de $e^x$ à l'ordre $1$ en $0$ ?~$1+x+o(x)$
taylor~Équivalent de $\sin x$ en $0$ ?~$x$
taylor~Équivalent de $1-\cos x$ en $0$ ?~$\dfrac{x^2}{2}$
taylor~DL de $\dfrac1{1+x}$ à l'ordre $2$ ?~$1-x+x^2+o(x^2)$
compactness~$[0,+\infty[$ est-il compact ?~Non : il n'est pas borné.
compactness~$]0,1]$ est-il compact ?~Non : il n'est pas fermé.
compactness~Un ensemble fini de réels est-il compact ?~Oui.
compactness~$[1,2]\cup[3,4]$ est-il compact ?~Oui.
multivariable~$f=xy^2$ : $\partial f/\partial x$ ?~$y^2$
multivariable~$f=xy^2$ : $\partial f/\partial y$ ?~$2xy$
multivariable~Gradient de $x^2+y^2$ en $(1,2)$ ?~$(2,4)$
multivariable~Point critique de $x^2+y^2$ ?~$(0,0)$, un minimum.
complex~Module de $1+i$ ?~$\sqrt2$
complex~Argument de $i$ ?~$\dfrac{\pi}{2}$
complex~$e^{i\pi}$ ?~$-1$
complex~Module de $e^{3i}$ ?~$1$
polynomials~Degré de $(X^2+1)^3$ ?~$6$
polynomials~Reste de $X^2+1$ divisé par $X-2$ ?~$5$
polynomials~Racines de $X^2+1$ dans $\mathbb C$ ?~$i$ et $-i$
polynomials~Multiplicité de $1$ dans $(X-1)^3(X+1)$ ?~$3$
linear-systems~$x+y=4$, $x-y=2$ : solution ?~$(3,1)$
linear-systems~$x+y=1$, $x+y=2$ : combien de solutions ?~Aucune.
linear-systems~$x+y=1$, $2x+2y=2$ : combien de solutions ?~Une infinité.
linear-systems~$2x=6$, $x+y=5$ : solution ?~$(3,2)$
probability~Dé équilibré : $P(\text{multiple de }3)$ ?~$\dfrac13$
probability~Deux pièces : $P(\text{deux faces})$ ?~$\dfrac14$
probability~$P(A)=0{,}6$, $P(B)=0{,}5$, indépendants : $P(A\cap B)$ ?~$0{,}3$
probability~$A,B$ incompatibles, $P(A)=0{,}2$, $P(B)=0{,}3$ : $P(A\cup B)$ ?~$0{,}5$
differential-equations~Solutions de $y'=y$ ?~$y=Ce^{x}$
differential-equations~Solutions de $y'=0$ ?~Les constantes (sur un intervalle).
differential-equations~Solution constante de $y'=2y-6$ ?~$y=3$
differential-equations~Solutions de $y'=\cos x$ ?~$y=\sin x+C$
euclidean~$(3,4)$ : norme euclidienne ?~$5$
euclidean~$(1,2)$ et $(-2,1)$ sont-ils orthogonaux ?~Oui.
euclidean~Projeté de $(3,5)$ sur l'axe des abscisses ?~$(3,0)$
euclidean~Une famille orthogonale de vecteurs non nuls est-elle libre ?~Oui.
`;
window.AUTOMATISMES = rows.split("\n").filter(line => line.trim()).map((line, i) => {
  const [topic, question, answer] = line.split("~");
  return { id: "q-" + topic + "-" + i, topic, question, answer };
});
})();
