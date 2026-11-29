export function layoutBoard(events,width,height){
  if(width<=8||height<=8)return [];
  const chain=[];
  for(const e of events){
    if(e.type!=="play")continue;
    const {a,b}=e.tile;
    if(!chain.length)chain.push({a,b});
    else if(e.side==="left"){const p=chain[0].a;chain.unshift({a:a===p?b:a,b:p});}
    else{const p=chain.at(-1).b;chain.push({a:p,b:a===p?b:a});}
  }
  if(!chain.length)return [];
  // Work in half-tile units. A normal tile is 2×1, a crosswise double 1×2.
  // Turn on a normal tile: the next matching half touches its end half from below.
  const candidates=[];
  for(let limit=4;limit<=22;limit+=.5){
    const pieces=[];let x=0,y=0,dir=1,prev=null,turn=false;
    for(const [i,tile] of chain.entries()){
      const dbl=tile.a===tile.b;
      if(!prev){x=0;y=0;}
      else if(turn){
        // Turn via a vertical connector, then reverse on the following row.
        x=prev.x+dir*.5;y=prev.y+prev.h/2+1; 
      }else if(prev.vertical){
        dir=-dir;x=prev.x+dir*(.5+(dbl?.5:1));y=prev.y+.5;
      }else{x=prev.x+dir*(prev.w/2+(dbl?.5:1));y=prev.y;}
      const vertical=Boolean(turn);
      const w=vertical?(dbl?2:1):(dbl?1:2),h=vertical?(dbl?1:2):(dbl?2:1);
      const p={...tile,x,y,w,h,vertical,angle:(vertical?90:dir===1?0:180)+(dbl?90:0)};
      pieces.push(p);prev=p;
      turn=!vertical&&!dbl&&chain[i+1]&&chain[i+1].a!==chain[i+1].b&&(dir===1?x+w/2>=limit:x-w/2<=0);
    }
    // Reject layouts with overlaps; tighter turns may be unsuitable for consecutive doubles.
    if(pieces.some((a,i)=>pieces.slice(0,i).some(b=>Math.abs(a.x-b.x)<(a.w+b.w)/2-1e-7&&Math.abs(a.y-b.y)<(a.h+b.h)/2-1e-7)))continue;
    const l=Math.min(...pieces.map(p=>p.x-p.w/2)),r=Math.max(...pieces.map(p=>p.x+p.w/2)),t=Math.min(...pieces.map(p=>p.y-p.h/2)),b=Math.max(...pieces.map(p=>p.y+p.h/2));
    const unit=Math.min((width-8)/(r-l),(height-8)/(b-t),42);
    candidates.push({pieces,l,r,t,b,unit});
  }
  // A straight run always fits after scaling, even if every candidate turn overlaps.
  if(!candidates.length){
    let x=0;const pieces=chain.map(tile=>{const w=tile.a===tile.b?1:2;const p={...tile,x:x+w/2,y:0,w,h:w===1?2:1,angle:w===1?90:0};x+=w;return p;});
    candidates.push({pieces,l:0,r:x,t:-1,b:1,unit:Math.min((width-8)/x,(height-8)/2,42)});
  }
  const {pieces,l,r,t,b,unit}=candidates.sort((a,b)=>b.unit-a.unit)[0];
  return pieces.map(p=>({...p,x:width/2+(p.x-(l+r)/2)*unit,y:height/2+(p.y-(t+b)/2)*unit,size:2*unit}));
}
