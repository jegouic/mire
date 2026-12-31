(()=>{"use strict";
const C=window.VoleeCore,KEY="volee.training.v1",app=document.getElementById("app"),toastEl=document.getElementById("toast");
const ex={
 warmup:{title:"Échauffement",sub:"15 fléchettes libres",icon:"↗",time:"2–3 min"},
 p20:{title:"Précision sur le 20",sub:"30 à 90 flèches · dispersion",icon:"20",time:"4–8 min"},
 pfree:{title:"Précision libre",sub:"Choisis un secteur ou le bull",icon:"◎",time:"Variable"},
 p19:{title:"Précision sur le 19",sub:"30 à 90 flèches · dispersion",icon:"19",time:"4–8 min"},
 clock:{title:"Tour de l'horloge",sub:"1 à 20, puis le bull (25 ou 50)",icon:"↻",time:"Variable"},
 scoring:{title:"Scoring",sub:"10 volées de 3 fléchettes",icon:"Σ",time:"4–6 min"},
 game:{title:"Partie 301 / 501",sub:"Compteur de volées, score sur la cible",icon:"01",time:"Variable"},
 doubles:{title:"Les doubles",sub:"25 flèches · D20, D16, D10, D8, D4",icon:"D",time:"5 min"},
 bob27:{title:"Bob’s 27",sub:"D1 à D20 puis bull · 3 flèches par double",icon:"27",time:"Variable"}
};
let storageWarning="",db=C.blank();try{const raw=localStorage.getItem(KEY);if(raw){const parsed=JSON.parse(raw);if(parsed.schema!==1||!Array.isArray(parsed.entries)||!Array.isArray(parsed.sessions))throw Error("format");db={...C.blank(),...parsed,prefs:{...C.blank().prefs,...parsed.prefs}}}}catch(e){storageWarning="Stockage local indisponible ou illisible. Exporte tes résultats avant de fermer l'application."}
let view=db.draft?"work":"home",statsMode="precision",strategyMode="sim",strategySource="all20",strategyP=33,showMore=false,expandedRank=false,detailId=null,installPrompt=null,toastTimer,scoringEntry="",manualOpen=false,precisionOther=false;
const fmt=(n,d=1)=>Number(n).toLocaleString("fr-FR",{minimumFractionDigits:d,maximumFractionDigits:d});
const formatDate=(s)=>{const d=new Date(s);return Number.isNaN(d.getTime())?"Date inconnue":d.toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric"})};
const now=()=>new Date().toISOString();
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const btn=(label,action,cls="outline",attrs="")=>`<button type="button" class="action ${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const tag=(s,cls="")=>`<span class="tag ${cls}">${s}</span>`;
const metric=(label,value,note="",em=false)=>`<div class="metric ${em?"em":""}"><span class="label">${label}</span><div class="value">${value}</div>${note?`<span class="note">${note}</span>`:""}</div>`;
const progress=(p)=>`<div class="progress" role="progressbar" aria-valuenow="${Math.max(0,Math.min(100,p))}" aria-valuemin="0" aria-valuemax="100"><div style="width:${Math.max(0,Math.min(100,p))}%"></div></div>`;
const section=(title,body,extra="")=>`<section class="section"><div class="section-title"><h2>${title}</h2>${extra}</div>${body}</section>`;
const title=(t,p="")=>`<div class="titlebar"><h1>${t}</h1>${p?`<p class="muted">${p}</p>`:""}</div>`;
const empty=(text)=>`<div class="paper empty"><p>${text}</p></div>`;
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));storageWarning=""}catch(e){storageWarning="Impossible d’enregistrer sur cet appareil. Exporte une sauvegarde dans les réglages."}}
function toast(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2400)}
function mutate(fn,rerender=true){fn();save();if(rerender)render()}
function go(to){view=to;showMore=false;expandedRank=false;render();window.scrollTo(0,0)}
function last(type,target){return [...db.entries].reverse().find(e=>e.type===type&&(target===undefined||e.data.target===target))}
const getKey=e=>e.type==="precision"?(e.data.free||![19,20].includes(e.data.target)?"pfree":"p"+e.data.target):e.type;
const targetName=t=>t==="bull"?"Bull":String(t);
function name(e){return e.type==="precision"&&e.data.free?"Précision libre · "+targetName(e.data.target):ex[getKey(e)]?.title||"Exercice"}
function completeInSession(key){return db.activeSession&&db.entries.some(e=>e.sessionId===db.activeSession.id&&getKey(e)===key)}
function plan(){return db.sessions.length%2===0?["warmup","p20","clock","p19","scoring","game"]:["warmup","p19","clock","p20","scoring","game"]}
function startSession(){if(!db.activeSession){db.activeSession={id:id(),date:now(),plan:plan()};if(db.draft&&!db.draft.sessionId)db.draft.sessionId=db.activeSession.id;save()}go("home")}
function finishSession(){if(!db.activeSession)return;const incomplete=db.activeSession.plan.some(k=>!completeInSession(k));if(incomplete&&!confirm("Terminer cette séance même si certains exercices ne sont pas enregistrés ?"))return;if(db.draft?.sessionId===db.activeSession.id){if(!confirm("Un exercice est encore en cours. Terminer la séance et conserver ce brouillon comme exercice libre ?"))return;db.draft.sessionId=null}db.sessions.push({...db.activeSession,finishedAt:now()});db.activeSession=null;save();toast("Séance enregistrée");go("home")}
function launch(key){if(!ex[key])return;if(db.draft){if(db.draft.key===key){go("work");return}if(!confirm("Un exercice est en cours. L’abandonner pour en démarrer un autre ?"))return}
 const fresh=C.newData(key);db.draft={id:id(),key,startedAt:now(),sessionId:db.activeSession?.id||null,...fresh};scoringEntry="";precisionOther=false;manualOpen=false;save();go("work")
}
function saveEntry(){const d=db.draft;if(!d||!C.complete(d))return;const entry={id:d.id,type:d.type,startedAt:d.startedAt,finishedAt:now(),sessionId:d.sessionId,data:JSON.parse(JSON.stringify(d.data))};if(!C.validEntry(entry)){toast("Résultat incomplet ou invalide");return}
 if(!db.entries.some(e=>e.id===entry.id))db.entries.push(entry);db.draft=null;save();toast(storageWarning?"Résultat en mémoire, stockage indisponible":"Résultat enregistré");go("home")
}
function showDetail(e){detailId=e;go("detail")}
function header(){return `<header class="top">${view==="work"||view==="detail"?`<button class="back" data-action="back">← Retour</button>`:`<button class="brand" data-action="nav:home" aria-label="Mire — accueil">mire<span class="brand-dot">.</span></button>`}<div class="top-actions">${db.draft&&view!=="work"?`<button class="action smallbtn secondary" data-action="resume">Reprendre</button>`:""}${view!=="settings"?`<button class="iconbtn" data-action="nav:settings" aria-label="Réglages">⚙</button>`:`<span class="small muted">V1.1.1</span>`}</div></header>`}
function nav(){const sections=[["home","⌂","Accueil"],["exercises","◎","Exercices"],["stats","▥","Statistiques"],["strategy","↗","Stratégie"]];return `<nav class="nav" aria-label="Navigation"><div class="nav-inner">${sections.map(([key,icon,label])=>`<button class="${view===key?"active":""}" data-action="nav:${key}" ${view===key?'aria-current="page"':""}><span class="ico" aria-hidden="true">${icon}</span>${label}</button>`).join("")}</div></nav>`}
function exerciseRow(key,session=false){const x=ex[key],done=session&&completeInSession(key),isDraft=db.draft?.key===key;return `<button class="listrow" data-action="launch:${key}"><span class="symbol ${done?"completed":(key==="doubles"||key==="bob27")?"optional":""}">${done?"✓":x.icon}</span><span class="grow"><strong>${x.title}</strong><span class="sub" style="display:block">${x.sub}</span></span>${isDraft?tag("En cours","good"):done?tag("Fait","good"):`<span class="arrow">›</span>`}</button>`}
function summary(e){const d=e.data;
 if(e.type==="precision"){const s=C.precision(d.shots,d.target);return {value:fmt(s.rate)+" %",sub:d.target==="bull"?`${s.hit}/${s.n} · Bull 25 ou 50`:`${s.hit}/${s.n} · secteur et voisins : ${fmt(s.near)} %`}}
 if(e.type==="bob27"){const s=C.bobStats(d);return{value:s.score+" pts",sub:(d.mode==="training"?"Entraînement":"Classique")+" · "+s.played+"/21 volées · "+s.hits+" touches"}}
 if(e.type==="clock"){const s=C.clockStats(d.attempts);return{value:s.total+" fl.",sub:"21 cibles validées · bull inclus"}}
 if(e.type==="doubles"){const s=C.doubleStats(d.attempts);return{value:fmt(s.rate)+" %",sub:s.success+"/25 réussis"}}
 if(e.type==="scoring"){const s=C.scoringStats(d.scores);return{value:fmt(s.avg)+" pts",sub:"Meilleure volée : "+s.best}}
 if(e.type==="game"){const s=C.gameStats(d);return{value:s.darts+" fl.",sub:d.start+" · "+(d.rule==="double"?"double out":"sortie libre")+" · "+fmt(s.avg)+" pts/volée"}}
 return{value:d.count+" fl.",sub:"Échauffement"}
}
function entryRow(e){const s=summary(e);return `<button class="listrow" data-action="detail:${esc(e.id)}"><span class="symbol">${ex[getKey(e)]?.icon||"✓"}</span><span class="grow"><strong>${name(e)}</strong><span class="sub" style="display:block">${formatDate(e.finishedAt)} · ${s.sub}</span></span><strong class="nowrap small">${s.value}</strong><span class="arrow">›</span></button>`}
function home(){const active=db.activeSession,done=active?active.plan.filter(completeInSession).length:0,next=active?.plan.find(k=>!completeInSession(k)),p20=last("precision",20),p19=last("precision",19),s=last("scoring"),games=db.entries.filter(e=>e.type==="game"&&e.data.start===301&&e.data.rule==="straight"),best=games.length?Math.min(...games.map(e=>C.gameStats(e.data).darts)):null;
 return `${title("Ton entraînement.","Des gestes réguliers, des résultats qui progressent.")}
 <div class="hero"><span class="eyebrow">${active?"Séance en cours":"Séance guidée"}</span><h2 style="font-size:26px">${active?(next?ex[next].title:"Séance complète !"):"Prêt à lancer ?"} </h2><p class="muted">${active?done+" / "+active.plan.length+" exercices enregistrés":"Échauffement, précision, horloge, scoring et une partie libre."}</p>${active?progress(done/active.plan.length*100):""}
 ${active?(next?btn("Continuer l’entraînement →","launch:"+next,"hero-btn wide"):btn("Terminer ma séance ✓","finish-session","hero-btn wide")):btn("Commencer une séance →","start-session","hero-btn wide")}</div>
 ${db.draft?`<div class="paper spaced"><div><strong>${ex[db.draft.key].title}</strong><p class="small muted">Ton exercice est sauvegardé en cours.</p></div>${btn("Reprendre","resume","secondary smallbtn")}</div>`:""}
 ${section(active?"Plan de la séance":"Programme débutant",`<div class="list">${(active?.plan||plan()).map(k=>exerciseRow(k,!!active)).join("")}</div>`,active?btn("Terminer","finish-session","ghost smallbtn"):"")}
 ${section("Mes derniers repères",`<div class="grid2">${metric("Précision 20",p20?fmt(C.metric(p20))+" %":"—","Dernier test",true)}${metric("Précision 19",p19?fmt(C.metric(p19))+" %":"—","Dernier test",true)}${metric("Moyenne scoring",s?fmt(C.metric(s)):"—","Points / volée")}${metric("Record 301",best===null?"—":best+" fl.","Sortie libre")}</div>`,btn("Voir tout","nav:stats","ghost smallbtn"))}
 ${section("Activité récente",db.entries.length?`<div class="list">${db.entries.slice(-4).reverse().map(entryRow).join("")}</div>`:empty("Tes résultats apparaîtront ici après le premier exercice."))}
 `
}
function exercises(){return `${title("Exercices","Choisis un entraînement indépendant ou complète ta séance.")}
 ${section("Les fondamentaux",`<div class="list">${["warmup","p20","p19","pfree","clock","scoring","game"].map(k=>exerciseRow(k)).join("")}</div>`)}
 ${section("Pour plus tard",`<div class="list">${exerciseRow("doubles")}${exerciseRow("bob27")}</div><p class="small muted">Les doubles sont facultatifs. Introduis-les lorsque tu touches plus régulièrement le bon secteur.</p>`)}
 `}
function workHeader(d,subtitle){return `<div class="exercise-head"><span class="eyebrow">Entraînement</span><h1>${ex[d.key].title}</h1><p class="muted">${subtitle}</p></div>`}
function workFooter(d){return `<div class="sticky-bottom">${C.complete(d)?btn("Enregistrer le résultat ✓","save-entry","primary wide"):`<div class="small muted center">Progression sauvegardée automatiquement.</div>`}${!C.complete(d)?btn("Quitter cet exercice","abandon","ghost wide"):""}</div>`}
function warmup(d){return `${workHeader(d,"15 fléchettes libres. Aucun score à atteindre.")}<div class="paper stack"><div class="current"><small>Lancers</small><span class="num">${d.data.count}</span><small>Objectif : 15</small></div>${progress(d.data.count/15*100)}${btn("+3 · Une volée","warm:3","primary big wide",C.complete(d)?"disabled":"")}<div class="grid2">${btn("+1","warm:1","outline",C.complete(d)?"disabled":"")}${btn("Annuler","warm-undo","outline",d.data.count===0?"disabled":"")}</div>${C.complete(d)?'<p class="message">Échauffement terminé.</p>':""}</div>${workFooter(d)}`}
function precisionWork(d){const a=d.data,t=a.target,bull=t==="bull",s=C.precision(a.shots,t),n=s.n,done=C.complete(d),left=bull?null:C.adjacent(t,-1),right=bull?null:C.adjacent(t,1),l2=bull?null:C.adjacent(t,-2),r2=bull?null:C.adjacent(t,2),quick=bull?[25,50,0]:[left,t,right,l2,r2,0],focus=bull?[25,50]:[t,left,right,l2,r2],active=a.shots.slice(n-n%3);const count=k=>s.counts[k]||0,hit=k=>C.isTargetHit(k,t);
 return `${workHeader(d,bull?"Vise le bull. Le 25 et le 50 comptent tous les deux comme une réussite.":"Vise le grand simple "+t+". Les doubles et triples comptent comme le secteur touché.")}
 <div class="paper stack">
  ${a.free?`<div class="field"><label for="precision-target">Secteur à travailler</label><select class="input" id="precision-target" ${n?"disabled":""}>${C.PRECISION_TARGETS.map(k=>`<option value="${k}" ${t===k?"selected":""}>${k==="bull"?"Bull (25 ou 50)":"Secteur "+k}</option>`).join("")}</select>${n?'<p class="small muted">Secteur fixé pour ce test ; annule les lancers pour le modifier.</p>':""}</div>`:""}
  <div class="tabs">${[30,60,90].map(k=>`<button data-action="goal:${k}" class="${a.goal===k?"active":""}" ${n>k?"disabled":""}>${k} flèches</button>`).join("")}</div>
  <div class="grid2">${metric("Fléchettes",n+" / "+a.goal)}${metric("Précision",n?fmt(s.rate)+" %":"—",s.hit+" sur "+n,true)}</div>${progress(n/a.goal*100)}
  <div class="spaced"><strong>${done?"Dernière volée":"Volée "+(Math.floor(n/3)+1)}</strong><div class="chips">${Array.from({length:3},(_,i)=>{const shown=done?s.visits.at(-1):active;const k=shown?.[i];return `<span class="chip ${k===undefined?"blank":hit(k)?"hit":""}">${k===undefined?"–":k===0?"×":k}</span>`}).join("")}</div></div>
  <div class="shot-board">${quick.map((k,i)=>`<button class="shot ${hit(k)?"target":i>=3?"minor":""} ${k===0?"miss":""}" data-action="shot:${k}" ${done?"disabled":""} aria-label="${k===0?"Raté":k}">${k===0?"Raté":k}<span>${count(k)} touché${count(k)>1?"s":""}</span></button>`).join("")}</div>
  ${btn(precisionOther?"Masquer les autres secteurs":"Autres numéros","precision-other","outline wide",done?"disabled":"")}
  ${precisionOther&&!done?`<div class="other-grid">${[...Array.from({length:20},(_,i)=>i+1),25,50].filter(k=>!quick.includes(k)).map(k=>`<button data-action="shot:${k}">${k}</button>`).join("")}</div>`:""}
  ${btn("↶ Annuler le dernier lancer","shot-undo","ghost wide",n===0?"disabled":"")}
 </div>
 ${section("Répartition",`<div class="paper stack">${[...focus,"Autres"].map(k=>{const v=k==="Autres"?n-focus.reduce((z,x)=>z+count(x),0):count(k);return histBar(k,v,n||1,hit(k))}).join("")}<div class="divider"></div><div class="grid2">${metric(bull?"Bull touché":"Secteur + voisins",n?fmt(s.near)+" %":"—")}${metric("Meilleure volée",s.best+" / 3")}</div></div>`)}
 ${n?section("Historique des volées",`<div class="paper history">${s.visits.slice().reverse().map((v,i)=>`<div class="spaced"><span class="small muted">#${s.visits.length-i}</span><div class="chips">${v.map(k=>`<span class="chip ${hit(k)?"hit":""}">${k===0?"×":k}</span>`).join("")}</div></div>`).join("")}</div>`):""}
 ${workFooter(d)}`
}
function histBar(label,value,max,em=false,display=null){return `<div class="hist-row"><span class="num" style="width:45px">${label}</span><div class="bar"><i style="width:${Math.min(100,max?value/max*100:0)}%;${em?"background:#5e906a":""}"></i></div><span class="val">${display??value}</span></div>`}
function clockWork(d){const s=C.clockStats(d.data.attempts),done=s.finished,number=s.index===20?"Bull":s.index+1;
return `${workHeader(d,"Touche les secteurs de 1 à 20 dans l’ordre, puis le bull (25 ou 50). Simples, doubles et triples acceptés.")}
<div class="paper stack"><div class="current"><small>${done?"Exercice terminé":"Secteur à viser"}</small><span class="num" style="${number==="Bull"?"font-size:48px":""}">${done?"✓":number}</span><small>${done?s.total+" fléchettes au total":s.counts[s.index]+" flèche(s) sur ce secteur"}</small></div>
<div class="grid2">${btn("Raté","clock:0","outline big",done?"disabled":"")}${btn("Touché ✓","clock:1","primary big",done?"disabled":"")}</div>${btn("Volée ratée (+3)","clock:3","outline wide",done?"disabled":"")}
<div class="grid2">${metric("Total",s.total+" fl.")}${metric("Validés",s.index+" / 21",nrate(s.rate),true)}</div>${progress(s.index/21*100)}
${btn("↶ Annuler le dernier lancer","clock-undo","ghost wide",s.total===0?"disabled":"")}</div>
${section("Détail par secteur",`<div class="paper stack"><div class="clock-grid">${s.counts.map((v,i)=>`<div class="clock-cell ${i===s.index?"selected":i<s.index?v<=3?"fast":v<=6?"medium":"slow":""}"><strong>${i===20?"Bull":i+1}</strong><span>${i<=s.index?v:"—"}</span></div>`).join("")}</div><p class="small muted">Nombre de fléchettes nécessaires : 1–3 (vert), 4–6 (ocre), 7+ (rouge).</p></div>`)}
${workFooter(d)}`
}
function nrate(x){return fmt(x)+" % de réussite"}
function doublesWork(d){const s=C.doubleStats(d.data.attempts),done=s.finished,idx=Math.min(4,Math.floor(s.total/5));return `${workHeader(d,"5 fléchettes par double. L’exercice est facultatif.")}
<div class="paper stack"><div class="current"><small>${done?"Exercice terminé":"Double à viser"}</small><span class="num">${done?"✓":"D"+C.DOUBLE_TARGETS[idx]}</span><small>${done?s.success+" réussis":s.counts[idx]+"/5 flèches"}</small></div><div class="grid2">${btn("Raté","double:0","outline big",done?"disabled":"")}${btn("Touché ✓","double:1","primary big",done?"disabled":"")}</div>${progress(s.total/25*100)}<div class="grid2">${metric("Réussites",s.success+" / "+s.total)}${metric("Précision",fmt(s.rate)+" %","",true)}</div>${btn("↶ Annuler","double-undo","ghost wide",s.total===0?"disabled":"")}</div>
${section("Détail",`<div class="paper stack">${C.DOUBLE_TARGETS.map((n,i)=>histBar("D"+n,s.hits[i],5,false,s.hits[i]+"/"+s.counts[i])).join("")}</div>`)}${workFooter(d)}`}
function bobHistory(s){return `<div class="list">${s.history.length?s.history.map(r=>`<div class="listrow"><span class="symbol">${r.target}</span><span class="grow"><strong>${r.hits}/3 touchées</strong><span class="sub" style="display:block">${r.delta>=0?"+":""}${r.delta} pts</span></span><strong class="nowrap ${r.score<0?"bad":""}">${r.score}</strong></div>`).join(""):'<div class="empty">Les volées apparaîtront ici.</div>'}</div>`}
function bobWork(d){const a=d.data,s=C.bobStats(a),done=s.finished,t=s.played===20?"Bull":"D"+(s.played+1),value=s.played===20?50:(s.played+1)*2;return `${workHeader(d,"Départ à 27 points. Vise D1 à D20 puis le plein bull (50), avec trois fléchettes par cible.")}
 <div class="paper stack">
 <div class="tabs">${[["training","Entraînement"],["normal","Classique"]].map(([key,label])=>`<button data-action="bob-mode:${key}" class="${a.mode===key?"active":""}" ${s.played?"disabled":""}>${label}</button>`).join("")}</div>
 <p class="small muted">${a.mode==="training"?"Tu vas jusqu'au bull même si ton score devient nul ou négatif.":"La partie s’arrête si ton score atteint zéro ou devient négatif."}</p>
 <div class="grid2">${metric("Score",s.score+" pts","",true)}${metric("Doubles réussis",s.hits+" / "+s.darts,fmt(s.rate)+" %")}</div>
 <div class="current"><small>${done?(s.eliminated?"Partie terminée · élimination":"Exercice terminé"):"Double à viser"}</small><span class="num" style="${t==="Bull"?"font-size:48px":""}">${done?"✓":t}</span><small>${done?s.played+" volées jouées":"Volée "+(s.played+1)+"/21 · "+value+" pts par touche"}</small></div>
 ${progress(s.played/21*100)}
 ${done?`<p class="message ${s.eliminated?"warn":""}">Score final : <strong>${s.score}</strong> points. ${s.eliminated?"Tu as atteint "+s.history.at(-1).target+".":"Les 21 cibles sont terminées."}</p>`:`<p class="small muted">Nombre de doubles touchés dans ta volée :</p><div class="grid2">${[0,1,2,3].map(n=>btn(n+" · "+(n?n*value:"−"+value)+" pts","bob-hit:"+n,n?"primary big":"outline big")).join("")}</div>`}
 ${btn("↶ Annuler la dernière volée","bob-undo","ghost wide",s.played?"":"disabled")}
 </div>
 ${section("Historique par double",bobHistory(s))}
 ${workFooter(d)}`}
function scoringWork(d){const s=C.scoringStats(d.data.scores),done=s.finished;return `${workHeader(d,"10 volées de 3 fléchettes. Saisis le vrai score indiqué par ta cible après chaque volée.")}
<div class="paper stack"><div class="spaced"><strong>Volées</strong><strong>${s.count}/10</strong></div>${progress(s.count*10)}<div class="grid3">${metric("Total",s.total)}${metric("Moyenne",s.count?fmt(s.avg):"—","",true)}${metric("Record",s.count?s.best:"—")}</div>
${done?'<p class="message">Les 10 volées sont terminées.</p>':`<form id="score-form" class="stack gap-sm"><label for="score-input" class="small muted">Score de la volée ${s.count+1}</label><input id="score-input" class="input big" type="number" inputmode="numeric" min="0" max="180" step="1" autocomplete="off" placeholder="0–180" value="${esc(scoringEntry)}" required><button type="submit" class="action primary wide">Valider la volée</button></form>`}
${btn("↶ Corriger la dernière volée","score-undo","ghost wide",s.count===0?"disabled":"")}</div>
${section("Les dix volées",`<div class="paper stack"><div class="score-grid">${Array.from({length:10},(_,i)=>`<div class="score-cell ${d.data.scores[i]!==undefined&&d.data.scores[i]===s.best?"best":""}"><small>#${i+1}</small><strong>${d.data.scores[i]??"—"}</strong></div>`).join("")}</div>${d.data.scores.map((n,i)=>histBar("#"+(i+1),n,180,n===s.best)).join("")}</div>`)}
${workFooter(d)}`}
function gameWork(d){const a=d.data,s=C.gameStats(a),done=s.finished;return `${workHeader(d,"Ton logiciel de cible gère le score. Ici, compte seulement les fléchettes et les volées.")}
<div class="paper stack">
<div class="tabs">${[301,501].map(k=>`<button data-action="game-start:${k}" class="${a.start===k?"active":""}" ${s.darts?"disabled":""}>${k}</button>`).join("")}</div>
<div class="tabs">${[["straight","Sortie libre"],["double","Double out"]].map(([k,t])=>`<button data-action="game-rule:${k}" class="${a.rule===k?"active":""}" ${s.darts?"disabled":""}>${t}</button>`).join("")}</div>
<div class="grid2">${metric("Volées",s.visits)}${metric("Fléchettes",s.darts,"",true)}</div>
${done?`<div class="message"><strong>Terminé en ${s.darts} fléchettes !</strong><br>Moyenne : ${fmt(s.avg,2)} points / volée</div>`:`${btn("+3 · Une volée","game-add:3","primary big wide")}${btn("Bust (+3 fléchettes)","game-bust","outline wide")}<p class="small muted">Tu termines sur cette volée ?</p><div class="grid3">${[1,2,3].map(k=>btn("Fin en "+k,"game-finish:"+k,"secondary")).join("")}</div>`}
<div class="spaced"><span class="small muted">Busts : ${s.busts}</span>${btn("↶ Annuler","game-undo","ghost smallbtn",s.darts?"":"disabled")}</div>
${a.visits.length?`<div class="chips">${a.visits.map(v=>`<span class="chip ${v.bust?"fail":v.finish?"hit":""}">${v.bust?"B":v.darts}</span>`).join("")}</div>`:""}
${done?`<div class="field"><label for="game-note">Note de fin (facultatif)</label><input class="input" id="game-note" maxlength="160" placeholder="Ex. sortie T7" value="${esc(a.note||"")}"></div>`:""}
</div>
${!s.darts?`<details class="paper"><summary>Saisir une ancienne partie</summary><form id="manual-game" class="stack"><div class="formgrid"><div class="field"><label for="manual-darts">Fléchettes</label><input class="input" id="manual-darts" type="number" min="1" step="1" inputmode="numeric" required></div><div class="field"><label for="manual-busts">Busts</label><input class="input" id="manual-busts" type="number" min="0" step="1" value="0" inputmode="numeric" required></div></div><div class="field"><label for="manual-note">Note (facultatif)</label><input class="input" id="manual-note" maxlength="160" placeholder="Ex. premier 301, sortie T7"></div><button type="submit" class="action secondary wide">Valider ce résultat</button></form></details>`:""}
${workFooter(d)}`}
function work(){const d=db.draft;if(!d)return title("Aucun exercice")+"<p>Reviens à l’accueil.</p>";switch(d.type){case"warmup":return warmup(d);case"precision":return precisionWork(d);case"clock":return clockWork(d);case"doubles":return doublesWork(d);case"bob27":return bobWork(d);case"scoring":return scoringWork(d);case"game":return gameWork(d)}}
let gameFilter="301:straight",precisionFilter="pair",bobFilter="training";
function sortedEntries(type){return db.entries.filter(e=>e.type===type).slice().sort((a,b)=>a.finishedAt.localeCompare(b.finishedAt))}
function chart(series,maxHint=0){const points=series.flatMap(s=>s.values),max=Math.max(maxHint,...points,1),ymax=maxHint===100?100:Math.ceil(max/10)*10,ymin=Math.floor(Math.min(0,...points)/10)*10,span=ymax-ymin;const w=338,h=170,l=38,r=12,t=13,b=29,plotW=w-l-r,plotH=h-t-b;const x=(i,n)=>n<=1?l+plotW/2:l+i*plotW/(n-1),y=v=>t+plotH*(1-(v-ymin)/span);
 if(!points.length)return '<p class="muted small center" style="padding:30px 0">Aucune mesure. Les courbes apparaîtront après tes exercices.</p>';
 return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Courbe des résultats dans l'ordre des séances">${[0,.25,.5,.75,1].map(p=>`<line x1="${l}" y1="${y(ymin+span*p)}" x2="${w-r}" y2="${y(ymin+span*p)}" stroke="#e0e5da" stroke-dasharray="3 3"/><text x="${l-6}" y="${y(ymin+span*p)+3}" text-anchor="end">${Math.round(ymin+span*p)}</text>`).join("")}${series.map(s=>`<polyline fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${s.values.map((v,i)=>x(i,s.values.length)+","+y(v)).join(" ")}"/>${s.values.map((v,i)=>`<circle cx="${x(i,s.values.length)}" cy="${y(v)}" r="3.2" fill="${s.color}" stroke="#fff" stroke-width="1"><title>${fmt(v)}</title></circle>`).join("")}`).join("")}<text x="${l}" y="${h-6}">Ancien</text><text x="${w-r}" y="${h-6}" text-anchor="end">Récent</text></svg><div class="row" style="flex-wrap:wrap">${series.map(s=>`<span class="mark"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${s.color};margin-right:5px"></span>${s.label}</span>`).join("")}</div>`
}
function stats(){let entries=sortedEntries(statsMode),series=[],header="",maxHint=0,records="";
 const group=(list,label,color)=>({label,color,values:list.map(C.metric)});
 if(statsMode==="precision"){
 const sectorEntries=t=>entries.filter(e=>e.data.target===t),sumTarget=t=>{const list=sectorEntries(t),hit=list.reduce((n,e)=>n+C.precision(e.data.shots,t).hit,0),n=list.reduce((n,e)=>n+e.data.shots.length,0);return {t,list,hit,n,rate:C.percent(hit,n)}};
 header="Précision (%)";maxHint=100;
 if(precisionFilter==="pair"){const a=sumTarget(20),b=sumTarget(19);series=[group(a.list,"20","#54845e"),group(b.list,"19","#b17b4e")];records=`<div class="grid2">${[a,b].map(x=>metric(x.t+" · précision cumulée",x.n?fmt(x.rate)+" %":"—",x.n+" lancers",true)).join("")}</div>`;entries=entries.filter(e=>[19,20].includes(e.data.target))}
 else if(precisionFilter==="all"){const rows=C.PRECISION_TARGETS.map(sumTarget).filter(x=>x.n).sort((a,b)=>a.t==="bull"?1:b.t==="bull"?-1:a.t-b.t);header="Précision cumulée par secteur";records=rows.length?`<div class="paper stack">${rows.map(x=>`<div><div class="spaced small"><strong>${targetName(x.t)}</strong><span>${x.hit}/${x.n} · ${fmt(x.rate)} %</span></div>${progress(x.rate)}</div>`).join("")}</div>`:empty("Aucun secteur testé.");series=[]}
 else{const t=precisionFilter==="bull"?"bull":Number(precisionFilter),x=sumTarget(t);series=[group(x.list,targetName(t),"#54845e")];records=`<div class="grid2">${metric("Précision cumulée",x.n?fmt(x.rate)+" %":"—",x.n+" lancers",true)}${metric("Dernier résultat",x.list.length?fmt(C.metric(x.list.at(-1)))+" %":"—")}</div>`;entries=x.list}
 }else if(statsMode==="clock"){header="Tour de l’horloge (fléchettes)";series=[group(entries,"Fléchettes · plus bas = mieux","#54845e")];records=`<div class="grid2">${metric("Record",entries.length?Math.min(...entries.map(C.metric))+" fl.":"—","Bull inclus",true)}${metric("Dernier résultat",entries.length?C.metric(entries.at(-1))+" fl.":"—")}</div>`
 }else if(statsMode==="scoring"){header="Scoring (points / volée)";series=[group(entries,"Moyenne des dix volées","#54845e")];records=`<div class="grid2">${metric("Meilleure moyenne",entries.length?fmt(Math.max(...entries.map(C.metric))):"—","Pts / volée",true)}${metric("Meilleure volée",entries.length?Math.max(...entries.map(e=>C.scoringStats(e.data.scores).best)):"—","Points")}</div>`
 }else if(statsMode==="doubles"){header="Doubles réussis (%)";maxHint=100;series=[group(entries,"Réussite","#54845e")];records=`<div class="grid2">${metric("Record",entries.length?fmt(Math.max(...entries.map(C.metric)))+" %":"—","",true)}${metric("Dernier résultat",entries.length?fmt(C.metric(entries.at(-1)))+" %":"—")}</div>`
 }else if(statsMode==="bob27"){entries=entries.filter(e=>e.data.mode===bobFilter);header="Bob’s 27 (score final)";series=[group(entries,bobFilter==="training"?"Entraînement · négatif permis":"Classique · élimination","#54845e")];records=`<div class="grid2">${metric("Meilleur score",entries.length?Math.max(...entries.map(C.metric)):"—","Points",true)}${metric("Doubles réussis",entries.length?fmt(C.bobStats(entries.at(-1).data).rate)+" %":"—","Dernier test")}</div>`
 }else if(statsMode==="game"){const [start,rule]=gameFilter.split(":");entries=entries.filter(e=>e.data.start===Number(start)&&e.data.rule===rule);header="Parties (points / volée)";series=[group(entries,"Moyenne • même règle de sortie","#54845e")];records=`<div class="grid2">${metric("Record",entries.length?Math.min(...entries.map(e=>C.gameStats(e.data).darts))+" fl.":"—","",true)}${metric("Meilleure moyenne",entries.length?fmt(Math.max(...entries.map(C.metric))):"—","Pts / volée")}</div>`}
 const totalDarts=db.entries.reduce((n,e)=>{const a=e.data;return n+(e.type==="warmup"?a.count:e.type==="precision"?a.shots.length:e.type==="clock"?C.clockStats(a.attempts).total:e.type==="scoring"?a.scores.length*3:e.type==="doubles"?a.attempts.length:e.type==="bob27"?C.bobStats(a).darts:C.gameStats(a).darts)},0);
 return `${title("Progression","Tes résultats, dans des conditions comparables.")}
 <div class="grid3">${metric("Séances",db.sessions.length)}${metric("Exercices",db.entries.length)}${metric("Fléchettes",totalDarts)}</div>
 <div class="tabs">${[["precision","Précision"],["clock","Horloge"],["scoring","Scoring"],["game","Parties"],["doubles","Doubles"],["bob27","Bob’s 27"]].map(([k,t])=>`<button data-action="stats:${k}" class="${statsMode===k?"active":""}">${t}</button>`).join("")}</div>
 ${statsMode==="precision"?`<div class="field"><label for="precision-filter">Secteur</label><select id="precision-filter" class="input">${[["pair","Comparaison 19 / 20"],["all","Tous les secteurs"],...C.PRECISION_TARGETS.map(t=>[String(t),t==="bull"?"Bull":"Secteur "+t])].map(([v,t])=>`<option value="${v}" ${precisionFilter===v?"selected":""}>${t}</option>`).join("")}</select></div>`:""}
 ${statsMode==="bob27"?`<div class="field"><label for="bob-filter">Mode</label><select id="bob-filter" class="input"><option value="training" ${bobFilter==="training"?"selected":""}>Entraînement · négatif permis</option><option value="normal" ${bobFilter==="normal"?"selected":""}>Classique · élimination</option></select></div>`:""}
 ${statsMode==="game"?`<div class="field"><label for="game-filter">Format et règle</label><select id="game-filter" class="input">${[["301:straight","301 · sortie libre"],["301:double","301 · double out"],["501:straight","501 · sortie libre"],["501:double","501 · double out"]].map(([v,t])=>`<option value="${v}" ${gameFilter===v?"selected":""}>${t}</option>`).join("")}</select></div>`:""}${records}
 ${!(statsMode==="precision"&&precisionFilter==="all")?section(header,`<div class="paper stack">${chart(series,maxHint)}<p class="small muted">Les points suivent l’ordre des tests de chaque série, pas l’espacement des dates.</p></div>`):""}
 ${statsMode==="bob27"&&entries.length?section("Précision cumulée par double",`<div class="paper stack">${Array.from({length:21},(_,i)=>{const played=entries.filter(e=>C.bobStats(e.data).played>i),hits=played.reduce((n,e)=>n+e.data.rounds[i],0),n=played.length*3;return `<div><div class="spaced small"><strong>${i===20?"Bull":"D"+(i+1)}</strong><span>${n?hits+"/"+n+" · "+fmt(C.percent(hits,n))+" %":"—"}</span></div>${progress(C.percent(hits,n))}</div>`}).join("")}</div>`):""}
 ${section("Historique",entries.length?`<div class="list">${entries.slice().reverse().map(entryRow).join("")}</div>`:empty("Aucun résultat pour cet exercice."))}
 ${db.sessions.length?section("Séances terminées",`<div class="paper stack">${db.sessions.slice().reverse().map(s=>`<div class="spaced"><div><strong>${formatDate(s.date)}</strong><p class="small muted">${db.entries.filter(e=>e.sessionId===s.id).length} exercices enregistrés</p></div>${tag("Terminée","good")}</div>`).join("")}</div>`):""}
 `
}
function board(n){const index=C.WHEEL.indexOf(n);return `<div class="board"><div class="highlight" style="--angle:${index*18-9}deg"></div>${C.WHEEL.map((v,i)=>{const a=i*Math.PI/10-Math.PI/2;return `<span class="n ${v===n?"best":""}" style="left:${50+44*Math.cos(a)}%;top:${50+44*Math.sin(a)}%">${v}</span>`}).join("")}</div>`}
function strategy(){const ps=sortedEntries("precision"),by=t=>ps.filter(e=>e.data.target===t);let options=[];for(const t of [20,19,...C.PRECISION_TARGETS.filter(t=>typeof t==="number"&&t!==20&&t!==19)]){const a=by(t);if(a.length){options.push({key:"all"+t,label:`Tous les tests du ${t} (${a.reduce((n,e)=>n+e.data.shots.length,0)} fl.)`,target:t,shots:a.flatMap(e=>e.data.shots)});options.push({key:"last"+t,label:"Dernier test du "+t,target:t,shots:a.at(-1).data.shots})}}
 if(options.length&&!options.some(o=>o.key===strategySource))strategySource=options[0].key;
 const source=options.find(o=>o.key===strategySource),floor=Math.max(1,Math.min(20,Number(db.prefs.floor)||11)),observed=strategyMode==="obs"&&source,r=observed?C.strategyObserved(source.shots,source.target,floor):C.strategySymmetric(strategyP,floor);
 const best=r.best;return `${title("Stratégie de tir","Maximise ton score attendu, sans renoncer à toute dignité.")}
 <div class="paper stack"><div class="tabs">${[["sim","Simulation"],["obs","Mes résultats"]].map(([k,t])=>`<button data-action="strategy:${k}" class="${strategyMode===k?"active":""}">${t}</button>`).join("")}</div>
 ${strategyMode==="obs"?(options.length?`<div class="field"><label for="strategy-source">Test de référence</label><select class="input" id="strategy-source">${options.map(o=>`<option value="${o.key}" ${o.key===strategySource?"selected":""}>${o.label}</option>`).join("")}</select><p class="small muted">${source.shots.length} fléchettes · précision ${fmt(C.precision(source.shots,source.target).rate)} %</p></div>`:'<p class="message warn">Enregistre un test de précision sur un secteur numéroté. En attendant, les résultats ci-dessous utilisent la simulation.</p>'):""}
 ${!observed?`<div class="slider-row"><div class="spaced"><label for="strategy-precision"><strong>Précision sur le secteur</strong></label><strong id="strategy-p-label">${strategyP} %</strong></div><input id="strategy-precision" class="slider" type="range" min="0" max="100" step="1" value="${strategyP}"><p class="small muted">Les erreurs sont réparties à 50/50 sur les voisins directs.</p></div>`:""}
 <div class="divider"></div><div class="slider-row"><div class="spaced"><label for="ego"><strong>Mode ego · secteur minimum</strong></label><strong id="ego-label">${floor}</strong></div><input id="ego" class="slider" type="range" min="1" max="20" value="${floor}"><div class="spaced small muted"><span>Pragmatisme</span><span>Dignité absolue</span></div></div></div>
 <div class="hero"><div class="spaced"><div class="stack gap-sm"><span class="eyebrow">Secteur recommandé</span><h1 style="font-size:64px">${best.target}</h1><p class="muted">Voisins : ${best.left} et ${best.right}</p></div>${board(best.target)}</div><div class="grid2"><div><span class="small muted">Points / volée</span><h2 style="font-size:29px">${fmt(best.volume,2)}</h2></div><div><span class="small muted">Gain vs 20</span><h2 style="font-size:29px">+${fmt(Math.max(0,best.volume-r.base.volume),2)}</h2></div></div></div>
 <div class="grid2">${metric("Sans restriction",r.optimal.target,"Secteur statistique")}${metric("Coût de l’ego","−"+fmt(Math.max(0,r.optimal.volume-best.volume),2),"Pts / volée")}</div>
 ${section("Classement",`<div class="paper stack">${r.eligible.slice(0,expandedRank?20:5).map((a,i)=>`<div class="rank ${i===0?"top":""}"><span class="num">${a.target}</span><div class="rankbar"><i style="width:${best.volume?a.volume/best.volume*100:0}%"></i></div><span class="val">${fmt(a.volume,2)}</span></div>`).join("")}${r.eligible.length>5?btn(expandedRank?"Afficher moins":"Afficher tous les secteurs admissibles","rank-more","ghost wide"):""}</div>`)}
 <details class="paper"><summary>Comment fonctionne le calcul ?</summary><p class="small muted">Le modèle observé transpose chaque décalage angulaire du test à tous les secteurs, même les erreurs éloignées. Les ratés valent 0, les bull valent 25 ou 50. Pour les secteurs, il ignore les multiplicateurs doubles et triples : les estimations sont des équivalents simples. Il suppose aussi que ta dispersion se comporte de la même façon partout sur la cible. Ce n'est pas un modèle de checkout.</p><div class="divider" style="margin:12px 0"></div><p class="small muted">Mode ego minimum 11, erreurs symétriques : 11 jusqu’à 25 %, 14 jusqu’à 50 %, 19 jusqu’à 66,7 %, puis 20. Ces seuils ne s’appliquent qu’à la simulation théorique.</p></details>`
}
function detail(){const e=db.entries.find(x=>x.id===detailId);if(!e)return title("Résultat indisponible");const d=e.data,s=summary(e);let content="";
 if(e.type==="precision"){const p=C.precision(d.shots,d.target);content=`<div class="grid2">${metric("Précision",fmt(p.rate)+" %","",true)}${metric(d.target==="bull"?"Bull touché":"Secteur + voisins",fmt(p.near)+" %")}</div><div class="paper stack">${[d.target,...C.WHEEL.filter(n=>n!==d.target),25,50,0].filter(n=>p.counts[n]).map(n=>histBar(n===0?"Raté":n,p.counts[n],p.n,C.isTargetHit(n,d.target))).join("")}</div><div class="paper history">${p.visits.map((v,i)=>`<div class="spaced"><span class="small muted">#${i+1}</span><div class="chips">${v.map(n=>`<span class="chip ${C.isTargetHit(n,d.target)?"hit":""}">${n===0?"×":n}</span>`).join("")}</div></div>`).join("")}</div>`}
 if(e.type==="bob27"){const b=C.bobStats(d);content=`<div class="grid2">${metric("Doubles réussis",b.hits+" / "+b.darts,"",true)}${metric("Volées",b.played+" / 21")}</div>${bobHistory(b)}`}
 if(e.type==="clock"){const c=C.clockStats(d.attempts);content=`<div class="paper clock-grid">${c.counts.map((n,i)=>`<div class="clock-cell ${n<=3?"fast":n<=6?"medium":"slow"}"><strong>${i===20?"Bull":i+1}</strong><span>${n} fl.</span></div>`).join("")}</div>`}
 if(e.type==="doubles"){const a=C.doubleStats(d.attempts);content=`<div class="paper stack">${C.DOUBLE_TARGETS.map((n,i)=>histBar("D"+n,a.hits[i],5,false,a.hits[i]+"/5")).join("")}</div>`}
 if(e.type==="scoring"){const a=C.scoringStats(d.scores);content=`<div class="paper stack">${d.scores.map((n,i)=>histBar("#"+(i+1),n,180,n===a.best)).join("")}</div>`}
 if(e.type==="game"){const a=C.gameStats(d);content=`<div class="grid2">${metric("Moyenne",fmt(a.avg,2),"Points / volée",true)}${metric("Busts",a.busts)}</div>${d.note?`<div class="paper">${esc(d.note)}</div>`:""}${d.manual?'<p class="small muted">Résultat saisi manuellement.</p>':`<div class="paper chips">${d.visits.map(v=>`<span class="chip ${v.bust?"fail":v.finish?"hit":""}">${v.bust?"B":v.darts}</span>`).join("")}</div>`}`}
 return `${title(name(e),formatDate(e.finishedAt))}<div class="hero"><span class="eyebrow">Résultat enregistré</span><h1>${s.value}</h1><p class="muted">${s.sub}</p></div>${content}${btn("Supprimer ce résultat","delete-entry","danger wide")}`
}
function settings(){return `${title("Réglages","Tes données t'appartiennent.")}
<div class="paper settings-block"><h2>Installation</h2><p class="muted">Sur iPhone : Safari → Partager → Ajouter à l’écran d’accueil. Sur Android : Chrome → menu → Installer l’application ou Ajouter à l’écran d’accueil.</p>${installPrompt?btn("Installer Mire","install","primary wide"):""}<p class="small muted">L’application doit être hébergée sur HTTPS pour être installable et fonctionner hors ligne après le premier chargement.</p></div>
<div class="paper settings-block"><h2>Sauvegarde</h2><p class="muted">Les résultats sont enregistrés dans le navigateur de cet appareil. Ils ne sont pas synchronisés automatiquement. Exporte régulièrement un fichier de sauvegarde.</p>${btn("Exporter la sauvegarde JSON","export-json","primary wide")}${btn("Exporter les résultats CSV","export-csv","outline wide")}<label class="action outline wide file">Restaurer une sauvegarde JSON<input type="file" id="restore-file" accept=".json,application/json"></label><p class="small muted">La restauration remplace les données locales après confirmation.</p></div>
<div class="paper settings-block"><h2>À propos</h2><p>Mire — Carnet de fléchettes v1.1.1</p><p class="muted small">Sans compte, sans publicité, sans serveur. Conçu pour un entraînement progressif et des données comparables.</p></div>
${btn("Effacer toutes mes données","clear-all","danger wide")}
`}
function render(){if(view==="work"&&!db.draft)view="home";let html="";switch(view){case"home":html=home();break;case"exercises":html=exercises();break;case"work":html=work();break;case"stats":html=stats();break;case"strategy":html=strategy();break;case"settings":html=settings();break;case"detail":html=detail();break}
 app.innerHTML=`${header()}<main class="main ${view==="work"?"work":""}">${storageWarning?`<p class="message error">${esc(storageWarning)}</p>`:""}${html}</main>${view==="work"?"":nav()}`
}
function download(filename,text,mime){const url=URL.createObjectURL(new Blob([text],{type:mime}));const a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function exportJSON(){download("mire-sauvegarde-"+new Date().toISOString().slice(0,10)+".json",JSON.stringify(db,null,2),"application/json");toast("Sauvegarde exportée")}
function exportCSV(){const head=["Date","Exercice","Secteur","Format","Règle","Fléchettes","Précision (%)","Moyenne (3 fl.)","Meilleure volée","Busts","Score Bob’s 27","Note"];const rows=db.entries.map(e=>{const a=e.data;let n="",p="",avg="",best="",bust="",format="",rule="",target="",bob="";if(e.type==="precision"){const s=C.precision(a.shots,a.target);n=s.n;p=fmt(s.rate,2);target=a.target;best=s.best+"/3"}if(e.type==="clock")n=C.clockStats(a.attempts).total;if(e.type==="warmup")n=a.count;if(e.type==="doubles"){n=25;p=fmt(C.doubleStats(a.attempts).rate,2)}if(e.type==="bob27"){const s=C.bobStats(a);n=s.darts;p=fmt(s.rate,2);bob=s.score;rule=a.mode}if(e.type==="scoring"){const s=C.scoringStats(a.scores);n=30;avg=fmt(s.avg,2);best=s.best}if(e.type==="game"){const s=C.gameStats(a);n=s.darts;avg=fmt(s.avg,2);bust=s.busts;format=a.start;rule=a.rule==="double"?"Double out":"Sortie libre"}return[e.finishedAt,name(e),target,format,rule,n,p,avg,best,bust,bob,a.note||""]});
 const encode=s=>{let v=String(s??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};download("mire-resultats.csv","\uFEFF"+[head,...rows].map(r=>r.map(encode).join(";")).join("\r\n"),"text/csv;charset=utf-8");toast("CSV exporté")
}
function validDraft(d){if(!d)return true;if(!ex[d.key]||typeof d.id!=="string"||!d.data||!C.TYPES.includes(d.type))return false;const a=d.data,arr=x=>Array.isArray(x);
 if(d.key!==getKey(d))return false;
 if(d.type==="precision")return C.PRECISION_TARGETS.includes(a.target)&&[30,60,90].includes(a.goal)&&arr(a.shots)&&a.shots.length<=a.goal&&a.shots.every(x=>[...C.WHEEL,0,25,50].includes(x));
 if(d.type==="bob27")return C.validBob(a);
 if(d.type==="clock")return arr(a.attempts)&&a.attempts.every(x=>typeof x==="boolean")&&a.attempts.filter(Boolean).length<=21;
 if(d.type==="doubles")return arr(a.attempts)&&a.attempts.length<=25&&a.attempts.every(x=>typeof x==="boolean");
 if(d.type==="scoring")return arr(a.scores)&&a.scores.length<=10&&a.scores.every(x=>Number.isInteger(x)&&x>=0&&x<=180);
 if(d.type==="warmup")return Number.isInteger(a.count)&&a.count>=0&&a.count<=15;
 if(d.type==="game")return [301,501].includes(a.start)&&["straight","double"].includes(a.rule)&&arr(a.visits)&&a.visits.every(v=>v&&[1,2,3].includes(v.darts))&&(!a.manual||C.validEntry({id:d.id,type:"game",finishedAt:now(),data:a}));return false
}
async function restore(file){if(!file)return;try{const p=JSON.parse(await file.text());if(p.schema!==1||!Array.isArray(p.entries)||!p.entries.every(C.validEntry)||!Array.isArray(p.sessions)||!p.sessions.every(s=>s&&typeof s.id==="string"&&Array.isArray(s.plan)&&s.plan.every(k=>ex[k]))||!validDraft(p.draft)||p.activeSession&&(!Array.isArray(p.activeSession.plan)||!p.activeSession.plan.every(k=>ex[k])))throw Error("La structure du fichier est invalide.");if(!confirm("Restaurer "+p.entries.length+" résultats et remplacer les données locales actuelles ?"))return;db={...C.blank(),...p,prefs:{floor:11,...p.prefs}};save();toast("Sauvegarde restaurée");go("home")}catch(e){toast("Sauvegarde non valide : "+e.message)}}
function changeDraft(fn){if(!db.draft)return;mutate(()=>fn(db.draft.data))}
app.addEventListener("click",ev=>{const button=ev.target.closest("[data-action]");if(!button||button.disabled)return;const [action,param]=button.dataset.action.split(/:(.*)/s);const d=db.draft;
 switch(action){
 case"nav":go(param);break;
 case"back":go(view==="detail"?"stats":"home");break;
 case"resume":if(d)go("work");break;
 case"start-session":startSession();break;
 case"finish-session":finishSession();break;
 case"launch":launch(param);break;
 case"abandon":if(confirm("Abandonner cet exercice et effacer ses lancers ?")){db.draft=null;save();go("home")}break;
 case"save-entry":saveEntry();break;
 case"warm":if(d&&!C.complete(d))changeDraft(a=>{const step=Math.min(15-a.count,Number(param));(a.steps??=[]).push(step);a.count+=step});break;
 case"warm-undo":changeDraft(a=>a.count=Math.max(0,a.count-(a.steps?.pop()??3)));break;
 case"goal":changeDraft(a=>{if(a.shots.length<=Number(param))a.goal=Number(param)});break;
 case"shot":if(d&&!C.complete(d))changeDraft(a=>a.shots.push(Number(param)));break;
 case"shot-undo":changeDraft(a=>a.shots.pop());break;
 case"precision-other":precisionOther=!precisionOther;render();break;
 case"clock":if(d&&!C.complete(d))changeDraft(a=>{if(param==="3")a.attempts.push(false,false,false);else a.attempts.push(param==="1")});break;
 case"clock-undo":changeDraft(a=>a.attempts.pop());break;
 case"bob-mode":changeDraft(a=>{if(!a.rounds.length&&["training","normal"].includes(param))a.mode=param});break;
 case"bob-hit":if(d&&!C.complete(d)&&[0,1,2,3].includes(Number(param)))changeDraft(a=>a.rounds.push(Number(param)));break;
 case"bob-undo":changeDraft(a=>a.rounds.pop());break;
 case"double":if(d&&!C.complete(d))changeDraft(a=>a.attempts.push(param==="1"));break;
 case"double-undo":changeDraft(a=>a.attempts.pop());break;
 case"score-undo":changeDraft(a=>{const n=a.scores.pop();scoringEntry=n===undefined?"":String(n)});document.getElementById("score-input")?.focus();break;
 case"game-start":changeDraft(a=>{if(!C.gameStats(a).darts)a.start=Number(param)});break;
 case"game-rule":changeDraft(a=>{if(!C.gameStats(a).darts)a.rule=param});break;
 case"game-add":if(d&&!C.complete(d))changeDraft(a=>a.visits.push({darts:3,bust:false,finish:false}));break;
 case"game-bust":if(d&&!C.complete(d))changeDraft(a=>a.visits.push({darts:3,bust:true,finish:false}));break;
 case"game-finish":if(d&&!C.complete(d))changeDraft(a=>a.visits.push({darts:Number(param),bust:false,finish:true}));break;
 case"game-undo":changeDraft(a=>{if(a.manual)delete a.manual;else a.visits.pop()});break;
 case"stats":statsMode=param;render();break;
 case"strategy":strategyMode=param;render();break;
 case"rank-more":expandedRank=!expandedRank;render();break;
 case"detail":showDetail(param);break;
 case"delete-entry":if(confirm("Supprimer définitivement ce résultat ?")){db.entries=db.entries.filter(e=>e.id!==detailId);save();toast("Résultat supprimé");go("stats")}break;
 case"export-json":exportJSON();break;
 case"export-csv":exportCSV();break;
 case"clear-all":if(confirm("Effacer définitivement toutes tes séances et statistiques locales ? Exporte une sauvegarde avant de continuer.")){db=C.blank();save();toast("Données effacées");go("home")}break;
 case"install":if(installPrompt){installPrompt.prompt();installPrompt.userChoice.then(()=>{installPrompt=null;render()})}break;
 }
});
app.addEventListener("input",e=>{const el=e.target;if(el.id==="score-input")scoringEntry=el.value;
 if(el.id==="game-note"&&db.draft){db.draft.data.note=el.value;save()}
 if(el.id==="strategy-precision"){strategyP=Number(el.value);document.getElementById("strategy-p-label").textContent=el.value+" %"}
 if(el.id==="ego"){db.prefs.floor=Number(el.value);document.getElementById("ego-label").textContent=el.value}
});
app.addEventListener("change",e=>{const el=e.target;
 if(el.id==="strategy-precision"||el.id==="ego"){save();render()}
 if(el.id==="strategy-source"){strategySource=el.value;render()}
 if(el.id==="game-filter"){gameFilter=el.value;render()}
 if(el.id==="precision-filter"){precisionFilter=el.value;render()}
 if(el.id==="bob-filter"){bobFilter=el.value;render()}
 if(el.id==="precision-target"&&db.draft?.type==="precision"&&db.draft.data.free&&!db.draft.data.shots.length){const target=el.value==="bull"?"bull":Number(el.value);if(C.PRECISION_TARGETS.includes(target))changeDraft(a=>a.target=target)}
 if(el.id==="restore-file")restore(el.files[0])
});
app.addEventListener("submit",e=>{e.preventDefault();const d=db.draft;if(!d)return;
 if(e.target.id==="score-form"){const input=document.getElementById("score-input"),n=Number(input.value);if(input.value.trim()===""||!Number.isInteger(n)||n<0||n>180||C.complete(d)){toast("Entre un score de 0 à 180");return}scoringEntry="";changeDraft(a=>a.scores.push(n));document.getElementById("score-input")?.focus()}
 if(e.target.id==="manual-game"){const darts=Number(document.getElementById("manual-darts").value),busts=Number(document.getElementById("manual-busts").value),note=document.getElementById("manual-note").value;if(!Number.isInteger(darts)||darts<1||darts>3000||!Number.isInteger(busts)||busts<0||busts>Math.floor((darts-1)/3)){toast("Nombre de fléchettes ou de busts invalide");return}changeDraft(a=>{a.manual={darts,busts};a.note=note})}
});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;if(view==="settings")render()});
if("serviceWorker"in navigator&&/^https?:$/.test(location.protocol)&&document.querySelector('link[rel="manifest"]'))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();
})();
