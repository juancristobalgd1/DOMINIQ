import { describe, expect, it } from "vitest";
import { layoutBoard } from "../web/board.js";
import { createGame, applyAction, legalPlays, allTiles, createRandom } from "../src/index.ts";

const viewports=[[320,190],[350,290],[740,120],[800,450]];
function rect(p,half){
  const angle=(p.angle%360+360)%360, unit=p.size/2;
  const horizontal=angle%180===0;
  if(p.a===p.b||half===undefined){
    const w=horizontal?2*unit:unit,h=horizontal?unit:2*unit;
    return [p.x-w/2,p.y-h/2,p.x+w/2,p.y+h/2];
  }
  const sign=half===0?-1:1,rad=angle*Math.PI/180;
  const x=p.x+sign*Math.cos(rad)*unit/2,y=p.y+sign*Math.sin(rad)*unit/2;
  return [x-unit/2,y-unit/2,x+unit/2,y+unit/2];
}
function intersection(a,b){return [Math.min(a[2],b[2])-Math.max(a[0],b[0]),Math.min(a[3],b[3])-Math.max(a[1],b[1])];}
function verify(events,width,height){
  const pieces=layoutBoard(events,width,height),eps=1e-6;
  expect(pieces.length).toBe(events.filter(e=>e.type==="play").length);
  for(const [i,p] of pieces.entries()){
    const box=rect(p);
    expect(box[0]).toBeGreaterThanOrEqual(-eps);expect(box[1]).toBeGreaterThanOrEqual(-eps);
    expect(box[2]).toBeLessThanOrEqual(width+eps);expect(box[3]).toBeLessThanOrEqual(height+eps);
    expect(p.size).toBeGreaterThan(0);
    if(p.a===p.b)expect(p.angle%180).toBe(90);
    if(i){
      const prev=pieces[i-1];
      expect(prev.b).toBe(p.a);
      const [x,y]=intersection(rect(prev,1),rect(p,0));
      expect((Math.abs(x)<eps&&y>eps)||(Math.abs(y)<eps&&x>eps)).toBe(true);
    }
    for(const q of pieces.slice(0,i)){const [x,y]=intersection(box,rect(q));expect(x<=eps||y<=eps).toBe(true);}
  }
}
describe("physical board geometry",()=>{
  it("fits a complete 28-tile Euler circuit, preserving the matching half at every connection",()=>{
    const remaining=[...allTiles()], path=[];
    function walk(pip){
      for(let i=remaining.length-1;i>=0;i=remaining.length-1){
        const index=remaining.findIndex(t=>t.a===pip||t.b===pip);
        if(index<0)break;
        const [tile]=remaining.splice(index,1);
        walk(tile.a===pip?tile.b:tile.a);
        path.push(tile);
      }
    }
    walk(0);
    const events=path.reverse().map(tile=>({type:"play",tile,side:"right",player:0}));
    expect(events).toHaveLength(28);
    for(const [w,h] of viewports)verify(events,w,h);
  });
  it("fits valid hands with plays on either end",()=>{
    for(let seed=0;seed<12;seed++){
      let state=createGame({seed});
      const random=createRandom(seed+100);
      while(state.status==="playing"){
        const actions=legalPlays(state);
        state=applyAction(state,actions.length?actions[Math.floor(random()*actions.length)]:{type:"pass"});
        for(const [w,h] of viewports)verify(state.events,w,h);
      }
    }
  });
});
