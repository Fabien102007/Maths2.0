/* Diagnostic ciblé : chaque chapitre est découpé en étapes, dans l'ordre des prérequis.
   Les questions sont corrigées automatiquement ; chaque mauvaise réponse désigne une erreur précise.
   Une bonne réponse à un QCM ne prouve pas la maîtrise : elle sert à repérer un blocage et à réviser.
   La première réponse de chaque liste est la bonne ; l'interface les mélange.
   Les principaux calculs sont recontrôlés dans tests/tutor.test.cjs, pas chaque question. À faire relire par un enseignant. */
(function (root) {
  "use strict";
  const R = String.raw;
  // ask(id, question, [bonne réponse, explication], [[réponse fausse, type d'erreur, pourquoi], …])
  const ask = (id, q, right, traps) => ({ id, q, choices: [{ text: right[0], correct: true, note: right[1] }, ...traps.map(([text, error, note]) => ({ text, correct: false, error, note }))] });

  const CHAPTERS = {
    "eigenvalues": [
      { id: "eigenvector", title: "Reconnaître un vecteur propre", lab: "eigen",
        remedy: "Un vecteur propre est un vecteur NON NUL v tel que Av = λv. Pour tester un vecteur, calcule Av et cherche s'il est colinéaire à v. La valeur propre λ, elle, peut être nulle.",
        questions: [
          ask("eig-vec-1", R`Soit \(A=\begin{pmatrix}2&1\\0&3\end{pmatrix}\). Lequel de ces vecteurs est un vecteur propre de \(A\) ?`,
            [R`\((1,1)\)`, R`\(A(1,1)=(3,3)=3\,(1,1)\) : vecteur propre associé à 3.`],
            [[R`\((0,1)\)`, "calcul", R`\(A(0,1)=(1,3)\) n'est pas colinéaire à \((0,1)\).`],
             [R`\((1,-1)\)`, "calcul", R`\(A(1,-1)=(1,-3)\) n'est pas colinéaire à \((1,-1)\).`],
             [R`\((0,0)\)`, "definition", "Le vecteur nul vérifie toujours A0 = λ0 : la définition l'exclut."]]),
          ask("eig-vec-2", R`Soit \(u\neq0\) tel que \(Au=0\). Que peut-on affirmer ?`,
            [R`\(u\) est un vecteur propre associé à la valeur propre \(0\)`, R`\(Au=0\cdot u\) avec \(u\neq0\) : c'est exactement la définition.`],
            [[R`\(u\) n'est pas un vecteur propre, car une valeur propre ne peut pas être nulle`, "definition", "C'est le vecteur propre qui doit être non nul, pas la valeur propre."],
             [R`\(A\) est la matrice nulle`, "raisonnement", "A peut annuler certains vecteurs sans tous les annuler."],
             [R`On ne peut rien dire sur les valeurs propres de \(A\)`, "cours", "On sait au moins que 0 est valeur propre."]])
        ] },
      { id: "charpoly", title: "Calculer le polynôme caractéristique", lab: "charpoly",
        remedy: "Les valeurs propres sont les racines de det(A − λI). En dimension 2 : (a − λ)(d − λ) − bc. N'oublie pas le produit antidiagonal ; on ne lit les valeurs propres sur la diagonale que pour une matrice triangulaire.",
        questions: [
          ask("eig-pol-1", R`Pour \(A=\begin{pmatrix}4&1\\2&3\end{pmatrix}\), que vaut \(\det(A-\lambda I)\) ?`,
            [R`\(\lambda^2-7\lambda+10\)`, R`\((4-\lambda)(3-\lambda)-2=\lambda^2-7\lambda+10\).`],
            [[R`\(\lambda^2-7\lambda+12\)`, "calcul", "Il manque le produit antidiagonal, 1 × 2."],
             [R`\(\lambda^2-7\lambda+14\)`, "calcul", "Le produit antidiagonal se soustrait."],
             [R`\(\lambda^2+7\lambda+10\)`, "calcul", "Le coefficient de λ est l'opposé de la trace."]]),
          ask("eig-pol-2", R`Quelles sont les valeurs propres de \(A=\begin{pmatrix}4&1\\2&3\end{pmatrix}\) ?`,
            [R`\(2\) et \(5\)`, R`\(\lambda^2-7\lambda+10=(\lambda-2)(\lambda-5)\).`],
            [[R`\(3\) et \(4\)`, "cours", "La diagonale ne donne les valeurs propres que si la matrice est triangulaire."],
             [R`\(-2\) et \(-5\)`, "calcul", "La somme des valeurs propres doit être la trace, 7."],
             [R`\(1\) et \(2\)`, "cours", "Les coefficients hors diagonale ne sont pas les valeurs propres."]])
        ] },
      { id: "eigenspace", title: "Déterminer un sous-espace propre", lab: "eigen",
        remedy: "E_λ = Ker(A − λI) : résous le système (A − λI)v = 0. Sa dimension peut être strictement inférieure à la multiplicité de λ comme racine.",
        questions: [
          ask("eig-esp-1", R`Pour \(A=\begin{pmatrix}2&1\\0&2\end{pmatrix}\), quel est le sous-espace propre \(E_2\) ?`,
            [R`\(\operatorname{Vect}((1,0))\)`, R`\((A-2I)(x,y)=(y,0)\), nul si et seulement si \(y=0\).`],
            [[R`\(\mathbb R^2\)`, "cours", "2 est racine double, mais la dimension de l'espace propre n'est pas la multiplicité."],
             [R`\(\operatorname{Vect}((0,1))\)`, "calcul", R`\((A-2I)(0,1)=(1,0)\neq0\).`],
             [R`\(\{0\}\)`, "raisonnement", "Pour une valeur propre, l'espace propre contient toujours un vecteur non nul."]]),
          ask("eig-esp-2", R`Pour \(A=\begin{pmatrix}3&1\\1&3\end{pmatrix}\), quel est \(E_2\) ?`,
            [R`\(\operatorname{Vect}((1,-1))\)`, R`\((A-2I)v=0\) donne \(x+y=0\).`],
            [[R`\(\operatorname{Vect}((1,1))\)`, "calcul", R`\((1,1)\) est associé à la valeur propre 4.`],
             [R`\(\operatorname{Vect}((1,0))\)`, "calcul", R`\(A(1,0)=(3,1)\) n'est pas \(2(1,0)\).`],
             [R`\(\mathbb R^2\)`, "raisonnement", "Ce serait le cas seulement si A = 2I."]])
        ] },
      { id: "criterion", title: "Appliquer le critère de diagonalisation", lab: "diagonalization",
        remedy: "A est diagonalisable si et seulement si son polynôme caractéristique est scindé ET, pour chaque valeur propre, la dimension de l'espace propre égale sa multiplicité. Avoir n valeurs propres distinctes suffit, mais n'est pas nécessaire.",
        questions: [
          ask("eig-dia-1", R`\(A\in M_3(\mathbb R)\) a pour polynôme caractéristique, au signe près, \((X-1)^2(X-4)\), et \(\dim E_1=1\). Est-elle diagonalisable ?`,
            [R`Non : \(\dim E_1\) est inférieure à la multiplicité de \(1\)`, "La somme des dimensions des espaces propres vaut 2, pas 3."],
            [["Oui, car le polynôme est scindé", "hypothese", "Scindé ne suffit pas : il faut aussi la bonne dimension pour chaque espace propre."],
             [R`Non, car il n'y a pas \(3\) valeurs propres distinctes`, "raisonnement", "La conclusion est juste, mais la raison est fausse : la matrice identité est diagonalisable avec une seule valeur propre."],
             ["On ne peut pas conclure", "cours", "La dimension donnée permet de conclure."]]),
          ask("eig-dia-2", "Quelle affirmation est vraie ?",
            [R`Si \(A\in M_n(\mathbb R)\) a \(n\) valeurs propres réelles distinctes, elle est diagonalisable`, "Les n vecteurs propres associés sont libres : ils forment une base."],
            [["Une matrice diagonalisable de taille n a forcément n valeurs propres distinctes", "raisonnement", "C'est la réciproque, fausse : l'identité en est un contre-exemple."],
             ["Si le polynôme caractéristique est scindé, la matrice est diagonalisable", "hypothese", "Contre-exemple : la matrice de lignes (1 1) et (0 1)."],
             ["Une matrice non inversible n'est jamais diagonalisable", "cours", "La matrice nulle est diagonale."]])
        ] }
    ],

    "linear-maps": [
      { id: "linearity", title: "Tester la linéarité", lab: "linearmap",
        remedy: "f est linéaire si f(λu + μv) = λf(u) + μf(v). f(0) = 0 est nécessaire (utile pour réfuter) mais ne suffit pas.",
        questions: [
          ask("lin-def-1", R`Laquelle de ces applications de \(\mathbb R^2\) dans \(\mathbb R\) est linéaire ?`,
            [R`\((x,y)\mapsto 2x-3y\)`, "C'est une combinaison linéaire des coordonnées."],
            [[R`\((x,y)\mapsto x+y+1\)`, "cours", "f(0,0) = 1 : une application linéaire envoie 0 sur 0."],
             [R`\((x,y)\mapsto xy\)`, "definition", "f(2,2) = 4 alors que 2 f(1,1) = 2."],
             [R`\((x,y)\mapsto x^2\)`, "definition", "f(2,0) = 4 alors que 2 f(1,0) = 2."]]),
          ask("lin-def-2", R`Une application \(f\) vérifie \(f(0)=0\). Que peut-on conclure ?`,
            ["Rien sur sa linéarité", "x ↦ x² vérifie f(0) = 0 sans être linéaire."],
            [["f est linéaire", "raisonnement", "C'est la réciproque d'une propriété, et elle est fausse."],
             ["f n'est pas linéaire", "raisonnement", "Toute application linéaire vérifie f(0) = 0."],
             ["f est l'application nulle", "cours", "L'identité vérifie f(0) = 0."]])
        ] },
      { id: "kernel", title: "Déterminer le noyau", lab: "kernel",
        remedy: "Ker f = { x tel que f(x) = 0 } : résous l'équation. f linéaire est injective si et seulement si Ker f = {0}.",
        questions: [
          ask("lin-ker-1", R`Quel est le noyau de \(f(x,y)=(x+2y,\;2x+4y)\) ?`,
            [R`\(\operatorname{Vect}((-2,1))\)`, R`La seule condition est \(x+2y=0\).`],
            [[R`\(\operatorname{Vect}((1,2))\)`, "cours", "(1,2) dirige l'image, pas le noyau."],
             [R`\(\{0\}\)`, "calcul", "Les deux équations sont proportionnelles : il reste une droite de solutions."],
             [R`\(\mathbb R^2\)`, "calcul", "f n'est pas nulle : f(1,0) = (1,2)."]]),
          ask("lin-ker-2", R`Soit \(f\) linéaire. \(f\) est injective si et seulement si…`,
            [R`\(\operatorname{Ker}f=\{0\}\)`, R`\(f(x)=f(y)\) équivaut à \(x-y\in\operatorname{Ker}f\).`],
            [[R`\(\operatorname{Ker}f\) est vide`, "definition", "Le noyau contient toujours le vecteur nul."],
             [R`\(f(0)=0\)`, "cours", "Vrai pour toute application linéaire, injective ou non."],
             [R`\(\operatorname{Im}f=\{0\}\)`, "cours", "Ce serait l'application nulle."]])
        ] },
      { id: "rank", title: "Utiliser le théorème du rang", lab: "kernel",
        remedy: "En dimension finie au départ : dim E = dim Ker f + rg f. Le rang ne dépasse ni la dimension de départ ni celle d'arrivée.",
        questions: [
          ask("lin-rank-1", R`\(f:\mathbb R^5\to\mathbb R^3\) est linéaire et surjective. Que vaut \(\dim\operatorname{Ker}f\) ?`,
            [R`\(2\)`, R`\(\operatorname{rg}f=3\), donc \(\dim\operatorname{Ker}f=5-3\).`],
            [[R`\(3\)`, "calcul", "3 est le rang."],
             [R`\(0\)`, "cours", "Une application de R⁵ dans R³ ne peut pas être injective."],
             [R`\(5\)`, "cours", "Ce serait l'application nulle."]]),
          ask("lin-rank-2", R`\(f:\mathbb R^3\to\mathbb R^5\) linéaire peut-elle être surjective ?`,
            [R`Non, car \(\operatorname{rg}f\leq3\)`, "L'image est engendrée par les images de trois vecteurs de base."],
            [["Oui, si elle est injective", "raisonnement", "Injectivité et surjectivité n'équivalent qu'à dimensions égales."],
             ["Oui, toujours", "cours", "L'image est de dimension au plus 3."],
             ["Seulement si son noyau est nul", "raisonnement", "Même avec un noyau nul, le rang vaut 3, pas 5."]])
        ] }
    ],

    "vector-spaces": [
      { id: "subspace", title: "Reconnaître un sous-espace", lab: "vectors",
        remedy: "F est un sous-espace si 0 ∈ F et si F est stable par combinaisons linéaires. Pour réfuter, un seul contre-exemple suffit.",
        questions: [
          ask("vs-sub-1", R`Lequel de ces ensembles est un sous-espace de \(\mathbb R^2\) ?`,
            [R`\(\{(x,y):x=2y\}\)`, "Il contient 0 et reste stable par combinaisons linéaires."],
            [[R`\(\{(x,y):x+y=1\}\)`, "definition", "Il ne contient pas le vecteur nul."],
             [R`\(\{(x,y):xy=0\}\)`, "raisonnement", "(1,0) + (0,1) = (1,1) n'y est pas."],
             [R`\(\{(x,y):x\geq0\}\)`, "definition", "Multiplier (1,0) par −1 fait sortir de l'ensemble."]]),
          ask("vs-sub-2", R`Pour montrer que \(F\subset E\) est un sous-espace vectoriel, il suffit de vérifier…`,
            [R`\(0\in F\) et la stabilité par combinaisons linéaires`, "C'est la caractérisation usuelle."],
            [[R`seulement \(0\in F\)`, "definition", "Un ensemble contenant 0 n'est pas forcément stable."],
             ["seulement la stabilité par somme", "definition", "Il manque la multiplication par les scalaires."],
             [R`que \(F\) est non vide`, "definition", "La stabilité est indispensable."]])
        ] },
      { id: "free", title: "Tester la liberté d'une famille", lab: "vectors",
        remedy: "Une famille est libre si la seule combinaison linéaire nulle a tous ses coefficients nuls. Deux à deux non colinéaires ne suffit pas dès trois vecteurs.",
        questions: [
          ask("vs-free-1", R`Laquelle de ces familles de \(\mathbb R^2\) est libre ?`,
            [R`\(\big((1,1),(1,-1)\big)\)`, "Les deux vecteurs ne sont pas colinéaires."],
            [[R`\(\big((1,2),(2,4)\big)\)`, "cours", "Le second est le double du premier."],
             [R`\(\big((1,0),(0,0)\big)\)`, "definition", "Une famille contenant le vecteur nul est liée."],
             [R`\(\big((1,0),(0,1),(1,1)\big)\)`, "cours", "Trois vecteurs en dimension 2 sont toujours liés."]]),
          ask("vs-free-2", R`Trois vecteurs de \(\mathbb R^3\) sont deux à deux non colinéaires. Forment-ils forcément une famille libre ?`,
            ["Non : l'un peut être la somme des deux autres", "Par exemple (1,0,0), (0,1,0) et (1,1,0)."],
            [["Oui, toujours", "raisonnement", "La non-colinéarité deux à deux ne suffit pas à partir de trois vecteurs."],
             ["Oui, parce qu'il y en a autant que la dimension", "raisonnement", "Le nombre ne garantit pas la liberté."],
             ["Seulement s'ils sont orthogonaux", "cours", "Des vecteurs non orthogonaux peuvent être libres."]])
        ] },
      { id: "dimension", title: "Relier base et dimension", lab: "basis",
        remedy: "En dimension n, une famille libre de n vecteurs est une base. Pour la dimension d'un sous-espace, trouve une base : exprime les solutions avec des paramètres.",
        questions: [
          ask("vs-dim-1", R`Dans un espace de dimension \(3\), une famille libre de \(3\) vecteurs est…`,
            ["une base", "En dimension finie, une famille libre maximale est génératrice."],
            [["pas forcément génératrice", "cours", "Avec autant de vecteurs libres que la dimension, elle l'est."],
             ["liée", "definition", "Elle est libre par hypothèse."],
             ["impossible", "cours", "La base canonique de R³ en est une."]]),
          ask("vs-dim-2", R`Quelle est la dimension de \(\{(x,y,z):x+y+z=0\}\) ?`,
            [R`\(2\)`, R`Base : \((-1,1,0)\) et \((-1,0,1)\).`],
            [[R`\(3\)`, "calcul", "Une équation non triviale retire un degré de liberté."],
             [R`\(1\)`, "calcul", "Il reste deux paramètres libres."],
             [R`\(0\)`, "cours", "(1,−1,0) est un vecteur non nul de l'ensemble."]])
        ] }
    ],

    "limits": [
      { id: "definition", title: "Lire la définition avec ε", lab: "sequence",
        remedy: "u_n → ℓ signifie : pour tout ε > 0, il existe un rang N tel que TOUS les termes à partir de N soient à moins de ε de ℓ. L'ordre des quantificateurs compte : N peut dépendre de ε.",
        questions: [
          ask("lim-def-1", R`Quelle phrase signifie \(u_n\to\ell\) ?`,
            [R`\(\forall\varepsilon>0,\ \exists N,\ \forall n\geq N,\ |u_n-\ell|<\varepsilon\)`, "N est choisi après ε, et vaut pour tous les rangs suivants."],
            [[R`\(\exists N,\ \forall\varepsilon>0,\ \forall n\geq N,\ |u_n-\ell|<\varepsilon\)`, "raisonnement", "Un même N pour tous les ε forcerait u_n = ℓ à partir de N."],
             [R`\(\forall\varepsilon>0,\ \exists n,\ |u_n-\ell|<\varepsilon\)`, "definition", "Cela ne contrôle qu'un terme, pas toute la fin de la suite."],
             [R`\(\forall N,\ \exists\varepsilon>0,\ \forall n\geq N,\ |u_n-\ell|<\varepsilon\)`, "raisonnement", "Cela dit seulement que la suite reste bornée."]]),
          ask("lim-def-2", R`Pour \(u_n=\frac1n\) et \(\varepsilon=0{,}01\), quel est le plus petit rang \(N\) tel que \(|u_n|<\varepsilon\) pour tout \(n\geq N\) ?`,
            [R`\(101\)`, R`\(\frac1n<0{,}01\) équivaut à \(n>100\).`],
            [[R`\(100\)`, "rigueur", "u₁₀₀ = 0,01 n'est pas strictement inférieur à ε."],
             [R`\(99\)`, "calcul", "u₉₉ est supérieur à 0,01."],
             [R`\(10\)`, "calcul", "u₁₀ = 0,1 dépasse ε."]])
        ] },
      { id: "indeterminate", title: "Lever une forme indéterminée", lab: "explorer",
        remedy: "∞/∞ et ∞ − ∞ ne donnent aucune conclusion : factorise par le terme dominant, ou multiplie par la quantité conjuguée.",
        questions: [
          ask("lim-ind-1", R`Que vaut \(\displaystyle\lim_{n\to+\infty}\frac{3n^2+1}{n^2-n}\) ?`,
            [R`\(3\)`, "En factorisant par n², le quotient tend vers 3/1."],
            [[R`\(0\)`, "calcul", "Numérateur et dénominateur ont le même degré."],
             [R`\(+\infty\)`, "cours", "∞/∞ est une forme indéterminée."],
             [R`\(1\)`, "calcul", "Le coefficient dominant du numérateur est 3."]]),
          ask("lim-ind-2", R`Que vaut \(\displaystyle\lim_{n\to+\infty}\big(\sqrt{n^2+n}-n\big)\) ?`,
            [R`\(\frac12\)`, R`L'expression vaut \(\frac{n}{\sqrt{n^2+n}+n}\).`],
            [[R`\(0\)`, "cours", "∞ − ∞ ne vaut pas 0 automatiquement."],
             [R`\(+\infty\)`, "cours", "La quantité conjuguée montre que l'expression reste bornée."],
             [R`\(1\)`, "calcul", "Le dénominateur est équivalent à 2n."]])
        ] },
      { id: "theorem", title: "Choisir le bon théorème", lab: "sequence",
        remedy: "Vérifie les hypothèses avant d'appliquer un théorème : le quotient des limites exige que les deux limites existent ; la limite monotone donne l'existence, pas toujours la valeur.",
        questions: [
          ask("lim-thm-1", R`Quel argument montre correctement que \(\frac{\sin n}{n}\to0\) ?`,
            [R`\(\left|\frac{\sin n}{n}\right|\leq\frac1n\), et \(\frac1n\to0\)`, "C'est un encadrement."],
            [[R`\(\sin n\to0\), donc le quotient tend vers \(0\)`, "hypothese", "La suite (sin n) n'a pas de limite."],
             [R`La limite d'un quotient est le quotient des limites`, "hypothese", "Le numérateur n'a pas de limite : le théorème ne s'applique pas."],
             [R`\(\sin n\) est bornée, donc toute suite la contenant converge`, "raisonnement", "(sin n) est bornée et ne converge pas."]]),
          ask("lim-thm-2", R`Une suite est croissante et majorée par \(5\). Que peut-on affirmer ?`,
            [R`Elle converge vers une limite \(\ell\leq5\)`, "Théorème de la limite monotone, et les inégalités larges passent à la limite."],
            [[R`Elle converge vers \(5\)`, "raisonnement", "5 est un majorant, pas forcément le plus petit."],
             ["Elle peut diverger", "cours", "Croissante et majorée implique convergente."],
             ["Elle est constante à partir d'un certain rang", "raisonnement", "1 − 1/n est croissante, majorée, et jamais constante."]])
        ] }
    ],

    "derivative": [
      { id: "rules", title: "Appliquer les règles de calcul", lab: "derivative",
        remedy: "Produit : (uv)' = u'v + uv'. Composée : (g∘u)' = u' × g'(u). N'oublie pas la dérivée intérieure.",
        questions: [
          ask("der-rule-1", R`Quelle est la dérivée de \(f(x)=\sin(x^2)\) ?`,
            [R`\(2x\cos(x^2)\)`, "Composée : dérivée intérieure 2x fois cos(x²)."],
            [[R`\(\cos(x^2)\)`, "calcul", "La dérivée intérieure 2x manque."],
             [R`\(\cos(2x)\)`, "cours", "On ne dérive pas l'intérieur à la place de l'argument."],
             [R`\(2x\sin(x^2)\)`, "calcul", "La dérivée de sin est cos."]]),
          ask("der-rule-2", R`Quelle est la dérivée de \(f(x)=x\,e^x\) ?`,
            [R`\((1+x)e^x\)`, "Règle du produit : eˣ + x eˣ."],
            [[R`\(e^x\)`, "cours", "La dérivée d'un produit n'est pas le produit des dérivées."],
             [R`\(x\,e^x\)`, "calcul", "Il manque le terme u'v."],
             [R`\((x-1)e^x\)`, "calcul", "Les deux termes s'ajoutent."]])
        ] },
      { id: "tangent", title: "Relier dérivée et tangente", lab: "derivative",
        remedy: "La tangente en a a pour équation y = f(a) + f'(a)(x − a). f'(a) = 0 donne une tangente horizontale, pas forcément un extremum.",
        questions: [
          ask("der-tan-1", R`Quelle est la tangente à \(y=x^2\) au point d'abscisse \(3\) ?`,
            [R`\(y=6x-9\)`, R`\(y=9+6(x-3)\).`],
            [[R`\(y=6x\)`, "calcul", "La droite doit passer par (3, 9)."],
             [R`\(y=2x+3\)`, "cours", "La pente est f'(3) = 6."],
             [R`\(y=6x+9\)`, "calcul", "En x = 3 on doit obtenir 9."]]),
          ask("der-tan-2", R`Que signifie \(f'(a)=0\) ?`,
            [R`La tangente en \(a\) est horizontale`, "La pente de la tangente est nulle."],
            [[R`\(f\) admet un extremum en \(a\)`, "raisonnement", "x ↦ x³ a une dérivée nulle en 0 sans extremum."],
             [R`\(f\) est constante près de \(a\)`, "raisonnement", "x ↦ x² a une dérivée nulle en 0 sans être constante."],
             [R`\(f(a)=0\)`, "definition", "La dérivée ne dit rien sur la valeur de f."]])
        ] },
      { id: "hypotheses", title: "Vérifier les hypothèses des théorèmes", lab: "continuity",
        remedy: "Rolle et accroissements finis : f continue sur [a,b] ET dérivable sur ]a,b[. La continuité n'implique pas la dérivabilité.",
        questions: [
          ask("der-hyp-1", R`Pour appliquer le théorème de Rolle sur \([a,b]\), il faut…`,
            [R`\(f\) continue sur \([a,b]\), dérivable sur \(]a,b[\), et \(f(a)=f(b)\)`, "Les trois hypothèses sont nécessaires."],
            [[R`\(f\) dérivable sur \(]a,b[\) et \(f(a)=f(b)\)`, "hypothese", "La continuité aux bornes manque."],
             [R`\(f\) continue sur \([a,b]\) et \(f(a)=f(b)\)`, "hypothese", "La dérivabilité à l'intérieur manque."],
             [R`\(f\) dérivable et \(f(a)=0\)`, "cours", "Il faut f(a) = f(b)."]]),
          ask("der-hyp-2", R`\(x\mapsto|x|\) est-elle dérivable en \(0\) ?`,
            [R`Non : les taux à droite et à gauche valent \(1\) et \(-1\)`, "La limite du taux d'accroissement n'existe pas."],
            [["Oui, puisqu'elle est continue", "cours", "La continuité n'implique pas la dérivabilité."],
             [R`Oui, et \(f'(0)=0\)`, "raisonnement", "La moyenne des deux pentes n'est pas une dérivée."],
             [R`Non, car \(f(0)=0\)`, "definition", "La valeur en 0 n'a pas d'importance."]])
        ] }
    ],

    "integrals": [
      { id: "primitive", title: "Reconnaître une primitive", lab: "integral",
        remedy: "Vérifie toujours une primitive en la dérivant. Repère la forme u' × g(u).",
        questions: [
          ask("int-prim-1", R`Quelle est une primitive de \(x\mapsto 2x\,e^{x^2}\) ?`,
            [R`\(e^{x^2}\)`, "Forme u' eᵘ avec u = x²."],
            [[R`\(x^2e^{x^2}\)`, "calcul", "Sa dérivée contient aussi 2x³ e^(x²)."],
             [R`\(\frac{e^{x^2}}{2x}\)`, "cours", "On ne divise pas par la dérivée intérieure quand elle n'est pas constante."],
             [R`\(e^{2x}\)`, "calcul", "L'exposant doit rester x²."]]),
          ask("int-prim-2", R`Sur \(]-\frac12,+\infty[\), quelle est une primitive de \(\frac{1}{2x+1}\) ?`,
            [R`\(\frac12\ln(2x+1)\)`, "La dérivée redonne bien 1/(2x+1)."],
            [[R`\(\ln(2x+1)\)`, "calcul", "Sa dérivée vaut 2/(2x+1)."],
             [R`\(2\ln(2x+1)\)`, "calcul", "Il faut diviser par 2, pas multiplier."],
             [R`\(-\frac{2}{(2x+1)^2}\)`, "cours", "C'est la dérivée : on a dérivé au lieu de primitiver."]])
        ] },
      { id: "properties", title: "Utiliser les propriétés de l'intégrale", lab: "integral",
        remedy: "Exploite parité et linéarité, mais vérifie d'abord que la fonction est continue sur tout le segment.",
        questions: [
          ask("int-prop-1", R`Que vaut \(\displaystyle\int_{-1}^{1}x^3\,dx\) ?`,
            [R`\(0\)`, "Fonction impaire sur un intervalle symétrique."],
            [[R`\(\frac12\)`, "calcul", "Les aires de part et d'autre se compensent."],
             [R`\(\frac14\)`, "calcul", "C'est l'intégrale sur [0, 1] seulement."],
             [R`\(-\frac12\)`, "calcul", "La partie positive compense la partie négative."]]),
          ask("int-prop-2", R`Peut-on écrire \(\displaystyle\int_{-1}^{1}\frac{dx}{x^2}=\Big[-\frac1x\Big]_{-1}^{1}=-2\) ?`,
            [R`Non : la fonction n'est pas définie ni continue en \(0\)`, "La primitive ne vaut pas sur tout le segment ; d'ailleurs une fonction positive n'aurait pas une intégrale négative."],
            [["Oui", "hypothese", "La continuité sur le segment n'est pas vérifiée."],
             ["Non, car la primitive de 1/x² est ln(x²)", "calcul", "−1/x est bien une primitive sur chaque intervalle."],
             ["Oui, car la fonction est paire", "raisonnement", "La parité ne règle pas la singularité en 0."]])
        ] },
      { id: "method", title: "Choisir une méthode", lab: "integral",
        remedy: "Intégration par parties : choisis u pour qu'il se simplifie en dérivant (un polynôme), et v' facile à primitiver.",
        questions: [
          ask("int-met-1", R`Pour calculer \(\int x\,e^x\,dx\), quelle démarche est efficace ?`,
            [R`Par parties avec \(u=x\) et \(v'=e^x\)`, "u' = 1 : l'intégrale restante est immédiate."],
            [[R`Par parties avec \(u=e^x\) et \(v'=x\)`, "raisonnement", "Le degré augmente : on s'éloigne du but."],
             [R`Écrire \(\int x\,e^x=\int x\cdot\int e^x\)`, "cours", "L'intégrale d'un produit n'est pas le produit des intégrales."],
             [R`Prendre \(\frac{x^2}{2}e^x\) comme primitive`, "calcul", "Sa dérivée contient un terme en trop."]]),
          ask("int-met-2", R`Que vaut \(\displaystyle\int_0^1x\,e^x\,dx\) ?`,
            [R`\(1\)`, R`\([x e^x]_0^1-\int_0^1e^x\,dx=e-(e-1)=1\).`],
            [[R`\(e\)`, "calcul", "Il reste à soustraire l'intégrale de eˣ."],
             [R`\(e-1\)`, "calcul", "C'est l'intégrale de eˣ seule."],
             [R`\(0\)`, "calcul", "La fonction est positive et non nulle sur ]0, 1]."]])
        ] }
    ]
  };

  const chapterIds = Object.keys(CHAPTERS);
  const itemId = question => "q:" + question.id;
  const stepOf = new Map();
  chapterIds.forEach(chapter => CHAPTERS[chapter].forEach(step => step.questions.forEach(q => stepOf.set(q.id, { chapter, step, question: q }))));
  const find = id => stepOf.get(String(id).replace(/^q:/, "")) || null;
  const has = chapter => Object.prototype.hasOwnProperty.call(CHAPTERS, chapter);

  // Dernière réponse connue à chaque question, à partir du profil adaptatif.
  function answers(events) {
    const latest = new Map();
    (events || []).forEach(event => {
      if (typeof event.itemId !== "string" || !event.itemId.startsWith("q:")) return;
      const previous = latest.get(event.itemId);
      if (!previous || Date.parse(event.timestamp) >= Date.parse(previous.timestamp)) latest.set(event.itemId, event);
    });
    return latest;
  }

  const STEP_LABELS = { untested: "Pas encore testée", work: "À travailler", confirm: "À confirmer", solid: "Réussie deux fois" };
  function stepStatus(events, chapter) {
    const latest = answers(events);
    return (CHAPTERS[chapter] || []).map(step => {
      const seen = step.questions.map(q => latest.get(itemId(q))).filter(Boolean);
      const status = !seen.length ? "untested" : seen.some(e => !e.correct) ? "work" : seen.length < 2 ? "confirm" : "solid";
      return { step, status };
    });
  }

  // La question la moins récemment travaillée d'une étape, jamais vue d'abord.
  function pick(events, step, exclude) {
    const latest = answers(events);
    const at = q => latest.has(itemId(q)) ? Date.parse(latest.get(itemId(q)).timestamp) : 0;
    return step.questions.filter(q => !exclude?.has(q.id)).sort((a, b) => at(a) - at(b))[0] || null;
  }

  // Question de compréhension : d'abord une étape en difficulté, puis une étape non confirmée.
  function checkQuestion(events, chapter) {
    if (!has(chapter)) return null;
    const rank = { work: 0, untested: 1, confirm: 2, solid: 3 };
    const target = stepStatus(events, chapter).sort((a, b) => rank[a.status] - rank[b.status])[0];
    return { step: target.step, question: pick(events, target.step) };
  }

  /* results[étape] : true (réussie), false (deux erreurs), "unsure" (une erreur puis une réussite).
     Le blocage probable est la première étape échouée dans l'ordre des prérequis. */
  function conclude(chapter, results) {
    const steps = CHAPTERS[chapter] || [];
    const failed = steps.filter(step => results[step.id] === false);
    const unsure = steps.filter(step => results[step.id] === "unsure");
    return { blocking: failed[0] || null, failed, unsure };
  }

  const api = Object.freeze({ CHAPTERS, STEP_LABELS, has, find, itemId, answers, stepStatus, pick, checkQuestion, conclude });
  root.MathEvoSkills = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
