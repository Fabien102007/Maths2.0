/* Laboratoire visuel et animations Manim : dessins, catalogue et navigation propre au labo. */
window.MathEvoVisualLab=function(dependencies){
"use strict";
const {$,$$,esc,typeset,animateContent}=dependencies;
let activeVisualCategory=null,activeVisualLevel=null,activeVisualChapter=null,activeVisualId=null;
/* Plus grand écart |f(x)−1| sur ]1−δ,1+δ[ pour x² ou la fonction à saut en 1. */
const LAB_MATH={delta(delta,eps,jump){
 const works=jump?(1+delta)**2<=eps+1e-12:2*delta+delta*delta<=eps+1e-12;
 const best=jump?(eps>1?Math.sqrt(eps)-1:null):Math.sqrt(1+eps)-1;
 const counterexample=works?null:1+(best===null?delta/2:(Math.max(best,0)+delta)/2);
 return {works,best,counterexample};
}};
const LABS={
 sequence:{label:"Nombre de termes",min:3,max:40,step:1,value:12,caption:"Les termes de uₙ=1+1/n se rapprochent de 1 sans jamais l'atteindre.",formula:"\\\\(u_n=1+\\\\frac1n,\\\\quad \\\\lim_{n\\\\to+\\\\infty}u_n=1\\\\)"},
 limit:{label:"Rayon δ autour de a = 1",min:0.02,max:1.2,step:0.01,value:0.8,caption:"Défi : ε est fixé. Réduis δ jusqu'à ce que tous les x vérifiant 0 < |x−1| < δ aient une image à moins de ε de L = 1.",formula:"\\\\(\\\\forall\\\\varepsilon>0,\\\\ \\\\exists\\\\delta>0,\\\\ 0<|x-1|<\\\\delta\\\\Rightarrow|x^2-1|<\\\\varepsilon\\\\)"},
 continuity:{label:"Rayon δ autour de a = 1",min:0.02,max:1.2,step:0.01,value:0.8,caption:"Défi : ε est fixé. Cherche δ tel que tous les x vérifiant |x−1| < δ aient une image à moins de ε de f(1) = 1. Compare ensuite avec la fonction à saut.",formula:"\\\\(\\\\forall\\\\varepsilon>0,\\\\ \\\\exists\\\\delta>0,\\\\ |x-1|<\\\\delta\\\\Rightarrow|f(x)-f(1)|<\\\\varepsilon\\\\)"},
 derivative:{label:"Écart h du point mobile",min:-1.5,max:1.5,step:0.05,value:1.2,caption:"Le point fixe est a = 0,5. Fais tendre h vers 0 : le point mobile b = a + h rejoint le point fixe et la sécante tend vers la tangente.",formula:"\\\\(f(x)=x^2,\\quad m_{sec}=\\frac{f(a+h)-f(a)}{h}=2a+h,\\quad \\lim_{h\\to0}m_{sec}=f'(a)=2a\\)"},
 integral:{label:"Borne supérieure b",min:0.3,max:2.8,step:0.05,value:1.8,caption:"La zone colorée représente l'intégrale de x² entre 0 et b.",formula:"\\\\(\\int_0^b x^2\\,dx=\\frac{b^3}{3}\\\\)"},
 taylor:{label:"Ordre du développement",min:0,max:8,step:1,value:4,caption:"Compare exp(x) à son polynôme de Taylor. L'approximation s'améliore près de 0 quand l'ordre augmente.",formula:"\\\\(e^x=\\sum_{k=0}^{n}\\frac{x^k}{k!}+o(x^n)\\\\)"},
 injectivity:{label:"Valeur x",min:0.25,max:2.5,step:0.05,value:1.4,caption:"Pour x² sur ℝ, x et −x ont la même image : la fonction n'est pas injective.",formula:"\\\\(f(x)=x^2=f(-x),\\quad x\\ne0\\\\)"},
 determinant:{label:"Angle orienté entre les vecteurs",min:0,max:360,step:1,value:55,caption:"L'aire du parallélogramme est la valeur absolue du déterminant des deux vecteurs.",formula:"\\\\(\\det(u,v)=\\|u\\|\\,\\|v\\|\\sin(\\theta)\\\\)"},
 schmidt:{label:"Angle entre v₁ et v₂",min:10,max:170,step:1,value:55,caption:"La projection de v₂ sur v₁ est retirée : le résidu obtenu est orthogonal à v₁.",formula:"\\\\(w_2=v_2-\\frac{\\langle v_2,v_1\\rangle}{\\|v_1\\|^2}v_1,\\quad \\langle w_2,v_1\\rangle=0\\\\)"},
 fourier:{label:"Nombre d'harmoniques impaires",min:1,max:21,step:1,value:7,caption:"La somme des N premières harmoniques impaires approche une onde carrée. Observe les oscillations autour des sauts du signal carré.",formula:"\\\\(S_N(x)=\\frac4\\pi\\sum_{k=0}^{N-1}\\frac{\\sin((2k+1)x)}{2k+1}\\\\)"},
 trig:{label:"Angle θ (degrés)",min:0,max:360,step:1,value:45,caption:"Le point mobile parcourt le cercle unité. Ses coordonnées sont le cosinus et le sinus de l'angle.",formula:"\\\\((\\cos\\theta,\\sin\\theta),\\quad \\cos^2\\theta+\\sin^2\\theta=1\\\\)"},
 eigen:{label:"Valeur propre λ",min:-2,max:4,step:0.1,value:2,caption:"Une direction propre reste stable par l'application : le vecteur est simplement multiplié par λ.",formula:"\\\\(Av=\\lambda v,\\quad v\\ne0\\\\)"},
 surface3d:{label:"Angle de vue",min:-180,max:180,step:1,value:-38,caption:"Explore une surface z=f(x,y). Fais glisser le curseur ou déplace directement la vue à la souris pour observer les reliefs.",formula:"\\\\(z=f(x,y)\\\\)"},
 complex3d:{label:"Vitesse angulaire ω",min:0.5,max:2.5,step:0.1,value:1,caption:"L'exponentielle complexe décrit une rotation uniforme dans le plan complexe. En ajoutant le temps comme troisième axe, la trajectoire devient une hélice.",formula:"\\\\(e^{i\\omega t}=\\cos(\\omega t)+i\\sin(\\omega t)\\\\)"}
};
let labType="sequence";
function renderLabGuide(){
 const value=Number($("#labSlider").value);
 const guides={
  sequence:{title:"Voir une suite converger",text:"Chaque point représente un terme. Quand n augmente, le terme se rapproche de 1 : la distance verticale à la droite y = 1 diminue.",question:"Peux-tu trouver un rang N à partir duquel tous les termes sont à moins de 0,1 de 1 ?",steps:["1 · Lis la hauteur du point : c'est uₙ.","2 · Compare sa distance à la droite y = 1.","3 · Relie la distance observée à |uₙ − 1| = 1/n."]},
  derivative:{title:"De la sécante à la tangente",text:"La droite verte relie deux points : c'est une sécante. La droite dorée est la tangente au point a. Quand le second point se rapproche de a, la sécante prend la direction de la tangente.",question:"Que devient le coefficient directeur de la sécante lorsque h tend vers 0 ?",steps:["1 · La courbe bleue donne f(x) = x².","2 · La sécante mesure un taux de variation moyen.","3 · À la limite, sa pente vaut f′(a) = 2a."]},
  integral:{title:"L'intégrale : aire exacte et sommes de rectangles",text:"La courbe bleue est f(x)=x². La surface bleutée est l'aire exacte entre 0 et b ; les rectangles dorés donnent une approximation par sommes de Riemann. Quand leur largeur diminue, leur aire totale se rapproche de l'intégrale.",question:"Pourquoi la somme des rectangles devient-elle une meilleure approximation lorsque leur largeur diminue ?",steps:["1 · Déplace b : la borne supérieure et l'aire changent.","2 · Compare les rectangles à la surface sous la courbe.","3 · L'aire exacte vaut b³/3 ; si b double, elle est multipliée par 8."]},
  schmidt:{title:"Gram–Schmidt : décomposer puis orthogonaliser",text:"Le vecteur orange v₂ se décompose en deux morceaux : sa projection dorée sur la direction de v₁, et le résidu vert w₂. Ce résidu est perpendiculaire à v₁. L'algorithme conserve ensuite w₂, puis le normalise si l'on veut une base orthonormée.",question:"Quand l'angle entre v₁ et v₂ varie, comment évoluent la projection et le résidu orthogonal ?",steps:["1 · Le vecteur bleu v₁ fixe la première direction.","2 · La flèche dorée est projᵥ₁(v₂), la composante parallèle.","3 · La flèche verte w₂=v₂−projᵥ₁(v₂) est orthogonale à v₁ : ⟨v₁,w₂⟩=0."]},
  surface3d:{title:"Lire une fonction de deux variables",text:"La hauteur de chaque point représente f(x,y). La couleur et la perspective rendent visibles les zones de minimum, de maximum et les directions de variation. Fais tourner la surface pour ne pas confondre relief et projection.",question:"Comment la valeur de f(x,y) évolue-t-elle lorsque tu changes x ou y séparément ?",steps:["1 · x et y déterminent la position dans le plan de base.","2 · La hauteur z=f(x,y) donne la valeur de la fonction.","3 · Compare le paraboloïde, la selle et les surfaces ondulées."]},
  complex3d:{title:"De la rotation à l'hélice",text:"Dans le plan complexe, le point e^(iωt) tourne sur le cercle unité. En représentant aussi le temps t sur un troisième axe, la trajectoire devient une hélice. La norme reste égale à 1 : seule l'argument évolue.",question:"Pourquoi le rayon de la trajectoire reste-t-il constant alors que le point tourne ?",steps:["1 · La partie réelle vaut cos(ωt).","2 · La partie imaginaire vaut sin(ωt).","3 · cos²(ωt)+sin²(ωt)=1 : le point reste sur le cercle unité."]},
  limit:{title:"Limite : ε est donné, trouve δ",text:"La bande horizontale est la précision exigée autour de L = 1. La bande verticale contient les x à distance moins de δ de 1, sans compter x = 1 lui-même. δ convient lorsque toute la portion de courbe dans la bande verticale reste dans la bande horizontale.",question:"Quand ε est divisé par 2, comment doit évoluer le plus grand δ qui convient ?",steps:["Choisis la précision ε.","Réduis δ jusqu'à ce que la courbe verte ne déborde plus.","Preuve : si 0<|x−1|<δ, alors |x²−1| = |x−1|·|x+1| < δ(2+δ). Il suffit que δ(2+δ) ≤ ε."]},
  continuity:{title:"Continuité : la même exigence, avec x = a inclus",text:"La continuité en 1 impose la cible f(1) et autorise x = 1. Pour la fonction à saut, les images à droite de 1 sont proches de 2 : pour un ε inférieur ou égal à 1, aucun δ ne convient.",question:"Quel ε permet de prouver que la fonction à saut n'est pas continue en 1 ?",steps:["Commence avec f(x)=x² et trouve un δ qui convient.","Passe à la fonction à saut avec ε = 0,5.","Nier la continuité, c'est trouver un ε pour lequel chaque δ laisse un contre-exemple."]},
  taylor:{title:"Comparer exp et son polynôme",text:"La courbe bleue représente exp(x), la courbe dorée son polynôme de Taylor à l'ordre choisi. L'approximation est particulièrement bonne près de 0.",question:"Que se passe-t-il lorsque l'ordre du développement augmente ?",steps:["Compare les deux courbes près de 0.","Augmente l'ordre avec le curseur.","Observe l'amélioration locale de l'approximation."]},
  injectivity:{title:"Détecter une fonction non injective",text:"Pour f(x)=x², deux antécédents opposés ont la même image.",question:"Pourquoi x et −x ont-ils la même image ?",steps:["Observe les deux points symétriques.","Compare leurs ordonnées.","Une même image pour deux antécédents distincts empêche l'injectivité."]},
  determinant:{title:"Le déterminant comme aire orientée",text:"Les deux vecteurs forment un parallélogramme. La valeur absolue du déterminant est son aire.",question:"Que devient l'aire lorsque les vecteurs deviennent presque colinéaires ?",steps:["Fais varier l'angle.","Observe l'ouverture du parallélogramme.","L'aire vaut ||u|| ||v|| |sin θ|."]},
  fourier:{title:"Reconstruire un signal par Fourier",text:"La somme de sinus harmoniques impairs approche un signal carré périodique de période 2π.",question:"Pourquoi la courbe se rapproche-t-elle d'un signal carré quand le nombre d'harmoniques augmente ?",steps:["Observe la première harmonique.","Augmente le nombre d'harmoniques.","Repère le dépassement de Gibbs de part et d’autre des sauts en 0 et ±π."]},
  trig:{title:"Explorer le cercle trigonométrique",text:"Le point mobile reste sur le cercle unité. Ses coordonnées sont cos θ et sin θ.",question:"Pourquoi la somme des carrés des coordonnées vaut-elle toujours 1 ?",steps:["Fais varier θ.","Lis les projections horizontale et verticale.","Utilise cos² θ + sin² θ = 1."]},
  eigen:{title:"Comprendre une direction propre",text:"Une direction propre reste inchangée par l'application : seul le facteur d'échelle varie.",question:"Qu'est-ce qui change lorsque la valeur propre varie : la direction ou la longueur ?",steps:["Compare les deux pentes.","Fais varier λ.","Le vecteur propre conserve sa direction et est multiplié par λ."]},
 };
 const g=guides[labType]||{title:"Observer puis expliquer",text:$("#labCaption").textContent,question:"Quel phénomène mathématique le dessin illustre-t-il ?",steps:["1 · Modifie le paramètre.","2 · Décris ce qui change.","3 · Formule la propriété correspondante."]};
 $("#labLearningTitle").textContent=g.title;$("#labLearningText").textContent=g.text;$("#labQuestion").textContent=g.question;
 $("#labSteps").innerHTML=g.steps.map((step,i)=>'<div class="lab-step"><span>'+(i+1)+'</span><p>'+step.replace(/^\d+ · /,"")+'</p></div>').join("");
 typeset($("#labLearning"));
}
function renderLabExtras(){
 const host=$("#labExtraControls");if(!host)return;
 if(labType==="integral"){
  host.innerHTML='<div class="lab-extra-head"><b>Précision de l’approximation</b><span id="labExtraValue">20 rectangles</span></div><input id="labExtraSlider" type="range" min="2" max="100" step="1" value="20"><p>Augmente le nombre de subdivisions pour observer la convergence de la somme de Riemann.</p>';
  $("#labExtraSlider").oninput=()=>{$("#labExtraValue").textContent=$("#labExtraSlider").value+" rectangles";drawLab()};
 }else if(labType==="trig"){
  const angles=[0,30,45,60,90,120,135,150,180,210,225,240,270,300,315,330,360];
  const radians={0:"0",30:"π/6",45:"π/4",60:"π/3",90:"π/2",120:"2π/3",135:"3π/4",150:"5π/6",180:"π",210:"7π/6",225:"5π/4",240:"4π/3",270:"3π/2",300:"5π/3",315:"7π/4",330:"11π/6",360:"2π"};host.innerHTML='<div class="lab-extra-head"><b>Angles remarquables (radians)</b><span>Accès direct</span></div><div class="lab-angle-presets">'+angles.map(a=>`<button type="button" data-angle="${a}">${radians[a]}</button>`).join("")+'</div><div class="lab-trig-values" id="labTrigValues"></div>';
  $$("[data-angle]").forEach(b=>b.onclick=()=>{$("#labSlider").value=b.dataset.angle;drawLab()});
 }else if(labType==="determinant"){
  host.innerHTML='<div class="lab-extra-head"><b>Norme du second vecteur</b><span id="labExtraValue">2,0</span></div><input id="labExtraSlider" type="range" min="0.5" max="3" step="0.1" value="2"><p>Le déterminant dépend de la longueur des deux vecteurs et de leur angle.</p>';
  $("#labExtraSlider").oninput=()=>{$("#labExtraValue").textContent=Number($("#labExtraSlider").value).toLocaleString("fr-FR",{maximumFractionDigits:1});drawLab()};
 }else if(labType==="limit"||labType==="continuity"){
  host.innerHTML='<div class="lab-extra-head"><b>Précision imposée ε</b><span id="labExtraValue">0,50</span></div><input id="labExtraSlider" type="range" min="0.1" max="2" step="0.05" value="0.5" aria-label="Précision epsilon">'+(labType==="continuity"?'<label class="lab-function-choice">Fonction étudiée <select id="labContinuityFunction"><option value="square">f(x) = x² (continue en 1)</option><option value="jump">f à saut : x² si x ≤ 1, x² + 1 si x > 1</option></select></label>':'')+'<p id="labVerdict" class="lab-verdict" role="status"></p>';
  $("#labExtraSlider").oninput=()=>drawLab();
  if($("#labContinuityFunction"))$("#labContinuityFunction").onchange=()=>drawLab();
 }else if(labType==="fourier"){
  host.innerHTML='<div class="lab-extra-head"><b>Lecture du signal</b><span>Harmoniques impaires</span></div><p>Les oscillations près des discontinuités illustrent le phénomène de Gibbs.</p>';
 }else host.innerHTML="";
}
function labSetup(){
 const cfg=LABS[labType],slider=$("#labSlider");
 $("#labCanvas").style.touchAction=labType==="surface3d"||labType==="complex3d"?"none":"";$("#surfaceFunctionWrap").hidden=labType!=="surface3d";$("#labAnimate").hidden=labType!=="complex3d";renderLabExtras();
 if(labType!=="complex3d")stopComplexAnimation();
 $("#labSliderLabel").textContent=cfg.label;slider.min=cfg.min;slider.max=cfg.max;slider.step=cfg.step;slider.value=cfg.value;
 if(labType==="surface3d"){labRotationY=Number(cfg.value)*Math.PI/180;updateSurfaceMeta()}
 else{$("#labCaption").textContent=cfg.caption;$("#labFormula").innerHTML=cfg.formula.replace(/\\\\/g,"\\");}
 $("#labValue").textContent=Number(cfg.value).toLocaleString("fr-FR",{maximumFractionDigits:2});
 typeset($("#labFormula"));typeset($("#labCaption"));typeset($("#labSliderLabel"));renderLabGuide();drawLab();
}

const VISUAL_LEVELS=[
 {name:"Terminale",desc:"Lycée · notions fondamentales",icon:"🎓"},
 {name:"L1",desc:"Université · première année de licence",icon:"∑"},
 {name:"L2",desc:"Université · deuxième année de licence",icon:"∂"},
 {name:"Approfondissement",desc:"Notions avancées et prolongements",icon:"↗"}
];
const VISUAL_CATALOG=[
 {id:"sequence",category:"Analyse",level:"Terminale",title:"Convergence d'une suite",desc:"Observer les termes se rapprocher de leur limite.",chapter:"Suites"},
 {id:"trig",category:"Analyse",level:"Terminale",title:"Cercle trigonométrique",desc:"Cosinus, sinus, radians et angles remarquables.",chapter:"Trigonométrie"},
 {id:"complex3d",category:"Analyse",level:"Terminale",title:"Exponentielle complexe et hélice",desc:"Relier rotation dans le plan et trajectoire en trois dimensions.",chapter:"Nombres complexes"},
 {id:"injectivity",category:"Analyse",level:"Terminale",title:"Injectivité",desc:"Comprendre pourquoi deux antécédents distincts peuvent avoir la même image.",chapter:"Fonctions"},
 {id:"limit",category:"Analyse",level:"L1",title:"Notion de limite",desc:"Faire tendre x vers a et visualiser les écarts.",chapter:"Limites"},
 {id:"continuity",category:"Analyse",level:"L1",title:"Continuité",desc:"Relier variation de x et variation de f(x).",chapter:"Continuité"},
 {id:"derivative",category:"Analyse",level:"L1",title:"Dérivée : sécante et tangente",desc:"Comprendre le passage du taux de variation à la dérivée.",chapter:"Dérivation"},
 {id:"integral",category:"Analyse",level:"L1",title:"Intégrale et sommes de Riemann",desc:"Comparer aire exacte et approximation par rectangles.",chapter:"Intégration"},
 {id:"surface3d",category:"Analyse",level:"L2",title:"Surfaces de fonctions à deux variables",desc:"Explorer paraboloïde, selle, surface ondulée et gaussienne.",chapter:"Fonctions de plusieurs variables"},
 {id:"taylor",category:"Analyse",level:"Approfondissement",title:"Développements limités",desc:"Comparer une fonction à son polynôme de Taylor.",chapter:"Analyse asymptotique"},
 {id:"fourier",category:"Analyse",level:"Approfondissement",title:"Séries de Fourier",desc:"Reconstruire progressivement un signal carré.",chapter:"Séries"},
 {id:"determinant",category:"Algèbre",level:"L1",title:"Déterminant et aire orientée",desc:"Voir le parallélogramme se déformer et l'aire s'annuler.",chapter:"Matrices et déterminants"},
 {id:"schmidt",category:"Algèbre",level:"L1",title:"Gram–Schmidt",desc:"Décomposer un vecteur en projection et composante orthogonale.",chapter:"Espaces euclidiens"},
 {id:"eigen",category:"Algèbre",level:"L1",title:"Valeurs propres et directions propres",desc:"Voir une direction propre conservée par une transformation.",chapter:"Valeurs propres"},
 {id:"diagonalization",category:"Algèbre",level:"L1",title:"Diagonalisation : comprendre les matrices",desc:"Déterminant, polynôme caractéristique, vecteurs propres et matrices semblables.",chapter:"Matrices et diagonalisation"}
];
function renderVisualLibrary(){
 const themes=$("#visualThemes"),levelsView=$("#visualLevelsView"),chaptersView=$("#visualCardsView"),visualizationsView=$("#visualizationsView"),detail=$("#visualDetail");
 if(!themes||!levelsView||!chaptersView||!visualizationsView||!detail)return;
 if(activeVisualId){themes.hidden=true;levelsView.hidden=true;chaptersView.hidden=true;visualizationsView.hidden=true;detail.hidden=false;return;}
 detail.hidden=true;
 if(!activeVisualCategory){themes.hidden=false;levelsView.hidden=true;chaptersView.hidden=true;visualizationsView.hidden=true;return;}
 themes.hidden=true;
 if(!activeVisualLevel){
  levelsView.hidden=false;chaptersView.hidden=true;visualizationsView.hidden=true;
  const available=VISUAL_CATALOG.filter(v=>v.category===activeVisualCategory);
  $("#visualLevelList").innerHTML='<div class="course-level-intro"><b>Choisis ton niveau d’études</b><span>'+esc(activeVisualCategory)+'</span></div>'+VISUAL_LEVELS.filter(l=>available.some(v=>v.level===l.name)).map(l=>{
   const count=available.filter(v=>v.level===l.name).length;
   return '<button type="button" class="course-theme-card course-level-card" data-visual-level="'+l.name+'"><span class="course-theme-symbol">'+l.icon+'</span><span><b>'+l.name+'</b><small>'+l.desc+'</small></span><i>'+count+' thème'+(count>1?'s':'')+' →</i></button>';
  }).join("");
  return;
 }
 levelsView.hidden=true;
 if(!activeVisualChapter){
  chaptersView.hidden=false;visualizationsView.hidden=true;
  const entries=VISUAL_CATALOG.filter(v=>v.category===activeVisualCategory&&v.level===activeVisualLevel);
  const chapters=[...new Set(entries.map(v=>v.chapter))];
  $("#visualChapterList").innerHTML='<div class="course-level-intro"><b>Choisis un thème</b><span>'+esc(activeVisualCategory)+' · '+esc(activeVisualLevel)+'</span></div>'+chapters.map(chapter=>{
   const count=entries.filter(v=>v.chapter===chapter).length;
   return '<button type="button" class="course-item" data-visual-chapter="'+esc(chapter)+'"><span class="course-symbol">'+(activeVisualCategory==="Analyse"?"∫":"∑")+'</span><span><b>'+esc(chapter)+'</b><small>'+count+' visualisation'+(count>1?'s':'')+'</small></span><i>→</i></button>';
  }).join("")||'<p class="subtle">Aucun thème disponible à ce niveau pour le moment.</p>';
  return;
 }
 chaptersView.hidden=true;visualizationsView.hidden=false;
 const entries=VISUAL_CATALOG.filter(v=>v.category===activeVisualCategory&&v.level===activeVisualLevel&&v.chapter===activeVisualChapter);
 $("#visualCards").innerHTML='<div class="course-level-intro"><b>'+esc(activeVisualChapter)+'</b><span>'+esc(activeVisualCategory)+' · '+esc(activeVisualLevel)+'</span></div>'+entries.map(v=>'<button type="button" class="course-theme-card visual-card" data-visual-id="'+v.id+'"><span class="course-theme-symbol">'+(v.id==="diagonalization"?"λ":v.category==="Analyse"?"∫":"∑")+'</span><span><b>'+esc(v.title)+'</b><small>'+esc(v.desc)+'</small></span><i>Explorer →</i></button>').join("")||'<p class="subtle">Aucune visualisation disponible dans ce thème.</p>';
}
function openVisual(id){
 const entry=VISUAL_CATALOG.find(v=>v.id===id);if(!entry)return;
 activeVisualId=id;
 $("#visualDetailTitle").textContent=entry.title;
 $("#visualDetailMeta").textContent=entry.category+" · "+entry.level+" · "+entry.chapter;
 $("#visualLibrary").hidden=true;$("#visualDetail").hidden=false;
 const special=id==="diagonalization";
 $("#diagSpecialLab").hidden=!special;$("#genericVisualLab").hidden=special;
 if(special){
  stopComplexAnimation();
  requestAnimationFrame(()=>window.dispatchEvent(new Event("resize")));
 }else{
  labType=id;$("#labType").value=id;labSetup();
 }
 window.scrollTo({top:0,behavior:"smooth"});
}
function closeVisualDetail(){
 if(labType==="complex3d")stopComplexAnimation();
 activeVisualId=null;$("#visualDetail").hidden=true;$("#visualLibrary").hidden=false;renderVisualLibrary();
}
function showVisualCatalog(){
 activeVisualCategory=null;activeVisualLevel=null;activeVisualChapter=null;activeVisualId=null;
 $("#visualDetail").hidden=true;$("#visualLibrary").hidden=false;renderVisualLibrary();
}


const SURFACE_FUNCTIONS={
 paraboloid:{label:"Paraboloïde",formula:"\\\\(f(x,y)=0.34(x^2+y^2)\\\\)",caption:"Un minimum au point (0,0). La hauteur augmente dans toutes les directions à mesure que l'on s'éloigne de l'origine.",fn:(x,y)=>.34*(x*x+y*y)},
 saddle:{label:"Selle",formula:"\\\\(f(x,y)=0.34(x^2-y^2)\\\\)",caption:"Une selle : la fonction augmente dans la direction x et diminue dans la direction y. L'origine est un point selle, pas un extremum local.",fn:(x,y)=>.34*(x*x-y*y)},
 wave:{label:"Surface ondulée",formula:"\\\\(f(x,y)=1.2\\sin(x)\\cos(y)\\\\)",caption:"Une surface périodique avec alternance de bosses et de creux. Observe les symétries de la surface.",fn:(x,y)=>1.2*Math.sin(x)*Math.cos(y)},
 gaussian:{label:"Gaussienne",formula:"\\\\(f(x,y)=2e^{-0.7(x^2+y^2)}\\\\)",caption:"Une bosse centrée à l'origine qui décroît rapidement vers 0 lorsqu'on s'éloigne du centre.",fn:(x,y)=>2*Math.exp(-.7*(x*x+y*y))}
};
let labRotationY=-.66,labRotationX=.88,labDragging=null,complexRunning=false,complexPhase=0,complexLastFrame=0,complexAnimationFrame=0;
function updateSurfaceMeta(){const s=SURFACE_FUNCTIONS[$("#surfaceFunction").value]||SURFACE_FUNCTIONS.paraboloid;$("#labCaption").textContent=s.caption;$("#labFormula").innerHTML=s.formula;}
function project3D(x,y,z,W,H,scale=1){
 const cy=Math.cos(labRotationY),sy=Math.sin(labRotationY),cx=Math.cos(labRotationX),sx=Math.sin(labRotationX),xr=x*cy-z*sy,zr=x*sy+z*cy,yr=y*cx-zr*sx,depth=y*sx+zr*cx,k=Math.min(W/9,H/6.2)*scale;
 return {x:W*.5+xr*k,y:H*.53-yr*k,depth};
}
function drawAxes3D(ctx,W,H,scale=1,labels=["t","Re","Im"],depthSign=1){
 const O=project3D(0,0,0,W,H,scale),X=project3D(2.55,0,0,W,H,scale),V=project3D(0,2.55,0,W,H,scale),P=project3D(0,0,2.55*depthSign,W,H,scale);
 ctx.lineWidth=1.5;ctx.strokeStyle="#536985";ctx.beginPath();ctx.moveTo(O.x,O.y);ctx.lineTo(X.x,X.y);ctx.moveTo(O.x,O.y);ctx.lineTo(V.x,V.y);ctx.moveTo(O.x,O.y);ctx.lineTo(P.x,P.y);ctx.stroke();ctx.font="bold 12px system-ui";ctx.fillStyle="#dbe7fa";ctx.fillText(labels[0],X.x+5,X.y);ctx.fillText(labels[1],V.x+5,V.y);ctx.fillText(labels[2],P.x+5,P.y);
}
function drawSurface3D(ctx,W,H){
 const cfg=SURFACE_FUNCTIONS[$("#surfaceFunction").value]||SURFACE_FUNCTIONS.paraboloid,n=28,step=4/n,cells=[];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x0=-2+i*step,x1=x0+step,y0=-2+j*step,y1=y0+step,pts=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>project3D(x,cfg.fn(x,y),-y,W,H,.8));cells.push({pts,depth:pts.reduce((s,p)=>s+p.depth,0)/4,z:(cfg.fn(x0,y0)+cfg.fn(x1,y0)+cfg.fn(x1,y1)+cfg.fn(x0,y1))/4})}
 cells.sort((a,b)=>a.depth-b.depth);const maxZ=Math.max(.2,...cells.map(c=>Math.abs(c.z)));
 for(const c of cells){const q=Math.max(-1,Math.min(1,c.z/maxZ)),h=215-((q+1)/2)*105;ctx.beginPath();ctx.moveTo(c.pts[0].x,c.pts[0].y);for(let k=1;k<4;k++)ctx.lineTo(c.pts[k].x,c.pts[k].y);ctx.closePath();ctx.fillStyle="hsla("+h+",78%,"+(42+Math.abs(q)*9)+"%,.88)";ctx.fill();ctx.strokeStyle="rgba(190,218,255,.22)";ctx.lineWidth=.65;ctx.stroke()}
 drawAxes3D(ctx,W,H,.8,["x","z","y"],-1);ctx.fillStyle="#e8f0ff";ctx.font="600 13px system-ui";ctx.fillText(cfg.label+" · z = f(x,y)",22,28);ctx.fillStyle="#9aabc5";ctx.font="11px system-ui";ctx.fillText("Glisse sur la surface pour changer le point de vue",22,H-17);$("#labLegend").innerHTML='<span style="color:#57d9ee">■ Hauteur z = f(x,y)</span><span style="color:#9aabc5">↔ Axes x et y</span>';
}
function drawComplex3D(ctx,W,H){
 const omega=Number($("#labSlider").value)||1,segments=420,end=4*Math.PI,pts=[];
 for(let i=0;i<=segments;i++){const t=end*i/segments;pts.push(project3D(t-end/2,Math.cos(omega*t),Math.sin(omega*t),W,H,.72))}
 drawAxes3D(ctx,W,H,.72);ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle="#57d9ee";ctx.lineWidth=3.2;ctx.shadowColor="#42cde8";ctx.shadowBlur=13;ctx.stroke();ctx.shadowBlur=0;
 const tNow=(complexPhase/omega)%end,index=Math.min(segments,Math.max(0,Math.floor(tNow/end*segments))),p=pts[index];ctx.beginPath();ctx.arc(p.x,p.y,7,0,Math.PI*2);ctx.fillStyle="#fff";ctx.shadowColor="#54d9ef";ctx.shadowBlur=18;ctx.fill();ctx.shadowBlur=0;
 const ring=[];for(let k=0;k<=100;k++){const a=2*Math.PI*k/100;ring.push(project3D(tNow-end/2,Math.cos(a),Math.sin(a),W,H,.72))}ctx.beginPath();ring.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.strokeStyle="rgba(245,190,105,.72)";ctx.lineWidth=1.5;ctx.setLineDash([4,5]);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle="#e8f0ff";ctx.font="600 13px system-ui";ctx.fillText("Hélice : t ↦ (t, cos(ωt), sin(ωt))",22,28);ctx.fillStyle="#9aabc5";ctx.font="11px system-ui";ctx.fillText("Le rayon dans le plan complexe reste égal à 1",22,H-17);$("#labLegend").innerHTML='<span style="color:#57d9ee">━ Trajectoire hélicoïdale</span><span style="color:#fff">● Point mobile</span><span style="color:#e6b66e">┄ Cercle unité</span>';
}
function stopComplexAnimation(){complexRunning=false;complexLastFrame=0;if(complexAnimationFrame)cancelAnimationFrame(complexAnimationFrame);complexAnimationFrame=0;const b=$("#labAnimate");if(b)b.textContent="▶ Animer"}
function animateComplexFrame(now){if(!complexRunning||labType!=="complex3d")return;if(complexLastFrame)complexPhase+=(now-complexLastFrame)/1000*(Number($("#labSlider").value)||1);complexLastFrame=now;drawLab();complexAnimationFrame=requestAnimationFrame(animateComplexFrame)}
function toggleComplexAnimation(){if(complexRunning){stopComplexAnimation();return}complexRunning=true;complexLastFrame=0;$("#labAnimate").textContent="Ⅱ Pause";complexAnimationFrame=requestAnimationFrame(animateComplexFrame)}
function drawLab(){
 const canvas=$("#labCanvas");if(!canvas)return;
 const rect=canvas.getBoundingClientRect(),W=Math.max(320,rect.width||900),H=Math.max(300,Math.min(560,W*.52));
 const dpr=Math.min(window.devicePixelRatio||1,2),pixelWidth=Math.round(W*dpr),pixelHeight=Math.round(H*dpr);if(canvas.width!==pixelWidth)canvas.width=pixelWidth;if(canvas.height!==pixelHeight)canvas.height=pixelHeight;const cssHeight=H+"px";if(canvas.style.height!==cssHeight)canvas.style.height=cssHeight;
 const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle="#081321";ctx.fillRect(0,0,W,H);
 if(labType==="surface3d"){labRotationY=Number($("#labSlider").value)*Math.PI/180;drawSurface3D(ctx,W,H);$("#labValue").textContent=Number($("#labSlider").value).toLocaleString("fr-FR",{maximumFractionDigits:0})+"°";return}
 if(labType==="complex3d"){drawComplex3D(ctx,W,H);$("#labValue").textContent=(+$("#labSlider").value).toLocaleString("fr-FR",{maximumFractionDigits:1});return}
 const m={l:58,r:24,t:24,b:48},pw=W-m.l-m.r,ph=H-m.t-m.b;
 let xmin,xmax,ymin,ymax;
 if(labType==="sequence"){xmin=0;xmax=Math.round(+$("#labSlider").value)+1;ymin=.75;ymax=2.15}
 else if(labType==="derivative"){xmin=-2.5;xmax=2.5;ymin=-1;ymax=6.5}
 else if(labType==="integral"){xmin=0;xmax=3.1;ymin=0;ymax=9}
 else if(labType==="determinant"){xmin=-1;xmax=5.2;ymin=-3.5;ymax=3.5}
 else if(labType==="trig"){xmin=-1.5;xmax=1.5;ymin=-1.5;ymax=1.5}
 else if(labType==="fourier"){xmin=-Math.PI;xmax=Math.PI;ymin=-1.65;ymax=1.65}
 else if(labType==="limit"||labType==="continuity"){xmin=-0.5;xmax=2.5;ymin=-0.6;ymax=5.4}
 else{xmin=-3;xmax=3;ymin=-3;ymax=3}
 const trigScale=Math.min(pw/(xmax-xmin),ph/(ymax-ymin));const X=x=>labType==="trig"?W*.5+x*trigScale:m.l+(x-xmin)/(xmax-xmin)*pw,Y=y=>labType==="trig"?H*.53-y*trigScale:m.t+(ymax-y)/(ymax-ymin)*ph;
 const grid="#263b52",axis="#91a8c0",txt="#9eb2c9";ctx.font="11px system-ui";ctx.lineWidth=1;ctx.strokeStyle=grid;ctx.fillStyle=txt;
 const xt=labType==="sequence"?[0,Math.round(xmax/2),xmax-1]:labType==="integral"?[0,.5,1,1.5,2,2.5,3]:labType==="fourier"?[-Math.PI,-Math.PI/2,0,Math.PI/2,Math.PI]:labType==="trig"?[-1,0,1]:labType==="determinant"?[0,1,2,3,4,5]:(labType==="limit"||labType==="continuity")?[0,.5,1,1.5,2]:[-2,-1,0,1,2],yt=labType==="sequence"?[1,1.5,2]:labType==="derivative"?[0,1,2,3,4,5,6]:labType==="integral"?[0,1,2,4,6,8]:labType==="fourier"?[-1,0,1]:labType==="trig"?[-1,0,1]:labType==="determinant"?[-3,-2,-1,0,1,2,3]:(labType==="limit"||labType==="continuity")?[0,1,2,3,4,5]:[-2,-1,0,1,2];
 xt.forEach(v=>{const x=X(v);ctx.beginPath();ctx.moveTo(x,m.t);ctx.lineTo(x,m.t+ph);ctx.stroke();ctx.textAlign="center";const label=labType==="fourier"?(Math.abs(v)<1e-8?"0":Math.abs(v-Math.PI)<1e-8?"π":Math.abs(v+Math.PI)<1e-8?"−π":v>0?"π/2":"−π/2"):String(v);ctx.fillText(label,x,H-17)});
 yt.forEach(v=>{const y=Y(v);ctx.beginPath();ctx.moveTo(m.l,y);ctx.lineTo(m.l+pw,y);ctx.stroke();ctx.textAlign="right";ctx.fillText(String(v),m.l-9,y+4)});
 ctx.strokeStyle=axis;ctx.lineWidth=1.5;ctx.beginPath();if(ymin<=0&&ymax>=0){ctx.moveTo(m.l,Y(0));ctx.lineTo(m.l+pw,Y(0))}if(xmin<=0&&xmax>=0){ctx.moveTo(X(0),m.t);ctx.lineTo(X(0),m.t+ph)}ctx.stroke();
 const point=(x,y,color,r=5)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(x),Y(y),r,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#081321";ctx.lineWidth=1.5;ctx.stroke()};
 const segment=(x1,y1,x2,y2,color,width=2,dash=[])=>{ctx.beginPath();ctx.setLineDash(dash);ctx.moveTo(X(x1),Y(y1));ctx.lineTo(X(x2),Y(y2));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();ctx.setLineDash([])};
 const curve=(fn,a,b,color,width=3)=>{ctx.beginPath();let open=false;for(let k=0;k<=800;k++){const x=a+(b-a)*k/800,y=fn(x);if(!Number.isFinite(y)||y<ymin-1||y>ymax+1){open=false;continue}if(!open){ctx.moveTo(X(x),Y(y));open=true}else ctx.lineTo(X(x),Y(y))}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.stroke()};
 if(labType==="sequence"){
  const N=Math.max(3,Math.round(+$("#labSlider").value));segment(0,1,N+1,1,"#e0b86d",2,[7,5]);curve(n=>1+1/n,1,N,"#80b8f4",2.5);
  for(let n=1;n<=N;n++){segment(n,1,n,1+1/n,"#80b8f466",1,[3,4]);point(n,1+1/n,"#80b8f4",4)}
  ctx.fillStyle="#e0b86d";ctx.textAlign="left";ctx.fillText("limite L = 1",X(Math.max(1,N*.65)),Y(1)-9);
  $("#labLegend").innerHTML='<span><b style="color:#80b8f4">● uₙ = 1 + 1/n</b> : termes de la suite</span><span><b style="color:#e0b86d">┄ L = 1</b> : limite</span>';
 }else if(labType==="derivative"){
  const a=.5,h=+$("#labSlider").value,b=a+h,fa=a*a,fb=b*b;
  curve(x=>x*x,xmin,xmax,"#80b8f4",3);curve(x=>fa+2*a*(x-a),xmin,xmax,"#e0b86d",2.5);
  if(Math.abs(h)>.015)segment(a,fa,b,fb,"#54cbb2",2.8);
  point(a,fa,"#e0b86d",6);point(b,fb,"#54cbb2",6);
  ctx.fillStyle="#e0b86d";ctx.textAlign="left";ctx.fillText("A : point fixe",X(a)+9,Y(fa)-10);
  ctx.fillStyle="#54cbb2";ctx.fillText("B : point mobile",X(b)+8,Y(fb)+17);
  $("#labLegend").innerHTML='<span style="color:#80b8f4">● Courbe f(x)=x²</span><span style="color:#e0b86d">━ Tangente en A</span><span style="color:#54cbb2">━ Sécante AB</span>';
 }else{
  const v=+$("#labSlider").value;
  if(labType==="integral"){
    const b=v,N=Math.max(2,Math.round(Number($("#labExtraSlider")?.value||20))),dx=b/N,area=b*b*b/3;let riemann=0;
    // L'aire exacte est peinte en premier pour laisser les rectangles de Riemann visibles.
    ctx.beginPath();ctx.moveTo(X(0),Y(0));for(let k=0;k<=400;k++){const x=b*k/400;ctx.lineTo(X(x),Y(x*x))}ctx.lineTo(X(b),Y(0));ctx.closePath();
    const grad=ctx.createLinearGradient(0,Y(b*b),0,Y(0));grad.addColorStop(0,"rgba(76,145,235,.24)");grad.addColorStop(1,"rgba(76,145,235,.07)");ctx.fillStyle=grad;ctx.fill();
    for(let k=0;k<N;k++){const x0=k*dx,x1=(k+1)*dx,mid=(x0+x1)/2,height=mid*mid;riemann+=height*dx;ctx.fillStyle=k%2?"rgba(235,177,91,.28)":"rgba(235,177,91,.42)";ctx.fillRect(X(x0),Y(height),Math.max(1,X(x1)-X(x0)),Y(0)-Y(height));ctx.strokeStyle="rgba(235,177,91,.9)";ctx.lineWidth=1;ctx.strokeRect(X(x0),Y(height),X(x1)-X(x0),Y(0)-Y(height))}
    curve(x=>x*x,0,3.02,"#80b8f4",3.5);segment(b,0,b,b*b,"#e0b86d",2,[6,4]);point(b,b*b,"#e0b86d",6);point(b,0,"#e0b86d",4);
    ctx.fillStyle="#e8edf5";ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.fillText("Intégrale = "+area.toFixed(4).replace(".",","),m.l+12,m.t+18);ctx.fillStyle="#e0b86d";ctx.font="12px system-ui";ctx.fillText("Riemann = "+riemann.toFixed(4).replace(".",",")+" · erreur = "+Math.abs(area-riemann).toFixed(4).replace(".",","),m.l+12,m.t+37);$("#labExtraValue").textContent=N+" rectangles";
    ctx.fillStyle="#f0c77c";ctx.font="bold 12px system-ui";ctx.fillText("b = "+b.toFixed(2).replace(".",","),X(b)+8,Y(0)+18);
    $("#labLegend").innerHTML='<span style="color:#80b8f4">● Courbe f(x)=x²</span><span style="color:#e0b86d">▧ Somme de Riemann (points milieux)</span><span style="color:#54cbb2">● Aire exacte</span>';
   }
  else if(labType==="trig"){
   const theta=v*Math.PI/180,clean=n=>Math.abs(n)<1e-10?0:n,c=clean(Math.cos(theta)),sn=clean(Math.sin(theta)),cx=X(0),cy=Y(0),r=Math.abs(X(1)-X(0));
   ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle="#526a8a";ctx.lineWidth=2;ctx.stroke();
   ctx.beginPath();ctx.arc(cx,cy,r*.28,0,-theta,true);ctx.strokeStyle="#f0c77c";ctx.lineWidth=2;ctx.stroke();
   segment(0,0,c,0,"#80b8f4",2,[4,4]);segment(c,0,c,sn,"#e0b86d",2,[4,4]);segment(0,0,c,sn,"#54cbb2",3);point(c,sn,"#54cbb2",6);
   ctx.fillStyle="#e8edf5";ctx.font="bold 13px system-ui";ctx.textAlign="left";const radLabel=({0:"0",30:"π/6",45:"π/4",60:"π/3",90:"π/2",120:"2π/3",135:"3π/4",150:"5π/6",180:"π",210:"7π/6",225:"5π/4",240:"4π/3",270:"3π/2",300:"5π/3",315:"7π/4",330:"11π/6",360:"2π"})[v]||((v*Math.PI/180).toFixed(3)+" rad");ctx.fillText("θ = "+radLabel,m.l+10,m.t+18);ctx.font="12px system-ui";ctx.fillText("cos θ = "+c.toFixed(4),m.l+10,m.t+39);ctx.fillText("sin θ = "+sn.toFixed(4),m.l+10,m.t+57);
   const exact={0:["1","0"],30:["√3/2","1/2"],45:["√2/2","√2/2"],60:["1/2","√3/2"],90:["0","1"],120:["−1/2","√3/2"],135:["−√2/2","√2/2"],150:["−√3/2","1/2"],180:["−1","0"],210:["−√3/2","−1/2"],225:["−√2/2","−√2/2"],240:["−1/2","−√3/2"],270:["0","−1"],300:["1/2","−√3/2"],315:["√2/2","−√2/2"],330:["√3/2","−1/2"],360:["1","0"]};
   // Étiquettes exactes posées autour du cercle, aux angles remarquables.
   const labels={0:"0",30:"π/6",45:"π/4",60:"π/3",90:"π/2",120:"2π/3",135:"3π/4",150:"5π/6",180:"π",210:"7π/6",225:"5π/4",240:"4π/3",270:"3π/2",300:"5π/3",315:"7π/4",330:"11π/6"};
   ctx.save();ctx.font="bold 11px system-ui";ctx.fillStyle="#dce8fa";ctx.textAlign="center";
   if(W>=480)Object.entries(labels).forEach(([deg,label])=>{const a=Number(deg)*Math.PI/180,rr=1.13;let tx=X(rr*Math.cos(a)),ty=Y(rr*Math.sin(a));if(deg==="0")ctx.textAlign="left";else if(deg==="180")ctx.textAlign="right";else ctx.textAlign="center";ctx.fillText(label,tx,ty+3)});
   ctx.restore();
   const angle=((v%360)+360)%360,exactValues=exact[angle];$("#labTrigValues").innerHTML=(exactValues?'<b>Valeurs exactes :</b> cos θ = '+exactValues[0]+' · sin θ = '+exactValues[1]:'<b>Valeurs approchées :</b> angle non remarquable')+'<br><span>Point M = ('+c.toFixed(4)+'; '+sn.toFixed(4)+') · θ = '+v+'°</span>';
   $("#labLegend").innerHTML='<span style="color:#54cbb2">● M = (cos θ, sin θ)</span><span style="color:#80b8f4">┆ Projection horizontale : cos θ</span><span style="color:#e0b86d">┆ Projection verticale : sin θ</span>';
  }
  else if(labType==="taylor"){const n=Math.round(v);curve(Math.exp,xmin,xmax,"#80b8f4",3);curve(x=>{let s=0,p=1,f=1;for(let k=0;k<=n;k++){if(k){p*=x;f*=k}s+=p/f}return s},xmin,xmax,"#e0b86d",2.5)}
  else if(labType==="injectivity"){curve(x=>x*x,-2.5,2.5,"#80b8f4",3);point(v,v*v,"#80b8f4");point(-v,v*v,"#e0b86d")}
  else if(labType==="limit"||labType==="continuity"){
    const delta=v,eps=Number($("#labExtraSlider")?.value||.5),jump=labType==="continuity"&&$("#labContinuityFunction")?.value==="jump",f=x=>jump&&x>1?x*x+1:x*x,check=LAB_MATH.delta(delta,eps,jump);
    const fr=(n,d=2)=>n.toFixed(d).replace(".",",");
    ctx.fillStyle="rgba(224,184,109,.14)";ctx.fillRect(m.l,Y(1+eps),pw,Y(1-eps)-Y(1+eps));
    ctx.fillStyle="rgba(128,184,244,.14)";ctx.fillRect(X(1-delta),m.t,X(1+delta)-X(1-delta),ph);
    segment(xmin,1+eps,xmax,1+eps,"#e0b86d",1.2,[6,4]);segment(xmin,1-eps,xmax,1-eps,"#e0b86d",1.2,[6,4]);
    segment(1-delta,ymin,1-delta,ymax,"#80b8f4",1.2,[4,4]);segment(1+delta,ymin,1+delta,ymax,"#80b8f4",1.2,[4,4]);
    if(jump){curve(x=>x*x,xmin,1,"#6f87a6",2.5);curve(x=>x*x+1,1.0001,xmax,"#6f87a6",2.5);}else curve(x=>x*x,xmin,xmax,"#6f87a6",2.5);
    // La portion testée est verte là où l'exigence est respectée, rouge sinon.
    for(let k=0;k<400;k++){
     const x0=1-delta+2*delta*k/400,x1=1-delta+2*delta*(k+1)/400;
     if(x0<1&&x1>1)continue;
     const y0=f(x0+1e-9),y1=f(x1-1e-9);
     if(y0>ymax||y1>ymax||x0<xmin||x1>xmax)continue;
     segment(x0,y0,x1,y1,Math.abs((y0+y1)/2-1)<eps?"#54cbb2":"#f2808f",4.5);
    }
    const hollow=(x,y,color)=>{ctx.beginPath();ctx.arc(X(x),Y(y),5,0,Math.PI*2);ctx.fillStyle="#081321";ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()};
    if(labType==="limit")hollow(1,1,"#e0b86d");else point(1,1,"#e0b86d",6);
    if(jump)hollow(1,2,"#6f87a6");
    if(!check.works&&check.counterexample!==null&&f(check.counterexample)<=ymax)point(check.counterexample,f(check.counterexample),"#f2808f",6);
    ctx.fillStyle="#e8edf5";ctx.font="bold 12px system-ui";ctx.textAlign="left";ctx.fillText("ε = "+fr(eps)+"   δ = "+fr(delta),m.l+10,m.t+16);
    $("#labExtraValue").textContent=fr(eps);
    const verdict=$("#labVerdict");
    if(verdict){
     verdict.dataset.ok=check.works?"1":"0";
     verdict.textContent=check.works?"✓ Ce δ convient : toutes les images testées restent à moins de ε de 1."
      :check.best===null?"✗ Pour ce ε, aucun δ ne convient : juste à droite de 1, les images sont proches de 2."
      :"✗ Ce δ ne convient pas : par exemple x ≈ "+fr(check.counterexample,3)+" donne |f(x) − 1| ≈ "+fr(Math.abs(f(check.counterexample)-1),3)+" ≥ ε. Réduis δ.";
    }
    $("#labLegend").innerHTML='<span style="color:#e0b86d">▭ Bande ε autour de 1</span><span style="color:#80b8f4">▯ Voisinage δ de a = 1</span><span style="color:#54cbb2">━ Exigence respectée</span><span style="color:#f2808f">━ Exigence non respectée</span>';
  }
  else if(labType==="fourier"){
   const N=Math.max(1,Math.round(v)),sum=x=>{let s=0;for(let k=0;k<N;k++){const odd=2*k+1;s+=Math.sin(odd*x)/odd}return 4/Math.PI*s};
   // Le signal carré de référence est discontinu en ±π ; l'intervalle complet rend visibles les oscillations de Gibbs.
   ctx.save();ctx.setLineDash([7,5]);ctx.strokeStyle="#e0b86d";ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(X(-Math.PI),Y(-1));ctx.lineTo(X(0),Y(-1));ctx.moveTo(X(0),Y(1));ctx.lineTo(X(Math.PI),Y(1));[-Math.PI,0,Math.PI].forEach(x=>{ctx.moveTo(X(x),Y(-1.42));ctx.lineTo(X(x),Y(1.42))});ctx.stroke();ctx.restore();
   curve(sum,-Math.PI,Math.PI,"#80b8f4",3);
   ctx.fillStyle="#e8edf5";ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.fillText(N+" harmonique"+(N>1?"s":"")+" impaire"+(N>1?"s":""),m.l+10,m.t+18);
   ctx.fillStyle="#e0b86d";ctx.font="11px system-ui";ctx.fillText("Signal carré de référence",m.l+10,m.t+36);
   $("#labLegend").innerHTML='<span style="color:#80b8f4">━ Somme de Fourier</span><span style="color:#e0b86d">┄ Signal carré de référence</span><span style="color:#9eb2c9">Phénomène de Gibbs près de 0 et ±π</span>';
  }
  else if(labType==="eigen"){
    const base=[.65,.38],image=[base[0]*v,base[1]*v];
    segment(-3,-3*base[1]/base[0],3,3*base[1]/base[0],"#526a8a",1.5,[6,5]);
    const arrow=(x,y,color,width)=>{if(Math.hypot(x,y)<.04){point(0,0,color,5);return}segment(0,0,x,y,color,width);const ex=X(x),ey=Y(y),angle=Math.atan2(Y(y)-Y(0),X(x)-X(0)),len=11;ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-len*Math.cos(angle-.42),ey-len*Math.sin(angle-.42));ctx.lineTo(ex-len*Math.cos(angle+.42),ey-len*Math.sin(angle+.42));ctx.closePath();ctx.fillStyle=color;ctx.fill();point(x,y,color,5)};
    arrow(base[0],base[1],"#80b8f4",3);
    arrow(image[0],image[1],"#e0b86d",3.5);
    ctx.fillStyle="#80b8f4";ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.fillText("v",X(base[0])+8,Y(base[1])-8);
    ctx.fillStyle="#e0b86d";ctx.fillText("Av = λv",X(image[0])+8,Y(image[1])-8);
    ctx.fillStyle="#e8edf5";ctx.font="bold 13px system-ui";ctx.fillText("λ = "+v.toFixed(1).replace(".",","),m.l+10,m.t+18);
    $("#labLegend").innerHTML='<span style="color:#80b8f4">→ v : vecteur initial</span><span style="color:#e0b86d">→ Av = λv : image par l’application</span><span style="color:#526a8a">┄ Direction propre conservée</span>';
   }
  else if(labType==="determinant"){
    const t=v*Math.PI/180,u=[2,0],len=Number($("#labExtraSlider")?.value||2),w=[len*Math.cos(t),len*Math.sin(t)],cross=u[0]*w[1]-u[1]*w[0],area=Math.abs(cross);
    ctx.beginPath();ctx.moveTo(X(0),Y(0));ctx.lineTo(X(u[0]),Y(u[1]));ctx.lineTo(X(u[0]+w[0]),Y(u[1]+w[1]));ctx.lineTo(X(w[0]),Y(w[1]));ctx.closePath();ctx.fillStyle="rgba(84,203,178,.20)";ctx.fill();ctx.strokeStyle="#54cbb2";ctx.lineWidth=2;ctx.stroke();
    segment(0,0,u[0],u[1],"#80b8f4",4);segment(0,0,w[0],w[1],"#e0b86d",4);segment(u[0],u[1],u[0]+w[0],u[1]+w[1],"#80b8f466",1.5,[5,4]);segment(w[0],w[1],u[0]+w[0],u[1]+w[1],"#e0b86d66",1.5,[5,4]);
    point(u[0],u[1],"#80b8f4",5);point(w[0],w[1],"#e0b86d",5);
    ctx.fillStyle="#e8edf5";ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.fillText("det(u,v) = "+cross.toFixed(3).replace(".",","),m.l+10,m.t+18);ctx.fillText("Aire = |det| = "+area.toFixed(3).replace(".",","),m.l+10,m.t+38);
    ctx.fillStyle="#80b8f4";ctx.fillText("u",X(u[0])+7,Y(u[1])-8);ctx.fillStyle="#e0b86d";ctx.fillText("v",X(w[0])+7,Y(w[1])-8);
    $("#labExtraValue").textContent=len.toLocaleString("fr-FR",{maximumFractionDigits:1});
    $("#labLegend").innerHTML='<span style="color:#80b8f4">→ u : premier vecteur</span><span style="color:#e0b86d">→ v : second vecteur</span><span style="color:#54cbb2">▧ Parallélogramme : aire |det(u,v)|</span>';
   }
   else if(labType==="schmidt"){
    const theta=v*Math.PI/180,base=-Math.PI/7,v1=[2.05*Math.cos(base),2.05*Math.sin(base)],v2=[2.55*Math.cos(base+theta),2.55*Math.sin(base+theta)];
    const coeff=(v2[0]*v1[0]+v2[1]*v1[1])/(v1[0]*v1[0]+v1[1]*v1[1]),p=[coeff*v1[0],coeff*v1[1]],w=[v2[0]-p[0],v2[1]-p[1]];
    const vec=(x1,y1,x2,y2,color,width=3)=>{segment(x1,y1,x2,y2,color,width);const ex=X(x2),ey=Y(y2),ang=Math.atan2(Y(y2)-Y(y1),X(x2)-X(x1)),len=10;ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-len*Math.cos(ang-.4),ey-len*Math.sin(ang-.4));ctx.lineTo(ex-len*Math.cos(ang+.4),ey-len*Math.sin(ang+.4));ctx.closePath();ctx.fillStyle=color;ctx.fill()};
    vec(0,0,v1[0],v1[1],"#80b8f4",4);vec(0,0,v2[0],v2[1],"#f2a45b",3.5);vec(0,0,p[0],p[1],"#e0b86d",4);vec(p[0],p[1],v2[0],v2[1],"#54c99b",4);
    point(0,0,"#e8edf5",4);point(v1[0],v1[1],"#80b8f4",5);point(v2[0],v2[1],"#f2a45b",5);
    ctx.font="bold 13px system-ui";ctx.textAlign="left";ctx.fillStyle="#80b8f4";ctx.fillText("v₁",X(v1[0])+7,Y(v1[1])-7);ctx.fillStyle="#f2a45b";ctx.fillText("v₂",X(v2[0])+7,Y(v2[1])-7);ctx.fillStyle="#e0b86d";ctx.fillText("projection",X(p[0])+7,Y(p[1])-8);ctx.fillStyle="#54c99b";ctx.fillText("w₂",X((p[0]+v2[0])/2)+7,Y((p[1]+v2[1])/2)-8);
    ctx.fillStyle="#e8edf5";ctx.font="12px system-ui";ctx.fillText("v₂ = projᵥ₁(v₂) + w₂",m.l+8,m.t+16);ctx.fillText("⟨v₁,w₂⟩ = 0",m.l+8,m.t+32);
    $("#labLegend").innerHTML='<span style="color:#80b8f4">→ v₁ : direction initiale</span><span style="color:#f2a45b">→ v₂ : vecteur à décomposer</span><span style="color:#e0b86d">→ projection parallèle</span><span style="color:#54c99b">→ w₂ : composante orthogonale</span>';
   }
  else curve(x=>x,xmin,xmax,"#80b8f4",3);
  if(!["sequence","derivative","integral","schmidt","trig","determinant","limit","continuity","fourier","eigen"].includes(labType))$("#labLegend").innerHTML='<span style="color:#80b8f4">● Courbe / direction de référence</span><span style="color:#e0b86d">● Élément mobile</span>';
 }
 $("#labValue").textContent=(+$("#labSlider").value).toLocaleString("fr-FR",{maximumFractionDigits:2});
}
function drawVisuals(){if($("#labType"))labSetup()}
const MANIM_LIBRARY={
 euler:{src:"assets/manim/euler_helix.mp4",kicker:"ALGÈBRE · NOMBRES COMPLEXES",title:"Exponentielle complexe",equation:"\\(e^{i\\theta}=\\cos\\theta+i\\sin\\theta\\)",description:"Le mouvement sur le cercle unité donne les parties réelle et imaginaire. L'ajout du temps comme troisième coordonnée transforme la rotation en hélice."},
 derivative:{src:"assets/manim/derivative_tangent.mp4",kicker:"ANALYSE · DÉRIVATION",title:"De la sécante à la tangente",equation:"\\(f'(a)=\\lim_{h\\to0}\\frac{f(a+h)-f(a)}h\\)",description:"Le point mobile se rapproche de a : la sécante pivote et sa pente converge vers celle de la tangente. Le taux moyen devient le taux instantané."},
 fourier:{src:"assets/manim/fourier_square.mp4",kicker:"ANALYSE · SÉRIES",title:"La naissance d'un signal",equation:"\\(S_N(x)=\\frac4\\pi\\sum_{n=0}^{N-1}\\frac{\\sin((2n+1)x)}{2n+1}\\)",description:"Chaque harmonique ajoute une fréquence. Leur superposition reconstruit le signal carré ; près des discontinuités, le dépassement de Gibbs reste visible."},
 integral:{src:"assets/manim/riemann_integral.mp4",kicker:"ANALYSE · INTÉGRATION",title:"Approcher l'aire",equation:"\\(\\int_0^b x^2\\,dx=\\frac{b^3}{3}\\)",description:"Les rectangles approchent l'aire sous la parabole. Quand leur nombre augmente et leur largeur diminue, les sommes convergent vers l'intégrale."},
 epsilon:{src:"assets/manim/epsilon_n_convergence.mp4",kicker:"ANALYSE · CONVERGENCE",title:"La définition ε-N",equation:"\\(\\forall\\varepsilon>0,\\ \\exists N\\in\\mathbb{N},\\ n\\geq N\\Rightarrow |u_n-\\ell|<\\varepsilon\\)",description:"La bande représente un voisinage de la limite. À partir du rang N, tous les termes de la suite restent dans cette bande."},
 gram:{src:"assets/manim/gram_schmidt_geometry.mp4",kicker:"ALGÈBRE · ORTHOGONALISATION",title:"Gram–Schmidt en géométrie",equation:"\\(v_2=\\operatorname{proj}_{v_1}(v_2)+w_2,\\quad \\langle v_1,w_2\\rangle=0\\)",description:"Le second vecteur se décompose en une projection parallèle à v₁ et un résidu w₂ perpendiculaire à v₁."}
};
function selectManimAnimation(key){
 const item=MANIM_LIBRARY[key]||MANIM_LIBRARY.euler,video=$("#manimVideo"),source=video?.querySelector("source");
 if(!video||!source)return;
 const wasPlaying=!video.paused;
 if(source.getAttribute("src")!==item.src){video.pause();source.setAttribute("src",item.src);video.load()}
 $("#manimActiveKicker").textContent=item.kicker;$("#manimActiveTitle").textContent=item.title;$("#manimActiveEquation").textContent=item.equation;$("#manimActiveDescription").textContent=item.description;
 document.querySelectorAll("[data-manim]").forEach(b=>b.classList.toggle("active",b.dataset.manim===key));
 typeset($("#manimActiveEquation"));
 if(wasPlaying)video.play().catch(()=>{});
}
function initManimLibrary(){
 if(!window.__maths20ManimSpeedBound){
  window.__maths20ManimSpeedBound=true;
  document.querySelectorAll("[data-manim-rate]").forEach(b=>b.addEventListener("click",()=>{
   const video=$("#manimVideo");if(!video)return;
   const rate=Number(b.dataset.manimRate);if(!Number.isFinite(rate))return;
   video.playbackRate=rate;
   document.querySelectorAll("[data-manim-rate]").forEach(x=>x.classList.toggle("active",x===b));
  }));
 }
 if(!window.__maths20ManimBound){
  window.__maths20ManimBound=true;
  document.querySelectorAll("[data-manim]").forEach(b=>b.addEventListener("click",()=>selectManimAnimation(b.dataset.manim)));
 }
 if(!$("#manimVideo")?.dataset.initialized){selectManimAnimation("euler");if($("#manimVideo"))$("#manimVideo").dataset.initialized="1"}
}


function bind(){
 $("#visualBackThemes").onclick=()=>{activeVisualCategory=null;activeVisualLevel=null;activeVisualChapter=null;renderVisualLibrary()};
 $("#visualBackLevels").onclick=()=>{activeVisualLevel=null;activeVisualChapter=null;renderVisualLibrary()};
 $("#visualBackChapters").onclick=()=>{activeVisualChapter=null;renderVisualLibrary()};
 $("#visualBackCards").onclick=closeVisualDetail;
 const labSelect=$("#labType");if(labSelect){const seen=new Set();[...labSelect.options].forEach(option=>{if(seen.has(option.value))option.remove();else seen.add(option.value)});labType=labSelect.value||"derivative";}labSelect.onchange=()=>{labType=labSelect.value;labSetup()};$("#labSlider").oninput=()=>{if(labType==="surface3d")labRotationY=Number($("#labSlider").value)*Math.PI/180;drawLab()};$("#surfaceFunction").onchange=()=>{updateSurfaceMeta();typeset($("#labFormula"));renderLabGuide();drawLab()};$("#labAnimate").onclick=toggleComplexAnimation;initManimLibrary();
 const labCanvas=$("#labCanvas");labCanvas.addEventListener("pointerdown",e=>{if(labType!=="surface3d"&&labType!=="complex3d")return;labDragging={x:e.clientX,y:e.clientY};labCanvas.setPointerCapture(e.pointerId)});labCanvas.addEventListener("pointermove",e=>{if(!labDragging)return;const dx=e.clientX-labDragging.x,dy=e.clientY-labDragging.y;labDragging={x:e.clientX,y:e.clientY};labRotationY+=dx*.009;labRotationX=Math.max(.15,Math.min(1.45,labRotationX+dy*.007));if(labType==="surface3d")$("#labSlider").value=Math.round(labRotationY*180/Math.PI);drawLab()});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>labCanvas.addEventListener(ev,()=>{labDragging=null}));
 window.addEventListener("resize",()=>{if($("#view-visuals")?.classList.contains("active"))drawLab()});
 document.addEventListener("click",event=>{
 const visualCategory=event.target.closest("#visualThemes [data-visual-category]");
 if(visualCategory){activeVisualCategory=visualCategory.dataset.visualCategory;activeVisualLevel=null;activeVisualChapter=null;activeVisualId=null;renderVisualLibrary();animateContent($("#visualLevelsView"));return;}
 const visualLevel=event.target.closest("[data-visual-level]");
 if(visualLevel){activeVisualLevel=visualLevel.dataset.visualLevel;activeVisualChapter=null;activeVisualId=null;renderVisualLibrary();animateContent($("#visualCardsView"));return;}
 const visualChapter=event.target.closest("[data-visual-chapter]");
 if(visualChapter){activeVisualChapter=visualChapter.dataset.visualChapter;activeVisualId=null;renderVisualLibrary();animateContent($("#visualizationsView"));return;}
 const visualCard=event.target.closest("[data-visual-id]");
 if(visualCard){openVisual(visualCard.dataset.visualId);return;}
 });
}
function openFromCourse(visualId,goToVisuals){
 const entry=VISUAL_CATALOG.find(v=>v.id===visualId);
 if(entry){activeVisualCategory=entry.category;activeVisualLevel=entry.level;activeVisualChapter=entry.chapter;}
 goToVisuals();
 if(entry)openVisual(visualId);
}
return Object.freeze({bind,openFromCourse,renderVisualLibrary,drawVisuals,initManimLibrary,LAB_MATH});
};
