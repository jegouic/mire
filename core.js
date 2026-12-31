(function(root,factory){const c=factory();if(typeof module==="object"&&module.exports)module.exports=c;else root.VoleeCore=c})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const WHEEL=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const DOUBLE_TARGETS=[20,16,10,8,4];
const TYPES=["warmup","precision","clock","doubles","scoring","game","bob27"];
const sum=x=>x.reduce((s,n)=>s+n,0);
const percent=(a,b)=>b?100*a/b:0;
const average=(a,b)=>b?a/b:0;
const adjacent=(n,offset=1)=>WHEEL[(WHEEL.indexOf(n)+offset+20)%20];
const PRECISION_TARGETS=[...Array.from({length:20},(_,i)=>i+1),"bull"];
const isTargetHit=(shot,target)=>target==="bull"?(shot===25||shot===50):shot===target;
const countBy=shots=>shots.reduce((a,n)=>(a[n]=(a[n]||0)+1,a),{});
function precision(shots,target){const counts=countBy(shots),n=shots.length,hit=shots.filter(k=>isTargetHit(k,target)).length;const visits=[];for(let i=0;i<n;i+=3)visits.push(shots.slice(i,i+3));const near=target==="bull"?hit:hit+(counts[adjacent(target,-1)]||0)+(counts[adjacent(target,1)]||0);return{counts,n,hit,rate:percent(hit,n),near:percent(near,n),best:Math.max(0,...visits.map(v=>v.filter(k=>isTargetHit(k,target)).length)),visits}}
function bobStats(d){const rounds=d.rounds||[],training=d.mode==="training";let score=27,hits=0;const history=[];for(let i=0;i<Math.min(21,rounds.length);i++){if(!training&&score<=0)break;const value=i===20?50:(i+1)*2,count=rounds[i],delta=count?count*value:-value;score+=delta;hits+=count;history.push({target:i===20?"Bull":("D"+(i+1)),hits:count,value,delta,score})}const played=history.length,eliminated=!training&&score<=0;return{score,hits,played,darts:played*3,rate:percent(hits,played*3),history,eliminated,finished:eliminated||played===21}}
function validBob(d,finished=false){if(!["training","normal"].includes(d.mode)||!Array.isArray(d.rounds)||d.rounds.length>21||!d.rounds.every(n=>Number.isInteger(n)&&n>=0&&n<=3))return false;const b=bobStats(d);return b.played===d.rounds.length&&(!finished||b.finished)}
function clockStats(attempts){const counts=Array(21).fill(0);let index=0;for(const hit of attempts){if(index>=21)break;counts[index]++;if(hit)index++}return{counts,index,total:sum(counts),finished:index===21,rate:percent(index,sum(counts))}}
function doubleStats(attempts){const counts=Array(5).fill(0),hits=Array(5).fill(0);attempts.slice(0,25).forEach((hit,i)=>{const j=Math.floor(i/5);counts[j]++;if(hit)hits[j]++});return{counts,hits,total:sum(counts),success:sum(hits),rate:percent(sum(hits),sum(counts)),finished:attempts.length===25}}
function scoringStats(scores){return{total:sum(scores),count:scores.length,avg:average(sum(scores),scores.length),best:Math.max(0,...scores),finished:scores.length===10}}
function gameStats(d){const visits=d.visits||[];const darts=d.manual?d.manual.darts:sum(visits.map(v=>v.darts));const busts=d.manual?d.manual.busts:visits.filter(v=>v.bust).length;const finished=!!d.manual||!!visits[visits.length-1]?.finish;return{darts,busts,visits:Math.ceil(darts/3),finished,avg:finished&&darts?d.start*3/darts:0}}
function strategyObserved(shots,reference,min=1){
 const n=shots.length,idx=WHEEL.indexOf(reference);if(idx<0)throw Error("Secteur de référence invalide");
 const all=WHEEL.map((target,i)=>{const points=sum(shots.map(s=>{const j=WHEEL.indexOf(s);if(j>=0)return WHEEL[(i+j-idx+20)%20];return s===25||s===50?s:0}));return {target,avg:n?points/n:0,volume:n?3*points/n:0,left:adjacent(target,-1),right:adjacent(target,1)}}).sort((a,b)=>b.avg-a.avg||b.target-a.target);
 return{all,eligible:all.filter(s=>s.target>=min),best:all.find(s=>s.target>=min),optimal:all[0],base:all.find(s=>s.target===20),n}
}
function strategySymmetric(p,min=1){
 const r=Math.max(0,Math.min(1,p/100));
 const all=WHEEL.map(target=>{const left=adjacent(target,-1),right=adjacent(target,1),avg=r*target+(1-r)*(left+right)/2;return{target,avg,volume:3*avg,left,right}}).sort((a,b)=>b.avg-a.avg||b.target-a.target);
 return{all,eligible:all.filter(s=>s.target>=min),best:all.find(s=>s.target>=min),optimal:all[0],base:all.find(s=>s.target===20),n:0}
}
function validEntry(e){if(!e||typeof e.id!=="string"||!TYPES.includes(e.type)||!e.data||typeof e.finishedAt!=="string")return false;const d=e.data;
 const bools=a=>Array.isArray(a)&&a.every(x=>typeof x==="boolean");
 if(e.type==="precision")return PRECISION_TARGETS.includes(d.target)&&Array.isArray(d.shots)&&d.shots.length>0&&d.shots.every(x=>[0,25,50,...WHEEL].includes(x));
 if(e.type==="bob27")return validBob(d,true);
 if(e.type==="clock")return bools(d.attempts)&&clockStats(d.attempts).finished;
 if(e.type==="doubles")return bools(d.attempts)&&d.attempts.length===25;
 if(e.type==="warmup")return Number.isInteger(d.count)&&d.count>=15;
 if(e.type==="scoring")return Array.isArray(d.scores)&&d.scores.length===10&&d.scores.every(x=>Number.isInteger(x)&&x>=0&&x<=180);
 if(e.type==="game")return [301,501].includes(d.start)&&["straight","double"].includes(d.rule)&&Array.isArray(d.visits)&&d.visits.every(v=>v&&[1,2,3].includes(v.darts))&&(!d.manual||(Number.isInteger(d.manual.darts)&&d.manual.darts>0&&Number.isInteger(d.manual.busts)&&d.manual.busts>=0&&d.manual.busts<=Math.floor((d.manual.darts-1)/3)))&&gameStats(d).finished;
 return false
}
function blank(){return{schema:1,entries:[],sessions:[],activeSession:null,draft:null,prefs:{floor:11}}}
function newData(key){switch(key){case"warmup":return{type:"warmup",data:{count:0,steps:[]}};case"p20":case"p19":return{type:"precision",data:{target:Number(key.slice(1)),goal:30,shots:[]}};case"pfree":return{type:"precision",data:{target:14,free:true,goal:30,shots:[]}};case"bob27":return{type:"bob27",data:{mode:"training",rounds:[]}};case"clock":return{type:"clock",data:{attempts:[]}};case"doubles":return{type:"doubles",data:{attempts:[]}};case"scoring":return{type:"scoring",data:{scores:[]}};case"game":return{type:"game",data:{start:301,rule:"straight",visits:[],note:""}};default:throw Error("Exercice inconnu")}}
function complete(draft){const d=draft.data;switch(draft.type){case"warmup":return d.count>=15;case"precision":return d.shots.length>=d.goal;case"bob27":return bobStats(d).finished;case"clock":return clockStats(d.attempts).finished;case"doubles":return doubleStats(d.attempts).finished;case"scoring":return scoringStats(d.scores).finished;case"game":return gameStats(d).finished;default:return false}}
function metric(e){const d=e.data;switch(e.type){case"precision":return precision(d.shots,d.target).rate;case"bob27":return bobStats(d).score;case"clock":return clockStats(d.attempts).total;case"scoring":return scoringStats(d.scores).avg;case"game":return gameStats(d).avg;case"doubles":return doubleStats(d.attempts).rate;case"warmup":return d.count;default:return 0}}
return{WHEEL,DOUBLE_TARGETS,TYPES,PRECISION_TARGETS,isTargetHit,bobStats,validBob,sum,percent,average,adjacent,countBy,precision,clockStats,doubleStats,scoringStats,gameStats,strategyObserved,strategySymmetric,blank,newData,complete,validEntry,metric};
});
