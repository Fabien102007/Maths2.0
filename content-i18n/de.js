/* Énoncés et titres des exercices : allemand. Une ligne = identifiant | titre (vide si généré) | énoncé. Non relu par un natif. */
(window.MathEvoContent = window.MathEvoContent || {}).de = String.raw`
m4-1 |  | Untersuche den Grenzwert von \(u_n=\frac{3}{n+2}\).
m4-2 |  | Zeige, dass die durch \(u_n=\frac{2n+1}{n+3}\) definierte Folge \(\left(u_n\right)\) konvergiert, und bestimme ihren Grenzwert.
m4-3 |  | Sei \((u_n)\) definiert durch \(u_0=0\) und \(u_{n+1}=\sqrt{2+u_n}\). Zeige, dass \((u_n)\) konvergiert, und berechne den Grenzwert.
m4-4 |  | Zeige, dass die durch \(f(x)=3x-2\) definierte Funktion \(f:\mathbb R\to\mathbb R\) auf \(\mathbb R\) stetig ist.
m4-5 |  | Zeige, dass die Funktion \(x\mapsto |x|\) in \(0\) stetig ist.
m4-6 |  | Seien \(f\) und \(g\) in \(a\) stetig. Beweise direkt mit der \(\varepsilon\)-\(\delta\)-Definition, dass \(fg\) in \(a\) stetig ist.
m4-7 |  | Berechne die Ableitung der Funktion \(f(x)=x^3-2x\).
m4-8 |  | Bestimme eine Gleichung der Tangente an die Kurve \(y=x^2\) an der Stelle \(x=2\).
m4-9 |  | Untersuche das Monotonieverhalten von \(f(x)=x^3-3x\) auf \(\mathbb R\) vollständig und bestimme dann die Wertemenge.
m4-10 |  | Gib eine Konstante \(M\) an mit \(|(\sin x)'|\leq M\) für alle \(x\in\mathbb R\).
m4-11 |  | Zeige, dass \(|e^b-e^a|\leq e^b(b-a)\) für alle \(0\leq a\leq b\) gilt.
m4-12 |  | Beweise, dass die Funktion \(f(x)=\sqrt{1+x^2}\) auf \(\mathbb R\) \(1\)-Lipschitz-stetig ist.
m4-13 |  | Zeige, dass die Gleichung \(x^3+x-1=0\) eine Lösung in \([0,1]\) besitzt.
m4-14 |  | Berechne \(\displaystyle\int_0^2 2x\,dx\).
m4-15 |  | Berechne \(\displaystyle\int_0^1(3x^2+2x)\,dx\).
m4-16 |  | Seien \(u,v\in C^1([a,b])\). Leite die Formel der partiellen Integration her und berechne damit \(\displaystyle\int_0^1 xe^x\,dx\).
m4-17 |  | Bilden die Paare \((x,0)\) mit \(x\in\mathbb R\) einen Untervektorraum von \(\mathbb R^2\)?
m4-18 |  | Zeige, dass die Menge der \((x,y,z)\in\mathbb R^3\) mit \(x-2y+z=0\) ein Untervektorraum von \(\mathbb R^3\) ist.
m4-19 |  | Ist die Familie \(\left(\binom{1}{0},\binom{0}{1}\right)\) in \(\mathbb R^2\) linear unabhängig?
m4-20 |  | Ist die Familie \(\left(\binom{1}{1},\binom{2}{2}\right)\) in \(\mathbb R^2\) linear unabhängig?
m4-21 |  | Zeige, dass die durch \(f(x,y)=(2x,2y)\) definierte Abbildung \(f:\mathbb R^2\to\mathbb R^2\) linear ist.
m4-22 |  | Bestimme den Kern der durch \(f(x,y)=(x+y,x-y)\) definierten Abbildung \(f:\mathbb R^2\to\mathbb R^2\).
m4-23 |  | Berechne \(\det\begin{pmatrix}3&1\\2&4\end{pmatrix}\).
m4-24 |  | Seien \(u,v\in\mathbb R^2\). Beweise, dass \(u\) und \(v\) genau dann linear abhängig sind, wenn \(\det(u,v)=0\).
m4-25 |  | Zeige, dass die beiden Koordinatenachsen von \(\mathbb R^2\) komplementäre Unterräume sind.
m4-26 |  | Berechne das Standardskalarprodukt der Vektoren \(\begin{pmatrix}1\\2\end{pmatrix}\) und \(\begin{pmatrix}3\\-1\end{pmatrix}\) des \(\mathbb R^2\).
m4-27 |  | Prüfe, dass die Vektoren \(\begin{pmatrix}1\\1\end{pmatrix}\) und \(\begin{pmatrix}1\\-1\end{pmatrix}\) orthogonal sind, und wende dann den Satz des Pythagoras an.
m4-28 |  | Beweise in einem reellen Prähilbertraum die Cauchy-Schwarz-Ungleichung und charakterisiere den Gleichheitsfall.
m4-29 |  | Projiziere den Vektor \(v_2=(2,1)\) auf den Vektor \(u_1=(1,0)\).
m4-30 |  | Wende das Gram-Schmidt-Verfahren auf \(v_1=(1,0)\) und \(v_2=(1,2)\) an.
m4-31 | Trigonometrie — Periodizität des Kosinus | Welche Periode hat die Funktion \(x\mapsto\cos(4x)\)?
m4-32 | Taylor-Entwicklungen — Exponentialfunktion bis Ordnung 2 | Gib die Taylor-Entwicklung von \(e^x\) bis zur Ordnung \(2\) um \(0\) an.
m4-33 | Taylor-Entwicklungen — Logarithmisches Äquivalent | Bestimme mit einer Taylor-Entwicklung ein Äquivalent von \(\ln(1+x)-x\) für \(x\to0\).
m4-34 |  | Diagonalisiere \(A=\operatorname{diag}(2,3)\) und gib eine Basis aus Eigenvektoren an.
m4-35 | Kompaktheit — Abgeschlossenes beschränktes Intervall | Ist das Intervall \([0,1]\) in \(\mathbb R\) kompakt? Begründe.
m4-36 | Funktionen mehrerer Veränderlicher — Höhenlinie | Beschreibe die Höhenlinie zum Wert 1 von $f(x,y)=x^2+y^2$.
m4-37 |  | Bestimme die Dimension von \(H=\{(x,y,z)\in\mathbb R^3\mid x-y+2z=0\}\).
m4-38 |  | Untersuche für \(p\in\mathbb R\) das Konvergenzverhalten des uneigentlichen Integrals \(\displaystyle\int_1^{+\infty}\frac{dx}{x^p}\).
m4-39 |  | Formuliere die Dreiecksungleichung für eine Norm \(\|\cdot\|\).
m4-40 |  | Auf \([-1,1]\) sei \(\langle P,Q\rangle=\displaystyle\int_{-1}^1P(x)Q(x)\,dx\). Prüfe, dass \(P_0(x)=1\) und \(P_1(x)=x\) orthogonal sind, und berechne ihre Normen.
m4-41 |  | Wende den Satz von Rolle auf die Funktion \(f(x)=x^2-1\) auf \([-1,1]\) an.
m4-42 |  | Sei \(u_n=\frac{5n-2}{2n+3}\). Beweise mit der \(\varepsilon\)-\(N\)-Definition, dass \(u_n\to\frac52\).
m4-43 |  | Seien \((u_n)\) und \((v_n)\) reelle Folgen mit den Grenzwerten \(\ell\) bzw. \(m\). Beweise, dass \(u_nv_n\to\ell m\), ohne den Produktsatz direkt zu verwenden.
m4-44 |  | Untersuche die Stetigkeit in \(0\) der Funktion mit \(f(x)=x\sin(1/x)\) für \(x\neq0\) und \(f(0)=0\).
m4-45 |  | Sei \(f\) auf einem Intervall \(I\) differenzierbar mit \(f'(x)=0\) für alle \(x\in I\). Beweise, dass \(f\) konstant ist.
m4-46 |  | Beweise, dass die Gleichung \(x^3+x-1=0\) genau eine reelle Lösung besitzt.
m4-47 |  | Zeige, dass \(F=\{(x,y,z)\in\mathbb R^3\mid x+y+z=0\}\) ein Untervektorraum ist, und gib eine Basis an.
m4-48 |  | Zeige, dass die Familie \(\big((1,1,0),(1,0,1),(0,1,1)\big)\) eine Basis des \(\mathbb R^3\) ist.
m4-49 |  | Sei \(f\in\mathcal L(E)\) mit endlichdimensionalem \(E\). Es gelte \(f\circ f=f\) und \(f\) sei injektiv. Zeige, dass \(f=\operatorname{Id}_E\).
m4-50 |  | Wende das Gram-Schmidt-Verfahren auf \(v_1=(1,1)\) und \(v_2=(1,0)\) im \(\mathbb R^2\) an.
m4-51 |  | Wende das Gram-Schmidt-Verfahren auf \(v_1=(2,1)\) und \(v_2=(1,2)\) im \(\mathbb R^2\) mit dem Standardskalarprodukt an und gib eine Orthonormalbasis an.
m4-52 |  | Diagonalisiere die Matrix \(A=\begin{pmatrix}2&1\\0&3\end{pmatrix}\).
m4-53 |  | Untersuche, ob die Matrix \(A=\begin{pmatrix}1&1\\0&1\end{pmatrix}\) über \(\mathbb R\) diagonalisierbar ist.
m4-54 |  | Untersuche für \(\alpha\in\mathbb R\) die Konvergenz des uneigentlichen Integrals \(\displaystyle\int_0^1x^\alpha\,dx\).
m4-55 |  | Beweise \(\big|\|x\|-\|y\|\big|\leq\|x-y\|\) aus der Dreiecksungleichung.
m4-56 |  | Sei \(u_0>0\) und \(u_{n+1}=\frac12\left(u_n+\frac{2}{u_n}\right)\). Untersuche die Konvergenz von \((u_n)\) und bestimme den Grenzwert.
m4-57 |  | Sei \(f:[a,b]\to\mathbb R\) stetig auf \([a,b]\), differenzierbar auf \(]a,b[\) mit \(f(a)=f(b)=0\). Zeige, dass es ein \(c\in]a,b[\) mit \(f'(c)=0\) gibt, und erkläre, warum die Voraussetzung \(f(a)=f(b)\) wesentlich ist.
m4-58 |  | Im \(\mathbb R^3\) seien \(F=\{(x,y,z)\mid x+y+z=0\}\) und \(G=\operatorname{Span}(1,1,1)\). Beweise, dass \(\mathbb R^3=F\oplus G\).
m4-59 |  | Sei \(f:E\to F\) linear, \(E\) und \(F\) endlichdimensional mit \(\dim E=\dim F\). Beweise, dass Injektivität, Surjektivität und Bijektivität von \(f\) äquivalent sind.
m4-60 |  | Sei \(A=\begin{pmatrix}2&1\\0&2\end{pmatrix}\). Bestimme Eigenwerte und Eigenräume und folgere, ob die Matrix diagonalisierbar ist.
m4-61 |  | Berechne für \(a>0\) \(I(a)=\displaystyle\int_0^1\frac{dx}{1+ax}\) und bestimme den Grenzwert für \(a\to+\infty\).
m4-101 | Grenzwerte und Konvergenz — ε-N-Definition | Beweise mit der Definition, dass die Folge $u_n=\frac{1}{n+1}$ gegen $0$ konvergiert.
m4-102 | Grenzwerte und Konvergenz — Eindeutigkeit des Grenzwerts | Beweise mit der Konvergenzdefinition und der Dreiecksungleichung, dass eine reelle Folge nicht gegen zwei verschiedene reelle Zahlen konvergieren kann.
m4-103 | Grenzwerte und Konvergenz — Einschließungssatz | Beweise, dass die Folge $u_n=\frac{(-1)^n}{n+1}$ gegen $0$ konvergiert.
m4-104 | Grenzwerte und Konvergenz — Monotone rekursive Folge | Sei $u_0=0$ und $u_{n+1}=\frac{u_n+4}{2}$. Beweise, dass die Folge konvergiert, und bestimme den Grenzwert.
m4-105 | Grenzwerte und Konvergenz — Eine beschränkte Folge kann divergieren | Zeige, dass die Folge $u_n=(-1)^n$ beschränkt ist, aber nicht konvergiert.
m4-106 | Grenzwerte und Konvergenz — Grenzwert einer Funktion in einem Punkt | Beweise mit der ε-δ-Definition, dass $\lim_{x\to1}x^2=1$.
term-ex-1 | Folgen — geometrischer Grenzwert | Sei $u_n=7(0,6)^n$. Bestimme den Grenzwert.
term-ex-2 | Rekursive Folge — Konvergenz | $u_0=1$ und $u_{n+1}=(u_n+6)/3$. Zeige, dass die Folge konvergiert, und bestimme den Grenzwert.
term-ex-3 | Ableitung eines Polynoms | Sei $f(x)=2x^3-3x^2+4x-1$. Berechne $f'(x)$.
term-ex-4 | Monotonie und Minimum | Untersuche das Monotonieverhalten von $f(x)=x^2-6x+11$.
term-ex-5 | Bedingte Wahrscheinlichkeit | $P(A\cap B)=0,18$ und $P(B)=0,3$. Berechne $P_B(A)$.
term-ex-6 | Binomialverteilung | Ein Bernoulli-Versuch mit Parameter $0,2$ wird 5-mal unabhängig wiederholt. Berechne die Wahrscheinlichkeit für zwei Erfolge.
term-ex-7 | Rechnen mit komplexen Zahlen | Schreibe $(2+3i)+(1-5i)$ in algebraischer Form.
term-ex-8 | Betrag und Argument | Bestimme den Betrag und ein Argument von $z=-1+i\sqrt3$.
term-ex-9 | Skalarprodukt | Berechne das Skalarprodukt von $u=(1,2,-1)$ und $v=(3,0,4)$.
term-ex-10 | Ebenengleichung | Ebene durch $A(1,2,0)$ mit Normalenvektor $n=(2,-1,3)$: Gib ihre Gleichung an.
term-ex-11 | Diskriminante | Löse $x^2-5x+6=0$.
term-ex-12 | Faktorisierung und Vorzeichen | Faktorisiere $2x^2-8x+6$ und löse dann $2x^2-8x+6\leq0$.
term-ex-13 | Summe der Glieder einer geometrischen Folge | Berechne für $n\geq0$ $S_n=\sum_{k=0}^{n}3(1/2)^k$ und bestimme den Grenzwert.
term-ex-14 | Tangente und relative Lage | Sei $f(x)=x^2+2x$. Bestimme die Tangente bei $x=1$ und untersuche die Lage der Kurve zu dieser Tangente.
term-ex-15 | Totale Wahrscheinlichkeit | Eine Fabrik nutzt zwei Maschinen. $P(M_1)=0,6$, $P(M_2)=0,4$, $P(D|M_1)=0,02$ und $P(D|M_2)=0,05$. Berechne die Wahrscheinlichkeit, dass ein Teil defekt ist.
term-ex-16 | Exponentialform und Potenz | Schreibe $z=1+i$ in Exponentialform und berechne dann $z^8$.
term-ex-17 | Ebene durch Punkt und Normalenvektor | Bestimme die Gleichung der Ebene durch $A(2,-1,3)$ mit Normalenvektor $n=(1,2,-2)$ und prüfe, ob $B(0,0,2)$ in der Ebene liegt.
term-ex-18 | Parameter und Anzahl der Lösungen | Bestimme in Abhängigkeit von der reellen Zahl $m$ die Anzahl der reellen Lösungen von $x^2-2mx+m+2=0$.
l1-basis-1 | Eine Basis von R² prüfen | Zeige, dass $B=((1,1),(1,-1))$ eine Basis von $\mathbb R^2$ ist.
l1-basis-2 | Koordinaten bezüglich einer Basis | Bestimme in der Basis $B=((1,1),(1,-1))$ von $\mathbb R^2$ die Koordinaten von $v=(4,2)$.
l1-basis-3 | Lineare Unabhängigkeit und Dimension | Untersuche in $\mathbb R^2$ die lineare Unabhängigkeit der Familie $((1,0),(0,1),(1,1))$ und wähle daraus eine Basis.
l1-series-1 | Geometrische Reihe | Untersuche die Konvergenz von $\sum_{n=0}^{\infty}(2/3)^n$ und berechne die Summe.
l1-series-2 | Notwendige Bedingung und Divergenz | Zeige, dass die harmonische Reihe $\sum_{n=1}^{\infty}1/n$ divergiert, obwohl ihr allgemeines Glied gegen 0 geht.
l1-matrix-1 | Determinante und Invertierbarkeit | Berechne die Determinante von $A=\begin{pmatrix}2&1\\3&2\end{pmatrix}$ und gib an, ob $A$ invertierbar ist.
l1-matrix-2 | Eine inverse Matrix berechnen | Bestimme die Inverse von $A=\begin{pmatrix}2&1\\3&2\end{pmatrix}$.
l1-matrix-3 | Ein System durch Invertieren lösen | Löse das System $2x+y=5$, $3x+2y=8$ in Matrixschreibweise.
l2-multi-1 | Partielle Ableitungen eines Polynoms | Sei $f(x,y)=x^2y+3xy^2$. Berechne $\partial f/\partial x$ und $\partial f/\partial y$.
l2-multi-2 | Gradient und kritischer Punkt | Bestimme die kritischen Punkte von $f(x,y)=x^2+2y^2-4x+8y$.
l2-multi-3 | Art eines kritischen Punkts | Untersuche die Art des kritischen Punkts von $f(x,y)=x^2-y^2$ in $(0,0)$.
l2-multi-4 | Hesse-Matrix | Berechne die Hesse-Matrix von $f(x,y)=x^2+3xy+2y^2$ und bestimme ihre Determinante.
limits-v1-unique | Eindeutigkeit des Grenzwerts — Beweis | Beweise, dass eine reelle Folge nicht zwei verschiedene Grenzwerte haben kann.
limits-v1-squeeze | Einschließungssatz — Anwendung | Sei $u_n=\frac{\sin n}{n}$ für $n\geq1$. Beweise, dass $u_n\to0$.
limits-v1-geometric | Geometrische Folge — Grenzwert | Bestimme den Grenzwert von $u_n=\left(\frac34\right)^n$ für $n\to+\infty$ mit Begründung.
m4-62 | Periodizität des Kosinus | Bestimme die kleinste Periode von $f(x)=\cos(4x)$.
m4-63 | Grundidentität | Beweise, dass $\cos^2x+\sin^2x=1$.
m4-64 | Trigonometrische Gleichung | Löse $2\cos x-1=0$ auf $[0,2\pi]$.
m4-65 | Taylor-Entwicklung der Exponentialfunktion | Gib die Taylor-Entwicklung von $e^x$ bis zur Ordnung 2 in 0 an.
m4-66 | Logarithmisches Äquivalent | Bestimme ein Äquivalent von $\ln(1+x)-x$, wenn x gegen 0 geht.
m4-67 | Taylor-Entwicklung eines Bruchterms | Leite die Taylor-Entwicklung von $1/(1-x)$ bis zur Ordnung 3 in 0 her.
m4-68 | Kompaktes Intervall | Begründe, dass [0,1] in R kompakt ist.
m4-69 | Nicht kompaktes offenes Intervall | Zeige, dass ]0,1[ in R nicht kompakt ist.
m4-70 | Stetiges Bild einer kompakten Menge | Wenn K kompakt und nicht leer und f:K→R stetig ist, was lässt sich über f(K) sagen?
m4-71 | Betrag und Konjugierte | Berechne zu z=3−4i die konjugiert komplexe Zahl und den Betrag.
m4-72 | Produkt komplexer Zahlen | Berechne $(2+i)(3-2i)$.
m4-73 | Quadratwurzeln aus −1 | Löse z²=−1 in C.
m4-74 | Faktorisierung | Faktorisiere $P(X)=X^2-5X+6$.
m4-75 | Nullstellen und Vielfachheiten | Bestimme die Nullstellen und ihre Vielfachheiten für $P(X)=(X-1)^2(X+2)$.
m4-76 | Restsatz | Bestimme den Rest bei der Division von $P(X)=X^3-2X+4$ durch X−2.
m4-77 | System mit zwei Unbekannten | Löse $\begin{cases}2x+y=5\\x-y=1\end{cases}$.
m4-78 | Eliminationsverfahren | Löse $\begin{cases}x+2y=5\\2x-y=0\end{cases}$.
m4-79 | Unlösbares System | Untersuche $\begin{cases}x+y=1\\2x+2y=3\end{cases}$.
m4-80 | Gleichwahrscheinlichkeit | Ein fairer Würfel wird geworfen. Wie groß ist die Wahrscheinlichkeit für eine gerade Zahl?
m4-81 | Bedingte Wahrscheinlichkeit | P(A∩B)=0,12 und P(B)=0,3. Berechne P(A|B).
m4-82 | Erwartungswert und Varianz | X ist Bernoulli-verteilt mit Parameter p=0,3. Berechne E(X) und V(X).
m4-83 | Gleichung y'=ay | Löse y'=3y auf R.
m4-84 | Anfangsbedingung | Löse y'=3y mit y(0)=2.
m4-85 | Stammfunktion als Lösung | Löse y'=2x auf R.
m4-86 | Skalarprodukt | Berechne das Skalarprodukt von u=(1,2) und v=(3,−1) in R².
m4-87 | Orthogonalität | Zeige, dass u=(1,1) und v=(1,−1) orthogonal sind.
m4-88 | Orthogonale Projektion | Projiziere v=(2,1) auf die Gerade mit Richtungsvektor u=(1,1).
m4-89 | Geometrische Reihe | Untersuche die Konvergenz von $\sum_{n=0}^{+\infty}(1/3)^n$ und berechne die Summe.
m4-90 | Harmonische Reihe | Zeige, dass $\sum_{n=1}^{+\infty}1/n$ divergiert.
m4-91 | Allgemeine harmonische Reihe | Bestimme für reelles p, wann $\sum_{n=1}^{+\infty}1/n^p$ konvergiert.
adv-deriv-ln | Differentiation — Fortgeschritten · Den Logarithmus abschätzen | Beweise, dass für alle $x>0$ gilt: $\dfrac{x}{1+x}<\ln(1+x)<x$.
adv-int-riemann | Integration — Fortgeschritten · Grenzwert einer Summe | Bestimme den Grenzwert von $S_n=\displaystyle\sum_{k=1}^{n}\frac{n}{n^2+k^2}$.
adv-series-telescope | Zahlenreihen — Fortgeschritten · Konvergenz über ein Äquivalent | Untersuche das Konvergenzverhalten der Reihe $\displaystyle\sum_{n\geq1}\frac{\sqrt{n+1}-\sqrt n}{n}$.
adv-taylor-limit | Taylor-Entwicklungen — Fortgeschritten · Einen unbestimmten Ausdruck auflösen | Bestimme $\displaystyle\lim_{x\to0}\frac{e^x-1-x-\frac{x^2}{2}}{x-\sin x}$.
adv-compact-infini | Kompaktheit und Stetigkeit — Fortgeschritten · Maximum auf nicht kompakter Menge | Sei $f:[0,+\infty[\to\mathbb R$ stetig mit $\lim_{x\to+\infty}f(x)=0$. Zeige, dass $|f|$ ein Maximum annimmt.
adv-compact-point-fixe | Kompaktheit und Stetigkeit — Fortgeschritten · Fixpunkt auf kompakter Menge | Sei $K\subset\mathbb R$ kompakt und nicht leer und $f:K\to K$ mit $|f(x)-f(y)|<|x-y|$ für alle $x\neq y$. Zeige, dass $f$ genau einen Fixpunkt hat.
adv-linmap-carre-nul | Lineare Abbildungen — Fortgeschritten · Endomorphismus mit Quadrat null | Sei $E$ von endlicher Dimension $n$ und $f\in\mathcal L(E)$ mit $f\circ f=0$. Zeige, dass $\operatorname{rg}f\leq n/2$.
adv-eigen-uns | Eigenwerte — Fortgeschritten · Matrix aus Einsen | Sei $J\in M_3(\mathbb R)$ die Matrix, deren Einträge alle 1 sind. Diagonalisiere $J$ und berechne $J^n$ für $n\geq1$.
adv-eucl-moyennes | Euklidische Räume und Orthogonalität — Fortgeschritten · Ungleichung mit Cauchy-Schwarz | Seien $a_1,\dots,a_n>0$. Zeige, dass $\left(\sum a_i\right)\left(\sum\dfrac1{a_i}\right)\geq n^2$, und charakterisiere die Gleichheit.
adv-multi-extrema | Funktionen mehrerer Veränderlicher — Fortgeschritten · Art der kritischen Punkte | Untersuche die Extrema von $f(x,y)=x^3+y^3-3xy$ auf $\mathbb R^2$.
adv-trig-equation | Trigonometrie — Fortgeschritten · Kombination von Sinus und Kosinus | Löse in $\mathbb R$: $\cos x+\sqrt3\,\sin x=1$.
adv-complex-somme | Komplexe Zahlen — Fortgeschritten · Summe von Kosinuswerten | Berechne für $n\in\mathbb N$ und $\theta\notin2\pi\mathbb Z$ $C_n=\displaystyle\sum_{k=0}^n\cos(k\theta)$.
adv-poly-multiplicite | Polynome — Fortgeschritten · Vielfachheit einer Nullstelle | Für $n\geq1$ sei $P=nX^{n+1}-(n+1)X^n+1$. Bestimme die Vielfachheit der Nullstelle 1.
adv-systeme-parametre | Lineare Gleichungssysteme — Fortgeschritten · Fallunterscheidung nach einem Parameter | Diskutiere in Abhängigkeit von $m\in\mathbb R$: $\begin{cases}mx+y+z=1\\x+my+z=1\\x+y+mz=1\end{cases}$.
adv-proba-bayes | Wahrscheinlichkeit — Fortgeschritten · Zwei positive Tests | Eine Krankheit betrifft 1 % einer Bevölkerung. Ein Test ist bei 99 % der Kranken und bei 5 % der Gesunden positiv. Berechne die Wahrscheinlichkeit, nach einem positiven Test krank zu sein, und dann nach zwei positiven Tests, wobei beide Ergebnisse bedingt unabhängig vom Zustand der Person angenommen werden.
adv-edo-second-membre | Differentialgleichungen — Fortgeschritten · Inhomogene Gleichung | Löse $y'-2y=e^x$ auf $\mathbb R$ mit $y(0)=0$.
x-basis-4 |  | Bestimme in der Basis $B=\big((1,2),(3,1)\big)$ von $\mathbb R^2$ die Koordinaten von $v=(7,4)$.
x-basis-5 |  | Gib eine Basis und die Dimension von $H=\{(x,y,z)\in\mathbb R^3\mid x+2y-z=0\}$ an.
x-basis-6 |  | Zeige, dass $\big(1,\,X-1,\,(X-1)^2\big)$ eine Basis von $\mathbb R_2[X]$ ist, und gib die Koordinaten von $X^2$ an.
x-term-sequences-4 |  | $(u_n)$ ist arithmetisch mit $u_0=3$ und Differenz $4$. Berechne $u_{10}$ und dann $u_0+u_1+\dots+u_{10}$.
x-term-sequences-5 |  | $(u_n)$ ist geometrisch mit $u_0=2$ und Quotient $3$. Berechne $S=u_0+u_1+\dots+u_5$.
x-term-sequences-6 |  | Bestimme den Grenzwert von $u_n=\dfrac{3n^2+1}{n^2+n}$ für $n\geq1$.
x-term-functions-4 |  | Leite $f(x)=(2x+1)e^{x}$ auf $\mathbb R$ ab.
x-term-functions-5 |  | Untersuche das Monotonieverhalten von $f(x)=xe^{-x}$ und gib das Maximum an.
x-term-functions-6 |  | Löse $\ln x+\ln(x-2)=\ln 3$.
x-term-probability-4 |  | Eine Urne enthält $3$ rote und $2$ schwarze Kugeln. Es wird zweimal mit Zurücklegen gezogen. Wie groß ist die Wahrscheinlichkeit für zwei rote?
x-term-probability-5 |  | $X$ ist binomialverteilt nach $\mathcal B(4,\,1/2)$. Berechne $P(X\geq1)$.
x-term-probability-6 |  | Ein fairer Würfel wird geworfen. Bei $6$ gewinnt man $6$ €, sonst verliert man $1$ €. Berechne den Erwartungswert des Gewinns.
x-term-complex-4 |  | Sei $z=3+2i$. Berechne $z\,\overline z$.
x-term-complex-5 |  | Löse in $\mathbb C$: $z^2+2z+5=0$.
x-term-complex-6 |  | Schreibe $\dfrac{1+2i}{1-i}$ in algebraischer Form.
x-term-vectors-4 |  | Berechne zu $A(1,0,2)$ und $B(3,1,5)$ den Vektor $\overrightarrow{AB}$ und dann den Abstand $AB$.
x-term-vectors-5 |  | Die Gerade $d$ geht durch $A(1,2,-1)$ mit Richtungsvektor $u(2,0,3)$. Liegt der Punkt $M(5,2,5)$ auf $d$?
x-term-vectors-6 |  | Bestimme den Schnitt der Geraden $x=t,\ y=1+t,\ z=2-t$ mit der Ebene $x+y+z=6$.
x-term-equations-4 |  | Löse $x^2-4x-12=0$.
x-term-equations-5 |  | Löse $x^4-5x^2+4=0$.
x-term-equations-6 |  | Löse $2x^2+3x-2>0$.
x-complex-5 |  | Berechne den Betrag von $\dfrac{3+4i}{5i}$.
x-complex-6 |  | Schreibe $z=-2+2i$ in Exponentialform.
x-polynomials-5 |  | Führe die Polynomdivision von $X^3+2X-1$ durch $X-1$ aus.
x-polynomials-6 |  | Faktorisiere $P(X)=X^3-7X+6$.
x-linear-systems-5 |  | Löse $\begin{cases}3x+2y=12\\x-y=-1\end{cases}$.
x-linear-systems-6 |  | Löse $\begin{cases}x+y+z=6\\2x-y+z=3\\x+2y-z=2\end{cases}$.
x-probability-5 |  | $P(A)=0{,}5$, $P(B)=0{,}4$ und $P(A\cap B)=0{,}2$. Berechne $P(A\cup B)$. Sind $A$ und $B$ unabhängig?
x-probability-6 |  | Eine faire Münze wird dreimal geworfen. Wie groß ist die Wahrscheinlichkeit für genau zweimal Kopf?
x-differential-equations-5 |  | Löse $y'+2y=0$ mit $y(0)=3$.
x-differential-equations-6 |  | Löse $y'=2y+4$ mit $y(0)=1$.
x-eigenvalues-6 |  | Gib die Eigenwerte und Eigenvektoren von $A=\begin{pmatrix}4&0\\0&-1\end{pmatrix}$ an.
x-eigenvalues-7 |  | Ist der Vektor $v=(1,1)$ ein Eigenvektor von $A=\begin{pmatrix}2&1\\1&2\end{pmatrix}$?
x-integrals-8 |  | Berechne $\displaystyle\int_1^{e}\frac{dx}{x}$.
x-integrals-9 |  | Berechne $\displaystyle\int_0^{\pi/2}\cos x\,\sin x\,dx$.
`;
