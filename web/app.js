import { layoutBoard } from "./board.js?v=4";
import { createGame, createMatch, recordHandResult, legalPlays, applyAction, observe, tileId, scoreHand } from "../dist/src/index.js";

const $ = id => document.getElementById(id);
let state, match, handNumber, worker, request = 0, selected = null, busy = false, analysisPending = false, failure = "", stats = null;
const levels = ["greedy", "heuristic", "hybrid", "adaptive"];
async function api(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error("API " + response.status + " " + path);
  return response.headers.get("content-type")?.includes("application/json") ? response.json() : null;
}
const jsonBody = body => ({ method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
function persist() {
  if (!state) return;
  api("/api/game", { ...jsonBody({ match, state, handNumber, level: $("level").value }), keepalive: true }).catch(() => {});
}
function renderRecord() {
  const el = $("record"); if (!el) return;
  el.textContent = !stats || !stats.matches
    ? "Sin partidas guardadas todavía."
    : "Récord: " + stats.wins + "V · " + stats.losses + "D · " + Math.round(stats.winRate * 100) + "% · mejor " + stats.bestScore + " pts";
}
function finishMatch() {
  const body = { winner: match.winner, scoreA: match.scores.A, scoreB: match.scores.B, hands: handNumber, level: $("level").value };
  api("/api/matches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true })
    .then(result => { stats = result; renderRecord(); })
    .catch(() => {});
}
const seats = ["Tú", "Rival derecho", "Compañero", "Rival izquierdo"];
let announcement="",actor=null,timer=0,turnStarted=0,thinkingTime=0;
const shortNames = ["Tú", "Rival 1", "Compañero", "Rival 2"];
const dots = [[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function tileNode(tile, flip = false) {
  const el = document.createElement("span");
  el.className = "tile";
  el.setAttribute("aria-label", tile.a + "–" + tile.b);
  for (const pip of flip ? [tile.b,tile.a] : [tile.a,tile.b]) {
    const half = document.createElement("span"); half.className = "half";
    for (let i=0;i<9;i++) { const dot=document.createElement("i"); if(dots[pip].includes(i)) dot.className="dot"; half.append(dot); }
    el.append(half);
  }
  return el;
}
let boardNodes = new Map();
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function drawBoard() {
  const board=$("board"), {width,height}=board.getBoundingClientRect();
  const layout=layoutBoard(state.events??[],width,height);
  const keep=new Set();
  for(const p of layout){
    const id=tileId({a:Math.min(p.a,p.b),b:Math.max(p.a,p.b)});
    keep.add(id);
    let el=boardNodes.get(id);
    if(!el){
      el=tileNode({a:p.a,b:p.b});el.classList.add("board-piece");
      boardNodes.set(id,el);board.append(el);
    }
    el.classList.toggle("latest",actor!==null&&state.events.at(-1)?.type==="play"&&tileId(state.events.at(-1).tile)===id);
    el.style.width=p.size+"px";el.style.height=p.size/2+"px";
    el.style.left=p.x+"px";el.style.top=p.y+"px";
    el.style.transform="translate(-50%,-50%) rotate("+p.angle+"deg)";
  }
  for(const [id,el] of boardNodes)if(!keep.has(id)){el.remove();boardNodes.delete(id);}
}
new ResizeObserver(()=>{if(state)drawBoard();}).observe($("board"));
function render() {
  const active = state.status==="playing", human=active&&state.currentPlayer===0&&!busy;
  for(const team of ["A","B"]){
    const el=$("score-"+team.toLowerCase()),value=String(match.scores[team]);
    if(el.textContent!==value){el.textContent=value;if(!reduced())el.animate([{opacity:.6,scale:.9},{opacity:1,scale:1}],{duration:400,easing:"ease-out"});}
  }
  for(let p=0;p<4;p++) {
    const el=$("seat-"+p);
    const avatar=document.createElement("span");avatar.className="avatar";avatar.textContent=["T","1","C","2"][p];
    const name=document.createElement("span");name.className="seat-name";name.textContent=shortNames[p];
    const backs=document.createElement("span");backs.className="backs";backs.setAttribute("aria-label",state.hands[p].length+" fichas");
    for(let i=0;i<state.hands[p].length;i++)backs.append(document.createElement("i"));
    const count=document.createElement("b");count.className="seat-count";count.textContent=state.hands[p].length;
    el.replaceChildren(avatar,name,backs,count);
    el.classList.toggle("active",active&&(actor??state.currentPlayer)===p);
    el.classList.toggle("played",actor===p);
    el.classList.toggle("passed",actor===p&&state.events.at(-1)?.type==="pass");
  }
  $("ends").textContent=state.boardEnds ? "Puntas "+state.boardEnds.join(" · ") : "Mesa abierta";
  $("hand-number").textContent="MANO "+String(handNumber).padStart(2,"0");
  $("tile-count").textContent=state.playedTiles.length+"/28";
  drawBoard();
  $("status").textContent=failure || announcement || (match.winner ? (match.winner==="A"?"Tu equipo gana":"Ganan los rivales") : !active?"Mano finalizada":human?"Tu turno":seats[state.currentPlayer]+" pensando…");
  const actions=human?legalPlays(state):[];
  const rackTiles=state.hands[0].filter(tile=>!state.playedTiles.some(played=>tileId(played)===tileId(tile)));
  $("hand").replaceChildren(...rackTiles.map(tile=>{
    const button=document.createElement("button"); button.className="tile-button"; button.dataset.tile=tileId(tile); button.append(tileNode(tile));
    button.setAttribute("aria-label","Jugar "+tile.a+"–"+tile.b);
    const choices=actions.filter(a=>a.type==="play"&&tileId(a.tile)===tileId(tile));
    button.disabled=!choices.length;
    button.classList.toggle("selected",selected===tileId(tile));
    button.onclick=()=>{if(choices.length===1) move(choices[0]);else {selected=tileId(tile); render();}};
    return button;
  }));
  const existing=$("sides"); if(existing) existing.remove();
  if(selected!==null && human){
    const row=document.createElement("div");row.id="sides";
    for(const a of actions.filter(a=>a.type==="play"&&tileId(a.tile)===selected)){
      const b=document.createElement("button");b.textContent=a.side==="left"?"Izquierda":"Derecha";b.onclick=()=>move(a);row.append(b);
    } $("hand").after(row);
  }
  $("hint").hidden=!active; $("hint").disabled=!human||analysisPending||!actions.length;
  $("result-open").hidden=active;
  $("next").textContent=match.winner?"Nueva partida":"Siguiente mano →";
}
function move(action) {
  clearTimeout(timer);request++; // Invalidate pending analysis even when the hand ends.
  actor=state.currentPlayer;
  const who=actor===0?"Has":shortNames[actor]+" ha";
  announcement=action.type==="pass"?who+" pasado por "+[...new Set(state.boardEnds)].join(" y "):who+" jugado "+action.tile.a+"–"+action.tile.b;
  if($("analysis-dialog").open)$("analysis-dialog").close();
  if(action.type==="play"){
    $("hand").querySelector(`[data-tile="${tileId(action.tile)}"]`)?.remove();
  }
  selected=null; analysisPending=false; $("analysis").replaceChildren(); failure="";
  state=applyAction(state,action);
  if(state.status==="finished") match=recordHandResult(match,state);
  if(match.winner) finishMatch(); else persist();
  busy=true;render();
  const id=request;timer=setTimeout(()=>{if(id!==request)return;announcement="";actor=null;advance();if(state.status==="finished")showResult();},action.type==="pass"?1550:1100);
}
function ask(analyze=false) {
  const id=++request;
  const actions=legalPlays(state);
  worker.postMessage({id,view:observe(state,state.currentPlayer),level:$("level").value,analyze,actions:actions.length?actions:[{type:"pass"}]});
}
function advance(){
  clearTimeout(timer);
  const playing=state.status==="playing";
  const forced=playing&&!legalPlays(state).length;
  busy=playing&&(state.currentPlayer!==0||forced);
  turnStarted=performance.now();thinkingTime=1400+Math.random()*800;render();
  if(!playing)return;
  if(forced){const id=++request;timer=setTimeout(()=>{if(id===request)move({type:"pass"});},850);}
  else if(busy)ask();
}
function showResult(){
  const score=scoreHand(state),diff=score.differentialA;
  const winner=state.hands.findIndex(hand=>hand.length===0);
  const reason=winner<0?"Cierre de la mesa":winner===0?"Has salido":shortNames[winner]+" ha salido";
  $("result-kind").textContent=match.winner?"FIN DE PARTIDA":"MANO "+handNumber;
  $("result-title").textContent=match.winner?(match.winner==="A"?"¡Victoria!":"Ganan los rivales"):diff>0?"¡Ganamos la mano!":diff<0?"Los rivales ganan":"Mano empatada";
  $("result-detail").textContent=reason+" · Puntos restantes: "+score.remainingA+" / "+score.remainingB;
  $("result-points").textContent=(diff>0?"+":"")+diff+" puntos";
  renderRecord();
  $("result").dataset.outcome=diff>0?"win":diff<0?"loss":"draw";
  if(!$("result").open)$("result").showModal();
}
function startHand(){
  clearTimeout(timer);request++;announcement="";actor=null;
  if($("result").open)$("result").close();
  boardNodes.clear(); $("board").replaceChildren();
  state=createGame({seed:crypto.getRandomValues(new Uint32Array(1))[0],startingPlayer:handNumber++%4});
  selected=null; failure=""; analysisPending=false; $("analysis").replaceChildren(); persist(); advance();
}
function reset(saved=null){
  clearTimeout(timer);worker?.terminate(); request++; worker=new Worker("./worker.js?v=4",{type:"module"});
  worker.onmessage=({data})=>{
    if(data.id!==request)return;
    if(data.error){failure="Error del motor. Reinicia la partida.";analysisPending=false;render();return;}
    if(data.result.action){const id=data.id;timer=setTimeout(()=>{if(id===request)move(data.result.action);},Math.max(0,thinkingTime-(performance.now()-turnStarted)));return;}
    analysisPending=false;
    const {ranked, probabilities}=data.result;
    const heading=document.createElement("h2"); heading.textContent="Análisis estratégico";
    const list=document.createElement("div"); list.className="ranked";
    for(const {action,score} of ranked){const p=document.createElement("p");p.textContent=(action.type==="pass"?"Pasar":action.tile.a+"–"+action.tile.b+" · "+(action.side==="left"?"izquierda":"derecha"))+" — "+score.toFixed(2);list.append(p);}
    const details=document.createElement("details");const summary=document.createElement("summary");summary.textContent="Probabilidades · "+probabilities.totalDeals.toLocaleString("es")+" repartos";details.append(summary);
    for(const {tile,owners} of probabilities.tiles){const p=document.createElement("p");p.textContent=tile.a+"–"+tile.b+" · "+owners.slice(1).map((n,i)=>seats[i+1]+" "+Math.round(n*100)+"%").join(" / ");details.append(p);}
    $("analysis").replaceChildren(heading,list,details);if(!$("analysis-dialog").open)$("analysis-dialog").showModal();render();
  };
  worker.onerror=()=>{request++; analysisPending=false; failure="No se pudo ejecutar el motor. Reinicia la partida.";render();};
  if(saved){
    match=saved.match;handNumber=saved.handNumber;state=saved.state;
    selected=null;failure="";analysisPending=false;announcement="";actor=null;busy=false;
    $("analysis").replaceChildren();
    if(state.status==="finished"){render();showResult();}
    else advance();
    return;
  }
  match=createMatch();handNumber=0;startHand();
}
$("reset").onclick=reset;
$("next").onclick=()=>match.winner?reset():startHand();
$("dismiss-result").onclick=()=>{$("result").close();$("status").textContent="Mano finalizada · Ver resultado";};
$("result-open").onclick=showResult;
$("close-analysis").onclick=()=>$("analysis-dialog").close();
$("analysis-dialog").addEventListener("click",e=>{
  const d=$("analysis-dialog"); if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
});
$("hint").onclick=()=>{analysisPending=true;render();ask(true);};
try { $("level").value=localStorage.getItem("dominiq-level")||"hybrid"; } catch {}
$("level").onchange=()=>{
  try{localStorage.setItem("dominiq-level",$("level").value);}catch{}
  api("/api/settings",jsonBody({level:$("level").value})).catch(()=>{});persist();
};
async function boot(){
  let saved=null;
  try { const settings=await api("/api/settings"); if(levels.includes(settings?.level)) $("level").value=settings.level; } catch {}
  try { stats=await api("/api/stats"); } catch {}
  try { saved=await api("/api/game"); } catch {}
  if(!saved?.match||!saved?.state||!Array.isArray(saved.state.hands)||saved.state.hands.length!==4||!Number.isInteger(saved.handNumber)||saved.match.winner) saved=null;
  if(saved&&levels.includes(saved.level)) $("level").value=saved.level;
  try{localStorage.setItem("dominiq-level",$("level").value);}catch{}
  reset(saved);
}
boot();

// QAAQ-NUEVO
