const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const code=fs.readFileSync(require("node:path").join(__dirname,"../app.js"),"utf8"),core=fs.readFileSync(require("node:path").join(__dirname,"../core.js"),"utf8");let data={};
function run(){
 const handlers={},nodes={},app={innerHTML:"",addEventListener:(type,fn)=>handlers[type]=fn},toast={textContent:"",classList:{add(){},remove(){}}};let downloads=[];
 const document={getElementById(id){if(id==="app")return app;if(id==="toast")return toast;return nodes[id]??(nodes[id]={value:"",focus(){},textContent:""})},querySelector:()=>null,createElement:()=>({click(){downloads.push(this.download)},remove(){}}),body:{appendChild(){}}};
 const g={document,navigator:{},location:{protocol:"file:"},localStorage:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v},confirm:()=>true,scrollTo(){},addEventListener(){},setTimeout(){return 1},clearTimeout(){},Blob,URL:{createObjectURL:()=>"blob:mock",revokeObjectURL(){}},console,crypto:require("node:crypto").webcrypto};
 g.window=g;g.globalThis=g;const ctx=vm.createContext(g);vm.runInContext(core,ctx);vm.runInContext(code,ctx);
 const click=a=>handlers.click({target:{closest:()=>({dataset:{action:a},disabled:false})}});
 const input=(id,value)=>{const el=document.getElementById(id);el.id=id;el.value=String(value);handlers.input({target:el})};
 const change=(id,value)=>handlers.change({target:{id,value:String(value)}});
 const submit=id=>handlers.submit({preventDefault(){},target:{id}});
 return{app,click,input,change,submit,document,downloads}
}
let r=run();const text=s=>assert.ok(r.app.innerHTML.includes(s),s);const db=()=>JSON.parse(data["volee.training.v1"]);const hit=a=>r.click(a);
text("Ton entraînement.");hit("start-session");hit("launch:warmup");hit("warm:1");hit("warm-undo");assert.equal(db().draft.data.count,0);for(let i=0;i<5;i++)hit("warm:3");hit("save-entry");assert.equal(db().entries.length,1);
hit("launch:p20");for(const n of [5,20,1])for(let i=0;i<10;i++)hit("shot:"+n);text("33,3 %");r=run();text("30 / 30");hit("save-entry");
hit("launch:clock");hit("clock:3");for(let i=0;i<21;i++)hit("clock:1");text("24 fléchettes au total");hit("save-entry");assert.equal(db().entries.at(-1).data.attempts.length,24);
hit("launch:p19");for(let i=0;i<20;i++)hit("shot:19");for(let i=0;i<10;i++)hit("shot:7");hit("save-entry");
hit("launch:scoring");for(let i=0;i<10;i++){r.input("score-input",(i+1)*10);r.submit("score-form")};text("55,0");hit("score-undo");r.input("score-input",100);r.submit("score-form");hit("save-entry");
hit("launch:game");for(let i=0;i<5;i++)hit("game-add:3");hit("game-bust");hit("game-finish:1");text("47,53");r.input("game-note","Sortie T7");hit("save-entry");hit("finish-session");assert.equal(db().sessions.length,1);assert.equal(db().entries.length,6);assert.equal(db().entries.at(-1).data.note,"Sortie T7");
hit("nav:stats");text("33,3 %");hit("stats:game");text("19 fl.");hit("nav:strategy");hit("strategy:obs");text('font-size:64px">14');r.input("ego",1);r.change("ego",1);text('font-size:64px">7');
hit("nav:exercises");hit("launch:doubles");for(let i=0;i<25;i++)hit("double:"+(i%5===0?1:0));hit("save-entry");assert.equal(db().entries.length,7);
hit("nav:settings");hit("export-json");hit("export-csv");assert.equal(r.downloads.length,2);
hit("nav:exercises");hit("launch:game");for(const [id,n] of [["manual-darts",19],["manual-busts",1],["manual-note","T7"]])r.document.getElementById(id).value=String(n);r.submit("manual-game");text("47,53");hit("save-entry");assert.equal(db().entries.length,8);
hit("nav:stats");hit("stats:game");hit("detail:"+db().entries.at(-1).id);text("T7");hit("delete-entry");assert.equal(db().entries.length,7);
hit("nav:home");hit("start-session");assert.deepEqual(db().activeSession.plan.slice(0,4),["warmup","p19","clock","p20"]);
console.log("Parcours applicatif vérifié : tous les exercices, reprise, résultats, annulations, stratégie, export, saisie rétroactive, alternance. Test du DOM simulé, pas du navigateur réel.");
hit("nav:exercises");hit("launch:pfree");r.change("precision-target","14");assert.equal(db().draft.data.target,14);for(let i=0;i<30;i++)hit("shot:"+([14,11,9][i%3]));hit("save-entry");assert.equal(db().entries.at(-1).data.free,true);assert.equal(db().entries.at(-1).data.target,14);
hit("nav:exercises");hit("launch:pfree");r.change("precision-target","bull");for(let i=0;i<10;i++){hit("shot:25");hit("shot:50");hit("shot:0")}text("66,7 %");hit("save-entry");assert.equal(db().entries.at(-1).data.target,"bull");
hit("nav:stats");hit("stats:precision");r.change("precision-filter","14");text("33,3 %");text("Précision libre · 14");r.change("precision-filter","bull");text("66,7 %");r.change("precision-filter","all");text("10/30");text("20/30");
hit("nav:strategy");hit("strategy:obs");r.change("strategy-source","all14");text("30 fléchettes");assert.ok(!r.app.innerHTML.includes('value="allbull"'));
hit("nav:exercises");hit("launch:bob27");for(let i=0;i<5;i++)hit("bob-hit:0");text("-3 pts");text("D6");r=run();text("D6");for(let i=5;i<21;i++)hit("bob-hit:0");text("-443");hit("bob-undo");text("Bull");hit("bob-hit:0");hit("save-entry");assert.equal(db().entries.at(-1).data.rounds.length,21);
hit("nav:exercises");hit("launch:bob27");hit("bob-mode:normal");for(let i=0;i<5;i++)hit("bob-hit:0");text("élimination");hit("save-entry");assert.equal(db().entries.at(-1).data.rounds.length,5);
hit("nav:stats");hit("stats:bob27");text("-443");text("Précision cumulée par double");r.change("bob-filter","normal");text("-3");assert.ok(!r.app.innerHTML.includes("-443"));
hit("detail:"+db().entries.at(-1).id);text("D5");text("-3");console.log("Parcours v1.1 vérifiés : précision libre, bull, statistiques filtrées, simulateur, Bob’s 27 classique et entraînement, sauvegarde/reprise/annulation.");
