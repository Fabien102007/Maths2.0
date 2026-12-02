/* Mathevo Cloudflare Worker — auth-protected Stripe + feedback API.
   Secrets/configuration à définir dans les variables d'environnement Cloudflare:
   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
   STRIPE_SECRET_KEY, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_ANNUAL, STRIPE_WEBHOOK_SECRET, APP_URL, ALLOWED_ORIGIN.
*/
// Statuts pour lesquels un abonnement existe déjà : un second achat provoquerait un double débit.
const OPEN_STATUSES=["active","trialing","past_due","unpaid","incomplete","paused"];
const ACTIVE_STATUSES=["active","trialing"];
// Erreur dont le message peut être montré à l'utilisateur. Toute autre erreur reste dans les journaux.
class PublicError extends Error{constructor(message,status=400){super(message);this.status=status;}}
// Une origine ne contient pas de chemin ; sans configuration, aucune origine n'est autorisée.
const allowedOrigin=env=>{try{return new URL(env.ALLOWED_ORIGIN||env.APP_URL).origin}catch{return "null"}};
const cors=(env)=>({"Access-Control-Allow-Origin":allowedOrigin(env),"Access-Control-Allow-Headers":"Authorization,Content-Type,Stripe-Signature","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Vary":"Origin"});
const json=(data,status=200,env={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json",...cors(env)}});
const withQuery=(address,key,value)=>{const url=new URL(address);url.searchParams.set(key,value);return url.toString();};
// Plafond de taille des corps JSON et limitation de débit par utilisateur (au mieux, par instance du Worker).
const MAX_BODY=16*1024;
async function readJson(request){
 const declared=Number(request.headers.get("Content-Length")||0);
 if(declared>MAX_BODY)throw new PublicError("Requête trop volumineuse.",413);
 const text=await request.text();
 if(text.length>MAX_BODY)throw new PublicError("Requête trop volumineuse.",413);
 try{return JSON.parse(text||"{}")}catch{return {}}
}
const hits=new Map();
function rateLimit(key,max,windowMs){
 const now=Date.now(),recent=(hits.get(key)||[]).filter(t=>now-t<windowMs);
 if(recent.length>=max){hits.set(key,recent);throw new PublicError("Trop de requêtes. Réessaie dans quelques minutes.",429);}
 recent.push(now);hits.set(key,recent);
 if(hits.size>5000)for(const [k,v] of hits)if(!v.length||now-v[v.length-1]>windowMs)hits.delete(k);
}
async function userFromRequest(request,env){
 const token=(request.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
 if(!token)throw new PublicError("Authentification requise.",401);
 const r=await fetch(env.SUPABASE_URL+"/auth/v1/user",{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:"Bearer "+token}});
 if(!r.ok)throw new PublicError("Session invalide ou expirée.",401);
 return await r.json();
}
async function db(env,path,options={}){
 const r=await fetch(env.SUPABASE_URL+"/rest/v1/"+path,{...options,headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"Content-Type":"application/json",Prefer:"resolution=merge-duplicates,return=representation",...(options.headers||{})}});
 const t=await r.text();if(!r.ok)throw new Error("Erreur base de données: "+t);return t?JSON.parse(t):null;
}
async function stripe(env,path,body){
 const r=await fetch("https://api.stripe.com/v1/"+path,{method:"POST",headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY,"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(body)});
 const data=await r.json();if(!r.ok)throw new Error("Erreur Stripe : "+(data.error?.message||r.status));return data;
}
// L'état de référence est toujours relu chez Stripe : l'ordre ou la répétition des webhooks est alors sans effet.
async function readSubscription(env,id){
 const r=await fetch("https://api.stripe.com/v1/subscriptions/"+encodeURIComponent(id),{headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY}});
 const data=await r.json().catch(()=>null);
 if(!r.ok||!data||typeof data.status!=="string")throw new Error("Lecture de l'abonnement impossible (HTTP "+r.status+").");
 return data;
}
async function syncSubscription(env,userId,subscriptionId,customerId){
 const sub=await readSubscription(env,subscriptionId);
 const stored=(await db(env,"user_subscriptions?select=stripe_subscription_id,status&user_id=eq."+encodeURIComponent(userId)))?.[0];
 // Un ancien abonnement terminé ne doit pas remplacer un abonnement actif plus récent.
 if(stored&&stored.stripe_subscription_id!==subscriptionId&&ACTIVE_STATUSES.includes(stored.status)&&!ACTIVE_STATUSES.includes(sub.status))return;
 const end=sub.current_period_end||sub.items?.data?.[0]?.current_period_end;
 await db(env,"user_subscriptions?on_conflict=user_id",{method:"POST",body:JSON.stringify({user_id:userId,stripe_customer_id:customerId||sub.customer,stripe_subscription_id:subscriptionId,status:sub.status,price_id:sub.items?.data?.[0]?.price?.id||null,current_period_end:end?new Date(end*1000).toISOString():null,updated_at:new Date().toISOString()})});
}
async function verifyStripe(request,secret,body){
 const sig=request.headers.get("Stripe-Signature")||"";
 const parts=sig.split(",").map(x=>x.trim().split("="));
 const timestamp=parts.find(([key])=>key==="t")?.[1];
 const signatures=parts.filter(([key])=>key==="v1").map(([,value])=>value);
 if(!timestamp||!signatures.length||!secret)return false;
 if(Math.abs(Date.now()/1000-Number(timestamp))>300)return false;
 const encoder=new TextEncoder(),key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const digest=await crypto.subtle.sign("HMAC",key,encoder.encode(timestamp+"."+body));
 const hex=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
 // Comparaison à durée constante.
 return signatures.some(signature=>{if(signature.length!==hex.length)return false;let difference=0;for(let i=0;i<hex.length;i++)difference|=signature.charCodeAt(i)^hex.charCodeAt(i);return difference===0;});
}
export default {
 async fetch(request,env){
  if(request.method==="OPTIONS")return new Response(null,{headers:cors(env)});
  const url=new URL(request.url);
  try{
   if(url.pathname==="/api/stripe-webhook"&&request.method==="POST"){
    const body=await request.text();
    if(!await verifyStripe(request,env.STRIPE_WEBHOOK_SECRET,body))return json({error:"Signature webhook invalide."},400,env);
    const event=JSON.parse(body),obj=event.data.object;
    if(["checkout.session.completed","customer.subscription.updated","customer.subscription.deleted"].includes(event.type)){
      const userId=obj.client_reference_id||obj.metadata?.supabase_user_id;
      const subscriptionId=event.type==="checkout.session.completed"?obj.subscription:obj.id;
      // En cas d'échec, la réponse d'erreur fait renvoyer l'évènement par Stripe : rien n'est supposé actif.
      if(userId&&subscriptionId)await syncSubscription(env,userId,subscriptionId,obj.customer);
    }
    return json({received:true},200,env);
   }
   if(url.pathname==="/api/checkout"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    rateLimit("checkout:"+user.id,5,10*60*1000);
    const payload=await readJson(request);
    const plan=payload.plan==="annual"?"annual":payload.plan==="monthly"||!payload.plan?"monthly":null;
    if(!plan)throw new PublicError("Formule invalide. Choisis mensuel ou annuel.");
    const priceId=plan==="annual"?env.STRIPE_PRICE_ANNUAL:env.STRIPE_PRICE_MONTHLY;
    if(!priceId)throw new PublicError("Cette formule n'est pas encore disponible.",503);
    const rows=await db(env,"user_subscriptions?select=stripe_customer_id,status&user_id=eq."+encodeURIComponent(user.id));
    const existing=rows?.[0];
    if(existing&&OPEN_STATUSES.includes(existing.status)){
      return json({error:"Un abonnement existe déjà sur ce compte. Utilise « Gérer mon abonnement » pour le modifier ou régler un paiement."},409,env);
    }
    let customer=existing?.stripe_customer_id;
    if(!customer){const c=await stripe(env,"customers",{email:user.email,"metadata[supabase_user_id]":user.id});customer=c.id;}
    const s=await stripe(env,"checkout/sessions",{mode:"subscription",customer, "line_items[0][price]":priceId,"line_items[0][quantity]":"1",success_url:withQuery(env.APP_URL,"payment","success"),cancel_url:withQuery(env.APP_URL,"payment","cancelled"),client_reference_id:user.id,"metadata[supabase_user_id]":user.id,"subscription_data[metadata][supabase_user_id]":user.id});
    return json({url:s.url},200,env);
   }
   if(url.pathname==="/api/subscription"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    const rows=await db(env,"user_subscriptions?select=status,current_period_end,stripe_customer_id&user_id=eq."+encodeURIComponent(user.id));
    const row=rows?.[0];
    return json({active:!!row&&ACTIVE_STATUSES.includes(row.status),status:row?.status||"inactive",currentPeriodEnd:row?.current_period_end||null,manageable:!!row?.stripe_customer_id},200,env);
   }
   if(url.pathname==="/api/ai-entitlement"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    const rows=await db(env,"user_subscriptions?select=status&user_id=eq."+encodeURIComponent(user.id));
    const row=rows?.[0];
    return json({active:!!row&&ACTIVE_STATUSES.includes(row.status)},200,env);
   }
   if(url.pathname==="/api/portal"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    const rows=await db(env,"user_subscriptions?select=stripe_customer_id&user_id=eq."+encodeURIComponent(user.id));
    const customer=rows?.[0]?.stripe_customer_id;
    if(!customer)throw new PublicError("Aucun abonnement Stripe associé à ce compte.",404);
    const p=await stripe(env,"billing_portal/sessions",{customer,return_url:env.APP_URL});
    return json({url:p.url},200,env);
   }
   if(url.pathname==="/api/feedback"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    rateLimit("feedback:"+user.id,5,10*60*1000);
    const data=await readJson(request);
    if(!["bug","cours","exercice","visualisation","idee","autre"].includes(data.category)||typeof data.message!=="string"||data.message.trim().length<5||data.message.length>4000)throw new PublicError("Retour incomplet ou invalide.");
    await db(env,"beta_feedback",{method:"POST",body:JSON.stringify({user_id:user.id,category:data.category,rating:Math.min(5,Math.max(1,Number(data.rating)||3)),message:data.message.trim()})});
    return json({ok:true},200,env);
   }
   return json({error:"Route inconnue."},404,env);
  }catch(e){
   if(e instanceof PublicError)return json({error:e.message},e.status,env);
   console.error(e);
   return json({error:"Le service a rencontré une erreur. Réessaie plus tard."},500,env);
  }
 }
};