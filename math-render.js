/* Rendu des textes et des formules (MathJax). Aucune dépendance à l'état de l'application. */
(() => {
"use strict";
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

window.MathEvoRender=Object.freeze({esc,mathifyTextNodes,typeset,typesetExercise,richText,lessonText,proofMarkup,exerciseRichText});
})();
