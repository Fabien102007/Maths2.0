(() => {
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const DEMO_TUTOR = new URLSearchParams(window.location.search).get("demoTutor")==="1";
const KEY="maths4_studio_v1";
const ADAPT=window.MathEvoAdapter,ADAPT_UI=window.MathEvoAdaptiveUI,PROOF=window.MathEvoProof;
const blank=()=>({mastered:[],solved:[],attempts:{},reviews:{},cardReviews:{},drafts:{},notes:{},proofReviews:[],proofPriorities:{},activeExam:null,activeColle:null,colleDraft:"",diagnostic:null,examDraft:"",sessions:0,reviewCount:0,lastDay:"",streak:0,colleCursor:0,adaptive:null,assist:{}});
let state=(()=>{try{return {...blank(),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return blank()}})();
let reviewQualityByTopic={};
let activeTopic=null,activeCourseCategory=null,activeCourseLevel=null,activeExercise=null,activeExerciseCategory=null,activeExerciseLevel=null,activeExerciseTrack=null,activeExerciseTopic=null,activeExerciseDifficulty=null,activeExerciseStage="levels",activeVisualCategory=null,activeVisualLevel=null,activeVisualChapter=null,activeVisualId=null,activeMode="tutor",chatHistory=[],chatImage=null,activeTutorContext=null,reviewQueue=[],reviewIndex=0,reviewFlipped=false,activeReviewCategory=null,activeReviewLevel=null,activeReviewMode=null,pendingExamCopyImage=null;
let progressSyncTimer=null;
const save=()=>{state.updatedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(state));}catch(error){console.warn("Sauvegarde locale impossible",error);toast("Stockage local saturé : exporte une sauvegarde et libère de l’espace.");}renderDashboard();if(window.Maths2Account?.sync){clearTimeout(progressSyncTimer);progressSyncTimer=setTimeout(()=>window.Maths2Account.sync(),1200);}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const mathMap={"ℝ":"\\mathbb{R}","ℕ":"\\mathbb{N}","ℤ":"\\mathbb{Z}","ℚ":"\\mathbb{Q}","ℂ":"\\mathbb{C}","∈":"\\in ","∉":"\\notin ","∋":"\\ni ","∀":"\\forall ","∃":"\\exists ","⇒":"\\Rightarrow ","⇔":"\\Leftrightarrow ","⇐":"\\Leftarrow ","→":"\\to ","←":"\\leftarrow ","↔":"\\leftrightarrow ","↦":"\\mapsto ","≤":"\\leq ","≥":"\\geq ","≠":"\\neq ","≈":"\\approx ","≡":"\\equiv ","≅":"\\cong ","≪":"\\ll ","≫":"\\gg ","∞":"\\infty ","∑":"\\sum ","∏":"\\prod ","∫":"\\int ","∮":"\\oint ","∬":"\\iint ","∭":"\\iiint ","√":"\\sqrt{}","∛":"\\sqrt[3]{}","∜":"\\sqrt[4]{}","∂":"\\partial ","∇":"\\nabla ","λ":"\\lambda ","μ":"\\mu ","ε":"\\varepsilon ","π":"\\pi ","θ":"\\theta ","α":"\\alpha ","β":"\\beta ","γ":"\\gamma ","δ":"\\delta ","ρ":"\\rho ","σ":"\\sigma ","τ":"\\tau ","φ":"\\varphi ","ω":"\\omega ","Ω":"\\Omega ","Γ":"\\Gamma ","Π":"\\Pi ","Σ":"\\Sigma ","Φ":"\\Phi ","Ψ":"\\Psi ","Δ":"\\Delta ","ℓ":"\\ell ","×":"\\times ","·":"\\cdot ","÷":"\\div ","±":"\\pm ","−":"-","∝":"\\propto ","∼":"\\sim ","⊥":"\\perp ","∧":"\\land ","∨":"\\lor ","¬":"\\neg ","⊗":"\\otimes ","⊕":"\\oplus ","‖":"\\Vert ","∥":"\\parallel ","∩":"\\cap ","∪":"\\cup ","∖":"\\setminus ","⊂":"\\subset ","⊆":"\\subseteq ","⊃":"\\supset ","⊇":"\\supseteq ","∅":"\\varnothing ","∴":"\\therefore ","∵":"\\because ","∠":"\\angle ","°":"^{\\circ}","′":"^{\\prime}","″":"^{\\prime\\prime}","∣":"\\mid ","∤":"\\nmid ","⊤":"\\top ","⊢":"\\vdash ","⊨":"\\models ","↪":"\\hookrightarrow ","⟼":"\\longmapsto ","⟨":"\\langle ","⟩":"\\rangle "};
const subMap={"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9","ₐ":"a","ₑ":"e","ₕ":"h","ᵢ":"i","ⱼ":"j","ₖ":"k","ₗ":"l","ₘ":"m","ₙ":"n","ₒ":"o","ₚ":"p","ᵣ":"r","ₛ":"s","ₜ":"t"};
const supMap={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁺":"+","⁻":"-","⁼":"=","ⁱ":"i","ⁿ":"n","ᵃ":"a","ᵇ":"b","ᶜ":"c","ᵈ":"d","ᵉ":"e","ᶠ":"f","ᵍ":"g","ʰ":"h","ʲ":"j","ᵏ":"k","ˡ":"l","ᵐ":"m","ᵒ":"o","ᵖ":"p","ʳ":"r","ˢ":"s","ᵗ":"t","ᵘ":"u","ᵛ":"v","ʷ":"w","ˣ":"x","ʸ":"y","ᶻ":"z"};
const mathSpecial=/[=^₀-₉ₐ-ₜ⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼ⁱⁿᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻℝℕℤℚℂ∈∉∋∀∃⇒⇔⇐→←↔↦≤≥≠≈≡≅≪≫∞∑∏∫∮∬∭√∛∜∂∇λμεπθαβγδρστφωΩΓΠΣΦΨΔℓ×·÷±−∝∼⊥∧∨¬⊗⊕‖∥∩∪∖⊂⊆⊃⊇∅∴∵∠°′″∣∤⊤⊢⊨↪⟼⟨⟩]/u;
function mathifySegment(value){
 const token=/[A-Za-z0-9₀-₉ₐ-ₜ⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼ⁱⁿᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻℝℕℤℚℂ∈∉∋∀∃⇒⇔⇐→←↔↦≤≥≠≈≡≅≪≫∞∑∏∫∮∬∭√∛∜∂∇λμεπθαβγδρστφωΩΓΠΣΦΨΔℓ×·÷±−∝∼⊥∧∨¬⊗⊕‖∥∩∪∖⊂⊆⊃⊇∅∴∵∠°′″∣∤⊤⊢⊨↪⟼⟨⟩=+*\\/^_.,:<>|(){}-]+/gu;
 return value.replace(token,part=>{
  mathSpecial.lastIndex=0;
  if(!mathSpecial.test(part))return part;
  let t=part.replace(/([A-Za-z])([₀-₉ₐ-ₜ]+)/gu,(_,v,sub)=>v+"_{"+[...sub].map(c=>subMap[c]||c).join("")+"}");
  t=t.replace(/([A-Za-z0-9}])([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼ⁱⁿᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻ]+)/gu,(_,v,sup)=>v+"^{"+[...sup].map(c=>supMap[c]||c).join("")+"}");
  t=t.replace(/([ℝℕℤℚℂ])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gu,(_,v,sup)=>(mathMap[v]||v)+"^{"+[...sup].map(c=>supMap[c]||c).join("")+"}");
  t=[...t].map(c=>mathMap[c]||c).join("");
  return "\\("+t+"\\)";
 });
}
function mathifyTextNodes(root){
 if(!root||!document.createTreeWalker)return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walker.nextNode()){
  const n=walker.currentNode,p=n.parentElement;
  if(!p||p.closest("mjx-container,script,style,textarea,pre,code,input,option"))continue;
  nodes.push(n);
 }
 const delimiters=/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g;
 const looksLikeProse=value=>/[A-Za-zÀ-ÿ]{3,}\s+[A-Za-zÀ-ÿ]{3,}/u.test(value);
 for(const n of nodes){
  // Normalise les délimiteurs LaTeX doublés sans modifier les \\ de mise en page.
  let raw=(n.nodeValue||"").replace(/(?:\\){2,}(?=[()]|\[|\])/g,"\\");
  // Répare les commandes LaTeX collées à leur variable (ex. \\nablaf, \\omegat).
  raw=raw.replace(/\\(exists|omega|nabla)(?=[A-Za-z])/g,"\\$1 ");
  // Les fragments courts non délimités contenant ces commandes sont mathématiques.
  if(!/(?:\$\$|\$[^$\n]+\$|\\\(|\\\[)/.test(raw)){
   raw=raw.replace(/\\(exists|omega|nabla)\s+([A-Za-z])\b/g,(_,cmd,v)=>"\\("+"\\"+cmd+" "+v+"\\)");
  }
  mathSpecial.lastIndex=0;
  const hasMathSymbol=mathSpecial.test(raw);
  if(!hasMathSymbol&&!/(?:\$\$|\$[^$\n]+\$|\\\(|\\\[)/.test(raw))continue;
  const parts=raw.split(delimiters);
  n.nodeValue=parts.map((part,i)=>{
   if(i%2===0)return mathifySegment(part);
   let formula=part;
   let display=false;
   if(formula.startsWith("$$")&&formula.endsWith("$$")){display=true;formula=formula.slice(2,-2);}
   else if(formula.startsWith("$")&&formula.endsWith("$"))formula=formula.slice(1,-1);
   else if(formula.startsWith("\\[")&&formula.endsWith("\\]")){display=true;formula=formula.slice(2,-2);}
   else if(formula.startsWith("\\(")&&formula.endsWith("\\)"))formula=formula.slice(2,-2);
   // Un énoncé entier reste du texte ; seuls les fragments mathématiques sont convertis.
   // Une formule LaTeX contenant des commandes ne doit jamais être reclassée en prose.
   if(looksLikeProse(formula)&&!/\\[A-Za-z]+/.test(formula))return mathifySegment(formula);
   formula=formula.replace(/\\(exists|omega|nabla)(?=[A-Za-z])/g,"\\$1 ");
   // Les vecteurs identifiés par leur notation sont affichés en colonnes plutôt qu'en tuples horizontaux.
   formula=formula.replace(/((?:\\(?:vec|overrightarrow)\{[^}]+\}|\\operatorname\{proj\}_{[^}]+}\([^)]*\)|(?:u|v|w|e|q)(?:_?\{?[0-9]+\}?|[₀-₉])?))\s*=\s*\(([^(),]+),\s*([^(),]+)(?:,\s*([^(),]+))?\)/g,(_,v,a,b,c)=>v+"=\\begin{pmatrix}"+a.trim()+"\\\\"+b.trim()+(c?"\\\\"+c.trim():"")+"\\end{pmatrix}");
   return display?"\\["+formula+"\\]":"\\("+formula+"\\)";
  }).join("");
 }
}
const typeset=el=>{
 if(!el)return Promise.resolve();
 const ready=window.__mathJaxReady||Promise.resolve(window.MathJax||null);
 return ready.then(mj=>{
  if(el.isConnected===false)return;
  mathifyTextNodes(el);
  if(!mj?.typesetPromise){console.error("MathJax n'est pas disponible : les formules ne peuvent pas être rendues.");return;}
  try{mj.typesetClear?.([el]);}catch(e){}
  return mj.typesetPromise([el]);
 }).catch(error=>console.error("Erreur de rendu LaTeX :",error));
};
const typesetExercise=el=>{
 if(!el)return Promise.resolve();
 const ready=window.__mathJaxReady||Promise.resolve(window.MathJax||null);
 return ready.then(mj=>{
  if(el.isConnected===false)return;
  if(!mj?.typesetPromise){console.error("MathJax indisponible : rendu des exercices impossible.");return;}
  try{mj.typesetClear?.([el]);}catch(e){}
  return mj.typesetPromise([el]);
 }).catch(error=>console.error("Erreur MathJax dans un exercice :",error));
};
const richText=value=>esc(value).replace(/^#{1,6}[ \t]+(.+)$/gm,'<h3 class="chat-response-heading">$1</h3>').replace(/\*\*(.+?)\*\*/gs,"<strong>$1</strong>").replace(/\n{2,}/g,"</p><p>").replace(/\n/g,"<br>");
const lessonText=value=>{
 const inline=part=>esc(part).replace(/\*\*(.+?)\*\*/gs,"<strong>$1</strong>").replace(/\n/g,"<br>");
 const blocks=String(value??"").trim().split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
 return blocks.map(block=>{
  const heading=block.match(/^#{1,4}\s+(.+)$/);
  if(heading)return '<h4 class="lesson-inline-heading">'+inline(heading[1])+'</h4>';
  const lines=block.split("\n");
  if(lines.every(line=>/^\s*[-•]\s+/.test(line)))return '<ul>'+lines.map(line=>'<li>'+inline(line.replace(/^\s*[-•]\s+/,""))+'</li>').join("")+'</ul>';
  return '<p>'+inline(block)+'</p>';
 }).join("");
};
// Les formules brutes sont converties après insertion dans le DOM par mathifyTextNodes.
const proofMarkup=value=>{
 const source=String(value??"").trim();
 const paragraphs=source.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean);
 const steps=paragraphs.flatMap(paragraph=>{
  const sentences=paragraph.split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/u).map(s=>s.trim()).filter(Boolean);
  const grouped=[];
  for(let i=0;i<sentences.length;i+=3)grouped.push(sentences.slice(i,i+3).join(" "));
  return grouped;
 });
 if(!steps.length)return richText(source);
 return '<div class="proof-steps">'+steps.map((step,i)=>'<div class="proof-step"><span class="proof-step-index">'+String(i+1).padStart(2,"0")+'</span><div class="proof-step-content">'+richText(step)+'</div></div>').join("")+'</div>';
};

const exerciseRichText=value=>{
 const raw=String(value??"").replace(/(?:\\){2,}(?=[()[\]])/g,"\\");
 const delimiters=/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g;
 const parts=raw.split(delimiters);
 const html=parts.map((part,i)=>{
  if(i%2===1){
   let formula=part,display=false;
   if(formula.startsWith("$$")&&formula.endsWith("$$")){display=true;formula=formula.slice(2,-2);}
   else if(formula.startsWith("$")&&formula.endsWith("$"))formula=formula.slice(1,-1);
   else if(formula.startsWith("\\[")&&formula.endsWith("\\]")){display=true;formula=formula.slice(2,-2);}
   else if(formula.startsWith("\\(")&&formula.endsWith("\\)"))formula=formula.slice(2,-2);
   formula=formula.replace(/\\(exists|omega|nabla)(?=[A-Za-z])/g,"\\$1 ");
   formula=formula.replace(/((?:\\(?:vec|overrightarrow)\{[^}]+\}|\\operatorname\{proj\}_{[^}]+}\([^)]*\)|(?:u|v|w|e|q)(?:_?\{?[0-9]+\}?|[₀-₉])?))\s*=\s*\(([^(),]+),\s*([^(),]+)(?:,\s*([^(),]+))?\)/g,(_,v,a,b,c)=>v+"=\\begin{pmatrix}"+a.trim()+"\\\\"+b.trim()+(c?"\\\\"+c.trim():"")+"\\end{pmatrix}");
   return display?"\\["+formula+"\\]":"\\("+formula+"\\)";
  }
  return mathifySegment(esc(part));
 }).join("").replace(/\*\*(.+?)\*\*/gs,"<strong>$1</strong>");
 return html.trim()?"<p>"+html.replace(/\n{2,}/g,"</p><p>").replace(/\n/g," ")+"</p>":"";
};

const topic=id=>TOPICS.find(t=>t.id===id);
const dueTopics=()=>TOPICS.filter(t=>state.reviews[t.id]&&state.reviews[t.id].due<=Date.now());
const adaptiveOn=()=>!!state.adaptive&&state.adaptive.enabled!==false;
const mastered=id=>adaptiveOn()?["proficient","secure"].includes(ADAPT.estimate(state.adaptive,id).level):state.attempts[id]?.independent>=2&&state.attempts[id]?.lastScore>=0.8;
const premiumNow=()=>window.Maths2Account?.isPremium===true;
function ensureAdaptive(){
 const moved=ADAPT.relabel(ADAPT.migrate(state,TOPICS,EXERCISES,diagnosticExercises(),Date.now()),EXERCISES);
 state.adaptive=moved.adaptive;
 // Les échéances des notions concernées sont recalculées à partir des tentatives déplacées.
 moved.affected.forEach(id=>{const review=ADAPT.reviewFor(state.adaptive,id);if(review)state.reviews[id]=review;else delete state.reviews[id];});
 const topicOfExercise=id=>EXERCISES.find(e=>e.id===id)?.topic;
 (state.proofReviews||[]).forEach(r=>{r.topic=topicOfExercise(r.exerciseId)||r.topic;});
 Object.entries(state.proofPriorities||{}).forEach(([key,p])=>{const target=topicOfExercise(p?.exerciseId);if(target&&target!==key){state.proofPriorities[target]=p;delete state.proofPriorities[key];}});
 state.assist=state.assist&&typeof state.assist==="object"?state.assist:{};
}
// Une sauvegarde importée est une donnée non fiable : les champs injectés dans le HTML sont contrôlés.
function sanitizeImportedState(){
 const image=state.activeExam?.subjectImage;
 if(image&&!/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+\/=]+$/.test(image))delete state.activeExam.subjectImage;
 Object.values(state.attempts||{}).forEach(a=>{if(a){a.total=Number(a.total)||0;a.independent=Number(a.independent)||0;a.lastScore=Number(a.lastScore)||0;}});
 ["sessions","reviewCount","streak"].forEach(k=>{state[k]=Number(state[k])||0;});
}
// Planification utilisée quand le profil adaptatif est désactivé, ou pour un ajout manuel.
function recordEvidence(input,options){
 if(!adaptiveOn()){
  const quality=input.score===0?1:input.score===1?3:2,previous=state.reviews[input.topic];
  if(quality===1||previous?.reviewedOn!==new Date().toDateString())scheduleReview(input.topic,quality,false,false);
  return false;
 }
 state.adaptive=ADAPT.addEvent(state.adaptive,input,TOPICS,options);
 const review=ADAPT.reviewFor(state.adaptive,input.topic);
 if(review)state.reviews[input.topic]=review;
 return true;
}
const assistFor=id=>{state.assist=state.assist||{};return state.assist[id]||{hints:0,solution:false,finishedFirst:false};};
function markAssisted(id,kind){
 if(!id)return;
 const a={...assistFor(id)};
 if(kind==="hint")a.hints++;else a.solution=true;
 state.assist[id]=a;persistStudyState();
}
const adaptiveContext=()=>({
 topics:TOPICS,esc,richText,typeset,toast,go,
 getAdaptive:()=>state.adaptive,
 dueCount:()=>dueTopics().length,
 openExercise:id=>{go("exercises");openExercise(id);},
 openCourse:id=>{const t=topic(id);if(!t)return;activeCourseCategory=t.category;activeCourseLevel=null;go("courses");openTopic(id);},
 updateAdaptive:patch=>{state.adaptive={...state.adaptive,...patch};ensureAdaptive();save();},
 eraseAdaptive:()=>{state.adaptive={...ADAPT.emptyAdaptive(),level:state.adaptive.level,enabled:state.adaptive.enabled,migratedAt:Date.now()};state.assist={};save();toast("Profil adaptatif effacé.");},
 record:recordEvidence,
 persist:()=>save(),
 markAssisted,
 confirmProof:(review,score,errorTags)=>{
  recordEvidence({topic:review.topic,itemId:review.exerciseId,score,errorTags,source:"proof",assisted:review.assisted===true,difficulty:EXERCISES.find(e=>e.id===review.exerciseId)?.difficulty,verifiedBy:"ai-confirmed"},{replace:true});
  review.status="recorded";
  state.proofPriorities=state.proofPriorities||{};
  if(score<1)state.proofPriorities[review.topic]={active:true,createdAt:Date.now(),exerciseId:review.exerciseId,summary:String(PROOF.parseReport(review.reply).sections.PREMIERE_ERREUR||"").slice(0,260)};
  else if(state.proofPriorities[review.topic])state.proofPriorities[review.topic].active=false;
  save();
 }
});
const currentRecommendation=()=>adaptiveOn()?ADAPT.recommend(state.adaptive,state.reviews,TOPICS,EXERCISES,{premium:premiumNow()}):null;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
// Réutilise une transition courte pour chaque changement de niveau ou de contenu.
function animateContent(el){
 if(!el)return;
 el.classList.remove("content-enter");
 void el.offsetWidth;
 el.classList.add("content-enter");
}
function closeMobileSidebar(){const sidebar=$("#sidebar"),backdrop=$("#sidebarBackdrop");sidebar?.classList.remove("open");backdrop?.classList.remove("visible");document.body.classList.remove("sidebar-open");}
function go(view){
 const studySubview=["exams","colles"].includes(view);
 $$(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+view));
 $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===view||(studySubview&&b.dataset.view==="exercises")));
 $("#crumb").textContent=({home:"Vue d'ensemble",courses:"Cours",exercises:"Exercices",exams:"Exercices · Examens",colles:"Exercices · Colles",tutor:"Tuteur IA",visuals:"Laboratoire visuel",animations:"Animations Manim",presentation:"Découvrir MathEvo",review:"Révisions",progress:"Progression"})[view]||view;
 closeMobileSidebar();
 if(view==="courses")renderCourses();
 if(view==="exercises")renderExercises();
 if(view==="exams")renderExamView();
 if(view==="colles")renderColleView();
 if(view==="progress")renderProgress();
 if(view==="visuals"){renderVisualLibrary();drawVisuals();}
 if(view==="animations")initManimLibrary();
 if(view!=="animations"){const video=$("#manimVideo");if(video)video.pause()}
 if(view==="review"){activeReviewCategory=null;activeReviewLevel=null;renderReviewStart();}
 window.scrollTo({top:0,behavior:"smooth"})
}
function renderDashboard(){
 const profile=(()=>{try{return JSON.parse(localStorage.getItem('maths2_profile_v1')||'{}')}catch{return {}}})();
 const firstName=profile.guest===true?'':String(profile.firstName||'').trim();
 const greeting=$('#homeGreeting');
 if(greeting)greeting.innerHTML=firstName?'Bonjour '+esc(firstName)+' !<br><em>Prêt(e) à progresser ?</em>':'Bonjour !<br><em>Prêt(e) à progresser ?</em>';
 const count=TOPICS.filter(t=>mastered(t.id)).length,solved=state.solved.length,due=dueTopics().length,pct=Math.round(100*count/TOPICS.length);
 $("#statMastered").textContent=count+"/"+TOPICS.length;$("#masteryRate").textContent=pct+" %";$("#statSolved").textContent=solved;$("#statDue").textContent=due;$("#statSessions").textContent=state.sessions;$("#streak").textContent=state.streak;
 $("#todayLabel").textContent=new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long"}).format(new Date());
 const next=chooseNextTopic();$("#dailyTitle").textContent=next?"Travailler : "+next.title:"Entretenir tes acquis";$("#dailyDescription").textContent=next?next.summary:"Toutes les notions ont été travaillées. Profite de cette séance pour consolider les notions déjà vues.";$("#bigProgress").textContent=pct+"%";$("#bigProgressBar").style.width=pct+"%";renderProofPriorities();
 if(adaptiveOn()){ADAPT_UI.renderDaily(adaptiveContext(),currentRecommendation());}
 else{const why=$("#dailyWhy"),meta=$("#dailyMeta"),start=$("#dailyStart");if(why)why.innerHTML="";if(meta)meta.innerHTML="";if(start){start.textContent="Commencer les exercices →";start.onclick=()=>go("exercises");}}
 ADAPT_UI.renderCockpit(adaptiveContext());
}
function chooseNextTopic(){
 const due=dueTopics().sort((a,b)=>(state.reviews[a.id]?.due||0)-(state.reviews[b.id]?.due||0))[0];
 if(due)return due;
 const proofPriority=Object.entries(state.proofPriorities||{}).filter(([,p])=>p&&p.active!==false).sort((a,b)=>(b[1].createdAt||0)-(a[1].createdAt||0)).map(([id])=>topic(id)).find(Boolean);
 if(proofPriority)return proofPriority;
 const remaining=TOPICS.filter(t=>!mastered(t.id));
 if(!remaining.length)return TOPICS[0];
 const priority=t=>{
  let score=0;
  const a=state.attempts[t.id];
  if(a)score+=(a.lastScore??0)*3-Math.log1p(a.total||0);
  const prerequisites=t.prerequisites||[];
  score+=prerequisites.filter(p=>!mastered(p)).length*2;
  return score;
 };
 return remaining.sort((a,b)=>priority(a)-priority(b))[0];
}
function courseLevelOf(t){return t.level==="Lycée"||t.level==="Terminale"?"Terminale":t.level==="Prépa"?"Sup":t.level||"Autre";}
function courseTrackMatches(t,level){if(level==="Sup")return t.level==="L1"||t.level==="Prépa";if(level==="Spé")return t.level==="L2"||t.level==="Prépa";return courseLevelOf(t)===level;}
function renderCourses(){
 const q=$("#courseSearch").value.trim().toLowerCase();
 const themes=$("#courseThemes"),topicsView=$("#courseTopicsView"),listHost=$("#courseList"),detail=$("#courseDetail"),back=$("#courseBackThemes");
 const showTopics=!!activeCourseCategory||!!q||!!activeTopic;
 themes.hidden=showTopics;topicsView.hidden=!showTopics;
 listHost.hidden=!!activeTopic;
 topicsView.classList.toggle("course-detail-open",!!activeTopic);
 topicsView.classList.toggle("course-level-selecting",!!activeCourseCategory&&!q&&!activeCourseLevel&&!activeTopic);
 if(!showTopics){activeTopic=null;detail.hidden=true;return;}
 if(activeCourseCategory&&!q&&!activeCourseLevel&&!activeTopic){
  back.textContent="← Analyse et Algèbre";
  listHost.innerHTML='<div class="course-level-intro"><b>Choisis ton niveau d\'études</b><span>'+esc(activeCourseCategory)+'</span></div>'+[
   {name:"Terminale",desc:"Lycée · Spécialité mathématiques",icon:"🎓"},
   {name:"L1",desc:"Université · Première année de licence",icon:"∑"},
   {name:"L2",desc:"Université · Deuxième année de licence",icon:"∂"},
   {name:"Prépa",desc:"Classes préparatoires · Sup puis Spé",icon:"↗"}
  ].filter(level=>level.name==="Prépa"||TOPICS.some(t=>t.category===activeCourseCategory&&courseLevelOf(t)===level.name)).map(level=>{
   const count=level.name==="Prépa"?TOPICS.filter(t=>t.category===activeCourseCategory&&(t.level==="L1"||t.level==="L2"||t.level==="Prépa")).length:TOPICS.filter(t=>t.category===activeCourseCategory&&courseLevelOf(t)===level.name).length;
   return `<button type="button" class="course-theme-card course-level-card" data-course-level="${level.name}"><span class="course-theme-symbol">${level.icon}</span><span><b>${level.name}</b><small>${level.desc}</small></span><i>${count?count+" notions":"Contenu à venir"} →</i></button>`;
  }).join("");
  detail.hidden=true;detail.innerHTML="";
  $$("[data-course-level]").forEach(b=>b.onclick=()=>{activeCourseLevel=b.dataset.courseLevel;activeTopic=null;renderCourses();animateContent(listHost)});
  return;
 }
 if(activeCourseLevel==="Prépa"&&!q&&!activeTopic){
  back.textContent="← Choisir un niveau";
  listHost.innerHTML='<div class="course-level-intro"><b>Choisis ton année de prépa</b><span>Programme progressif</span></div>'+[{name:"Sup",desc:"Socle L1 renforcé et premiers approfondissements",icon:"Ⅰ"},{name:"Spé",desc:"Approfondissement du programme et méthodes de concours",icon:"Ⅱ"}].map(year=>'<button type="button" class="course-theme-card course-level-card" data-course-level="'+year.name+'"><span class="course-theme-symbol">'+year.icon+'</span><span><b>'+year.name+'</b><small>'+year.desc+'</small></span><i>Explorer →</i></button>').join("");
  $$("[data-course-level]").forEach(b=>b.onclick=()=>{activeCourseLevel=b.dataset.courseLevel;activeTopic=null;renderCourses();animateContent(listHost)});
  detail.hidden=true;detail.innerHTML="";return;
 }
 back.textContent=activeCourseLevel&&!q?"← Choisir un niveau":"← Analyse et Algèbre";
 const filtered=TOPICS.filter(t=>(!q||(t.title+" "+t.summary+" "+(t.chapter||"")).toLowerCase().includes(q))&&(!activeCourseCategory||t.category===activeCourseCategory)&&(!activeCourseLevel||q||courseTrackMatches(t,activeCourseLevel)));
 listHost.innerHTML=filtered.map(t=>`<button class="course-item ${activeTopic===t.id?"selected":""}" data-topic="${t.id}"><span class="course-symbol">${t.category==="Analyse"?"∫":"∑"}</span><span><b>${esc(t.title)}</b><small>${esc(t.category)} · ${esc(["Sup","Spé"].includes(activeCourseLevel)?activeCourseLevel:courseLevelOf(t))}</small></span><i>${mastered(t.id)?"✓":"→"}</i></button>`).join("")||'<p class="subtle">Aucune notion disponible à ce niveau pour le moment.</p>';
 $$("#courseList [data-topic]").forEach(b=>b.onclick=()=>openTopic(b.dataset.topic));
 if(activeTopic&&filtered.some(t=>t.id===activeTopic)){detail.hidden=false;renderTopic(activeTopic);}else{activeTopic=null;detail.hidden=true;detail.innerHTML="";}
}
function openTopic(id){activeTopic=id;renderCourses();animateContent($("#courseDetail"))}
function renderTopic(id){
 const t=topic(id);if(!t)return;
 const adaptiveStatus=adaptiveOn()?ADAPT.estimate(state.adaptive,id):null;
 const picked=adaptiveOn()?ADAPT.selectExercise(id,adaptiveStatus.level,state.adaptive,EXERCISES,{premium:premiumNow()}):null;
 const linkedExercise=picked?.exercise||EXERCISES.find(e=>e.topic===id&&(premiumNow()||e.difficulty!=="Avancé"))||EXERCISES.find(e=>e.topic===id);
 const level=["Sup","Spé"].includes(activeCourseLevel)?activeCourseLevel:courseLevelOf(t);
 const visualByTopic={limits:"limit",continuity:"continuity",derivative:"derivative",integrals:"integral",basis:"schmidt",matrices:"determinant",eigenvalues:"eigen","term-sequences":"sequence","term-functions":"derivative","term-complex":"complex3d"};
 const visual=visualByTopic[id]||null;
 const prerequisites=(t.prerequisites||[]).map(topic).filter(Boolean);
 const theorems=(t.theorems||[]).map((th,i)=>`<div class="theorem-card"><b>Théorème ${i+1} — ${esc(th.title)}</b><div class="theorem-statement">${richText(th.statement)}</div><details><summary>Voir la démonstration</summary><div class="theorem-proof">${proofMarkup(th.proof)}</div></details></div>`).join("");
 const methods=(t.methods||[]).map(x=>`<li>${richText(x)}</li>`).join("");
 const errors=(t.commonErrors||[]).map(x=>`<li>${richText(x)}</li>`).join("");
 const outline=[["course-definitions","Définitions"],["course-properties","Propriétés"],...(theorems?[["course-theorems","Démonstrations"]]:[]),["course-example","Exemple"],...(methods?[["course-methods","Méthodes"]]:[])];
 const outlineMarkup=outline.map(([target,label],i)=>`<button type="button" class="course-outline-link" data-course-anchor="${target}"><span>${String(i+1).padStart(2,"0")}</span>${label}</button>`).join("");
 const lessonMarkup=Array.isArray(t.lessonSections)?t.lessonSections.map((section,i)=>{
  const definitions=(section.definitions||[]).map(index=>{const d=t.definitions[index];return d?'<div class="lesson-definition"><span>Définition</span><b>'+esc(d[0])+'</b><div>'+lessonText(d[1])+'</div></div>':"";}).join("");
  const properties=(section.properties||[]).map(index=>{const p=t.properties[index];return p?'<div class="lesson-rule"><span>À retenir</span><div>'+lessonText(p)+'</div></div>':"";}).join("");
  const theorem=(t.theorems||[])[section.theorem];
  const theoremMarkup=theorem?'<div class="theorem-card"><b>'+esc(theorem.title)+'</b><div class="theorem-statement">'+lessonText(theorem.statement)+'</div><details><summary>Comprendre la démonstration</summary><div class="theorem-proof">'+proofMarkup(theorem.proof)+'</div></details></div>':"";
  return '<section class="lesson-section"><div class="lesson-section-content"><h3>'+esc(section.title)+'</h3><div class="lesson-prose">'+lessonText(section.body)+'</div>'+definitions+properties+theoremMarkup+'</div></section>';
 }).join(""):"";
 const lessonMethods=methods?'<aside class="lesson-summary"><h3>Une méthode à retenir</h3>'+(t.methods||[]).map((x,i)=>'<div class="lesson-method"><div>'+lessonText(x)+'</div></div>').join("")+'</aside>':"";
 const lessonErrors=errors?'<aside class="lesson-warning"><b>Points de vigilance</b>'+(t.commonErrors||[]).map(x=>'<div>'+lessonText(x)+'</div>').join("")+'</aside>':"";
 const prepaRigorNote=["Sup","Spé"].includes(activeCourseLevel)?'<aside class="prepa-rigor-note"><b>Exigence de prépa · '+esc(activeCourseLevel)+'</b><p>Chaque démonstration doit annoncer ses hypothèses, préciser les ensembles et les quantificateurs, citer le résultat utilisé en vérifiant toutes ses conditions, puis justifier chaque implication. Une conclusion seule ne suffit pas.</p></aside>':"";
 const prerequisiteMarkup=prerequisites.length?`<div class="course-prerequisites"><b>À connaître avant ce chapitre</b><div>${prerequisites.map(p=>`<button type="button" data-prerequisite="${p.id}">${esc(p.title)} <span>↗</span></button>`).join("")}</div></div>`:"";
 $("#courseDetail").innerHTML = '<button type="button" class="course-back course-back-list" id="courseBackList">← Retour à la liste des cours</button><div class="detail-top"><span class="tag">'+esc(t.category)+' · '+esc(level)+'</span>'+(adaptiveStatus&&adaptiveStatus.level!=="unassessed"?'<span class="ad-chip ad-'+adaptiveStatus.level+'">'+esc(ADAPT.MASTERY_LABELS[adaptiveStatus.level])+'</span>':'')+'</div><h2>'+esc(t.title)+'</h2><p class="lead">'+esc(t.summary)+'</p><p class="course-meta">'+esc(t.chapter||t.category)+' · '+esc(level)+' · '+EXERCISES.filter(e=>e.topic===id).length+' exercice(s)</p>'+prepaRigorNote+
 (Array.isArray(t.lessonSections)?prerequisiteMarkup+'<div class="lesson-reading-note">Cours structuré · Suis les idées dans l’ordre</div>'+lessonMarkup+lessonMethods+lessonErrors:
 '<div class="course-roadmap"><div class="course-roadmap-head"><span>PARCOURS DU CHAPITRE</span><small>'+outline.length+' étapes</small></div><div class="course-outline">'+outlineMarkup+'</div></div>'+prerequisiteMarkup+'<h3 id="course-definitions">01 · Définitions essentielles</h3>'+(t.definitions||[]).map(d=>'<div class="definition"><b>'+esc(d[0])+'</b><div class="definition-content">'+richText(d[1])+'</div></div>').join("")+'<h3 id="course-properties">02 · Propriétés à connaître</h3><ul class="property-list">'+(t.properties||[]).map(p=>'<li>'+richText(p)+'</li>').join("")+'</ul>'+(theorems?'<h3 id="course-theorems">03 · Théorèmes et démonstrations</h3>'+theorems:'')+'<h3 id="course-example">'+(theorems?"04":"03")+' · Exemple détaillé</h3><div class="example-box">'+richText(t.example||"Exemple à compléter.")+'</div>'+(methods?'<h3 id="course-methods">Méthodes à maîtriser</h3><ul class="property-list">'+methods+'</ul>':'')+(errors?'<h3>Erreurs classiques à éviter</h3><ul class="common-errors">'+errors+'</ul>':''))+'</div><div class="detail-actions"><button class="btn primary" id="topicExercise">S’entraîner sur cette notion →</button><button class="btn ghost" id="topicTutor">Demander un indice au tuteur IA</button><button class="btn ghost" id="topicReview">Ajouter aux révisions</button>'+(visual?'<button class="btn ghost" id="topicVisual">Explorer visuellement →</button>':'')+'</div>';
 $("#courseBackList").onclick=()=>{activeTopic=null;renderCourses();animateContent($("#courseList"));window.scrollTo({top:0,behavior:"smooth"})};
 $$("#courseDetail [data-course-anchor]").forEach(b=>b.onclick=()=>$("#"+b.dataset.courseAnchor)?.scrollIntoView({behavior:"smooth",block:"start"}));
 $$("#courseDetail [data-prerequisite]").forEach(b=>b.onclick=()=>openTopic(b.dataset.prerequisite));
 $("#topicExercise").onclick=()=>{if(linkedExercise){go("exercises");openExercise(linkedExercise.id)}else toast("Aucun exercice n’est encore associé à cette notion.")};
 $("#topicTutor").onclick=()=>openTutorWithContext("Je travaille la notion « "+t.title+" ».\n\n"+t.summary+"\n\nAide-moi à comprendre la méthode avec un indice progressif, sans donner directement la solution.",{type:"course",topic:t.title,level,summary:t.summary});
 $("#topicReview").onclick=()=>scheduleReview(id,1);
 if(visual)$("#topicVisual").onclick=()=>{const entry=VISUAL_CATALOG.find(v=>v.id===visual);if(entry){activeVisualCategory=entry.category;activeVisualLevel=entry.level;activeVisualChapter=entry.chapter;go("visuals");openVisual(visual)}else{go("visuals")}};
 typeset($("#courseDetail"));
}
function exerciseLevelOf(e){const t=topic(e.topic);const raw=t?.level==="Prépa"?"Prépa":(e.level||courseLevelOf(t||{}));return raw==="Lycée"?"Terminale":raw;}
function exerciseTrackMatches(e,track){const level=topic(e.topic)?.level||e.level;if(track==="Sup")return level==="L1"||level==="Prépa";if(track==="Spé")return level==="L2"||level==="Prépa";return exerciseLevelOf(e)===track;}
function renderExercises(){
 const levelPicker=$("#exerciseLevelPicker"),trackPicker=$("#exerciseTrackPicker"),themes=$("#exerciseThemes"),actions=$("#exerciseStudyActions"),topicsView=$("#exerciseTopicsView");
 [levelPicker,trackPicker,themes,actions,topicsView].forEach(el=>{if(el)el.hidden=true;});
 const topicList=$("#exerciseTopicList"),workspace=$("#exerciseWorkspace");
 if(activeExerciseStage==="levels"){
  levelPicker.hidden=false;
  const levels=[
   {name:"Terminale",desc:"Spécialité mathématiques · Lycée",icon:"🎓"},
   {name:"L1",desc:"Université · Première année de licence",icon:"∑"},
   {name:"Prépa",desc:"Classes préparatoires · Sup puis Spé",icon:"🎯"}
  ];
  levelPicker.innerHTML='<div class="exercise-level-intro"><b>Choisis ton niveau d’études</b><span>TON PARCOURS</span></div>'+levels.map(l=>'<button type="button" class="course-theme-card exercise-level-card" data-ex-level="'+l.name+'"><span class="course-theme-symbol">'+l.icon+'</span><span><b>'+l.name+'</b><small>'+l.desc+'</small></span><i>Continuer →</i></button>').join("");
  return;
 }
 if(activeExerciseStage==="track"){
  trackPicker.hidden=false;
  const years=[
   {name:"Sup",desc:"Première année de classe préparatoire",icon:"Ⅰ"},
   {name:"Spé",desc:"Deuxième année · Préparation aux concours",icon:"Ⅱ"}
  ];
  trackPicker.innerHTML='<button type="button" class="course-back" data-ex-back-levels>← Retour aux niveaux</button><div class="exercise-level-intro"><b>Choisis ton année de prépa</b><span>PRÉPA</span></div>'+years.map(y=>{
   const count=EXERCISES.filter(e=>exerciseTrackMatches(e,y.name)).length;
   return '<button type="button" class="course-theme-card exercise-level-card" data-ex-track="'+y.name+'"><span class="course-theme-symbol">'+y.icon+'</span><span><b>'+y.name+'</b><small>'+y.desc+'</small></span><i>'+count+' exercice(s) →</i></button>';
  }).join("");
  return;
 }
 if(activeExerciseStage==="categories"){
  themes.hidden=false;
  const categories=[
   {name:"Analyse",icon:"∫",desc:"Suites, limites, fonctions, intégration…"},
   {name:"Algèbre",icon:"∑",desc:"Matrices, espaces vectoriels, applications…"}
  ];
  const levelMatch=e=>activeExerciseLevel==="Prépa"?exerciseTrackMatches(e,activeExerciseTrack):exerciseLevelOf(e)===activeExerciseLevel;
  const backLabel=activeExerciseLevel==="Prépa"?"← Retour à Sup / Spé":"← Retour aux niveaux";
  themes.innerHTML='<button type="button" class="course-back study-flow-back" data-ex-back-levels>'+backLabel+'</button><div class="exercise-level-intro"><b>Choisis un domaine</b><span>'+esc(activeExerciseTrack||activeExerciseLevel)+'</span></div>'+categories.map(c=>{
   const count=EXERCISES.filter(e=>e.category===c.name&&levelMatch(e)).length;
   return '<button type="button" class="course-theme-card exercise-level-card" data-ex-category="'+c.name+'"><span class="course-theme-symbol">'+c.icon+'</span><span><b>'+c.name+'</b><small>'+c.desc+'</small></span><i>'+count+' exercice(s) →</i></button>';
  }).join("")+(activeExerciseLevel==="Terminale"?'<button type="button" class="course-theme-card exercise-level-card study-exam-entry" data-ex-open-exams><span class="course-theme-symbol">▣</span><span><b>Examens</b><small>Sujets de mathématiques mêlant analyse et algèbre</small></span><i>Accéder aux examens →</i></button>':"");
  return;
 }
 if(activeExerciseStage==="actions"){
  actions.hidden=false;
  const levelLabel=activeExerciseTrack||activeExerciseLevel;
  const items=[
   {key:"exercises",title:"Exercices",desc:"Résoudre des problèmes et approfondir les méthodes",icon:"⌘"},
   {key:"exams",title:"Examens",desc:"Annales, sujets importés et examens blancs",icon:"▣"}
  ];
  if(activeExerciseLevel==="Prépa")items.push({key:"colles",title:"Colles",desc:"Préparer un oral au tableau et s'entraîner avec un sujet",teacher:true});
  actions.innerHTML='<button type="button" class="course-back study-flow-back" data-ex-back-categories>← Retour aux domaines</button><div class="exercise-level-intro"><b>Que souhaites-tu travailler ?</b><span>'+esc(levelLabel)+' · '+esc(activeExerciseCategory)+'</span></div>'+items.map(item=>'<button type="button" class="course-theme-card exercise-level-card study-action-card" data-study-action="'+item.key+'"><span class="course-theme-symbol '+(item.teacher?'teacher-board-icon':'')+'">'+(item.teacher?'<svg viewBox="0 0 48 48" role="img" aria-label="Professeur devant un tableau"><rect x="4" y="5" width="40" height="27" rx="3"></rect><path d="M9 12h16M9 17h11M9 22h7M4 36h40"></path><circle cx="34" cy="14" r="4"></circle><path d="M34 19v12m0-7-7 5m7-5 5 4m-5 3-5 8m5-8 6 8M27 29l-5-7"></path></svg>':item.icon)+'</span><span><b>'+item.title+'</b><small>'+item.desc+'</small></span><i>Ouvrir →</i></button>').join("");
  return;
 }
 if(activeExerciseStage==="browser"){
  topicsView.hidden=false;
  if($("#exerciseBackThemes"))$("#exerciseBackThemes").textContent="← Retour aux activités";
  renderExerciseBrowser();
  return;
 }
 // Safe fallback if a stale in-memory state is encountered.
 activeExerciseStage="levels";
 renderExercises();
}
function renderExerciseBrowser(){
 const q=($("#exerciseSearch")?.value||"").toLowerCase(),diff=activeExerciseDifficulty;
 const topicsView=$("#exerciseTopicsView"),detail=$("#exerciseWorkspace"),levelList=$("#exerciseTopicList");
 const inCategory=EXERCISES.filter(e=>e.category===activeExerciseCategory);
 const matchesStudyLevel=e=>activeExerciseLevel==="Prépa"?exerciseTrackMatches(e,activeExerciseTrack):exerciseLevelOf(e)===activeExerciseLevel;
 if(!diff){
  levelList.hidden=false;detail.hidden=true;topicsView.classList.remove("exercise-level-selected");
  const levels=[
   {name:"Facile",desc:"Consolider les méthodes et les notions fondamentales",icon:"Ⅰ"},
   {name:"Intermédiaire",desc:"Combiner plusieurs propriétés et structurer le raisonnement",icon:"Ⅱ"},
   {name:"Avancé",desc:"Résoudre des problèmes plus exigeants et approfondir",icon:"Ⅲ"}
  ];
  const levelTopicIds=[...new Set(inCategory.filter(matchesStudyLevel).map(e=>e.topic))],knownScores=levelTopicIds.map(id=>topicDiagnosticScore(id)).filter(v=>v!==null),average=knownScores.length?knownScores.reduce((a,b)=>a+b,0)/knownScores.length:null,recommended=average===null?"Facile":average<.4?"Facile":average<.78?"Intermédiaire":"Avancé";
  levelList.innerHTML='<div class="exercise-level-intro"><b>Choisis la difficulté</b><span>'+esc(activeExerciseTrack||activeExerciseLevel)+' · '+esc(activeExerciseCategory)+'</span></div><div class="adaptive-recommendation">✦ Niveau conseillé selon tes résultats : <b>'+recommended+'</b>. Il évoluera avec tes progrès.</div>'+levels.map(l=>{
   const count=inCategory.filter(e=>matchesStudyLevel(e)&&e.difficulty===l.name).length;
   return '<button type="button" class="course-theme-card exercise-level-card" data-ex-diff="'+l.name+'"><span class="course-theme-symbol">'+l.icon+'</span><span><b>'+l.name+'</b><small>'+l.desc+'</small></span><i>'+count+' exercices →</i></button>';
  }).join("");
  $$("[data-ex-diff]").forEach(b=>b.onclick=()=>{activeExerciseDifficulty=b.dataset.exDiff;activeExercise=null;$("#exerciseSearch").value="";renderExercises();animateContent($("#exerciseList"))});
  return;
 }
 if(diff==="Avancé"&&window.Maths2Account?.isPremium!==true){
  activeExercise=null;
  levelList.hidden=true;detail.hidden=false;topicsView.classList.add("exercise-level-selected");
  $(".exercise-layout").classList.remove("exercise-open");
  $("#exerciseTopicHeading").textContent=activeExerciseCategory+" · "+(activeExerciseTrack||activeExerciseLevel)+" · Avancé";
  $("#exerciseList").innerHTML='<div class="empty-state"><span>✦</span><h3>Collections avancées réservées à Premium</h3><p>Débloque les exercices les plus exigeants et les collections approfondies avec MathEvo Premium.</p><button class="btn primary" id="premiumUnlock" type="button">Découvrir Premium</button></div>';
  $("#exerciseDetail").innerHTML='<div class="empty-state"><h3>Approfondis tes méthodes</h3><p>Les exercices avancés sont inclus dans l’offre Premium.</p></div>';
  $("#premiumUnlock").onclick=()=>$("#accountOpen")?.click();
  return;
 }
 levelList.hidden=true;detail.hidden=false;topicsView.classList.add("exercise-level-selected");
 $("#exerciseTopicHeading").textContent=activeExerciseCategory+" · "+(activeExerciseTrack||activeExerciseLevel)+" · "+diff;
 const list=inCategory.filter(e=>matchesStudyLevel(e)&&e.difficulty===diff&&(!q||(e.title+" "+e.question+" "+(topic(e.topic)?.title||"")).toLowerCase().includes(q))).sort((a,b)=>topicPriority(a.topic)-topicPriority(b.topic));
 $("#exerciseList").innerHTML=list.map(e=>'<button class="exercise-item '+(activeExercise===e.id?"selected":"")+'" data-ex="'+e.id+'"><span class="difficulty '+e.difficulty.toLowerCase()+'">'+e.difficulty+'</span><b>'+esc(e.title)+'</b><small>'+esc(topic(e.topic)?.title||"")+'</small><i>'+(state.solved.includes(e.id)?"✓":"→")+'</i></button>').join("")||'<p class="subtle">Aucun exercice disponible à ce niveau pour le moment.</p>';
 $(".exercise-layout").classList.toggle("exercise-open",!!activeExercise);
 $$("#exerciseList [data-ex]").forEach(b=>b.onclick=()=>openExercise(b.dataset.ex));
 if(activeExercise&&list.some(e=>e.id===activeExercise))renderExercise(activeExercise);
 else if(!activeExercise)$("#exerciseDetail").innerHTML='<div class="empty-state"><span>⌘</span><h3>Choisis un exercice</h3><p>Les exercices de niveau '+esc(diff.toLowerCase())+' apparaissent ici.</p></div>';
}
function openStudySubview(destination){
 const isPrepa=activeExerciseLevel==="Prépa";
 const selectedLevel=isPrepa?(activeExerciseTrack||"Sup"):(activeExerciseLevel||"L1");
 if(destination==="exams"){
  if($("#examLevel"))$("#examLevel").value=selectedLevel;
  if($("#examCategory"))$("#examCategory").value=activeExerciseLevel==="Terminale"?"Mixte":(activeExerciseCategory||"Mixte");
  go("exams");
  return;
 }
 if(destination==="colles"){
  if($("#colleLevel"))$("#colleLevel").value=selectedLevel;
  if($("#colleTheme"))$("#colleTheme").value=activeExerciseCategory||"Mixte";
  go("colles");
 }
}
function openExercise(id){const e=EXERCISES.find(x=>x.id===id);if(e){const selectedPrepaTrack=activeExerciseLevel==="Prépa"&&activeExerciseTrack?activeExerciseTrack:null;activeExerciseStage="browser";activeExerciseCategory=e.category;activeExerciseLevel=selectedPrepaTrack?"Prépa":exerciseLevelOf(e);activeExerciseTrack=selectedPrepaTrack||(topic(e.topic)?.level==="Prépa"?"Sup":null);activeExerciseDifficulty=e.difficulty;activeExerciseTopic=null;activeExercise=id;}renderExercises();animateContent($("#exerciseDetail"))}
function renderExercise(id){
 const e=EXERCISES.find(x=>x.id===id);if(!e)return;
 const supportNotice=adaptiveOn()&&ADAPT.estimate(state.adaptive,e.topic).level==="emerging"?'<div class="adaptive-warning">Cette notion est fragile d’après tes dernières tentatives. Reprends la méthode, puis refais un exercice sans aide.</div>':"";
 const previousProof=(state.proofReviews||[]).slice().reverse().find(x=>x.exerciseId===id);
 const proofCard=previousProof?'<div class="proof-report-card" id="proofReport"></div>':"";
 $("#exerciseDetail").innerHTML='<button class="exercise-back" id="exerciseBack" type="button">← Tous les exercices</button><div class="detail-top"><span class="tag">'+esc(e.category)+' · '+esc(e.difficulty)+'</span><span class="subtle">'+esc(topic(e.topic)?.title||"")+'</span></div>'+supportNotice+'<h2>'+esc(e.title)+'</h2><div class="question-box">'+exerciseRichText(e.question)+'</div><div class="answer-area"><label for="selfAnswer">Ta démarche (facultatif, pour garder une trace)</label><textarea id="selfAnswer" rows="4" placeholder="Pose les étapes de ton raisonnement…">'+esc(state.drafts?.[id]||"")+'</textarea><div class="exercise-actions"><button class="btn ghost" id="hintBtn">Afficher un indice</button><button class="btn ghost" id="solutionBtn">Voir la correction</button><button class="btn ghost" id="askTutor">Demander de l’aide au tuteur</button></div><div id="hintBox" class="hint-box" hidden></div><div id="solutionBox" class="solution-box" hidden></div></div><div class="proof-submit-panel"><div><b>MathEvo Proof</b><p>Envoie ta démarche écrite ou une photo de ta copie pour obtenir un bilan structuré de tes erreurs et des points à retravailler.</p></div><div class="exam-import-row"><label class="btn secondary exam-file-label" for="proofPhoto">Ajouter une photo</label><input id="proofPhoto" type="file" accept="image/png,image/jpeg,image/webp"><span id="proofPhotoStatus" class="subtle">Aucune photo</span></div><button class="btn primary" id="sendProofReview" type="button">Envoyer à l’IA</button><small>Analyse de copie réservée à Premium · aucun envoi avant ton clic</small></div>'+proofCard+'<details class="exercise-notebook-details"><summary>Ouvrir mes notes manuscrites</summary><div id="exerciseNotebook"></div></details><div class="self-check"><b>Évalue ton travail en toute honnêteté</b><p>La validation repose sur ton autonomie, pas sur le simple affichage de la correction.</p><div><button class="rating-btn" data-score="0">À reprendre</button><button class="rating-btn" data-score="1">Avec aide</button><button class="rating-btn" data-score="2">Réussi seul</button></div><div id="errorTypePanel" class="ad-blocker" hidden></div></div>';
 if(previousProof)ADAPT_UI.renderProofReport(adaptiveContext(),$("#proofReport"),previousProof);
 $("#exerciseBack").onclick=()=>{activeExercise=null;renderExercises();animateContent($("#exerciseList"))};
 $("#askTutor").onclick=()=>openTutorWithContext("Je bloque sur cet exercice : "+e.title+"\n\nÉnoncé : "+e.question+"\n\nAide-moi à démarrer par une question ou un indice, sans dévoiler la correction.",{type:"exercise",title:e.title,question:e.question,level:exerciseLevelOf(e),difficulty:e.difficulty,category:e.category});
 $("#proofPhoto").onchange=async event=>{const file=event.target.files?.[0];if(!file)return;if(file.size>8*1024*1024){toast("Photo limitée à 8 Mo.");event.target.value="";return;}try{chatImage=await resizeImage(file);$("#proofPhotoStatus").textContent=file.name+" · prête";}catch(error){chatImage=null;toast("Impossible de lire cette photo.");}};
 $("#sendProofReview").onclick=()=>startExerciseProofReview(id);
 renderNotebook("exerciseNotebook","exercise:"+id);
 $("#selfAnswer").addEventListener("input",()=>{state.drafts=state.drafts||{};state.drafts[id]=$("#selfAnswer").value;state.updatedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(state));window.Maths2Account?.scheduleSync?.()}catch(error){console.warn("Sauvegarde locale indisponible",error);}});
 let h=0;$("#hintBtn").onclick=()=>{const hints=e.hints||[];if(h<hints.length){markAssisted(id,"hint");$("#hintBox").hidden=false;$("#hintBox").innerHTML='<b>Indice '+(h+1)+'/'+hints.length+'</b>'+exerciseRichText(hints[h++]);typesetExercise($("#hintBox"));}else toast("Tous les indices ont été affichés.");};
 $("#solutionBtn").onclick=()=>{markAssisted(id,"solution");$("#solutionBox").hidden=false;const raw=Array.isArray(e.solutionSteps)&&e.solutionSteps.length?e.solutionSteps.filter(Boolean).join("\n\n"):(e.answer||"Correction à compléter.");const answer=String(raw).replace(/\*\*\d+\.\s*([^*]+)\*\*/g,"**$1**").replace(/(^|\n)\s*\d+\.\s+(?=[A-ZÀ-ÖØ-Þ])/g,"$1");const body='<div class="solution-narrative">'+exerciseRichText(answer)+'</div>';$("#solutionBox").innerHTML='<div class="solution-heading"><span>✓</span><div><b>Correction rédigée</b><small>Un raisonnement continu, avec les justifications nécessaires</small></div></div><div class="solution-content">'+body+'</div><p class="check-note">'+esc(e.check||"Vérifie que chaque implication est justifiée.")+'</p><label class="ad-finished"><input type="checkbox" id="finishedFirst"'+(assistFor(id).finishedFirst?" checked":"")+'> J’avais terminé ma démarche avant d’ouvrir cette correction</label>';$("#finishedFirst").onchange=event=>{state.assist[id]={...assistFor(id),finishedFirst:event.target.checked};persistStudyState();};typesetExercise($("#solutionBox"));};
 $$(".rating-btn").forEach(button=>button.onclick=()=>recordAttempt(e,+button.dataset.score));
 requestAnimationFrame(()=>{const question=$("#exerciseDetail .question-box");if(question)typesetExercise(question);});
}
function recordAttempt(e,rating){
 const help=assistFor(e.id),assisted=help.hints>0||(help.solution&&!help.finishedFirst);
 const score=rating===2&&assisted?1:rating;
 const a=state.attempts[e.topic]||{independent:0,total:0,lastScore:0};a.total++;a.lastScore=score/2;a.history=Array.isArray(a.history)?a.history:[];a.history.push({score:score/2,at:Date.now(),exerciseId:e.id});if(a.history.length>20)a.history.shift();if(score===2)a.independent++;else a.independent=0;state.attempts[e.topic]=a;
 if(score===2&&!state.solved.includes(e.id))state.solved.push(e.id);
 if(score===2&&state.proofPriorities?.[e.topic])state.proofPriorities[e.topic].active=false;
 recordEvidence({topic:e.topic,itemId:e.id,score:score/2,hintLevel:help.hints,assisted,difficulty:e.difficulty,source:"exercise"});
 const recorded=adaptiveOn()?state.adaptive.events[state.adaptive.events.length-1]:null;
 delete state.assist[e.id];save();
 $$(".rating-btn").forEach(button=>button.disabled=true);
 if(score<2&&recorded)ADAPT_UI.askErrorTypes(adaptiveContext(),$("#errorTypePanel"),types=>{recorded.errorTags=types;save();});
 toast(rating===2&&score===1?"Enregistré comme « avec aide » : un indice ou la correction a été consulté.":score===2?"Réussite enregistrée. Continue à consolider !":"Tentative enregistrée : la notion reviendra dans ton parcours.");
}
function scheduleReview(id,quality=1,notify=true,persist=true){
 const previous=state.reviews[id]||{interval:0,repetitions:0};
 let days;
 if(quality<=1)days=1;
 else if(quality===2)days=Math.max(3,Math.round((previous.interval||1)*1.5));
 else days=Math.max(7,Math.round((previous.interval||3)*2.2));
 const repetitions=quality<=1?0:(previous.repetitions||0)+1;
 state.reviews[id]={due:Date.now()+days*86400000,interval:days,repetitions,lastQuality:quality,reviewedOn:new Date().toDateString()};
 if(persist)save();if(notify)toast("Révision reprogrammée dans "+days+" jour(s).");
}

function topicDiagnosticScore(id){const a=state.attempts?.[id];if(a&&Number.isFinite(a.lastScore))return Math.max(0,Math.min(1,a.lastScore));const v=state.diagnostic?.scores?.[id];return Number.isFinite(v)?v/2:null}
function topicPriority(id){const v=topicDiagnosticScore(id);const a=state.attempts?.[id];return (v===null?0.62:v)-Math.min(.18,(a?.total||0)*.015)}
function diagnosticExercises(){const eligible=TOPICS.filter(t=>t.level==="L1"||t.level==="Terminale").sort((a,b)=>a.id.localeCompare(b.id)),chosen=[];for(const t of eligible){const e=EXERCISES.filter(x=>x.topic===t.id).sort((a,b)=>String(a.id).localeCompare(String(b.id)))[0];if(e)chosen.push({topic:t,exercise:e});if(chosen.length>=8)break}return chosen}
function renderDiagnosticPanel(){
 const host=$("#diagnosticPanel");if(!host)return;const items=diagnosticExercises(),done=!!state.diagnostic?.completedAt,scores=state.diagnostic?.scores||{};
 const gauges=TOPICS.filter(t=>topicDiagnosticScore(t.id)!==null).sort((a,b)=>topicPriority(a.id)-topicPriority(b.id));
 const bars=gauges.map(t=>{const pct=Math.round(topicDiagnosticScore(t.id)*100);return '<div class="diagnostic-gauge"><div><b>'+esc(t.title)+'</b><strong>'+pct+'%</strong></div><span><i style="width:'+pct+'%"></i></span><small>'+esc(t.category)+' · '+esc(courseLevelOf(t))+'</small></div>'}).join("");
 if(done){host.innerHTML='<div class="diagnostic-summary"><div><b>Évaluation initiale terminée</b><p>Le même parcours de référence est proposé à tous. Tes résultats priorisent les entraînements suivants.</p></div><button class="btn ghost" id="diagnosticRestart" type="button">Refaire le diagnostic</button></div><div class="diagnostic-gauges">'+(bars||'<p class="subtle">Aucun résultat.</p>')+'</div><p class="diagnostic-disclaimer">Jauges indicatives fondées sur ton auto-évaluation et tes tentatives, pas sur une note certifiée.</p>';$("#diagnosticRestart").onclick=()=>{state.diagnostic=null;save();renderProgress()};return}
 host.innerHTML='<div class="diagnostic-intro"><div><b>Évalue ton niveau de départ</b><p>Un mini-parcours commun de '+items.length+' exercices permet de repérer les notions à travailler. Fais chaque exercice, puis indique ton autonomie.</p></div><button class="btn primary" id="diagnosticStart" type="button">Commencer</button></div><div class="diagnostic-gauges">'+(bars||'<p class="subtle">Les jauges apparaîtront après tes premières évaluations.</p>')+'</div><div id="diagnosticQuestions" hidden></div>';
 $("#diagnosticStart").onclick=()=>{const q=$("#diagnosticQuestions");q.hidden=false;q.innerHTML=items.map((x,i)=>'<article class="diagnostic-question"><div class="eyebrow">EXERCICE '+(i+1)+' / '+items.length+'</div><h4>'+esc(x.exercise.title)+'</h4><p>'+esc(x.topic.title)+'</p><div class="diagnostic-question-text">'+exerciseRichText(x.exercise.question)+'</div><div class="diagnostic-ratings"><span>Ton niveau après avoir essayé :</span><button type="button" data-diagnostic-topic="'+esc(x.topic.id)+'" data-diagnostic-score="0">À reprendre</button><button type="button" data-diagnostic-topic="'+esc(x.topic.id)+'" data-diagnostic-score="1">Avec aide</button><button type="button" data-diagnostic-topic="'+esc(x.topic.id)+'" data-diagnostic-score="2">Réussi seul</button></div></article>').join("")+'<button class="btn primary" id="diagnosticFinish" type="button" disabled>Enregistrer mon diagnostic</button>';typeset(q);
 q.querySelectorAll("[data-diagnostic-score]").forEach(b=>b.onclick=()=>{b.parentElement.querySelectorAll("button").forEach(x=>{x.classList.remove("selected");x.removeAttribute("aria-pressed")});b.classList.add("selected");b.setAttribute("aria-pressed","true");$("#diagnosticFinish").disabled=q.querySelectorAll('[data-diagnostic-score][aria-pressed="true"]').length!==items.length});
 $("#diagnosticFinish").onclick=()=>{const result={};q.querySelectorAll('[data-diagnostic-score][aria-pressed="true"]').forEach(b=>result[b.dataset.diagnosticTopic]=Number(b.dataset.diagnosticScore));state.diagnostic={completedAt:Date.now(),scores:result,version:1};items.forEach(x=>{const value=result[x.topic.id];if(value!==undefined)recordEvidence({topic:x.topic.id,itemId:x.exercise.id,score:value/2,difficulty:x.exercise.difficulty,source:"diagnostic"});});save();renderProgress();toast("Diagnostic enregistré. Tes exercices sont priorisés.")};
 };
}
function startIntelligentExam(){if(!canUsePremiumAI("Les examens blancs intelligents"))return;const level=$("#examLevel")?.value||"L1",category=$("#examCategory")?.value||"Mixte",duration=Number($("#examDuration")?.value||60);const prompt='Crée un examen blanc de mathématiques de niveau '+level+', domaine '+category+', durée '+duration+' minutes. Énonce un sujet original, clair, autonome, cohérent, d’une longueur compatible avec 2 pages maximum, avec plusieurs exercices progressifs et un barème total sur 20. Décris les compétences évaluées. Ne donne pas le corrigé. Adapte les notions au niveau de maîtrise estimé : '+JSON.stringify(adaptiveOn()?Object.fromEntries(ADAPT.overview(state.adaptive,TOPICS).filter(x=>x.mastery.level!=="unassessed").map(x=>[x.topic.id,ADAPT.MASTERY_LABELS[x.mastery.level]])):{})+'.';activeMode="exam";activeTutorContext={type:"intelligent_exam",level,category,duration};$$(".mode").forEach(b=>b.classList.toggle("active",b.dataset.mode==="exam"));$("#chatInput").value=prompt;go("tutor");sendChat()}
function submitIntelligentExam(){if(!canUsePremiumAI("La correction des examens"))return;const answer=$("#examAnswer")?.value.trim()||state.examDraft||"";if(!answer){toast("Rédige ta copie ou joins une photo avant de demander la correction.");return}activeMode="exam";activeTutorContext={type:"intelligent_exam_correction",level:$("#examLevel")?.value||state.activeExam?.level||"L1",category:$("#examCategory")?.value||"Mixte",subject:state.activeExam?.subjectText||state.activeExam?.title||""};$$(".mode").forEach(b=>b.classList.toggle("active",b.dataset.mode==="exam"));$("#chatInput").value="Voici ma copie. Corrige-la par rapport au sujet actif : "+(activeTutorContext.subject||"sujet à préciser")+". Donne un barème détaillé sur 20, attribue les points question par question, distingue les erreurs de calcul, de méthode et de rigueur, signale la première erreur qui fait perdre des points, puis donne les corrections et les trois priorités pour progresser.\n\n"+answer;go("tutor");sendChat()}
function renderPremiumStudyPlan(){
 const host=$("#premiumStudyPlan");if(!host)return;
 if(window.Maths2Account?.isPremium!==true){
  host.innerHTML='<div class="premium-study-locked"><span>✦</span><div><b>Ton diagnostic pédagogique approfondi</b><p>Premium analyse tes tentatives, repère les notions fragiles et te propose les prochaines priorités de travail.</p></div><button class="btn primary" id="premiumStudyUnlock" type="button">Découvrir Premium</button></div>';
  $("#premiumStudyUnlock")?.addEventListener("click",()=>$("#accountOpen")?.click());
  return;
 }
 const attempts=TOPICS.map(t=>({topic:t,data:state.attempts[t.id]||null,score:state.attempts[t.id]?.lastScore??null}))
  .filter(x=>!mastered(x.topic.id))
  .sort((a,b)=>(a.score??1.1)-(b.score??1.1)||(b.data?.total||0)-(a.data?.total||0));
 const attempted=TOPICS.filter(t=>(state.attempts[t.id]?.total||0)>0);
 const avg=attempted.length?Math.round(attempted.reduce((sum,t)=>sum+(state.attempts[t.id].lastScore||0),0)/attempted.length*100):null;
 const due=dueTopics().length;
 const priorities=attempts.slice(0,3);
 const priorityMarkup=priorities.map((x,i)=>`<div class="premium-priority"><span class="premium-priority-number">${i+1}</span><div><b>${esc(x.topic.title)}</b><small>${esc(x.topic.category)} · ${esc(courseLevelOf(x.topic))} · ${x.data?.total||0} tentative(s)</small></div><strong>${x.score===null?"À découvrir":Math.round(x.score*100)+"% au dernier essai"}</strong></div>`).join("");
 host.innerHTML=`<div class="premium-study-metrics"><div><small>Notions travaillées</small><b>${attempted.length}/${TOPICS.length}</b></div><div><small>Moyenne des derniers essais</small><b>${avg===null?"—":avg+"%"}</b></div><div><small>Notions à réviser</small><b>${due}</b></div></div><div class="premium-study-body"><div><div class="eyebrow">TES TROIS PRIORITÉS</div><h3>Où concentrer tes efforts</h3>${priorityMarkup||'<p class="subtle">Toutes les notions sont actuellement maîtrisées. Continue avec des exercices plus exigeants pour entretenir ton niveau.</p>'}</div><aside class="premium-study-advice"><span>✦ CONSEIL MATHEVO</span><p>${attempted.length===0?"Commence par travailler quelques exercices et évalue honnêtement tes tentatives : ton diagnostic se construira à partir de données réelles.":due>0?"Certaines notions sont arrivées à échéance : commence par les réviser avant d'ouvrir un nouveau chapitre.":"Travaille d'abord la priorité n°1, puis refais un exercice sans consulter la correction pour vérifier que la méthode est acquise."}</p></aside></div><p class="premium-study-footnote">Analyse calculée à partir de tes évaluations d'exercices sur cet appareil. Elle évolue lorsque tu enregistres de nouvelles tentatives.</p>`;
}
function renderProgress(){
 renderDiagnosticPanel();
 const pct=Math.round(100*TOPICS.filter(t=>mastered(t.id)).length/TOPICS.length);$("#bigProgress").textContent=pct+"%";$("#bigProgressBar").style.width=pct+"%";$("#pSolved").textContent=state.solved.length;$("#pSessions").textContent=state.sessions;$("#pReviews").textContent=state.reviewCount;
 ADAPT_UI.renderMasteryList(adaptiveContext());
 renderPremiumStudyPlan();
}
const reviewCardKey=card=>String(card.topic)+"::"+String(card.front||"")+"::"+String(card.back||"");
function scheduleCardReview(card,quality){
 state.cardReviews=state.cardReviews||{};
 const key=reviewCardKey(card),previous=state.cardReviews[key]||{interval:0,repetitions:0};
 const days=quality<=1?1:quality===2?Math.max(3,Math.round((previous.interval||1)*1.5)):Math.max(7,Math.round((previous.interval||3)*2.2));
 state.cardReviews[key]={due:Date.now()+days*86400000,interval:days,repetitions:quality<=1?0:(previous.repetitions||0)+1,lastQuality:quality,topic:card.topic};
}
function fallbackReviewCard(t){
 return {topic:t.id,front:t.title,back:t.definitions?.[0]?.[1]||t.summary||"Revois les idées essentielles de ce chapitre."};
}
function reviewTopics(){return TOPICS.filter(t=>(!activeReviewCategory||t.category===activeReviewCategory)&&(!activeReviewLevel||courseLevelOf(t)===activeReviewLevel));}
function reviewLevelOptions(){return [{name:"Terminale",desc:"Lycée · Spécialité mathématiques",icon:"🎓"},{name:"L1",desc:"Université · Première année de licence",icon:"∑"},{name:"L2",desc:"Université · Deuxième année de licence",icon:"∂"},{name:"Approfondissement",desc:"Notions de niveau prépa et prolongements",icon:"↗"}].filter(l=>TOPICS.some(t=>t.category===activeReviewCategory&&courseLevelOf(t)===l.name));}
function renderReviewStart(){
 activeReviewMode=null;reviewQueue=[];reviewIndex=0;reviewFlipped=false;
 $("#reviewThemes").hidden=!!activeReviewCategory;
 $("#reviewTopicsView").hidden=!activeReviewCategory;
 $("#reviewLevelList").hidden=!!activeReviewLevel;
 $("#reviewModeList").hidden=!activeReviewLevel;
 $("#reviewSession").hidden=true;
 if(!activeReviewCategory)return;
 if(!activeReviewLevel){
  $("#reviewLevelList").innerHTML='<div class="course-level-intro"><b>Choisis ton niveau d’études</b><span>'+esc(activeReviewCategory)+'</span></div>'+reviewLevelOptions().map(l=>{
   const count=TOPICS.filter(t=>t.category===activeReviewCategory&&courseLevelOf(t)===l.name).length;
   return '<button type="button" class="course-theme-card course-level-card" data-review-level="'+l.name+'"><span class="course-theme-symbol">'+l.icon+'</span><span><b>'+l.name+'</b><small>'+l.desc+'</small></span><i>'+count+' notions →</i></button>';
  }).join("");
  $$("#reviewLevelList [data-review-level]").forEach(b=>b.onclick=()=>{activeReviewLevel=b.dataset.reviewLevel;renderReviewStart();animateContent($("#reviewModeList"));});
  return;
 }
 const ids=new Set(reviewTopics().map(t=>t.id));
 const cardCount=FLASHCARDS.filter(c=>ids.has(c.topic)).length;
 const exerciseCount=EXERCISES.filter(e=>ids.has(e.topic)&&e.difficulty!=="Avancé").length;
 $("#reviewModeList").innerHTML=
  '<button type="button" class="course-theme-card review-mode-card" data-review-mode="automatismes"><span class="course-theme-symbol">⚡</span><span><b>Automatismes</b><small>Questions courtes, calculs et réflexes à acquérir. Réponds sans aide, puis vérifie.</small></span><i>'+exerciseCount+' questions →</i></button>'+
  '<button type="button" class="course-theme-card review-mode-card" data-review-mode="memorisation"><span class="course-theme-symbol">⟳</span><span><b>Mémorisation</b><small>Définitions, propriétés et résultats à retrouver de mémoire avec répétition espacée.</small></span><i>'+cardCount+' cartes →</i></button>';
 $$("#reviewModeList [data-review-mode]").forEach(b=>b.onclick=()=>startReviewMode(b.dataset.reviewMode));
}
function startReviewMode(mode){
 activeReviewMode=mode;
 $("#reviewThemes").hidden=true;$("#reviewTopicsView").hidden=true;$("#reviewSession").hidden=false;
 if(mode==="memorisation")startReview();else startAutomatismReview();
}
function startReview(){
 state.cardReviews=state.cardReviews||{};
 const ids=new Set(reviewTopics().map(t=>t.id)),now=Date.now(),seen=new Set(),pool=[];
 const add=card=>{const key=reviewCardKey(card);if(!seen.has(key)){seen.add(key);pool.push(card)}};
 FLASHCARDS.filter(card=>ids.has(card.topic)&&state.cardReviews[reviewCardKey(card)]?.due<=now).forEach(add);
 if(!pool.length)FLASHCARDS.filter(card=>ids.has(card.topic)&&!state.cardReviews[reviewCardKey(card)]).forEach(add);
 if(!pool.length)FLASHCARDS.filter(card=>ids.has(card.topic)).sort((a,b)=>(state.cardReviews[reviewCardKey(a)]?.due||0)-(state.cardReviews[reviewCardKey(b)]?.due||0)).forEach(add);
 if(!pool.length)reviewTopics().forEach(t=>add(fallbackReviewCard(t)));
 reviewQueue=pool.slice(0,15).map(card=>({card,topic:card.topic,key:reviewCardKey(card)}));
 reviewIndex=0;reviewFlipped=false;
 if(!reviewQueue.length){toast("Aucune carte disponible pour ce niveau.");renderReviewStart();return;}
 renderReviewCard();
}
function startAutomatismReview(){
 const ids=new Set(reviewTopics().map(t=>t.id));
 const pool=EXERCISES.filter(e=>ids.has(e.topic)&&e.difficulty!=="Avancé");
 reviewQueue=pool.slice().sort((a,b)=>({Facile:0,"Intermédiaire":1}[a.difficulty]??2)-({Facile:0,"Intermédiaire":1}[b.difficulty]??2)).slice(0,15).map(exercise=>({exercise,topic:exercise.topic}));
 reviewIndex=0;reviewFlipped=false;
 if(!reviewQueue.length){toast("Aucune question d’automatisme disponible à ce niveau.");renderReviewStart();return;}
 renderAutomatismCard();
}
function renderAutomatismCard(){
 const entry=reviewQueue[reviewIndex];
 if(!entry){state.sessions++;save();toast("Séance d’automatismes terminée.");renderReviewStart();return;}
 const e=entry.exercise,t=topic(entry.topic);
 $("#reviewCard").innerHTML='<div class="review-counter">AUTOMATISMES · QUESTION '+(reviewIndex+1)+' / '+reviewQueue.length+' · '+esc(t?.title||"")+'</div><div class="question-box">'+exerciseRichText(e.question)+'</div><button class="btn primary" id="showAutoAnswer">Afficher la correction</button><div class="solution-box review-auto-solution" id="autoAnswer" hidden><div class="solution-heading"><span>✓</span><div><b>Correction</b><small>Solution détaillée</small></div></div><div class="solution-content">'+exerciseRichText(e.answer||"Correction à compléter.")+'</div></div><p class="subtle center" id="autoPrompt">Cherche la réponse mentalement ou sur une feuille avant de révéler la correction.</p><div class="review-rating" id="autoRating" hidden><button data-quality="1">À retravailler</button><button data-quality="2">Presque acquis</button><button data-quality="3">Acquis</button></div>';
 $("#showAutoAnswer").onclick=()=>{$("#autoAnswer").hidden=false;$("#autoRating").hidden=false;$("#showAutoAnswer").hidden=true;$("#autoPrompt").textContent="Évalue honnêtement ta maîtrise pour adapter les prochaines révisions.";typeset($("#reviewCard"));};
 $$("#reviewCard [data-quality]").forEach(b=>b.onclick=()=>{const quality=+b.dataset.quality;recordEvidence({topic:entry.topic,itemId:"auto:"+e.id,score:(quality-1)/2,source:"recall"});state.reviewCount++;reviewIndex++;save();renderAutomatismCard();});
 typeset($("#reviewCard"));
}
function renderReviewCard(){
 const entry=reviewQueue[reviewIndex];
 if(!entry){state.sessions++;save();toast("Session de mémorisation terminée.");renderReviewStart();return;}
 const card=entry.card||entry,t=topic(entry.topic||card.topic);
 if(!t){renderReviewStart();return;}
 $("#reviewCard").innerHTML='<div class="review-counter">MÉMORISATION · CARTE '+(reviewIndex+1)+' / '+reviewQueue.length+' · '+esc(t.title)+'</div><button class="flashcard" id="flipCard" type="button" aria-label="Retourner la carte"><span class="flashcard-inner"><span class="flashcard-face flashcard-front"><small>RAPPEL ACTIF</small><strong>'+esc(card.front||t.title)+'</strong><span>Clique pour retourner la carte</span></span><span class="flashcard-face flashcard-back"><small>RÉPONSE</small><strong>'+esc(card.back||t.summary||"Réponse à compléter.")+'</strong><span>Clique pour revoir la question</span></span></span></button><p class="subtle center flashcard-prompt">Essaie de retrouver la réponse avant de retourner la carte.</p><div class="review-rating" '+(reviewFlipped?"":"hidden")+'><button data-quality="1">Difficile</button><button data-quality="2">Moyen</button><button data-quality="3">Facile</button></div>';
 const flip=$("#flipCard");
 if(reviewFlipped)flip.classList.add("flipped");
 flip.onclick=()=>{reviewFlipped=!reviewFlipped;flip.classList.toggle("flipped",reviewFlipped);$("#reviewCard .review-rating").hidden=!reviewFlipped;$("#reviewCard .flashcard-prompt").textContent=reviewFlipped?"Voici la réponse. Évalue ton rappel.":"Essaie de retrouver la réponse avant de retourner la carte.";typeset($("#reviewCard"));};
 $$("#reviewCard [data-quality]").forEach(b=>b.onclick=()=>{
  const quality=+b.dataset.quality;scheduleCardReview(card,quality);recordEvidence({topic:entry.topic||card.topic,itemId:"card:"+String(card.front||"").slice(0,80),score:(quality-1)/2,source:"recall"});
  state.reviewCount++;reviewIndex++;reviewFlipped=false;save();
  if(reviewIndex>=reviewQueue.length){state.sessions++;save();toast("Session de mémorisation terminée.");renderReviewStart();}
  else renderReviewCard();
 });
 typeset($("#reviewCard"));
}

function renderTutorMessage(text,role){
 const div=document.createElement("div");div.className="chat-message "+role;
 const avatar=document.createElement("span");avatar.className="chat-message-avatar";avatar.textContent=role==="user"?"T":"✳";
 const body=document.createElement("div");body.className="chat-message-body";
 const name=document.createElement("b");name.className="chat-message-name";name.textContent=role==="user"?"TOI":"MATHEVO";
 const content=document.createElement("div");content.className="chat-message-content";content.innerHTML=richText(text);
 body.append(name,content);div.append(avatar,body);return div;
}
function scrollChatToBottom(){
 const host=$("#chat");requestAnimationFrame(()=>host.scrollTo({top:host.scrollHeight,behavior:"smooth"}));
}
function addChat(role,text){
 chatHistory.push({role,text});const host=$("#chat");
 if(host.querySelector(".chat-welcome"))host.innerHTML="";
 const message=renderTutorMessage(text,role);host.append(message);
 typeset(message);scrollChatToBottom();
}
function showTutorTyping(){
 const host=$("#chat"),row=document.createElement("div");row.className="chat-message assistant chat-typing";row.id="chatTyping";
 const avatar=document.createElement("span");avatar.className="chat-message-avatar";avatar.textContent="✳";
 const body=document.createElement("div");body.className="chat-message-body";
 const name=document.createElement("b");name.className="chat-message-name";name.textContent="MATHEVO";
 const dots=document.createElement("div");dots.className="typing-dots";dots.innerHTML="<i></i><i></i><i></i>";
 body.append(name,dots);row.append(avatar,body);host.append(row);scrollChatToBottom();
}
function openTutorWithContext(message,context=null){
 activeTutorContext=context;
 activeMode="tutor";
 go("tutor");
 $$("#tutorModes .mode").forEach(b=>b.classList.toggle("active",b.dataset.mode==="tutor"));
 $("#chatInput").value=message;
 $("#chatInput").focus();
 $("#tutorStatus").textContent="Contexte préparé : tu peux préciser ta question avant l'envoi.";
}
async function sendChat(){
 const text=$("#chatInput").value.trim();if(!text&&!chatImage){toast("Écris une question ou joins une photo.");return}
 const endpoint=window.MATHS4_AI_ENDPOINT;if(!DEMO_TUTOR&&!endpoint){$("#tutorStatus").textContent="Endpoint du Worker non configuré.";return}
 const outgoing=text||"Voici ma démarche manuscrite. Peux-tu l'analyser ?";
 addChat("user",outgoing);$("#chatInput").value="";const image=chatImage;chatImage=null;$("#tutorImage").value="";$("#uploadName").textContent="Aucune image jointe";$("#sendChat").disabled=true;$("#chatComposer")?.classList.add("is-sending");$("#tutorStatus").textContent="Le tuteur prépare sa réponse…";showTutorTyping();
 const modes={tutor:"Accompagne l'étudiant pas à pas. Ne donne pas immédiatement la solution. Pose une seule question utile à la fois et propose des indices progressifs.",concept:"Explique la notion de manière rigoureuse et progressive, avec définition, intuition, exemple et pièges classiques.",exam:"Agis comme un examinateur exigeant. Pose une question à la fois, n'aide pas spontanément et évalue précisément la réponse.",proof_review:"Analyse la démonstration manuscrite : repère la première étape fausse ou non justifiée, distingue le correct de l'incorrect et propose une question pour débloquer."};
 try{
  if(DEMO_TUTOR){
   await new Promise(resolve=>setTimeout(resolve,450));
   const demoContext=activeTutorContext;
   const demoReply=activeMode==="proof_review"
    ? (image
      ? "**Aperçu MathEvo Proof — simulation locale**\n\n**1. Lecture de la copie**\nDans la version réelle, l’image serait transcrite en étapes mathématiques. Ici, aucune analyse de l’image n’est effectuée.\n\n**2. Diagnostic pédagogique**\nExemple : une implication semble utilisée sans vérifier toutes les hypothèses du théorème invoqué.\n\n**3. Indice progressif**\nReprends la ligne concernée et écris explicitement les hypothèses qui permettent de passer à l’étape suivante.\n\n*Exemple simulé : aucune copie n’a été lue ni évaluée. Aucun appel IA, aucun crédit consommé.*"
      : "**Aperçu MathEvo Proof — simulation locale**\n\nColle une démonstration ou joins une photo pour parcourir l’interface. La vraie version analysera chaque ligne, vérifiera les hypothèses et quantificateurs, repérera la première erreur logique, puis proposera des indices progressifs.\n\n*Exemple simulé : aucun raisonnement IA n’a été exécuté.*")
    : demoContext?.type==="intelligent_exam"
      ? "**Aperçu des examens — simulation locale**\n\nUn sujet exemple va apparaître dans l’onglet Examens. Il est fixe et sert uniquement à tester l’affichage : il n’a pas été généré ni vérifié par une IA.\n\n*Aucun appel IA, aucun crédit consommé.*"
    : demoContext?.type==="colle"
      ? "**Aperçu des colles — simulation locale**\n\nUne colle exemple va apparaître dans l’onglet Colles. Elle sert à tester le parcours et la mise en page ; elle ne constitue pas un sujet de concours relu ni validé.\n\n*Aucun appel IA, aucun crédit consommé.*"
    : ["intelligent_exam_correction","exam_photo_correction","colle_correction"].includes(demoContext?.type)
      ? "**Aperçu de correction — simulation locale**\n\nLa vraie version analysera ta copie, attribuera les points, localisera la première erreur et proposera les corrections et priorités. Ici, ta copie et ta photo ne sont pas lues ni notées.\n\n*Aucune analyse réelle, aucun appel IA, aucun crédit consommé.*"
    : activeMode==="concept"
      ? "**Aperçu du tuteur — simulation locale**\n\nUne explication réelle suivra ce plan : définition précise, intuition, exemple détaillé, démonstration si nécessaire, puis pièges classiques.\n\n*Réponse simulée : aucun appel IA.*"
      : activeMode==="exam"
       ? "**Aperçu du mode examen — simulation locale**\n\nL’examinateur réel présentera une question, attendra ta réponse, puis évaluera la rigueur, la méthode et les calculs avec un barème.\n\n*Réponse simulée : aucun appel IA.*"
       : "**Aperçu du tuteur guidé — simulation locale**\n\nJe vais t’aider à débloquer ton raisonnement sans donner immédiatement la solution. Première étape : précise ce que tu as déjà essayé et indique la ligne qui te bloque.\n\n*Réponse simulée : aucun appel IA.*";
   $("#chatTyping")?.remove();
   addChat("assistant",demoReply);
   $("#tutorStatus").textContent="Mode aperçu gratuit : aucun appel IA, aucun crédit consommé.";
   if(demoContext?.type==="intelligent_exam"){
    state.activeExam={id:"demo-exam-"+Date.now(),source:"demo",title:"Exemple simulé · "+(demoContext.level||"L1")+" · "+(demoContext.category||"Mixte"),level:demoContext.level||"L1",category:demoContext.category||"Mixte",createdAt:Date.now(),subjectText:"# EXEMPLE SIMULÉ — SUJET DE MATHÉMATIQUES\n\n**Consigne :** ce sujet fixe sert uniquement à tester l’interface MathEvo. Il n’a pas été généré ni relu par une IA.\n\n## Exercice 1 — Analyse (8 points)\nSoit la suite définie par \\(u_n=\\frac{n}{n+1}\\).\n1. Montrer que \\(0\\leq u_n<1\\).\n2. Étudier le sens de variation de \\((u_n)\\).\n3. Déterminer sa limite. Justifier chaque étape.\n\n## Exercice 2 — Algèbre (6 points)\nSoit \\(A=\\begin{pmatrix}1&2\\\\0&3\\end{pmatrix}\\). Calculer son déterminant et déterminer ses valeurs propres.\n\n## Exercice 3 — Raisonnement (6 points)\nÉnoncer précisément le théorème des valeurs intermédiaires, puis expliquer pourquoi chacune de ses hypothèses est nécessaire dans un exemple simple.\n\n**Barème indicatif :** 20 points.\n\n*Exemple de démonstration uniquement : ne pas utiliser ce sujet comme annale officielle.*"};
    state.examDraft="";save();go("exams");renderExamView();
   }
   if(demoContext?.type==="colle"){
    state.activeColle={id:"demo-colle-"+Date.now(),source:"demo",level:demoContext.level||"Sup",theme:demoContext.theme||"Mixte",duration:demoContext.duration||20,createdAt:Date.now(),subject:"**EXEMPLE SIMULÉ — COLLE DE MATHÉMATIQUES**\n\nCe sujet fixe sert uniquement à tester le parcours MathEvo. Il n’a pas été généré ni validé par un professeur.\n\n**1. Question de cours (5 min)**\nÉnoncer et démontrer le théorème de convergence des suites croissantes et majorées. Préciser le rôle de la propriété de la borne supérieure de \\(\\mathbb R\\).\n\n**2. Exercice (10–15 min)**\nSoit \\(u_0\\in[0,1]\\) et \\(u_{n+1}=\\frac{1+u_n}{2}\\).\n(a) Montrer que l’intervalle \\[0,1\\] est stable.\n(b) Étudier le sens de variation de la suite.\n(c) Justifier sa convergence puis déterminer sa limite.\n\n**3. Relance**\nQue devient le raisonnement si l’on remplace \\(u_0\\in[0,1]\\) par une condition initiale quelconque ? Préciser les étapes à reprendre.\n\n*Sujet d’exemple : à vérifier et adapter au programme de la classe.*"};
    save();go("colles");renderColleView();
   }
   return;
  }
  const contextAtSend=activeTutorContext;
  const requestHeaders={"Content-Type":"application/json"};const authToken=window.Maths2Account?.accessToken;if(authToken)requestHeaders.Authorization="Bearer "+authToken;
  const exerciseContext=["exercise","proof_review_exercise"].includes(contextAtSend?.type)?contextAtSend:null;
  const reviewInstructions=contextAtSend?.type==="proof_review_exercise"?PROOF.INSTRUCTIONS:contextAtSend?.type==="intelligent_exam"?"\n\nLe sujet doit être original, cohérent, autonome, sans ambiguïté et de longueur compatible avec 2 pages maximum. Ne donne pas le corrigé.":contextAtSend?.type==="colle"?"\n\nLe sujet doit être conforme à une colle de CPGE Sup/Spé : hypothèses explicites, questions progressives, une question de cours à démontrer, un exercice principal et une relance, sans corrigé.":contextAtSend?.type==="colle_correction"?"\n\nÉvalue la maîtrise des définitions, la rigueur, la qualité des justifications et la progression orale. Signale la première erreur et les trois axes de progrès.":"";
  const requestText=modes[activeMode]+(contextAtSend?"\n\nContexte pédagogique : "+JSON.stringify(contextAtSend)+". Adapte ton explication à ce cours ou à cet exercice, ainsi qu’au niveau indiqué.":"")+reviewInstructions+"\n\nConsignes de rigueur : annoncer les hypothèses avant chaque théorème ; vérifier toutes les hypothèses ; distinguer implication et équivalence ; justifier chaque calcul ; ne jamais inventer un résultat. Adapter le vocabulaire au niveau Terminale, L1, L2, Sup ou Spé indiqué par l’étudiant. En cas d’incertitude, le signaler.\n\nDemande de l’étudiant : "+outgoing;
  const res=await fetch(endpoint,{method:"POST",headers:requestHeaders,body:JSON.stringify({mode:activeMode,exercise:exerciseContext,context:contextAtSend,messages:chatHistory.slice(-10),text:requestText,image})});
  const raw=await res.text();let data;try{data=JSON.parse(raw)}catch{throw new Error("Réponse non JSON du Worker (HTTP "+res.status+"). "+raw.slice(0,180))}
  if(!res.ok||!data.reply)throw new Error(data.error||"Worker HTTP "+res.status+" : réponse IA invalide.");
  const reply=String(data.reply);$("#chatTyping")?.remove();
  if(contextAtSend?.type==="proof_review_exercise"){
   // Le bilan est affiché progressivement dans l'exercice : la correction n'apparaît pas d'emblée dans le chat.
   chatHistory.push({role:"assistant",text:reply});
   $("#chat").append(renderTutorMessage("Ton bilan MathEvo Proof est prêt. Il s’affiche dans l’exercice, avec les indices avant la correction.","assistant"));
  }else addChat("assistant",reply);
  $("#tutorStatus").textContent="Réponse reçue.";
  if(contextAtSend?.type==="proof_review_exercise"){
   state.proofReviews=Array.isArray(state.proofReviews)?state.proofReviews:[];
   const help=assistFor(contextAtSend.exerciseId);
   state.proofReviews.push({exerciseId:contextAtSend.exerciseId,topic:contextAtSend.topic,reply,createdAt:Date.now(),status:"pending",assisted:help.hints>0||help.solution});
   if(state.proofReviews.length>40)state.proofReviews=state.proofReviews.slice(-40);
   save();go("exercises");openExercise(contextAtSend.exerciseId);
   requestAnimationFrame(()=>$("#proofReport")?.scrollIntoView({behavior:"smooth",block:"start"}));
  }
  if(contextAtSend?.type==="intelligent_exam"){
   state.activeExam={id:"exam-"+Date.now(),source:"ai",title:"Sujet généré · "+contextAtSend.level+" · "+contextAtSend.category,subjectText:reply,level:contextAtSend.level,category:contextAtSend.category,createdAt:Date.now()};
   state.examDraft="";save();go("exams");renderExamView();
  }
  if(["intelligent_exam_correction","exam_photo_correction"].includes(contextAtSend?.type)){
   state.activeExam=state.activeExam||{};state.activeExam.correction=reply;state.activeExam.correctionAt=Date.now();save();go("exams");renderExamView();
  }
  if(contextAtSend?.type==="colle"){
   state.activeColle={id:"colle-"+Date.now(),level:contextAtSend.level,theme:contextAtSend.theme,duration:contextAtSend.duration,subject:reply,createdAt:Date.now()};
   save();go("colles");renderColleView();
  }
  if(contextAtSend?.type==="colle_correction"){
   state.activeColle=state.activeColle||{};state.activeColle.correction=reply;save();go("colles");renderColleView();
  }
 }catch(err){const detail=String(err?.message||err||"Erreur inconnue");$("#chatTyping")?.remove();$("#tutorStatus").textContent="Échec du tuteur : "+detail;addChat("assistant","Je n'ai pas pu joindre le tuteur. Diagnostic : "+detail+". Si le message indique « Failed to fetch », il faut vérifier le déploiement, le DNS ou le CORS du Worker Cloudflare.")}
 finally{$("#sendChat").disabled=false;$("#chatComposer")?.classList.remove("is-sending")}
}
function resizeImage(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const scale=Math.min(1,1500/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=img.width*scale;c.height=img.height*scale;c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL("image/jpeg",.8))};img.onerror=reject;img.src=url})}
function canUsePremiumAI(feature){
 if(DEMO_TUTOR)return true;
 if(window.Maths2Account?.isPremium!==true){$("#accountOpen")?.click();toast(feature+" est réservé à Premium.");return false;}
 if(!window.Maths2Account?.accessToken){$("#accountOpen")?.click();toast("Connecte-toi à ton compte MathEvo pour utiliser l’IA.");return false;}
 return true;
}
function persistStudyState(){
 state.updatedAt=new Date().toISOString();
 try{localStorage.setItem(KEY,JSON.stringify(state));window.Maths2Account?.scheduleSync?.();}
 catch(error){console.warn("Sauvegarde locale impossible",error);toast("Stockage local saturé : exporte une sauvegarde et libère de l’espace.");}
}
function renderNotebook(hostId,key){
 const host=$("#"+hostId);if(!host)return;
 state.notes=state.notes||{};
 const record=state.notes[key]||(state.notes[key]={text:"",pages:[null]});
 if(!Array.isArray(record.pages)||!record.pages.length)record.pages=[null];
 let page=0,drawing=false,last=null,drawingPerformed=false,activeTool="pen",activeColor="#17243a",highlighterColor="#f4d94e";
 let history=[],historyIndex=-1,restoreToken=0,rulerStart=null,rulerBase=null;
 const reviewLabel=key.startsWith("exercise:")?"Valider et envoyer à MathEvo Proof":"Valider et envoyer à l’IA";
 host.innerHTML=
  '<div class="notebook-toolbar">'+
   '<button type="button" class="btn ghost" data-note-prev aria-label="Page précédente" title="Page précédente">←</button>'+
   '<span data-note-page>Page 1 / 1</span>'+
   '<button type="button" class="btn ghost" data-note-next aria-label="Page suivante" title="Page suivante">→</button>'+
   '<button type="button" class="btn ghost" data-note-add>+ Page</button>'+
   '<button type="button" class="btn ghost" data-note-clear>Effacer la page</button>'+
  '</div>'+
  '<textarea class="notebook-text" rows="3" placeholder="Notes textuelles, idées, calculs…"></textarea>'+
  '<p class="notebook-help">Écris au stylet ou au doigt sur la feuille. Choisis un outil ci-dessous pour modifier ton écriture.</p>'+
  '<div class="notebook-drawing-tools" role="toolbar" aria-label="Outils d’écriture">'+
   '<div class="notebook-tool-group" aria-label="Outils">'+
    '<button type="button" class="notebook-tool active" data-note-tool="pen" aria-pressed="true" title="Stylo"><span class="tool-glyph">✎</span><span>Stylo</span></button>'+
    '<button type="button" class="notebook-tool" data-note-tool="highlighter" aria-pressed="false" title="Surligneur"><span class="tool-glyph highlighter-glyph">▰</span><span>Surligneur</span></button>'+
    '<button type="button" class="notebook-tool" data-note-tool="eraser" aria-pressed="false" title="Gomme"><span class="tool-glyph">▱</span><span>Gomme</span></button>'+
    '<button type="button" class="notebook-tool" data-note-tool="ruler" aria-pressed="false" title="Règle : tracer une ligne droite"><span class="tool-glyph">／</span><span>Règle</span></button>'+
   '</div>'+
   '<label class="notebook-color-control"><span>Couleur</span><input type="color" data-note-color value="#17243a" aria-label="Choisir la couleur du stylo"></label>'+
   '<div class="notebook-history-tools" aria-label="Historique">'+
    '<button type="button" class="notebook-tool history-tool" data-note-undo disabled title="Revenir en arrière" aria-label="Revenir en arrière">↶</button>'+
    '<button type="button" class="notebook-tool history-tool" data-note-redo disabled title="Rétablir" aria-label="Rétablir">↷</button>'+
   '</div>'+
  '</div>'+
  '<canvas class="notebook-canvas" width="900" height="1200" aria-label="Page de notes manuscrites"></canvas>'+
  '<div class="notebook-send-row"><button type="button" class="btn primary" data-note-review>'+reviewLabel+'</button><small>La feuille et les notes textuelles seront jointes à l’analyse IA · Premium</small></div>';
 const text=host.querySelector(".notebook-text"),canvas=host.querySelector("canvas"),ctx=canvas.getContext("2d"),status=host.querySelector("[data-note-page]");
 const undoButton=host.querySelector("[data-note-undo]"),redoButton=host.querySelector("[data-note-redo]"),colorInput=host.querySelector("[data-note-color]");
 text.value=record.text||"";
 text.addEventListener("input",()=>{record.text=text.value;persistStudyState();});
 const blankPage=()=>{
  ctx.globalCompositeOperation="source-over";ctx.globalAlpha=1;
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="#e7edf5";ctx.lineWidth=1;
  for(let y=72;y<canvas.height;y+=48){ctx.beginPath();ctx.moveTo(30,y);ctx.lineTo(canvas.width-30,y);ctx.stroke();}
 };
 const savePage=()=>{
  if(drawingPerformed)record.pages[page]=canvas.toDataURL("image/jpeg",.84);
  else record.pages[page]=null;
  persistStudyState();
 };
 const updateHistoryButtons=()=>{
  undoButton.disabled=historyIndex<=0;
  redoButton.disabled=historyIndex<0||historyIndex>=history.length-1;
 };
 const rememberState=()=>{
  history=history.slice(0,historyIndex+1);
  history.push({image:canvas.toDataURL("image/png"),hasContent:drawingPerformed});
  if(history.length>20)history.shift();
  historyIndex=history.length-1;
  updateHistoryButtons();
 };
 const applyHistory=nextIndex=>{
  if(nextIndex<0||nextIndex>=history.length)return;
  historyIndex=nextIndex;
  const snapshot=history[historyIndex],token=++restoreToken,img=new Image();
  img.onload=()=>{
   if(token!==restoreToken)return;
   ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   drawingPerformed=snapshot.hasContent;
   savePage();updateHistoryButtons();
  };
  img.src=snapshot.image;
 };
 const setTool=tool=>{
  activeTool=tool;
  host.querySelectorAll("[data-note-tool]").forEach(button=>{
   const selected=button.dataset.noteTool===tool;
   button.classList.toggle("active",selected);button.setAttribute("aria-pressed",selected?"true":"false");
  });
  canvas.dataset.tool=tool;
  canvas.style.cursor=tool==="ruler"?"crosshair":tool==="eraser"?"cell":"crosshair";
  colorInput.value=tool==="highlighter"?highlighterColor:activeColor;
 };
 const point=event=>{
  const rect=canvas.getBoundingClientRect();
  return {x:(event.clientX-rect.left)*canvas.width/rect.width,y:(event.clientY-rect.top)*canvas.height/rect.height};
 };
 const drawSegment=(from,to)=>{
  ctx.save();ctx.globalCompositeOperation="source-over";ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);
  if(activeTool==="eraser"){ctx.globalAlpha=1;ctx.strokeStyle="#ffffff";ctx.lineWidth=29;}
  else if(activeTool==="highlighter"){ctx.globalAlpha=.34;ctx.strokeStyle=highlighterColor;ctx.lineWidth=25;}
  else{ctx.globalAlpha=1;ctx.strokeStyle=activeColor;ctx.lineWidth=3.2;}
  ctx.stroke();ctx.restore();
 };
 const restore=()=>{
  const token=++restoreToken,data=record.pages[page];
  blankPage();drawingPerformed=typeof data==="string"&&data.startsWith("data:image/");
  const finishRestore=()=>{
   if(token!==restoreToken)return;
   history=[];historyIndex=-1;rememberState();updateHistoryButtons();
  };
  if(drawingPerformed){
   const img=new Image();
   img.onload=()=>{if(token!==restoreToken)return;ctx.drawImage(img,0,0,canvas.width,canvas.height);finishRestore();};
   img.onerror=()=>{drawingPerformed=false;finishRestore();};
   img.src=data;
  }else finishRestore();
  status.textContent="Page "+(page+1)+" / "+record.pages.length;
  host.querySelector("[data-note-prev]").disabled=page===0;
  host.querySelector("[data-note-next]").disabled=page>=record.pages.length-1;
  host.querySelector("[data-note-add]").disabled=record.pages.length>=5;
 };
 host.querySelectorAll("[data-note-tool]").forEach(button=>button.addEventListener("click",()=>setTool(button.dataset.noteTool)));
 colorInput.addEventListener("input",()=>{if(activeTool==="highlighter")highlighterColor=colorInput.value;else activeColor=colorInput.value;});
 undoButton.onclick=()=>applyHistory(historyIndex-1);
 redoButton.onclick=()=>applyHistory(historyIndex+1);
 canvas.addEventListener("pointerdown",event=>{
  if(event.button!==0&&event.pointerType==="mouse")return;
  event.preventDefault();drawing=true;drawingPerformed=true;last=point(event);
  canvas.setPointerCapture(event.pointerId);
  if(activeTool==="ruler"){rulerStart=last;rulerBase=ctx.getImageData(0,0,canvas.width,canvas.height);return;}
  if(activeTool==="pen"||activeTool==="highlighter"){
   drawSegment(last,{x:last.x+.1,y:last.y+.1});
  }else if(activeTool==="eraser"){
   drawSegment(last,{x:last.x+.1,y:last.y+.1});
  }
 });
 canvas.addEventListener("pointermove",event=>{
  if(!drawing)return;
  const p=point(event);
  if(activeTool==="ruler"&&rulerStart&&rulerBase){
   ctx.putImageData(rulerBase,0,0);
   ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.strokeStyle=activeColor;ctx.lineWidth=3.2;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(rulerStart.x,rulerStart.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore();
  }else if(last){drawSegment(last,p);}
  last=p;
 });
 const finish=()=>{
  if(!drawing)return;
  drawing=false;last=null;rulerStart=null;rulerBase=null;
  rememberState();savePage();
 };
 ["pointerup","pointercancel","lostpointercapture"].forEach(name=>canvas.addEventListener(name,finish));
 host.querySelector("[data-note-prev]").onclick=()=>{if(page>0){savePage();page--;restore();}};
 host.querySelector("[data-note-next]").onclick=()=>{if(page<record.pages.length-1){savePage();page++;restore();}};
 host.querySelector("[data-note-add]").onclick=()=>{if(record.pages.length>=5)return;savePage();record.pages.push(null);page=record.pages.length-1;restore();persistStudyState();};
 host.querySelector("[data-note-review]").onclick=()=>sendNotebookToAI(key,record,savePage);
 host.querySelector("[data-note-clear]").onclick=()=>{if(confirm("Effacer le contenu de cette page ?")){record.pages[page]=null;persistStudyState();restore();}};
 restore();setTool("pen");
}
async function composeNotebookPages(record){
 const pages=(record.pages||[]).filter(value=>typeof value==="string"&&value.startsWith("data:image/"));
 if(!pages.length)return null;
 const images=await Promise.all(pages.map(src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Une page de notes n’a pas pu être lue."));img.src=src;})));
 const widths=images.map(img=>Math.min(1100,img.width));
 const heights=images.map((img,index)=>Math.round(img.height*widths[index]/img.width));
 const header=52,gap=36,totalHeight=heights.reduce((sum,value)=>sum+value+header,0)+gap*(images.length-1);
 const maxWidth=Math.max(...widths),scale=Math.min(1,1400/maxWidth,4400/totalHeight);
 const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(maxWidth*scale));canvas.height=Math.max(1,Math.round(totalHeight*scale));
 const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
 let y=0;
 images.forEach((img,index)=>{ctx.fillStyle="#25324a";ctx.font="bold "+Math.max(14,Math.round(24*scale))+"px Arial";ctx.fillText("NOTES — PAGE "+(index+1),18*scale,y+34*scale);y+=header*scale;const width=Math.round(widths[index]*scale),height=Math.round(heights[index]*scale);ctx.drawImage(img,0,y,width,height);y+=height+gap*scale;});
 return canvas.toDataURL("image/jpeg",.8);
}
async function sendNotebookToAI(key,record,saveCurrentPage){
 if(!canUsePremiumAI("L’analyse des notes manuscrites"))return;
 saveCurrentPage();
 const pages=(record.pages||[]).filter(value=>typeof value==="string"&&value.startsWith("data:image/"));
 const writtenText=String(record.text||"").trim();
 if(!pages.length&&!writtenText){toast("Écris quelque chose sur la feuille ou dans le champ de notes avant l’envoi.");return;}
 let image=null;
 try{image=await composeNotebookPages(record);}catch(error){toast(error.message||"Impossible de préparer les notes.");return;}
 const pageSummary=pages.length+" page(s) manuscrite(s)";
 const noteText=writtenText?"\n\nNOTES TEXTUELLES :\n"+writtenText:"";
 if(key.startsWith("exercise:")){
  const id=key.slice("exercise:".length),e=EXERCISES.find(item=>item.id===id);
  if(!e){toast("Exercice introuvable.");return;}
  activeTutorContext={type:"proof_review_exercise",exerciseId:id,topic:e.topic,title:e.title,question:e.question,level:exerciseLevelOf(e),difficulty:e.difficulty,category:e.category,answer:"Voir les notes manuscrites jointes. "+pageSummary+noteText};
  activeMode="proof_review";$$(".mode").forEach(button=>button.classList.toggle("active",button.dataset.mode==="proof_review"));
  $("#chatInput").value="Analyse les notes manuscrites que je viens de prendre pour l’exercice « "+e.title+" ».\n\nÉNONCÉ :\n"+e.question+"\n\n"+pageSummary+noteText+"\n\nFais un bilan structuré : étapes correctes, première erreur ou étape non justifiée, explication précise, correction rigoureuse, erreurs à éviter et trois priorités de travail.";
 }else if(key.startsWith("exam:")){
  const exam=state.activeExam||{};
  activeTutorContext={type:"exam_photo_correction",level:exam.level||$("#examLevel")?.value||"L1",category:exam.category||"Mixte",subject:exam.subjectText||exam.title||"Sujet non fourni."};
  activeMode="exam";$$(".mode").forEach(button=>button.classList.toggle("active",button.dataset.mode==="exam"));
  $("#chatInput").value="Corrige mes notes manuscrites par rapport au sujet de l’examen actif. Sujet : "+activeTutorContext.subject+".\n\n"+pageSummary+noteText+"\n\nÉvalue les réponses, donne un barème indicatif, signale la première erreur de raisonnement, explique les erreurs de calcul ou de rigueur et donne trois priorités de travail.";
  if(exam.subjectImage){try{image=image?await combineExamCopyImages(image):exam.subjectImage;}catch(error){toast("Impossible de joindre le sujet à tes notes : "+error.message);return;}}
 }else if(key.startsWith("colle:")){
  const colle=state.activeColle||{};
  activeTutorContext={type:"colle_correction",level:colle.level||$("#colleLevel")?.value||"Sup",theme:colle.theme||$("#colleTheme")?.value||"Mixte",subject:colle.subject||"Sujet non fourni.",answer:"Voir les notes manuscrites jointes. "+pageSummary+noteText};
  activeMode="exam";$$(".mode").forEach(button=>button.classList.toggle("active",button.dataset.mode==="exam"));
  $("#chatInput").value="Analyse mon brouillon de colle et ma réponse manuscrite. Sujet : "+activeTutorContext.subject+".\n\n"+pageSummary+noteText+"\n\nÉvalue le contenu mathématique, la précision des définitions et théorèmes, la rigueur, la structure de l’exposé, la première erreur éventuelle et trois axes de progrès.";
 }else{toast("Ce carnet ne dispose pas encore d’un mode de correction.");return;}
 chatImage=image;go("tutor");sendChat();
}
function renderProofPriorities(){
 const host=$("#proofPriorities");if(!host)return;
 const items=Object.entries(state.proofPriorities||{}).filter(([,p])=>p?.active!==false).sort((a,b)=>(b[1].createdAt||0)-(a[1].createdAt||0));
 host.hidden=!items.length;
 if(!items.length){host.innerHTML="";return;}
 host.innerHTML='<div class="panel-head"><div><div class="eyebrow">MATHÉVO PROOF</div><h3>Les points à retravailler en priorité</h3></div><span class="tag">SUIVI PERSONNEL</span></div>'+items.map(([id,p])=>{const t=topic(id);return t?'<div class="proof-priority-row"><div><b>'+esc(t.title)+'</b><small>'+esc(t.category)+' · Bilan du '+new Date(p.createdAt).toLocaleDateString("fr-FR")+'</small><p>'+esc(String(p.summary||"").replace(/[#*]/g," ").slice(0,190))+'</p></div><button type="button" class="btn ghost" data-proof-topic="'+esc(id)+'">Reprendre →</button></div>':""}).join("");
 $$("#proofPriorities [data-proof-topic]").forEach(button=>button.onclick=()=>{const ex=EXERCISES.find(item=>item.topic===button.dataset.proofTopic);if(ex){go("exercises");openExercise(ex.id);}else go("courses");});
}
function startExerciseProofReview(id){
 const e=EXERCISES.find(item=>item.id===id);if(!e)return;
 if(!canUsePremiumAI("MathEvo Proof"))return;
 const answer=$("#selfAnswer")?.value.trim()||state.drafts?.[id]||"";
 if(!answer&&!chatImage){toast("Écris ta démarche ou ajoute une photo avant l’envoi.");return;}
 activeTutorContext={type:"proof_review_exercise",exerciseId:id,topic:e.topic,title:e.title,question:e.question,level:exerciseLevelOf(e),difficulty:e.difficulty,category:e.category,answer};
 activeMode="proof_review";$$(".mode").forEach(button=>button.classList.toggle("active",button.dataset.mode==="proof_review"));
 $("#chatInput").value="Analyse ma copie pour l’exercice « "+e.title+" ».\n\nÉNONCÉ :\n"+e.question+"\n\nMA DÉMARCHE :\n"+(answer||"Voir la photo jointe.")+"\n\nFais un bilan structuré : ce qui est juste, première erreur ou étape non justifiée, explication précise, correction rigoureuse, erreurs à ne plus commettre et trois priorités de travail. Ne valide aucune étape sans vérifier les hypothèses.";
 go("tutor");sendChat();
}
function makeExamId(){return "exam-"+Date.now();}
async function combineExamCopyImages(copyImage){
 const subject=state.activeExam?.subjectImage;
 if(!subject)return copyImage;
 const load=data=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=data;});
 const [top,bottom]=await Promise.all([load(subject),load(copyImage)]);
 const width=1400,ratioTop=top.width/top.height,ratioBottom=bottom.width/bottom.height;
 const topH=Math.round(width/ratioTop),bottomH=Math.round(width/ratioBottom),gap=90,scale=Math.min(1,2700/(topH+bottomH+gap));
 const canvas=document.createElement("canvas");canvas.width=Math.round(width*scale);canvas.height=Math.round((topH+bottomH+gap)*scale);
 const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle="#25324a";ctx.font="bold 34px Arial";ctx.fillText("SUJET",24,45);
 ctx.drawImage(top,0,65*scale,canvas.width,topH*scale);
 const y=(65+topH+25)*scale;ctx.fillStyle="#25324a";ctx.font="bold 34px Arial";ctx.fillText("COPIE DE L’ÉTUDIANT",24,y+34);
 ctx.drawImage(bottom,0,y+50*scale,canvas.width,bottomH*scale);
 return canvas.toDataURL("image/jpeg",.82);
}
function submitExamPhoto(){
 if(!canUsePremiumAI("La correction d’une copie photographiée"))return;
 if(!pendingExamCopyImage){toast("Ajoute une photo de ta copie avant l’envoi.");return;}
 activeMode="exam";activeTutorContext={type:"exam_photo_correction",level:state.activeExam?.level||$("#examLevel")?.value||"L1",category:state.activeExam?.category||$("#examCategory")?.value||"Mixte",subject:state.activeExam?.subjectText||state.activeExam?.title||"Sujet non fourni."};
 $("#chatInput").value="Corrige cette copie photographiée par rapport au sujet joint ou décrit dans le contexte. Établis un barème sur 20, attribue les points question par question, distingue erreur de calcul, erreur de méthode et manque de rigueur. Identifie la première étape incorrecte, fournis la correction détaillée et trois priorités de travail.";
 Promise.resolve(state.activeExam?.subjectImage?combineExamCopyImages(pendingExamCopyImage):pendingExamCopyImage).then(combined=>{chatImage=combined;go("tutor");sendChat();}).catch(error=>toast("Impossible de préparer les images : "+error.message));
}
async function importExamSubjectFile(file){
 try{const parsed=await fileToExamImage(file);setActiveExamSubject({source:"imported",title:file.name,image:parsed.image,pages:parsed.pages});$("#examImportStatus").textContent=file.name+" · "+parsed.pages+" page(s)";}
 catch(error){$("#examImportStatus").textContent="Import impossible";toast(error.message||"Impossible de lire ce sujet.");}
}
async function importExamSubjectUrl(){
 const raw=$("#examSubjectUrl")?.value.trim();if(!raw){toast("Colle d’abord un lien direct vers un PDF.");return;}
 let url;try{url=new URL(raw);if(url.protocol!=="https:")throw new Error("Utilise un lien HTTPS.");}catch(error){toast(error.message||"Lien invalide.");return;}
 $("#examImportStatus").textContent="Téléchargement du sujet…";
 try{const response=await fetch(url.href,{mode:"cors"});if(!response.ok)throw new Error("Le site source a répondu HTTP "+response.status+".");const type=response.headers.get("content-type")||"";if(!type.includes("pdf")&&!url.pathname.toLowerCase().endsWith(".pdf"))throw new Error("Le lien ne semble pas pointer vers un PDF.");const blob=await response.blob();const file=new File([blob],"sujet-importé.pdf",{type:"application/pdf"});await importExamSubjectFile(file);}
 catch(error){$("#examImportStatus").textContent="Téléchargement bloqué";toast("Import direct impossible (souvent une protection CORS du site). Télécharge le PDF puis choisis-le avec le bouton d’import. "+error.message);}
}

async function fileToExamImage(file){
 if(file.size>10*1024*1024)throw new Error("Fichier limité à 10 Mo.");
 if(file.type==="application/pdf"||file.name.toLowerCase().endsWith(".pdf")){
  if(!window.pdfjsLib)throw new Error("Le lecteur PDF n’est pas chargé. Réessaie dans quelques secondes.");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
  if(pdf.numPages>2)throw new Error("Le sujet doit contenir 2 pages maximum.");
  const pages=[],widths=[],heights=[];
  for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),v=page.getViewport({scale:1.25});pages.push({page,v});widths.push(v.width);heights.push(v.height);}
  const width=Math.max(...widths),height=heights.reduce((a,b)=>a+b,0),scale=Math.min(1,1800/width,2500/height),canvas=document.createElement("canvas");
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);const ctx=canvas.getContext("2d");let y=0;
  for(const item of pages){const v=item.page.getViewport({scale:1.25*scale});await item.page.render({canvasContext:ctx,viewport:v,transform:[1,0,0,1,0,y]}).promise;y+=v.height;}
  return {image:canvas.toDataURL("image/jpeg",.78),pages:pdf.numPages};
 }
 return {image:await resizeImage(file),pages:1};
}
function setActiveExamSubject(payload){
 state.activeExam={id:makeExamId(),source:payload.source||"imported",title:payload.title||"Sujet importé",subjectImage:payload.image,subjectText:payload.text||"",level:$("#examLevel")?.value||"L1",createdAt:Date.now(),pageCount:payload.pages||1};
 state.examDraft="";const answer=$("#examAnswer");if(answer)answer.value="";
 save();renderExamView();toast("Sujet prêt dans MathEvo.");
}
function renderExamView(){
 const preview=$("#examSubjectPreview");if(preview){preview.hidden=!state.activeExam;preview.innerHTML=state.activeExam?'<div class="exam-preview-head"><b>'+esc(state.activeExam.title||"Sujet actif")+'</b><small>'+esc(state.activeExam.source==="demo"?"Exemple simulé · aucun appel IA":state.activeExam.source==="ai"?"Sujet généré par IA":(state.activeExam.pageCount||1)+" page(s) importée(s)")+'</small></div>'+(state.activeExam.subjectImage?'<img alt="Sujet importé" src="'+state.activeExam.subjectImage+'">':"")+(state.activeExam.subjectText?'<div class="exam-generated-content">'+richText(state.activeExam.subjectText)+'</div>':"")+(state.activeExam.correction?'<details class="exam-correction"><summary>Voir le bilan et la correction IA</summary><div>'+richText(state.activeExam.correction)+'</div></details>':''):'<p class="subtle">Aucun sujet actif. Importe un sujet ou génère un examen blanc ci-dessus.</p>';if(state.activeExam?.subjectText)typeset(preview);}
 const answer=$("#examAnswer");if(answer)answer.value=state.examDraft||"";
 if($("#examNotebook"))renderNotebook("examNotebook","exam:"+(state.activeExam?.id||"draft"));
 ADAPT_UI.renderResultForm(adaptiveContext(),"examResult","exam",state.activeExam);
}
function renderColleView(){
 const host=$("#colleSubject");if(host){host.hidden=!state.activeColle;host.innerHTML=state.activeColle?'<div class="eyebrow">SUJET DE COLLE · '+esc(state.activeColle.level||"Sup")+(state.activeColle.source==="demo"?" · EXEMPLE SIMULÉ":"")+'</div><div>'+richText(state.activeColle.subject||"")+'</div>'+(state.activeColle.correction?'<details class="exam-correction"><summary>Voir l’analyse</summary><div>'+richText(state.activeColle.correction)+'</div></details>':''):'<p class="subtle">Génère un sujet pour afficher ta prochaine colle.</p>';typeset(host);}
 if($("#colleNotebook"))renderNotebook("colleNotebook","colle:"+(state.activeColle?.id||"draft"));
 if($("#colleAnswer"))$("#colleAnswer").value=state.colleDraft||"";
 ADAPT_UI.renderResultForm(adaptiveContext(),"colleResult","colle",state.activeColle);
}
function startColle(){
 if(!canUsePremiumAI("Les colles générées par IA"))return;
 const level=$("#colleLevel").value,theme=$("#colleTheme").value,duration=Number($("#colleDuration").value);
 activeMode="exam";activeTutorContext={type:"colle",level,theme,duration};
 $$(".mode").forEach(button=>button.classList.toggle("active",button.dataset.mode==="exam"));
 $("#chatInput").value="Prépare un sujet de colle de mathématiques niveau "+level+", thème "+theme+", durée "+duration+" minutes. Le sujet doit être irréprochable, avec des énoncés non ambigus, hypothèses explicites, questions progressives, une question de cours à démontrer, un exercice principal et une relance. Donne un barème indicatif, mais ne fournis pas le corrigé. Les questions doivent correspondre à un programme de CPGE et être faisables dans le temps annoncé.";
 go("tutor");sendChat();
}
function submitColle(){
 if(!canUsePremiumAI("L’analyse IA des colles"))return;
 const answer=$("#colleAnswer")?.value.trim()||state.colleDraft||"";
 if(!answer){toast("Rédige ta réponse avant de demander une analyse.");return;}
 activeMode="exam";activeTutorContext={type:"colle_correction",level:state.activeColle?.level||$("#colleLevel").value,theme:state.activeColle?.theme||$("#colleTheme").value,subject:state.activeColle?.subject||"",answer};
 $("#chatInput").value="Évalue ma prestation orale selon les attentes d'une colle de CPGE. Voici le sujet :\n"+activeTutorContext.subject+"\n\nMa réponse :\n"+answer+"\n\nDonne un bilan précis sur le fond, la rigueur, la rédaction orale, la première erreur éventuelle, une correction rigoureuse et trois axes de progrès.";
 go("tutor");sendChat();
}

/* Plus grand écart |f(x)−1| sur ]1−δ,1+δ[ pour x² ou la fonction à saut en 1. */
const LAB_MATH={delta(delta,eps,jump){
 const works=jump?(1+delta)**2<=eps+1e-12:2*delta+delta*delta<=eps+1e-12;
 const best=jump?(eps>1?Math.sqrt(eps)-1:null):Math.sqrt(1+eps)-1;
 const counterexample=works?null:1+(best===null?delta/2:(Math.max(best,0)+delta)/2);
 return {works,best,counterexample};
}};
const LABS={
 sequence:{label:"Nombre de termes",min:3,max:40,step:1,value:12,caption:"Les termes de uₙ=1+1/n se rapprochent de 1 sans jamais l'atteindre.",formula:"\\\\(u_n=1+\\\\frac1n\\\\),\\quad \\lim_{n\\to+\\infty}u_n=1"},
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
   Object.entries(labels).forEach(([deg,label])=>{const a=Number(deg)*Math.PI/180,rr=1.13;let tx=X(rr*Math.cos(a)),ty=Y(rr*Math.sin(a));if(deg==="0")ctx.textAlign="left";else if(deg==="180")ctx.textAlign="right";else ctx.textAlign="center";ctx.fillText(label,tx,ty+3)});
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
function renderProgressOnHome(){renderDashboard()}

const MATHEVO_THEMES={
 default:"radial-gradient(ellipse at 70% -15%,#1a2850 0,transparent 42%),#0b1020",
 ocean:"linear-gradient(135deg,#071b2d 0%,#123d50 48%,#10182c 100%)",
 violet:"linear-gradient(135deg,#21143b 0%,#39245b 48%,#101426 100%)",
 forest:"linear-gradient(135deg,#102b27 0%,#1c453c 48%,#101b28 100%)",
 sunset:"linear-gradient(135deg,#38202e 0%,#563342 48%,#171a30 100%)",
 slate:"linear-gradient(135deg,#222b3b 0%,#303d50 48%,#151d2b 100%)"
};
function applyMathevoTheme(value){
 const selected=Object.prototype.hasOwnProperty.call(MATHEVO_THEMES,value)?value:"default";
 document.body.style.background=MATHEVO_THEMES[selected];
 localStorage.setItem("mathevo_background_v1",selected);
 $$(".theme-swatch").forEach(button=>button.classList.toggle("active",button.dataset.theme===selected));
}
function initThemePicker(){
 const saved=localStorage.getItem("mathevo_background_v1")||"default";
 applyMathevoTheme(saved);
 const modal=$("#themeModal");
 if(!modal)return;
 $("#themeOpen").onclick=()=>{modal.hidden=false;};
 $("#themeClose").onclick=()=>{modal.hidden=true;};
 modal.addEventListener("click",event=>{if(event.target===modal)modal.hidden=true;});
 document.addEventListener("keydown",event=>{if(event.key==="Escape")modal.hidden=true;});
 $$(".theme-swatch").forEach(button=>button.onclick=()=>applyMathevoTheme(button.dataset.theme));
 $("#themeReset").onclick=()=>applyMathevoTheme("default");
}
function init(){
  if(window.__maths20InitDone)return;
  window.__maths20InitDone=true;
 sanitizeImportedState();ensureAdaptive();
 initThemePicker();
 $$("[data-view]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));$$("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
 $("#mobileMenu").onclick=()=>{const opening=!$("#sidebar").classList.contains("open");if(opening){$("#sidebar").classList.add("open");$("#sidebarBackdrop").classList.add("visible");document.body.classList.add("sidebar-open");}else closeMobileSidebar();};
 $("#sidebarBackdrop").onclick=closeMobileSidebar;
 $$("[data-review-category]").forEach(b=>b.onclick=()=>{activeReviewCategory=b.dataset.reviewCategory;activeReviewLevel=null;renderReviewStart();animateContent($("#reviewTopicsView"));});
 $("#reviewBackThemes").onclick=()=>{activeReviewCategory=null;activeReviewLevel=null;renderReviewStart();};
 $("#reviewBackModes").onclick=()=>renderReviewStart();
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMobileSidebar();});
 $("#resetData").onclick=()=>{if(confirm("Effacer toute la progression locale de MathEvo ?")){state=blank();ensureAdaptive();save();go("home");toast("Progression réinitialisée.")}};
 $("#exportData").onclick=()=>{
  const payload={app:"MathEvo",version:1,exportedAt:new Date().toISOString(),state};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="mathevo-sauvegarde-"+new Date().toISOString().slice(0,10)+".json";
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast("Sauvegarde téléchargée.");
 };
 $("#importData").onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
   const payload=JSON.parse(await file.text()),incoming=payload.state||payload;
   if(!incoming||typeof incoming!=="object"||Array.isArray(incoming)||!Array.isArray(incoming.solved)||!incoming.attempts||typeof incoming.attempts!=="object"||!incoming.reviews||typeof incoming.reviews!=="object")throw new Error("Format de sauvegarde non reconnu.");
   if(!confirm("Importer cette sauvegarde et remplacer la progression actuellement enregistrée sur cet appareil ?"))return;
   state={...blank(),...incoming,drafts:incoming.drafts&&typeof incoming.drafts==="object"?incoming.drafts:{}};
   sanitizeImportedState();ensureAdaptive();localStorage.setItem(KEY,JSON.stringify(state));renderDashboard();renderCourses();renderExercises();renderProgress();go("home");
   toast("Progression restaurée.");
  }catch(err){toast("Import impossible : "+err.message)}
  finally{e.target.value=""}
 };
 $("#courseSearch").addEventListener("input",()=>{activeTopic=null;activeCourseLevel=null;renderCourses()});
 $$("#courseThemes [data-course-category]").forEach(b=>b.addEventListener("click",()=>{activeCourseCategory=b.dataset.courseCategory;activeCourseLevel=null;activeTopic=null;renderCourses();animateContent($("#courseTopicsView"))}));
 $("#courseBackThemes").onclick=()=>{if(activeCourseLevel){activeCourseLevel=null;activeTopic=null;renderCourses();animateContent($("#courseList"));}else{activeCourseCategory=null;activeTopic=null;$("#courseSearch").value="";renderCourses();animateContent($("#courseThemes"));}};
 $("#exerciseBackThemes").onclick=()=>{activeExerciseDifficulty=null;activeExercise=null;activeExerciseStage=(activeExerciseLevel==="L1"||activeExerciseLevel==="Prépa")?"actions":"categories";$(".exercise-layout").classList.remove("exercise-open");renderExercises();animateContent(activeExerciseStage==="actions"?$("#exerciseStudyActions"):$("#exerciseThemes"))};
  // Les catégories sont gérées par délégation globale pour rester actives après les rerendus.
 $("#exerciseTopicBack").onclick=()=>{activeExerciseDifficulty=null;activeExercise=null;$(".exercise-layout").classList.remove("exercise-open");renderExercises();animateContent($("#exerciseTopicList"))};
 $$("[data-study-back]").forEach(b=>b.onclick=()=>{go("exercises");renderExercises();animateContent($("#exerciseLevelPicker"))});
 ["exerciseSearch","exerciseDifficulty"].forEach(id=>$("#"+id).addEventListener("input",renderExercises));
 $("#tutorModes").onclick=e=>{const b=e.target.closest("[data-mode]");if(!b)return;activeMode=b.dataset.mode;$$(".mode").forEach(x=>x.classList.toggle("active",x===b));$("#tutorStatus").textContent="Mode sélectionné : "+b.textContent};
 $("#sendChat").onclick=sendChat;$("#chatInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendChat()}});
 $("#clearChat").onclick=()=>{chatHistory=[];activeTutorContext=null;$("#chat").innerHTML='<div class="chat-welcome"><span>✳</span><h3>Nouvelle discussion</h3><p>Sur quoi souhaites-tu travailler ?</p></div>'};
 $("#tutorImage").onchange=async e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>8*1024*1024){toast("Fichier limité à 8 Mo.");e.target.value="";return}try{if(f.type==="application/pdf"||f.name.toLowerCase().endsWith(".pdf")){if(window.Maths2Account?.isPremium!==true&&!DEMO_TUTOR){$("#accountOpen")?.click();e.target.value="";toast("L’import et la correction de sujets PDF sont réservés à Premium.");return}if(!window.pdfjsLib)throw new Error("Le lecteur PDF n’est pas chargé. Réessaie dans quelques secondes.");window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";const pdf=await window.pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;if(pdf.numPages>2)throw new Error("Le sujet doit contenir 2 pages maximum.");const pages=[];let totalHeight=0,maxWidth=0;for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n),viewport=page.getViewport({scale:1.3});pages.push(page);totalHeight+=viewport.height;maxWidth=Math.max(maxWidth,viewport.width)}const scale=Math.min(1,1800/maxWidth,2600/totalHeight),canvas=document.createElement("canvas");canvas.width=Math.round(maxWidth*scale);canvas.height=Math.round(totalHeight*scale);const ctx=canvas.getContext("2d");let y=0;for(const page of pages){const vp=page.getViewport({scale:1.3*scale});await page.render({canvasContext:ctx,viewport:vp,transform:[1,0,0,1,0,y]}).promise;y+=vp.height}chatImage=canvas.toDataURL("image/jpeg",.78);$("#uploadName").textContent=f.name+" · "+pdf.numPages+" page(s) · prêt";$("#chatInput").value="Analyse ce sujet d’établissement et corrige directement chaque question avec une solution rigoureuse, en indiquant les erreurs classiques et les points de méthode.";activeMode="proof_review";$$(".mode").forEach(b=>b.classList.toggle("active",b.dataset.mode==="proof_review"))}else{chatImage=await resizeImage(f);$("#uploadName").textContent=f.name+" · prête"}}catch(err){chatImage=null;$("#uploadName").textContent="Aucun fichier joint";toast(err.message||"Lecture du fichier impossible.");e.target.value=""}};
 $("#visualBackThemes").onclick=()=>{activeVisualCategory=null;activeVisualLevel=null;activeVisualChapter=null;renderVisualLibrary()};
 $("#visualBackLevels").onclick=()=>{activeVisualLevel=null;activeVisualChapter=null;renderVisualLibrary()};
 $("#visualBackChapters").onclick=()=>{activeVisualChapter=null;renderVisualLibrary()};
 $("#visualBackCards").onclick=closeVisualDetail;
 const labSelect=$("#labType");if(labSelect){const seen=new Set();[...labSelect.options].forEach(option=>{if(seen.has(option.value))option.remove();else seen.add(option.value)});labType=labSelect.value||"derivative";}labSelect.onchange=()=>{labType=labSelect.value;labSetup()};$("#labSlider").oninput=()=>{if(labType==="surface3d")labRotationY=Number($("#labSlider").value)*Math.PI/180;drawLab()};$("#surfaceFunction").onchange=()=>{updateSurfaceMeta();typeset($("#labFormula"));renderLabGuide();drawLab()};$("#labAnimate").onclick=toggleComplexAnimation;initManimLibrary();
 const labCanvas=$("#labCanvas");labCanvas.addEventListener("pointerdown",e=>{if(labType!=="surface3d"&&labType!=="complex3d")return;labDragging={x:e.clientX,y:e.clientY};labCanvas.setPointerCapture(e.pointerId)});labCanvas.addEventListener("pointermove",e=>{if(!labDragging)return;const dx=e.clientX-labDragging.x,dy=e.clientY-labDragging.y;labDragging={x:e.clientX,y:e.clientY};labRotationY+=dx*.009;labRotationX=Math.max(.15,Math.min(1.45,labRotationX+dy*.007));if(labType==="surface3d")$("#labSlider").value=Math.round(labRotationY*180/Math.PI);drawLab()});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>labCanvas.addEventListener(ev,()=>{labDragging=null}));
 window.addEventListener("resize",()=>{if($("#view-visuals")?.classList.contains("active"))drawLab()});
 if(state.lastDay!==new Date().toDateString()){const yesterday=new Date(Date.now()-86400000).toDateString();state.streak=state.lastDay===yesterday?state.streak+1:1;state.lastDay=new Date().toDateString();save()}
 $("#startIntelligentExam")?.addEventListener("click",startIntelligentExam);
 $("#submitIntelligentExam")?.addEventListener("click",submitIntelligentExam);
 $("#importExamUrl")?.addEventListener("click",importExamSubjectUrl);
 $("#examSubjectFile")?.addEventListener("change",event=>{const file=event.target.files?.[0];if(file)importExamSubjectFile(file);event.target.value="";});
 $("#examAnswer")?.addEventListener("input",event=>{state.examDraft=event.target.value;persistStudyState();});
 $("#examCopyFile")?.addEventListener("change",async event=>{const file=event.target.files?.[0];if(!file)return;if(file.size>8*1024*1024){toast("Photo limitée à 8 Mo.");event.target.value="";return;}try{pendingExamCopyImage=await resizeImage(file);$("#examCopyStatus").textContent=file.name+" · prête";}catch(error){pendingExamCopyImage=null;toast("Impossible de lire cette photo.");}});
 $("#submitExamPhoto")?.addEventListener("click",submitExamPhoto);
 $("#generateColle")?.addEventListener("click",startColle);
 $("#colleAnswer")?.addEventListener("input",event=>{state.colleDraft=event.target.value;persistStudyState();});
 $("#submitColle")?.addEventListener("click",submitColle);
 renderDashboard();renderCourses();renderExercises();renderProgress();go("home");typeset(document.body);
 if("serviceWorker" in navigator){navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>reg.update()).catch(()=>{});}
}
// Délégation globale pour les cartes Analyse / Algèbre.
document.addEventListener("click",event=>{
 const visualCategory=event.target.closest("#visualThemes [data-visual-category]");
 if(visualCategory){activeVisualCategory=visualCategory.dataset.visualCategory;activeVisualLevel=null;activeVisualChapter=null;activeVisualId=null;renderVisualLibrary();animateContent($("#visualLevelsView"));return;}
 const visualLevel=event.target.closest("[data-visual-level]");
 if(visualLevel){activeVisualLevel=visualLevel.dataset.visualLevel;activeVisualChapter=null;activeVisualId=null;renderVisualLibrary();animateContent($("#visualCardsView"));return;}
 const visualChapter=event.target.closest("[data-visual-chapter]");
 if(visualChapter){activeVisualChapter=visualChapter.dataset.visualChapter;activeVisualId=null;renderVisualLibrary();animateContent($("#visualizationsView"));return;}
 const visualCard=event.target.closest("[data-visual-id]");
 if(visualCard){openVisual(visualCard.dataset.visualId);return;}
 const levelCard=event.target.closest("#exerciseLevelPicker [data-ex-level]");
 if(levelCard){activeExerciseLevel=levelCard.dataset.exLevel;activeExerciseTrack=null;activeExerciseCategory=null;activeExerciseDifficulty=null;activeExercise=null;activeExerciseStage=activeExerciseLevel==="Prépa"?"track":"categories";renderExercises();animateContent(activeExerciseStage==="track"?$("#exerciseTrackPicker"):$("#exerciseThemes"));return;}
 const trackCard=event.target.closest("#exerciseTrackPicker [data-ex-track]");
 if(trackCard){activeExerciseTrack=trackCard.dataset.exTrack;activeExerciseCategory=null;activeExerciseDifficulty=null;activeExercise=null;activeExerciseStage="categories";renderExercises();animateContent($("#exerciseThemes"));return;}
 const categoryCard=event.target.closest("#exerciseThemes [data-ex-category]");
 if(categoryCard){activeExerciseCategory=categoryCard.dataset.exCategory;activeExerciseDifficulty=null;activeExercise=null;activeExerciseStage=activeExerciseLevel==="Terminale"?"browser":"actions";renderExercises();animateContent(activeExerciseStage==="browser"?$("#exerciseTopicsView"):$("#exerciseStudyActions"));return;}
 const directExam=event.target.closest("#exerciseThemes [data-ex-open-exams]");
 if(directExam){openStudySubview("exams");return;}
 const studyBackLevels=event.target.closest("[data-ex-back-levels]");
 if(studyBackLevels){if(activeExerciseStage==="categories"&&activeExerciseLevel==="Prépa"){activeExerciseCategory=null;activeExerciseStage="track";}else{activeExerciseLevel=null;activeExerciseTrack=null;activeExerciseCategory=null;activeExerciseStage="levels";}activeExerciseDifficulty=null;activeExercise=null;renderExercises();animateContent(activeExerciseStage==="track"?$("#exerciseTrackPicker"):$("#exerciseLevelPicker"));return;}
 const studyBackCategories=event.target.closest("[data-ex-back-categories]");
 if(studyBackCategories){activeExerciseStage="categories";activeExerciseDifficulty=null;activeExercise=null;renderExercises();animateContent($("#exerciseThemes"));return;}
 const studyAction=event.target.closest("#exerciseStudyActions [data-study-action]");
 if(studyAction){const action=studyAction.dataset.studyAction;if(action==="exercises"){activeExerciseStage="browser";activeExerciseDifficulty=null;activeExercise=null;$("#exerciseSearch").value="";renderExercises();animateContent($("#exerciseTopicsView"));}else openStudySubview(action);return;}
});
document.addEventListener("maths2:profile-updated",()=>renderDashboard());
document.addEventListener("maths2:subscription-updated",()=>{if(state.adaptive)renderDashboard();if($("#view-exercises")?.classList.contains("active"))renderExercises();if($("#view-progress")?.classList.contains("active"))renderProgress();});
 document.addEventListener("DOMContentLoaded",init);
})();