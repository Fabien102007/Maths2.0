/* Labo visuel chargé à la demande. Les vidéos Manim sont décrites dans videos.js. */
window.MathEvoLabLoader=function(dependencies){
"use strict";
const {$,$$,esc,typeset,typesetPlain}=dependencies;
const VERSION="20261202-v1",FILES=["lab/math.js","lab/plot.js","lab/shell.js","lab/analysis.js","lab/algebra.js"];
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
return Object.freeze({show,openExperience,pause});
};
