/* Labo visuel chargé à la demande, et bibliothèque d'animations Manim. */
window.MathEvoLabLoader=function(dependencies){
"use strict";
const {$,$$,esc,typeset,typesetPlain}=dependencies;
const VERSION="20261201-p4",FILES=["lab/math.js","lab/plot.js","lab/shell.js","lab/analysis.js","lab/algebra.js"];
let lab=null,loading=null;
const loadScript=src=>new Promise((resolve,reject)=>{
 const script=document.createElement("script");script.src=src+"?v="+VERSION;
 script.onload=resolve;script.onerror=()=>{script.remove();reject(new Error(src));};
 document.head.appendChild(script);
});
function ensure(){
 if(lab)return Promise.resolve(lab);
 if(!loading)loading=(async()=>{
  for(const file of FILES)await loadScript(file);
  lab=window.MathEvoLab.create({host:$("#labRoot"),esc,typeset:typesetPlain});
  window.MathEvoLabInstance=lab;
  return lab;
 })().catch(error=>{
  loading=null;
  const host=$("#labRoot");
  if(host){host.innerHTML='<p class="ad-warning">Le labo n’a pas pu être chargé. Vérifie ta connexion.</p><button type="button" class="btn ghost" id="labRetry">Réessayer</button>';$("#labRetry").onclick=()=>show();}
  throw error;
 });
 return loading;
}
function show(){return ensure().then(instance=>{instance.show();return instance;}).catch(()=>null);}
function openExperience(id,goToVisuals){goToVisuals();return show().then(instance=>{if(instance&&!instance.open(id))instance.catalogue();});}
function pause(){lab?.stopAnimation();$("#labRoot video")?.pause();}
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
return Object.freeze({show,openExperience,pause,initManimLibrary});
};
