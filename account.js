/* Mathevo — authentication, local guest profile and optional cloud sync. */
(() => {
 "use strict";
 const cfg=window.MATHS2_CONFIG||{};
 const modal=document.getElementById("accountModal");
 const status=document.getElementById("accountStatus");
 const form=document.getElementById("accountForm");
 const signed=document.getElementById("accountSignedIn");
 const open=document.getElementById("accountOpen");
 const close=document.getElementById("accountClose");
 const welcome=document.getElementById("welcomeModal");
 const welcomeForm=document.getElementById("welcomeForm");
 const welcomeStatus=document.getElementById("welcomeStatus");
 if(!modal||!open)return;
 const PROFILE_KEY="maths2_profile_v1";
 const readProfile=()=>{try{return JSON.parse(localStorage.getItem(PROFILE_KEY)||"{}")}catch{return {}}};
 const saveProfile=patch=>{
   const next={...readProfile(),...patch};
   localStorage.setItem(PROFILE_KEY,JSON.stringify(next));
   document.dispatchEvent(new CustomEvent("maths2:profile-updated",{detail:next}));
   return next;
 };
 const setWelcomeMessage=t=>{if(welcomeStatus)welcomeStatus.textContent=t};
 const showWelcome=()=>{if(welcome)welcome.hidden=false};
 const hideWelcome=()=>{if(welcome)welcome.hidden=true};
 const showAccount=()=>{modal.hidden=false;document.getElementById("accountEmail")?.focus()};
 const hideAccount=()=>{modal.hidden=true};
 let client=null,session=null,syncTimer=null,premiumActiveState=false;
 const ready=()=>cfg.accountsEnabled===true&&!!(cfg.supabaseUrl&&cfg.supabaseAnonKey&&window.supabase?.createClient);
 const message=t=>{if(status)status.textContent=t};
 const firstNameOf=s=>String(s?.user?.user_metadata?.first_name||s?.user?.user_metadata?.full_name||s?.user?.user_metadata?.name||"").trim()||String(readProfile().firstName||"").trim();
 const STORE=window.MathEvoStore;
 const SYNC_META_KEY="maths2_sync_v1";
 const readSyncMeta=()=>{try{return JSON.parse(localStorage.getItem(SYNC_META_KEY)||"null")}catch{return null}};
 let syncing=false;
 const runSync=async()=>{
   const userId=session.user.id;
   const loaded=STORE.load(localStorage,()=>({}));
   if(loaded.problem)throw new Error("la sauvegarde locale est illisible");
   const local=loaded.state;
   const {data:cloud,error}=await client.from("user_progress").select("state,updated_at").eq("user_id",userId).maybeSingle();
   if(error)throw error;
   const action=STORE.decideSync({local,cloud,meta:readSyncMeta(),userId});
   const remember=(state,cloudUpdatedAt)=>localStorage.setItem(SYNC_META_KEY,JSON.stringify({userId,cloudUpdatedAt,fingerprint:STORE.fingerprint(state)}));
   if(action==="conflict"){message("Synchronisation suspendue : cet appareil et ton compte contiennent des progressions différentes. Rien n'a été écrasé. Exporte une sauvegarde avant de choisir.");return;}
   if(action==="pull"){
     if(!STORE.backupBeforeReplace(localStorage))throw new Error("copie de secours impossible, rien n'a été remplacé");
     const saved=STORE.persist(localStorage,cloud.state);
     if(!saved.ok)throw saved.error;
     remember(cloud.state,cloud.updated_at);
     document.dispatchEvent(new CustomEvent("maths2:state-replaced"));
     message("Progression de ton compte restaurée sur cet appareil.");return;
   }
   if(action==="push"){
     const now=new Date().toISOString(),row={user_id:userId,state:local,updated_at:now};
     // La mise à jour n'a lieu que si la ligne en ligne n'a pas changé depuis sa lecture.
     const query=cloud?client.from("user_progress").update(row).eq("user_id",userId).eq("updated_at",cloud.updated_at):client.from("user_progress").insert(row);
     const {data:written,error:writeError}=await query.select("updated_at");
     if(writeError)throw writeError;
     if(!written?.length){message("La version en ligne vient de changer. Rien n'a été écrasé.");return;}
     remember(local,written[0].updated_at);
   }else if(cloud)remember(local,cloud.updated_at);
   message("Connecté : progression synchronisée avec ton compte.");
 };
 const syncProgress=async()=>{
   if(!client||!session||cfg.progressSyncEnabled!==true||syncing)return;
   syncing=true;
   try{await runSync();}
   catch(e){message("Compte connecté, mais synchronisation non terminée : "+e.message);}
   finally{syncing=false;}
 };
 const callWorker=async(path,body={})=>{
   if(!session?.access_token||!cfg.workerUrl)throw new Error("Le service de compte n'est pas encore configuré.");
   const res=await fetch(cfg.workerUrl.replace(/\/$/,"")+path,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify(body)});
   const data=await res.json().catch(()=>({}));
   if(!res.ok)throw new Error(data.error||"Le service est momentanément indisponible.");
   return data;
 };
 const refresh=async(s)=>{
   session=s;
   // Réglages d'affichage enregistrés avec le compte (aucune donnée sensible).
   if(s)document.dispatchEvent(new CustomEvent("maths2:preferences",{detail:s.user?.user_metadata?.preferences||null}));
   if(s){
     const firstName=firstNameOf(s)||readProfile().firstName;
     if(firstName)saveProfile({firstName,guest:false});
     if(form)form.hidden=true;
     if(signed)signed.hidden=false;
     const nameInput=document.getElementById("accountFirstName");if(nameInput)nameInput.value=firstName||"";
     const billingReady=!!cfg.workerUrl;
     const upgradeButtons=["accountUpgrade","accountUpgradeAnnual","accountUpgradePreview","accountUpgradePreviewAnnual"].map(id=>document.getElementById(id)).filter(Boolean);
     const manage=document.getElementById("accountManagePlan");
     const feedback=document.getElementById("feedbackSend");
     let subscription=null,subscriptionError=null;
     if(billingReady){
       try{subscription=await callWorker("/api/subscription");}
       catch(error){subscriptionError=error;}
     }
     const premiumActive=subscription?.active===true;
     // Un ancien Worker ne renvoie pas « manageable » : on se fie alors au statut.
     const hasSubscription=premiumActive||subscription?.manageable===true||["past_due","unpaid","incomplete","paused"].includes(subscription?.status);
     const paymentIssue=hasSubscription&&["past_due","unpaid","incomplete","paused"].includes(subscription?.status);
     premiumActiveState=premiumActive;
     document.dispatchEvent(new CustomEvent("maths2:subscription-updated",{detail:{active:premiumActive}}));
     const planStatus=document.getElementById("accountPlanStatus");
     if(planStatus){
       if(subscriptionError)planStatus.textContent="Statut de l'abonnement momentanément indisponible.";
       else if(premiumActive){
         const end=subscription.currentPeriodEnd?new Date(subscription.currentPeriodEnd):null;
         planStatus.textContent="Premium actif"+(end&&!Number.isNaN(end.getTime())?" · prochaine échéance le "+end.toLocaleDateString("fr-FR"):"");
       }else if(paymentIssue)planStatus.textContent="Abonnement à régulariser : ouvre « Gérer mon abonnement » pour mettre à jour le paiement.";
       else planStatus.textContent="Offre gratuite · aucun abonnement actif";
     }
     // Le Worker vérifie lui-même les abonnements déjà actifs lors du checkout. Une panne ponctuelle de lecture du statut ne doit pas bloquer le bouton d'achat.
     upgradeButtons.forEach(button=>{button.disabled=!billingReady||premiumActive||paymentIssue;});
     const monthly=document.getElementById("accountUpgrade");if(monthly)monthly.textContent=premiumActive?"Abonnement Premium actif":"Choisir le mensuel · 6,99 €/mois";
     const annual=document.getElementById("accountUpgradeAnnual");if(annual)annual.textContent=premiumActive?"Abonnement Premium actif":"Choisir l'annuel · 59,99 €/an";
     const previewMonthly=document.getElementById("accountUpgradePreview");if(previewMonthly)previewMonthly.textContent=premiumActive?"Abonnement Premium actif":"Choisir le mensuel · 6,99 €/mois";
     const previewAnnual=document.getElementById("accountUpgradePreviewAnnual");if(previewAnnual)previewAnnual.textContent=premiumActive?"Abonnement Premium actif":"Choisir l'annuel · 59,99 €/an";
     if(manage){manage.disabled=!billingReady||!(hasSubscription||subscription?.manageable);manage.textContent=hasSubscription||subscription?.manageable?"Gérer mon abonnement":"Aucun abonnement actif";}
     const cancel=document.getElementById("accountCancelPlan");if(cancel)cancel.hidden=!(billingReady&&hasSubscription);
     if(feedback)feedback.disabled=!billingReady;
     open.textContent="Mon compte · connecté";
     message("Connecté avec "+s.user.email+".");
     if(cfg.progressSyncEnabled===true)await syncProgress();
     else if(subscriptionError)message("Compte connecté. Impossible de vérifier le statut Premium pour le moment.");
     else message("Compte connecté. La progression reste pour le moment enregistrée sur cet appareil.");
   }else{
     premiumActiveState=false;
     document.dispatchEvent(new CustomEvent("maths2:subscription-updated",{detail:{active:false}}));
     if(form)form.hidden=false;
     if(signed)signed.hidden=true;
     open.textContent="Mon compte";
     ["accountUpgradePreview","accountUpgradePreviewAnnual"].forEach(id=>{const button=document.getElementById(id);if(button){button.disabled=!ready();button.textContent=id.endsWith("Annual")?"Choisir l'annuel · 59,99 €/an":"Choisir le mensuel · 6,99 €/mois";}});
     message(ready()?"Connecte-toi pour retrouver ton compte.":"La création de compte n'est pas disponible pour le moment. Le mode invité reste accessible.");
   }
 };
 open.addEventListener("click",showAccount);
 close?.addEventListener("click",hideAccount);
 modal.addEventListener("click",e=>{if(e.target===modal)hideAccount()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)hideAccount()});
 document.getElementById("welcomeGuest")?.addEventListener("click",()=>{
   const firstName=String(document.getElementById("welcomeFirstName")?.value||"").trim();
   if(!firstName){setWelcomeMessage("Indique ton prénom pour personnaliser ton espace.");document.getElementById("welcomeFirstName")?.focus();return;}
   saveProfile({firstName,guest:true});
   hideWelcome();
 });
 document.getElementById("welcomeLogin")?.addEventListener("click",()=>{
   hideWelcome();showAccount();message("Connecte-toi avec ton compte Mathevo.");
 });
 welcomeForm?.addEventListener("submit",async e=>{
   e.preventDefault();
   if(!ready()){setWelcomeMessage("La création de compte n'est pas disponible pour le moment. Tu peux continuer en invité.");return;}
   const firstName=String(document.getElementById("welcomeFirstName").value||"").trim();
   const email=String(document.getElementById("welcomeEmail").value||"").trim();
   const password=document.getElementById("welcomePassword").value;
   if(!firstName){setWelcomeMessage("Saisis ton prénom.");return;}
   if(password.length<8){setWelcomeMessage("Le mot de passe doit contenir au moins 8 caractères.");return;}
   const button=document.getElementById("welcomeCreate");if(button)button.disabled=true;
   setWelcomeMessage("Création de ton compte…");
   try{
     const {data,error}=await client.auth.signUp({email,password,options:{data:{first_name:firstName}}});
     if(error)throw error;
     saveProfile({firstName,guest:false});
     if(data.session){await refresh(data.session);hideWelcome();}
     else{hideWelcome();showAccount();message("Compte créé. Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.");}
   }catch(err){setWelcomeMessage(err.message||"Impossible de créer le compte pour le moment.");}
   finally{if(button)button.disabled=false;}
 });
 form?.addEventListener("submit",async e=>{
   e.preventDefault();
   if(!client){message("Le service de compte n'est pas disponible.");return;}
   const email=document.getElementById("accountEmail").value.trim(),password=document.getElementById("accountPassword").value;
   const {data,error}=await client.auth.signInWithPassword({email,password});
   if(error){message(error.message);return;}
   await refresh(data.session);
 });
 document.getElementById("accountSignUp")?.addEventListener("click",async()=>{
   if(!client){message("Le service de compte n'est pas disponible.");return;}
   const email=document.getElementById("accountEmail").value.trim(),password=document.getElementById("accountPassword").value;
   if(!email||password.length<8){message("Saisis un e-mail et un mot de passe d'au moins 8 caractères.");return;}
   const firstName=readProfile().firstName||"";
   const {data,error}=await client.auth.signUp({email,password,options:{data:{first_name:firstName}}});
   if(error){message(error.message);return;}
   message(data.session?"Compte créé.":"Compte créé : vérifie ton e-mail pour confirmer l'inscription.");
   if(data.session)await refresh(data.session);
 });
 // Un seul paiement en préparation à la fois : les boutons sont bloqués jusqu'à la redirection ou l'erreur.
 let checkoutPending=false;
 const startCheckout=async plan=>{
   if(!session){message("Connecte-toi ou crée un compte ci-dessus pour choisir ton abonnement.");const email=document.getElementById("accountEmail");email?.scrollIntoView({block:"center"});email?.focus();return;}
   if(checkoutPending)return;
   checkoutPending=true;
   const buttons=["accountUpgrade","accountUpgradeAnnual","accountUpgradePreview","accountUpgradePreviewAnnual"].map(id=>document.getElementById(id)).filter(Boolean);
   const previous=buttons.map(button=>button.disabled);
   buttons.forEach(button=>{button.disabled=true;});
   let redirecting=false;
   try{message("Préparation du paiement sécurisé…");const data=await callWorker("/api/checkout",{plan});if(data.url){redirecting=true;location.href=data.url;}else message("Stripe n'a pas retourné de lien de paiement.");}
   catch(e){message(e.message);}
   finally{if(!redirecting){checkoutPending=false;buttons.forEach((button,i)=>{button.disabled=previous[i];});}}
 };
 // Retour arrière depuis Stripe (page restaurée du cache) : on rend la main à l'élève.
 window.addEventListener?.("pageshow",event=>{if(event.persisted&&checkoutPending){checkoutPending=false;if(session)refresh(session);}});
 document.getElementById("accountUpgrade")?.addEventListener("click",()=>startCheckout("monthly"));
 document.getElementById("accountUpgradeAnnual")?.addEventListener("click",()=>startCheckout("annual"));
 document.getElementById("accountUpgradePreview")?.addEventListener("click",()=>startCheckout("monthly"));
 document.getElementById("accountUpgradePreviewAnnual")?.addEventListener("click",()=>startCheckout("annual"));
 document.getElementById("feedbackSend")?.addEventListener("click",async()=>{
   const messageText=document.getElementById("feedbackMessage").value.trim();
   if(messageText.length<5){message("Écris un retour d'au moins 5 caractères.");return;}
   try{
     await callWorker("/api/feedback",{category:document.getElementById("feedbackCategory").value,rating:Number(document.getElementById("feedbackRating").value),message:messageText});
     document.getElementById("feedbackMessage").value="";
     message("Merci ! Ton retour a bien été transmis à l'équipe Mathevo.");
   }catch(e){message(e.message);}
 });
 document.getElementById("accountSaveName")?.addEventListener("click",async()=>{
   const firstName=String(document.getElementById("accountFirstName")?.value||"").trim();
   if(!firstName){message("Saisis ton prénom.");return;}
   saveProfile({firstName,guest:false});
   if(client&&session){
     const {data,error}=await client.auth.updateUser({data:{first_name:firstName,full_name:firstName}});
     if(error){message("Prénom enregistré sur cet appareil, mais pas sur le compte : "+error.message);return;}
     session=data.user?{...session,user:data.user}:session;
   }
   message("Prénom enregistré : "+firstName+".");
 });
 document.getElementById("accountSignOut")?.addEventListener("click",async()=>{
   const wipe=document.getElementById("accountWipeOnSignOut")?.checked===true;
   if(wipe&&!confirm("Effacer de cet appareil la progression, les notes et le prénom ? Cette action est définitive : exporte une sauvegarde avant si tu en as besoin."))return;
   await client?.auth.signOut();
   if(wipe){
     [STORE.KEY,STORE.CORRUPT_KEY,STORE.BEFORE_REPLACE_KEY,SYNC_META_KEY,PROFILE_KEY].forEach(key=>localStorage.removeItem(key));
     document.dispatchEvent(new CustomEvent("maths2:state-replaced"));
   }
   await refresh(null);
   if(wipe)message("Déconnecté. Les données MathEvo de cet appareil ont été effacées.");
 });
 // Résiliation : page de confirmation hébergée par Stripe.
 document.getElementById("accountCancelPlan")?.addEventListener("click",async()=>{
   try{message("Ouverture de la résiliation…");const data=await callWorker("/api/portal",{flow:"cancel"});if(data.url)location.href=data.url;}catch(e){message(e.message);}
 });
 document.getElementById("accountManagePlan")?.addEventListener("click",async()=>{
   try{const data=await callWorker("/api/portal");if(data.url)location.href=data.url;}catch(e){message(e.message);}
 });
 const savePreferences=async preferences=>{
   if(!client||!session)throw new Error("non connecté");
   const {error}=await client.auth.updateUser({data:{preferences}});
   if(error)throw error;
 };
 window.Maths2Account={savePreferences,get email(){return session?.user?.email||""},get isPremium(){return premiumActiveState===true},get accessToken(){return session?.access_token||null},sync:syncProgress,scheduleSync:()=>{clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncProgress(),1800)},checkout:async(plan="monthly")=>callWorker("/api/checkout",{plan})};
 if(ready()){
   client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
   client.auth.onAuthStateChange((_event,s)=>{refresh(s)});
   client.auth.getSession().then(async({data})=>{
     await refresh(data.session);
     if(!data.session&&!readProfile().firstName)showWelcome();
   }).catch(()=>{if(!readProfile().firstName)showWelcome()});
 }else{
   message("Tu peux utiliser Mathevo en invité. La création de compte sera disponible lorsque le service sera activé.");
   if(!readProfile().firstName)showWelcome();
   const signUp=document.getElementById("accountSignUp");
   if(signUp)signUp.disabled=true;
   const signIn=document.getElementById("accountSignIn");
   if(signIn)signIn.disabled=true;
 }
 const payment=new URLSearchParams(location.search).get("payment");
 if(payment==="success"||payment==="cancelled"){
   showAccount();
   const note=document.getElementById("accountPaymentReturn");
   if(note){note.hidden=false;note.textContent=payment==="success"?"Retour du paiement. L'accès Premium s'active dès que Stripe le confirme au serveur ; recharge la page si le statut n'a pas changé.":"Paiement annulé : aucun changement n'a été fait.";}
 }
 if(location.hash==="#account")showAccount();
})();
