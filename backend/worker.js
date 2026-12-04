/* Mathevo Cloudflare Worker — auth-protected Stripe + feedback API.
   Secrets/configuration à définir dans les variables d'environnement Cloudflare:
   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
   STRIPE_SECRET_KEY, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_ANNUAL, STRIPE_WEBHOOK_SECRET,
   TUTOR_INTERNAL_SECRET, APP_URL, ALLOWED_ORIGIN.
   ALLOW_TEST_MODE="true" uniquement pendant les essais : sans elle, une clé Stripe de test n'accorde rien.
*/
// Statuts pour lesquels un abonnement existe déjà : un second achat provoquerait un double débit.
const OPEN_STATUSES=["active","trialing","past_due","unpaid","incomplete","paused"];
const ACTIVE_STATUSES=["active","trialing"];
const FREE_MESSAGES=20;
// Comparaison à durée constante.
const sameText=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;};
// Si un webhook de fin d'abonnement se perd, l'accès ne reste pas ouvert indéfiniment.
const GRACE_MS=3*86400000;
// Les cartes de test sont publiques : en mode test, personne n'obtient Premium sauf autorisation explicite.
const testBlocked=env=>/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY||"")&&env.ALLOW_TEST_MODE!=="true";
const knownPrices=env=>[env.STRIPE_PRICE_MONTHLY,env.STRIPE_PRICE_ANNUAL].filter(Boolean);
// Premium = statut actif ET un de nos deux tarifs ET échéance non dépassée. En cas de doute : refus.
const entitled=(env,row)=>{
 if(testBlocked(env)||!row||!ACTIVE_STATUSES.includes(row.status))return false;
 if(!knownPrices(env).includes(row.price_id))return false;
 const end=Date.parse(row.current_period_end);
 return Number.isFinite(end)&&end+GRACE_MS>Date.now();
};
const subscriptionRow=async(env,userId)=>(await db(env,"user_subscriptions?select=status,price_id,current_period_end,stripe_customer_id&user_id=eq."+encodeURIComponent(userId)))?.[0];
// Erreur dont le message peut être montré à l'utilisateur. Toute autre erreur reste dans les journaux.
class PublicError extends Error{constructor(message,status=400){super(message);this.status=status;}}
// Une origine ne contient pas de chemin ; sans configuration, aucune origine n'est autorisée.
const allowedOrigin=env=>{try{return new URL(env.ALLOWED_ORIGIN||env.APP_URL).origin}catch{return "null"}};
// Limite par utilisateur (liaison « Rate Limiting » de Cloudflare, facultative).
const rateLimited=async(env,key)=>{if(!env.API_RATE_LIMITER)return false;const{success}=await env.API_RATE_LIMITER.limit({key});return !success;};
const cors=(env)=>({"Access-Control-Allow-Origin":allowedOrigin(env),"Access-Control-Allow-Headers":"Authorization,Content-Type,Stripe-Signature,X-Tutor-Internal-Secret","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Vary":"Origin"});
const json=(data,status=200,env={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json",...cors(env)}});
const withQuery=(address,key,value)=>{const url=new URL(address);url.searchParams.set(key,value);return url.toString();};
async function userFromRequest(request,env,limited=true){
 const token=(request.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
 if(!token)throw new PublicError("Authentification requise.",401);
 const r=await fetch(env.SUPABASE_URL+"/auth/v1/user",{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:"Bearer "+token}});
 if(!r.ok)throw new PublicError("Session invalide ou expirée.",401);
 const user=await r.json();
 if(limited&&user?.id&&await rateLimited(env,user.id))throw new PublicError("Trop de requêtes. Réessaie dans une minute.",429);
 return user;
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
 // L'abonnement doit appartenir à cet utilisateur : celui qu'indique Stripe fait foi.
 if(sub.metadata?.supabase_user_id&&sub.metadata.supabase_user_id!==userId)return;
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
    if(["checkout.session.completed","customer.subscription.created","customer.subscription.updated","customer.subscription.deleted","customer.subscription.paused","customer.subscription.resumed"].includes(event.type)){
      const userId=obj.client_reference_id||obj.metadata?.supabase_user_id;
      const subscriptionId=event.type==="checkout.session.completed"?obj.subscription:obj.id;
      // En cas d'échec, la réponse d'erreur fait renvoyer l'évènement par Stripe : rien n'est supposé actif.
      if(userId&&subscriptionId)await syncSubscription(env,userId,subscriptionId,obj.customer);
    }
    return json({received:true},200,env);
   }
   if(url.pathname==="/api/checkout"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    if(testBlocked(env))throw new PublicError("L'abonnement n'est pas encore ouvert.",503);
    const payload=await request.json().catch(()=>({}));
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
    const row=await subscriptionRow(env,user.id);
    return json({active:entitled(env,row),status:row?.status||"inactive",currentPeriodEnd:row?.current_period_end||null,manageable:!!row?.stripe_customer_id},200,env);
   }
   if(url.pathname==="/api/ai-entitlement"&&request.method==="POST"){
    const user=await userFromRequest(request,env,false);
    return json({active:entitled(env,await subscriptionRow(env,user.id))},200,env);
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
    const user=await userFromRequest(request,env),data=await request.json().catch(()=>({}));
    if(!["bug","cours","exercice","visualisation","idee","autre"].includes(data.category)||typeof data.message!=="string"||data.message.trim().length<5||data.message.length>4000)throw new PublicError("Retour incomplet ou invalide.");
    await db(env,"beta_feedback",{method:"POST",body:JSON.stringify({user_id:user.id,category:data.category,rating:Math.min(5,Math.max(1,Number(data.rating)||3)),message:data.message.trim()})});
    return json({ok:true},200,env);
   }
   // Quota des messages gratuits du tuteur : routes réservées au serveur du tuteur.
   const quota=url.pathname.match(/^\/api\/ai-quota\/(reserve|release|status)$/);
   if(quota&&request.method==="POST"){
    if(!env.TUTOR_INTERNAL_SECRET||!sameText(request.headers.get("X-Tutor-Internal-Secret")||"",env.TUTOR_INTERNAL_SECRET))return json({error:"Accès interne refusé."},403,env);
    const userId=(await request.json().catch(()=>({}))).user_id;
    if(typeof userId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId))return json({error:"Identifiant utilisateur invalide."},400,env);
    if(quota[1]==="status"){
     const used=Number((await db(env,"ai_message_usage?select=messages_used&user_id=eq."+encodeURIComponent(userId)))?.[0]?.messages_used??0);
     return json({ok:true,messagesUsed:used,remaining:Math.max(0,FREE_MESSAGES-used),allowed:used<FREE_MESSAGES},200,env);
    }
    const count=await db(env,"rpc/"+(quota[1]==="reserve"?"reserve_ai_message":"release_ai_message"),{method:"POST",body:JSON.stringify({p_user_id:userId})});
    if(quota[1]==="release")return json({ok:true},200,env);
    return json({allowed:Number.isInteger(count),messagesUsed:count,remaining:Number.isInteger(count)?Math.max(0,FREE_MESSAGES-count):0},200,env);
   }
   return json({error:"Route inconnue."},404,env);
  }catch(e){
   if(e instanceof PublicError)return json({error:e.message},e.status,env);
   console.error(e);
   return json({error:"Le service a rencontré une erreur. Réessaie plus tard."},500,env);
  }
 }
};