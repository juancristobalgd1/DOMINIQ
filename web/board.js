// A continuous orthogonal path with perpendicular doubles and stable tile identity.
export function layoutBoard(events, width, height) {
  const chain = [];
  for (const e of events) {
    if (e.type !== "play") continue;
    const {a,b}=e.tile;
    if (!chain.length) chain.push({a,b});
    else if(e.side==="left"){
      const p=chain[0].a; chain.unshift({a:a===p?b:a,b:p});
    } else {
      const p=chain.at(-1).b; chain.push({a:p,b:a===p?b:a});
    }
  }
  if(!chain.length)return [];
  // Each row has an odd number of cells; a vertical connector joins adjacent runs.
  const cols=width>=650?9:width>=420?7:5;
  const path=[];
  for(let row=0;path.length<28;row++){
    const dir=row%2? -1:1;
    for(let col=0;col<cols;col++)path.push({x:dir===1?col:cols-1-col,y:row*2,angle:dir===1?0:180});
    path.push({x:dir===1?cols-1:0,y:row*2+1,angle:90});
  }
  const used=path.slice(0,chain.length), rows=Math.max(...used.map(p=>p.y))+1;
  const unit=Math.min((width-12)/(cols+0.4),(height-12)/(rows+0.4),68);
  const minX=Math.min(...used.map(p=>p.x)),maxX=Math.max(...used.map(p=>p.x));
  return chain.map((tile,i)=>{
    const p=used[i];
    return {...tile,x:width/2+(p.x-(minX+maxX)/2)*unit,y:height/2+(p.y-(rows-1)/2)*unit,
      angle:p.angle+(tile.a===tile.b?90:0),size:unit*.94};
  });
}
