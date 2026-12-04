/* Mathevo Cloudflare Worker — auth-protected Stripe + feedback API.
   Secrets/configuration à définir dans les variables d'environnement Cloudflare:
   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET,
   STRIPE_PRICE_MONTHLY (5,99 €, engagement 12 mois), STRIPE_PRICE_MONTHLY_FLEX (6,99 €, sans engagement),
   STRIPE_PRICE_ANNUAL (49,99 €/an, reconduit), STRIPE_PRICE_ANNUAL_FLEX (59,99 €, un an sans reconduction),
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
// Formule choisie dans l'application → variable contenant son tarif Stripe.
const PLANS={monthly_flex:"STRIPE_PRICE_MONTHLY_FLEX",monthly_commit:"STRIPE_PRICE_MONTHLY",annual_flex:"STRIPE_PRICE_ANNUAL_FLEX",annual_commit:"STRIPE_PRICE_ANNUAL"};
const COMMITMENT_MONTHS=12;
const knownPrices=env=>Object.values(PLANS).map(name=>env[name]).filter(Boolean);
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
const cors=(env)=>({"Access-Control-Allow-Origin":allowedOrigin(env),"Access-Control-Allow-Headers":"Authorization,Content-Type,Stripe-Signature,X-Tutor-Internal-Secret","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Vary":"Origin"});
const json=(data,status=200,env={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json",...cors(env)}});
const withQuery=(address,key,value)=>{const url=new URL(address);url.searchParams.set(key,value);return url.toString();};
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
// Portail Stripe sans bouton de résiliation, pour la durée de l'engagement. Créé une seule fois.
async function committedPortal(env){
 const r=await fetch("https://api.stripe.com/v1/billing_portal/configurations?limit=100&active=true",{headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY}});
 const list=await r.json().catch(()=>null);
 if(!r.ok||!Array.isArray(list?.data))throw new Error("Lecture des portails Stripe impossible (HTTP "+r.status+").");
 const found=list.data.find(c=>c.metadata?.mathevo==="committed");
 if(found)return found.id;
 const created=await stripe(env,"billing_portal/configurations",{"features[payment_method_update][enabled]":"true","features[invoice_history][enabled]":"true","features[subscription_cancel][enabled]":"false","metadata[mathevo]":"committed"});
 return created.id;
}
// Vrai tant que les douze premiers mois d'un abonnement avec engagement ne sont pas écoulés.
function underCommitment(env,sub){
 if(!env.STRIPE_PRICE_MONTHLY||sub.items?.data?.[0]?.price?.id!==env.STRIPE_PRICE_MONTHLY)return false;
 const start=Number(sub.start_date||sub.created);
 if(!start)return true;
 const end=new Date(start*1000);end.setUTCMonth(end.getUTCMonth()+COMMITMENT_MONTHS);
 return Date.now()<end.getTime();
}
async function syncSubscription(env,userId,subscriptionId,customerId,isNew){
 const sub=await readSubscription(env,subscriptionId);
 // L'abonnement doit appartenir à cet utilisateur : celui qu'indique Stripe fait foi.
 if(sub.metadata?.supabase_user_id&&sub.metadata.supabase_user_id!==userId)return;
 // Formule annuelle sans reconduction : elle s'arrête d'elle-même à la fin de l'année payée.
 if(isNew&&env.STRIPE_PRICE_ANNUAL_FLEX&&sub.items?.data?.[0]?.price?.id===env.STRIPE_PRICE_ANNUAL_FLEX&&!sub.cancel_at_period_end&&ACTIVE_STATUSES.includes(sub.status)){
  await stripe(env,"subscriptions/"+encodeURIComponent(subscriptionId),{cancel_at_period_end:"true"});
 }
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
      if(userId&&subscriptionId)await syncSubscription(env,userId,subscriptionId,obj.customer,["checkout.session.completed","customer.subscription.created"].includes(event.type));
    }
    return json({received:true},200,env);
   }
   if(url.pathname==="/api/checkout"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    if(testBlocked(env))throw new PublicError("L'abonnement n'est pas encore ouvert.",503);
    const payload=await request.json().catch(()=>({}));
    // Une ancienne page ouverte envoie « monthly » ou « annual » : on ne choisit jamais un engagement à sa place.
    if(!Object.hasOwn(PLANS,payload.plan))throw new PublicError("Formule invalide. Recharge la page pour voir les formules.");
    const priceId=env[PLANS[payload.plan]];
    if(!priceId)throw new PublicError("Cette formule n'est pas encore disponible.",503);
    const rows=await db(env,"user_subscriptions?select=stripe_customer_id,status&user_id=eq."+encodeURIComponent(user.id));
    const existing=rows?.[0];
    if(existing&&OPEN_STATUSES.includes(existing.status)){
      return json({error:"Un abonnement existe déjà sur ce compte. Utilise « Gérer mon abonnement » pour le modifier ou régler un paiement."},409,env);
    }
    // L'engagement n'est vendu que si le portail sans résiliation est disponible.
    if(payload.plan==="monthly_commit")await committedPortal(env);
    let customer=existing?.stripe_customer_id;
    if(!customer){const c=await stripe(env,"customers",{email:user.email,"metadata[supabase_user_id]":user.id});customer=c.id;}
    const s=await stripe(env,"checkout/sessions",{mode:"subscription",customer, "line_items[0][price]":priceId,"line_items[0][quantity]":"1",success_url:withQuery(env.APP_URL,"payment","success"),cancel_url:withQuery(env.APP_URL,"payment","cancelled"),client_reference_id:user.id,"metadata[supabase_user_id]":user.id,"subscription_data[metadata][supabase_user_id]":user.id,...(payload.plan==="monthly_commit"?{"custom_text[submit][message]":"Engagement de 12 mois : 5,99 € par mois, sans résiliation possible avant la fin."}:payload.plan==="annual_flex"?{"custom_text[submit][message]":"Un an d'accès, sans reconduction."}:{})});
    return json({url:s.url},200,env);
   }
   if(url.pathname==="/api/subscription"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    const row=await subscriptionRow(env,user.id);
    return json({active:entitled(env,row),status:row?.status||"inactive",currentPeriodEnd:row?.current_period_end||null,manageable:!!row?.stripe_customer_id},200,env);
   }
   if(url.pathname==="/api/ai-entitlement"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    return json({active:entitled(env,await subscriptionRow(env,user.id))},200,env);
   }
   if(url.pathname==="/api/portal"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    const rows=await db(env,"user_subscriptions?select=stripe_customer_id,stripe_subscription_id,status&user_id=eq."+encodeURIComponent(user.id));
    const row=rows?.[0],customer=row?.stripe_customer_id;
    if(!customer)throw new PublicError("Aucun abonnement Stripe associé à ce compte.",404);
    const options={customer,return_url:env.APP_URL};
    // En cas de doute sur l'engagement (lecture impossible), la requête échoue au lieu d'ouvrir la résiliation.
    if(row.stripe_subscription_id&&OPEN_STATUSES.includes(row.status)&&underCommitment(env,await readSubscription(env,row.stripe_subscription_id)))options.configuration=await committedPortal(env);
    const p=await stripe(env,"billing_portal/sessions",options);
    return json({url:p.url},200,env);
   }
   // Suppression du compte demandée par son propriétaire (exigée par les boutiques d'applications).
   if(url.pathname==="/api/account/delete"&&request.method==="POST"){
    const user=await userFromRequest(request,env);
    if((await request.json().catch(()=>({}))).confirm!=="SUPPRIMER")throw new PublicError("Confirmation manquante.");
    const id=encodeURIComponent(user.id);
    const row=(await db(env,"user_subscriptions?select=stripe_subscription_id,status&user_id=eq."+id))?.[0];
    if(row?.stripe_subscription_id&&OPEN_STATUSES.includes(row.status)){
     const sub=await readSubscription(env,row.stripe_subscription_id);
     // On ne supprime jamais un compte qui continuerait d'être débité.
     if(OPEN_STATUSES.includes(sub.status)){
      if(!sub.cancel_at_period_end||underCommitment(env,sub))throw new PublicError("Un abonnement est en cours. Résilie-le d'abord avec « Gérer mon abonnement », ou écris-nous si tu as un engagement.",409);
      const r=await fetch("https://api.stripe.com/v1/subscriptions/"+encodeURIComponent(row.stripe_subscription_id),{method:"DELETE",headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY}});
      if(!r.ok)throw new Error("Arrêt de l'abonnement impossible (HTTP "+r.status+").");
     }
    }
    for(const table of ["beta_feedback","ai_message_usage","user_progress","user_subscriptions"])await db(env,table+"?user_id=eq."+id,{method:"DELETE"});
    const gone=await fetch(env.SUPABASE_URL+"/auth/v1/admin/users/"+id,{method:"DELETE",headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY}});
    if(!gone.ok)throw new Error("Suppression du compte impossible (HTTP "+gone.status+").");
    return json({deleted:true},200,env);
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