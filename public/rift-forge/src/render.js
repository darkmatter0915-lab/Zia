/* Canvas court and VFX with original generated actor atlases. See README provenance. */
function makeRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});let scale=1,ox=0,oy=0,dpr=1;
 const stone=document.createElement('canvas');stone.width=960;stone.height=600;const b=stone.getContext('2d');
 const round=(c,x,y,w,h,r=6)=>{c.beginPath();c.roundRect(x,y,w,h,r);};
 const poly=(c,pts,fill,stroke)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}};
 const circle=(c,x,y,r,fill,stroke)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}};
 function label(c,text,x,y,size=12,color='#99aeb3',align='left'){c.fillStyle=color;c.font=`${size}px system-ui,"Noto Sans CJK TC",sans-serif`;c.textAlign=align;c.fillText(text,x,y);}
 let gradient=b.createLinearGradient(0,0,0,600);gradient.addColorStop(0,'#101c27');gradient.addColorStop(1,'#070e16');b.fillStyle=gradient;b.fillRect(0,0,960,600);
 b.save();b.globalAlpha=.25;for(let y=50;y<590;y+=50)for(let x=22-(y%100?22:0);x<960;x+=72){b.strokeStyle='#586376';round(b,x,y,68,45,3);b.stroke();}b.restore();
 // A lowered, inlaid slate combat court.
 b.fillStyle='#050b12';round(b,98,68,764,481,13);b.fill();b.strokeStyle='#63717b';b.lineWidth=2;b.stroke();
 gradient=b.createLinearGradient(112,82,848,486);gradient.addColorStop(0,'#142831');gradient.addColorStop(.5,'#10202b');gradient.addColorStop(1,'#172735');b.fillStyle=gradient;b.fillRect(112,82,736,456);
 b.save();b.beginPath();b.rect(112,82,736,456);b.clip();for(let row=0;row<9;row++)for(let col=0;col<13;col++){
  let x=104+col*62-(row%2)*31,y=78+row*53;b.fillStyle=`rgba(95,124,139,${.025+((row*13+col*7)%9)*.006})`;b.fillRect(x+2,y+2,59,50);b.strokeStyle='#0b1923';b.lineWidth=1;b.strokeRect(x+1,y+1,61,52);
  if((row*3+col)%5===0){b.strokeStyle='#243642';b.beginPath();b.moveTo(x+14,y+8);b.lineTo(x+25,y+23);b.lineTo(x+20,y+34);b.stroke();}}
 b.translate(480,283);for(let r of [90,102,165])circle(b,0,0,r,null,'#233d48');for(let n=0;n<12;n++){b.save();b.rotate(n*Math.PI/6);b.strokeStyle='#34505a';b.beginPath();b.moveTo(0,107);b.lineTo(0,117);b.moveTo(-4,112);b.lineTo(4,112);b.stroke();b.restore();}
 poly(b,[[0,-70],[23,-21],[72,0],[23,21],[0,70],[-23,21],[-72,0],[-23,-21]],null,'#2a4650');circle(b,0,0,35,null,'#2a4650');b.restore();
 for(const x of [80,880]){for(let y=94;y<536;y+=77){b.fillStyle='#111b28';round(b,x-13,y-5,26,59,4);b.fill();b.strokeStyle='#3d4c59';b.stroke();b.fillStyle='#2c3c47';b.fillRect(x-10,y-9,20,8);b.fillRect(x-10,y+51,20,6);}}
 b.fillStyle='#101923';b.fillRect(112,487,736,51);b.strokeStyle='#916b58';b.setLineDash([4,6]);b.beginPath();b.moveTo(112,487);b.lineTo(848,487);b.stroke();b.setLineDash([]);
 label(b,'裂 隙 封 鎖 線',824,479,10,'#9e756b','right');
 b.strokeStyle='#819089';b.strokeRect(107,77,746,466);b.strokeStyle='#293d49';b.strokeRect(103,73,754,474);
 // Corner brasswork.
 for(const x of [105,855])for(const y of [76,544]){b.save();b.translate(x,y);b.rotate(x>480?Math.PI:0);poly(b,[[-7,-7],[22,-7],[22,-3],[3,-3],[3,14],[-2,14],[-2,2],[-7,2]],'#927456');b.restore();}
 const status={ready:false,failed:[],slow:[],pending:0,loaded:0,scenery:'loading'};
 // Decorative art never prevents entering combat if a download fails.
 const floor=new Image();
 floor.onload=()=>{b.drawImage(floor,112,82,736,404);b.fillStyle='#071a2424';b.fillRect(112,82,736,404);status.scenery='ready';dispatchEvent(new Event('rift-art-ready'));};
 floor.onerror=()=>{status.scenery='unavailable';};floor.src=window.RIFT_RELEASE.floor;
 const frostStone=document.createElement('canvas');frostStone.width=960;frostStone.height=600;const fb=frostStone.getContext('2d');fb.drawImage(stone,0,0);fb.fillStyle='#41568a38';fb.fillRect(112,82,736,404);fb.strokeStyle='#a5d6eb';fb.strokeRect(107,77,746,466);label(fb,'II / THE FROSTBONE COURT',126,100,10,'#b7dbea');
 const frostFloor=new Image();status.frostScenery='loading';frostFloor.onload=()=>{fb.drawImage(frostFloor,112,82,736,404);fb.fillStyle='#08182924';fb.fillRect(112,82,736,404);status.frostScenery='ready';dispatchEvent(new Event('rift-art-ready'));};frostFloor.onerror=()=>{status.frostScenery='unavailable';};frostFloor.src=window.RIFT_RELEASE.frostFloor;
 const sprites={},flashSprites={},iceSprites={},portraitCache={},spriteSources={},spriteNames=Object.keys(window.RIFT_RELEASE.sprites);status.total=spriteNames.length;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let quality='full',drawCount=0,drawMs=0,terminalTime=null,previousState=null;
 const metrics={frames:0,drawCalls:0,averageDrawMs:0,quality:'full',assets:status,viewport:null};
 const cosmeticEffects=new Set(['impact','wall','muzzle','catch','death','shatter','siphon']);
 let loadGeneration=0,loading=null,cancelLoad=()=>{};
 function load(){
  if(status.ready)return Promise.resolve(true);
  // A second click during a healthy attempt shares its work. Only failed/slow
  // attempts can be restarted; callbacks from a replaced attempt are inert.
  if(loading&&!status.failed.length&&!status.slow.length)return loading;
  const generation=++loadGeneration;cancelLoad();const cancellations=[];
  cancelLoad=()=>cancellations.forEach(cancel=>cancel());
  const states=new Map(spriteNames.map(name=>[name,spriteSources[name]===window.RIFT_RELEASE.sprites[name]?'loaded':'waiting']));
  function publish(){
   if(generation!==loadGeneration)return;
   const wasReady=status.ready;
   status.loaded=[...states.values()].filter(value=>value==='loaded').length;
   status.failed=spriteNames.filter(name=>states.get(name)==='failed');
   status.slow=spriteNames.filter(name=>states.get(name)==='slow');
   status.pending=status.total-status.loaded-status.failed.length;
   status.ready=status.loaded===status.total;
   dispatchEvent(new Event('rift-assets-progress'));
   if(status.ready&&!wasReady)dispatchEvent(new Event('rift-assets-ready'));
  }
  status.ready=false;publish();
  loading=Promise.all(spriteNames.map(name=>new Promise(resolve=>{
   if(states.get(name)==='loaded'){resolve(true);return;}
   const im=new Image(),source=window.RIFT_RELEASE.sprites[name];let resolved=false,timer;
   const settle=value=>{if(!resolved){resolved=true;resolve(value);}};
   const cleanup=()=>{clearTimeout(timer);im.onload=null;im.onerror=null;};
   cancellations.push(()=>{cleanup();settle(false);});
   const finish=ok=>{
    if(generation!==loadGeneration||['loaded','failed'].includes(states.get(name)))return;
    cleanup();
    if(ok){try{
     const mask=document.createElement('canvas');mask.width=im.naturalWidth;mask.height=im.naturalHeight;const m=mask.getContext('2d');m.drawImage(im,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#fff7dc';m.fillRect(0,0,mask.width,mask.height);
     const ice=document.createElement('canvas');ice.width=im.naturalWidth;ice.height=im.naturalHeight;const ic=ice.getContext('2d');ic.drawImage(im,0,0);ic.globalCompositeOperation='source-in';ic.fillStyle='#99e3f1';ic.fillRect(0,0,ice.width,ice.height);
     sprites[name]=im;flashSprites[name]=mask;iceSprites[name]=ice;spriteSources[name]=source;delete portraitCache[name];
    }catch{ok=false;}}
    states.set(name,ok?'loaded':'failed');publish();settle(ok);
   };
   // A deadline offers recovery controls; it must not discard a later success.
   timer=setTimeout(()=>{if(generation!==loadGeneration||states.get(name)!=='waiting')return;states.set(name,'slow');publish();settle(false);},12000);
   im.onload=()=>finish(im.naturalWidth===768&&im.naturalHeight===512);im.onerror=()=>finish(false);im.src=source;
  }))).then(()=>generation===loadGeneration&&status.ready);
  return loading;
 }
 const ready=load();
 function resize(){
  dpr=Math.min(window.devicePixelRatio||1,quality==='lite'?1.35:1.8);const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  const hud=document.getElementById('hud').getBoundingClientRect(),dock=document.getElementById('dock').getBoundingClientRect();
  if(hud.height&&dock.height){const top=hud.bottom+8,bottom=dock.top-10,margin=innerWidth<1100?Math.max(12,hud.left):20,worldWidth=innerHeight>innerWidth?776:840;
   scale=Math.min((innerWidth-2*margin)/worldWidth,Math.max(80,bottom-top)/492);ox=innerWidth/2-480*scale;oy=top+(bottom-top-492*scale)/2-64*scale;
  }else{scale=Math.min(innerWidth/960,innerHeight/600);ox=(innerWidth-960*scale)/2;oy=(innerHeight-600*scale)/2;}
  metrics.viewport={left:ox+112*scale,right:ox+848*scale,top:oy+82*scale,bottom:oy+540*scale,scale};
  document.documentElement.style.setProperty('--arena-bottom',metrics.viewport.bottom+'px');
 }
 function point(x,y){return{x:(x-ox)/scale,y:(y-oy)/scale};}
 function setQuality(value){quality=value==='lite'?'lite':'full';metrics.quality=quality;resize();}
 const lights={};
 function glow(c,x,y,r,color,alpha=1){
  if(!lights[color]){const a=document.createElement('canvas');a.width=a.height=128;const ac=a.getContext('2d'),g=ac.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,color);g.addColorStop(.28,color+'90');g.addColorStop(1,color+'00');ac.fillStyle=g;ac.fillRect(0,0,128,128);lights[color]=a;}
  c.save();c.globalAlpha*=alpha;c.drawImage(lights[color],x-r,y-r,r*2,r*2);c.restore();
 }
 const elements=makeElementArt({glow,poly,circle,reduced,getQuality:()=>quality});
 // Enamel, metalwork and the floor vignette are painted once, not every frame.
 function courtFinish(cold){
  const tile=document.createElement('canvas');
  tile.width=960;
  tile.height=600;
  const c=tile.getContext('2d');
  const metal=cold?'#91afbe':'#b28b63';
  const light=cold?'#d4e9ed':'#f0cda1';
  const shade=cold?'#344c5b':'#4a382c';

  // Keep the generated floor visible inside a thin, recessed metal frame.
  c.fillStyle='#04090e';
  round(c,96,66,768,482,14);
  c.fill();
  c.clearRect(112,82,736,456);
  c.lineWidth=1;
  for(const [x,y,w,h,r,color] of [
   [97,67,766,480,13,shade],
   [103,73,754,468,9,metal],
   [100,70,760,474,11,'#ffffff14']
  ]){
   c.strokeStyle=color;
   round(c,x,y,w,h,r);
   c.stroke();
  }
  c.fillStyle=cold?'#182b35':'#28211b';
  c.fillRect(108,77,744,4);
  c.fillRect(101,87,9,441);
  c.fillRect(850,87,9,441);
  c.fillStyle=shade;
  c.fillRect(105,89,2,436);
  c.fillRect(853,89,2,436);

  for(const x of [104,856]){
   for(let y=100;y<520;y+=42){
    c.fillStyle=metal;
    c.fillRect(x-2,y,4,1);
    if(y%84===16){
     circle(c,x,y+13,2.5,'#080e14',metal);
     c.fillStyle=light;
     c.fillRect(x-1,y+12,1,1);
    }
   }
  }
  for(const x of [112,848]){
   for(const y of [82,538]){
    const sx=x===112?1:-1,sy=y===82?1:-1;
    c.strokeStyle=light;
    c.lineWidth=2;
    c.beginPath();
    c.moveTo(x,y+sy*22);
    c.lineTo(x,y);
    c.lineTo(x+sx*26,y);
    c.stroke();
   }
  }

  const vignette=c.createRadialGradient(480,284,84,480,284,427);
  vignette.addColorStop(0,'#02070b00');
  vignette.addColorStop(.6,'#02070b08');
  vignette.addColorStop(1,'#02070b48');
  c.fillStyle=vignette;
  c.fillRect(112,82,736,456);
  c.fillStyle=cold?'#2349670c':'#8a45160c';
  c.fillRect(112,82,736,404);
  c.lineWidth=1;
  c.strokeStyle=metal+'88';
  c.beginPath();
  c.moveTo(112.5,105);
  c.lineTo(112.5,486);
  c.moveTo(847.5,105);
  c.lineTo(847.5,486);
  c.stroke();

  // A quiet return rail separates catches from the enemy approach surface.
  c.fillStyle='#060c12ed';
  c.fillRect(113,488,734,49);
  const lane=c.createLinearGradient(0,487,0,537);
  lane.addColorStop(0,metal+'24');
  lane.addColorStop(1,'#00000000');
  c.fillStyle=lane;
  c.fillRect(113,488,734,49);
  c.fillStyle='#020609';
  c.fillRect(112,483,736,5);
  c.fillStyle=metal;
  c.fillRect(112,485,736,1);
  c.fillStyle=light+'5c';
  c.fillRect(112,488,736,1);
  c.fillStyle=metal+'88';
  for(let x=136;x<840;x+=46){
   c.fillRect(x,491,1,4);
   c.fillRect(x,532,1,3);
  }
  c.fillStyle='#081016da';
  c.fillRect(125,89,172,17);
  label(c,cold?'第二章 · 霜骸王庭':'第一章 · 沉沒鑄造所',134,101,10,light);
  return tile;
 }
 const courtFinishes=[courtFinish(false),courtFinish(true)];

 // Small cached specular facets sharpen each moving core without another glow layer.
 const coreFacets={};
 for(const id of Object.keys(RF.TYPES)){
  const tile=document.createElement('canvas');
  tile.width=tile.height=48;
  const c=tile.getContext('2d');
  c.translate(24,24);
  c.lineJoin='round';
  c.lineWidth=2.5;
  if(['frost','echo','thorn','plague'].includes(id)){
   poly(c,[[9,0],[-3,-3],[-1,0],[-3,3]],'#eaffdd','#07121bc9');
   c.lineWidth=1;
   const highlight=id==='thorn'||id==='plague'?'#ecffd0':'#f1ffff';
   poly(c,[[9,0],[-3,-3],[-1,0]],highlight);
  }else if(['spark','tempest'].includes(id)){
   c.strokeStyle='#08131c';
   c.lineWidth=4;
   c.beginPath();
   c.moveTo(-6,-2);
   c.lineTo(0,1);
   c.lineTo(6,-1);
   c.stroke();
   c.strokeStyle='#f2ffff';
   c.lineWidth=1.5;
   c.stroke();
  }else {
   c.strokeStyle='#081018b0';
   c.lineWidth=3;
   c.beginPath();
   c.arc(0,0,4,-2.5,-.35);
   c.stroke();
   c.strokeStyle=id==='leech'?'#ffe9f2':'#fff7cf';
   c.lineWidth=1.4;
   c.stroke();
  }
  coreFacets[id]=tile;
 }
 function projectile(c,b,t,dense=false){
  elements.projectile(c,b,t,dense);
  if(b.generation||dense&&b.type!=='spark'&&b.type!=='tempest')return;
  const z=RF.spellArt(b.type,b.level,b.heroLevel).scale;
  c.save();
  c.translate(b.x,b.y);
  c.rotate(Math.atan2(b.vy,b.vx));
  c.drawImage(coreFacets[b.type],-18*z,-18*z,36*z,36*z);
  c.restore();
 }
 function enemyProjectile(c,b){
  const star=b.kind==='oracle',cold=b.kind==='ice';
  const color=cold?'#9fbcff':star?'#dbafff':'#ffa37e';
  let points;
  if(cold)points=[[b.r+6,0],[-3,-5],[-b.r-6,0],[-3,5]];
  else if(star)points=[[b.r+3,0],[0,-b.r-1],[-b.r-3,0],[0,b.r+1]];
  else points=[[b.r+4,0],[-b.r,-b.r*.85],[-b.r*.6,0],[-b.r,b.r*.85]];

  c.save();
  c.translate(b.x,b.y);
  c.rotate(Math.atan2(b.vy,b.vx));
  if(quality==='full')glow(c,0,0,16,color,.3);
  c.lineWidth=4;
  poly(c,points,cold?'#627fb8':star?'#954cb0':'#b9553d','#050b13');
  c.lineWidth=1.3;
  poly(c,points,null,color);
  c.strokeStyle='#fff2df';
  c.lineWidth=1.5;
  c.beginPath();
  c.moveTo(-2,-1);
  c.lineTo(b.r+1,0);
  c.stroke();
  c.restore();
 }

 // Lite only: three readable fragments replace the full elemental particle burst.
 const impactHighlights={frost:'#c4f4ff',echo:'#e2caff',thorn:'#c8e9a1',plague:'#e8c2d9',spark:'#b5f9ef',tempest:'#b5f9ef',leech:'#ffb9d1'};
 function liteImpact(c,f,p){
  const id=f.core||'ember';
  const art=RF.spellArt(id,f.level,f.heroLevel);
  const fade=1-p;
  const sharp=['frost','echo','thorn','plague'].includes(id);
  const electric=id==='spark'||id==='tempest';
  const blood=id==='leech';
  const color=impactHighlights[id]||'#ffd397';
  const radius=(10+24*(1-Math.pow(1-p,3)))*art.scale;
  c.save();
  c.translate(f.x,f.y);
  c.rotate(Math.atan2(f.y2||0,f.x2||1));
  c.globalAlpha*=fade;
  c.lineJoin='round';
  if(p<.28){
   c.lineWidth=2;
   poly(c,[[-7*fade,0],[0,-3*fade],[11*fade,0],[0,3*fade]],'#fff8e4','#08131d');
  }
  c.lineWidth=1.1;
  if(!electric){
   c.strokeStyle=f.color;
   c.beginPath();
   c.ellipse(0,0,radius*.75,radius*.45,0,.3,Math.PI*1.8);
   c.stroke();
  }
  for(let i=0;i<3;i++){
   const angle=i*Math.PI*2/3+.25;
   const distance=radius*(.55+(i%2)*.2);
   const length=(sharp?12:8)*fade*art.scale;
   c.save();
   c.translate(Math.cos(angle)*distance,Math.sin(angle)*distance);
   c.rotate(angle);
   c.lineWidth=1.1;
   if(electric){
    c.strokeStyle='#07131e';
    c.lineWidth=3.8;
    c.beginPath();
    c.moveTo(-distance*.65,0);
    c.lineTo(-length*.1,-4*fade);
    c.lineTo(length*.2,3*fade);
    c.lineTo(length,0);
    c.stroke();
    c.strokeStyle=color;
    c.lineWidth=1.3;
    c.stroke();
   }else if(blood){
    c.fillStyle='#b94373';
    c.strokeStyle=color;
    c.beginPath();
    c.ellipse(0,0,length*.6,Math.max(.2,length*.25),0,0,Math.PI*2);
    c.fill();
    c.stroke();
   }else {
    const points=[[-length*.55,-length*.23],[length*.7,0],[-length*.45,length*.23],[-length*.12,0]];
    poly(c,points,i%2&&id==='steam'?'#b3edff':f.color,'#07121bb0');
    c.strokeStyle=color;
    c.beginPath();
    c.moveTo(-length*.38,-length*.14);
    c.lineTo(length*.55,0);
    c.stroke();
   }
   c.restore();
  }
  c.restore();
 }
 const actorSize={hero:89,guard:86,runner:79,seer:90,boss:163,maw:170,oracle:164,iceguard:92,icehound:100,icewitch:102,reaper:176,queen:184};
 const actorName=e=>e.kind==='boss'?(RF.BOSSES[e.bossId||'bell']?.sprite||'boss'):e.kind;
 function portrait(name){if(!portraitCache[name]&&sprites[name]){const tile=document.createElement('canvas');tile.width=tile.height=256;tile.getContext('2d').drawImage(sprites[name],0,0,256,256,0,0,256,256);portraitCache[name]=tile.toDataURL('image/webp');}return portraitCache[name]||'';}
 function sprite(c,name,frame,x,foot,size,alpha=1,lean=0,flash=0,frost=0){const im=sprites[name];if(!im)return;
  c.save();c.translate(x,foot);c.rotate(lean);c.globalAlpha*=alpha;const sx=(frame%3)*256,sy=Math.floor(frame/3)*256;
  c.drawImage(im,sx,sy,256,256,-size*.5,-size*240/256,size,size);
  if(frost>0){c.save();c.globalAlpha*=Math.min(.42,frost*.7);c.drawImage(iceSprites[name],sx,sy,256,256,-size*.5,-size*240/256,size,size);c.restore();}
  if(flash>0){c.globalAlpha*=Math.min(.68,flash*5);c.drawImage(flashSprites[name],sx,sy,256,256,-size*.5,-size*240/256,size,size);}c.restore();
 }
 const iconCache={};
 function glyph(c,id,r,t=0){const color=RF.TYPES[id].color;c.lineWidth=r*.15;c.strokeStyle=color;c.fillStyle=color;
  const points=n=>Array.from({length:n},(_,i)=>[Math.cos(i*Math.PI*2/n-Math.PI/2)*r,Math.sin(i*Math.PI*2/n-Math.PI/2)*r]);
  if(id==='ember'){poly(c,[[0,-r*1.25],[r*.65,-r*.1],[r*.6,r*.55],[0,r],[-r*.7,r*.4],[-r*.6,-r*.3],[-r*.2,0]],color);poly(c,[[0,-r*.55],[r*.3,r*.5],[0,r*.76],[-r*.27,r*.4]],'#fff5c2');}
  else if(id==='frost'){poly(c,points(6),'#bff8ff',color);poly(c,[[0,-r],[-r*.25,0],[0,r],[r*.7,0]],'#58b5d7');c.strokeStyle='#efffff';c.beginPath();c.moveTo(0,-r);c.lineTo(0,r);c.moveTo(-r*.75,-r*.5);c.lineTo(r*.75,r*.5);c.stroke();}
  else if(id==='spark'){poly(c,[[r*.25,-r*1.2],[-r*.75,r*.15],[-r*.12,r*.1],[-r*.3,r*1.2],[r*.8,-r*.25],[r*.15,-r*.2]],'#fff6b8',color);}
  else if(id==='thorn'){poly(c,points(4),color,'#edffb7');for(let i=0;i<5;i++){c.save();c.rotate(i*1.256);poly(c,[[r*.2,-r*.3],[0,-r*1.25],[-r*.25,-r*.4]],'#9eda75');c.restore();}circle(c,0,0,r*.38,'#e6ffb2');}
  else if(id==='leech'){c.beginPath();c.moveTo(0,-r*1.2);c.bezierCurveTo(r*1.5,r*.1,r*.7,r,0,r);c.bezierCurveTo(-r*.7,r,-r*1.5,r*.1,0,-r*1.2);c.fill();circle(c,-r*.24,r*.22,r*.2,'#ffe5eb');}
  else if(id==='echo'){c.lineWidth=r*.3;for(const v of [-1,1]){c.beginPath();c.arc(v*r*.3,0,r*.7,v<0?Math.PI*.55:-Math.PI*.45,v<0?Math.PI*1.55:Math.PI*.55);c.stroke();}poly(c,[[0,-r*.55],[r*.35,0],[0,r*.55],[-r*.35,0]],'#eee7ff');}
  else if(id==='steam'){for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);poly(c,[[0,-r*1.3],[r*.19,-r*.4],[-r*.2,-r*.4]],i%2?'#86e6ff':'#ffaf67');c.restore();}circle(c,0,0,r*.55,'#fff6df',color);}
  else if(id==='tempest'){for(let i=0;i<3;i++){c.save();c.rotate(i*Math.PI*2/3);poly(c,[[0,-r*1.3],[-r*.6,0],[0,-r*.2],[-r*.15,r*.5],[r*.6,-r*.4],[r*.15,-r*.3]],'#b5ffe8');c.restore();}}
  else {for(let i=0;i<5;i++){c.save();c.rotate(i*Math.PI*2/5);c.beginPath();c.ellipse(0,-r*.62,r*.32,r*.6,0,0,Math.PI*2);c.fill();c.restore();}circle(c,0,0,r*.43,'#ccffb0');}
 }
 for(const id of Object.keys(RF.TYPES)){const tile=document.createElement('canvas');tile.width=tile.height=96;const c=tile.getContext('2d');glow(c,48,48,44,RF.TYPES[id].color,.55);c.translate(48,48);glyph(c,id,18);iconCache[id]=tile.toDataURL('image/png');}
 function shadow(c,x,y,r,alpha=.45){c.save();c.globalAlpha*=alpha;c.fillStyle='#00090f';c.beginPath();c.ellipse(x,y,r,r*.28,0,0,Math.PI*2);c.fill();c.restore();}
 function rune(c,x,y,r,color,amount=1){c.save();c.translate(x,y);c.scale(1,.45);c.globalAlpha*=amount;c.lineWidth=1.3;circle(c,0,0,r,null,color);circle(c,0,0,r*.82,null,color);for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4);c.strokeStyle=color;c.beginPath();c.moveTo(0,-r*.84);c.lineTo(0,-r);c.stroke();c.restore();}c.restore();}
 const heroLooks={
  warden:{sprite:'hero-warden',color:'#a6eeeb',accent:'#e2ffff'},
  storm:{sprite:'hero-storm',color:'#a9baff',accent:'#f4d792'},
  briar:{sprite:'hero-briar',color:'#e896b1',accent:'#c5e992'}
 };
 function heroAppearance(character,level){
  const base=RF.heroForm(level),look=heroLooks[character];
  return look?{...base,...look}:base;
 }
 // Role silhouettes stay intact at every level; their coronas carry ascension.
 function heroCorona(c,character,form,x,t){
  if(form.tier<3)return;
  const accent=form.accent||'#ffe9b7',r=26+(form.tier-3)*4;
  c.save();c.translate(x,501);c.globalAlpha=.48;c.lineWidth=1;
  if(character==='storm'){
   for(const side of [-1,1]){
    c.strokeStyle=accent;c.beginPath();c.moveTo(side*15,-16);
    c.lineTo(side*34,-25);c.lineTo(side*30,-12);c.lineTo(side*43,-17);
    c.stroke();
    if(form.tier>=4)poly(c,[[side*36,-24],[side*43,-34],[side*40,-19]],form.color);
   }
  }else if(character==='briar'){
   c.strokeStyle=accent;c.beginPath();c.arc(0,0,r,Math.PI*.85,Math.PI*2.15);c.stroke();
   for(let i=0;i<5;i++){
    const a=Math.PI*(1+i*.25),x=Math.cos(a)*r,y=Math.sin(a)*r;
    poly(c,[[x,y],[x+Math.cos(a-.3)*9,y+Math.sin(a-.3)*9],[x+3,y+3]],i%2?accent:form.color);
   }
  }else {
   c.rotate(reduced?0:t*.12);circle(c,0,0,r,null,form.color);
   for(let i=0;i<6;i++){
    c.save();c.rotate(i*Math.PI/3);
    poly(c,[[0,-r-4],[2,-r],[0,-r+3],[-2,-r]],form.color);c.restore();
   }
  }
  if(form.tier>=4){
   c.globalAlpha=.7;c.strokeStyle=accent;c.lineWidth=1.3;
   c.beginPath();c.arc(0,0,35,Math.PI*1.1,Math.PI*1.9);c.stroke();
   poly(c,[[0,-42],[3,-37],[0,-32],[-3,-37]],accent);
  }
  c.restore();
 }
 const bossWindups={maw:1,oracle:.85,bell:.95,reaper:1,queen:1.1};
 function bossAttackName(e){
  const id=e.bossId||'bell';
  if(id==='bell')return e.hp<e.maxHp*.5||((e.attack||0)+1)%2===0?'熔鐘重擊':'熔鐘散射';
  return {maw:'熔裂散射',oracle:'星隕追擊',reaper:'雙重冰刃',queen:'暴風雪'}[id];
 }
 // These local shapes announce the spell family, not a future hit location.
 // Ground collision outlines continue to come exclusively from s.hazards.
 function bossCharge(c,e){
  const id=e.bossId||'bell',window=bossWindups[id],casting=(e.cast||0)>0;
  if(e.dead||!casting&&!(e.shot>=0&&e.shot<=window))return;
  const p=casting?1:RF.clamp(1-e.shot/window,0,1),r=e.r;
  const color=RF.BOSSES[id].color,bright=id==='reaper'||id==='queen'?'#e5fbff':'#fff0cf';
  c.save();c.translate(e.x,e.y+10);c.globalAlpha=casting?.5:.5+p*.4;
  c.lineCap='round';c.lineJoin='round';
  // One shared dark under-stroke keeps thin motifs visible over projectiles.
  const stroke=()=>{c.strokeStyle='#07101e';c.lineWidth=4;c.stroke();c.strokeStyle=color;c.lineWidth=1.6;c.stroke();};
  if(id==='maw'){
   for(const side of [-1,1]){
    c.beginPath();c.moveTo(side*r*.25,-r*.35);c.lineTo(side*r*.55,-r*.08);
    c.lineTo(side*r*.35,r*.12);c.lineTo(side*r*.85,r*.4);stroke();
   }
   for(let i=0;i<3;i++){
    const a=Math.PI*(.3+i*.2),d=r*(.7+p*.22);
    c.beginPath();c.moveTo(Math.cos(a)*d,Math.sin(a)*d);
    c.lineTo(Math.cos(a)*(d+9),Math.sin(a)*(d+9));stroke();
   }
  }else if(id==='oracle'){
   const orbit=r*(1.2-(reduced?0:p*.2));
   for(let i=0;i<3;i++){
    const a=-Math.PI/2+i*Math.PI*2/3,x=Math.cos(a)*orbit,y=Math.sin(a)*orbit;
    c.lineWidth=2;poly(c,[[x,y-7],[x+4,y],[x,y+7],[x-4,y]],'#291e41',color);
   }
   c.beginPath();c.arc(0,0,r*.48,-Math.PI*.8,Math.PI*.8);stroke();
  }else if(id==='reaper'){
   for(const side of [-1,1]){
    c.beginPath();c.moveTo(side*r*.95,-r*.55);
    c.quadraticCurveTo(side*r*.16,-r*.45,-side*r*.6,r*.7);stroke();
    poly(c,[[side*r*.95,-r*.55],[side*r*.6,-r*.6],[side*r*.84,-r*.28]],bright);
   }
  }else if(id==='queen'){
   c.beginPath();
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3,cs=Math.cos(a),sn=Math.sin(a);
    c.moveTo(cs*r*.72,sn*r*.72);c.lineTo(cs*r*1.06,sn*r*1.06);
    c.moveTo(cs*r*.86-sn*5,sn*r*.86+cs*5);c.lineTo(cs*r*.98,sn*r*.98);
   }
   stroke();
  }else {
   for(let i=0;i<3;i++){
    c.beginPath();c.ellipse(0,r*(.1+i*.26),r*(.52+i*.19),r*.17,0,0,Math.PI);stroke();
   }
   poly(c,[[0,-r*.37],[5,-r*.2],[0,-r*.03],[-5,-r*.2]],bright);
  }
  // The countdown arc is monotonic; no flicker or oscillation in reduced motion.
  c.beginPath();c.ellipse(0,r*.88,r*1.08,r*.3,0,Math.PI,Math.PI+Math.PI*2*p);
  c.strokeStyle=bright;c.lineWidth=2;c.stroke();
  c.restore();
 }
 const trialOrder=RF.TRIAL_BOSSES;
 function trialDecor(c,s){
  const stage=RF.clamp(Math.floor(s.wave)||1,1,5),complete=s.phase==='win'?5:s.trialReward?stage:stage-1;
  c.save();c.fillStyle='#081016';c.fillRect(124,87,175,22);
  label(c,'五王試煉 · '+String(stage).padStart(2,'0')+' / 05',134,102,10,'#e3d6b2');
  // Five small inlays sit on the frame, outside every movement and hit surface.
  for(let i=0;i<5;i++)for(const x of [103,857]){
   const y=204+i*32,color=RF.BOSSES[trialOrder[i]].color,active=i===stage-1;
   c.lineWidth=active?1.7:1;
   poly(c,[[x,y-6],[x+4,y],[x,y+6],[x-4,y]],i<complete?color:'#0b141e',active?'#fff0ce':color+'75');
   if(i<complete){c.fillStyle='#fff2da';c.fillRect(x-1,y-2,2,3);}
  }
  c.restore();
 }
 function manualAim(c,s){
  const radius=6,left=RF.LEFT+radius,right=RF.RIGHT-radius,top=RF.TOP+radius;
  let x=s.x+14,y=493,dx=s.aimX-x,dy=Math.min(-55,Math.min(450,s.aimY)-y);
  const length=Math.hypot(dx,dy);dx/=length;dy/=length;
  const points=[{x,y}],banks=[];let hit=null;
  // At most three straight segments / two wall reflections. Predict against the
  // current enemy positions only; this never advances simulation or consumes RNG.
  for(let segment=0;segment<3;segment++){
   const side=dx>0?(right-x)/dx:dx<0?(left-x)/dx:Infinity;
   const vertical=dy<0?(top-y)/dy:dy>0?(518-y)/dy:Infinity;
   let distance=Math.min(side,vertical);
   for(const e of s.enemies){
    if(e.dead)continue;
    const ex=e.x-x,ey=e.y-y,reach=e.r+radius,along=ex*dx+ey*dy;
    const square=ex*ex+ey*ey,discriminant=reach*reach-(square-along*along);
    if(discriminant<0||along<0&&square>reach*reach)continue;
    const entry=Math.max(0,along-Math.sqrt(discriminant));
    if(entry<=distance){distance=entry;hit=e;}
   }
   x+=dx*distance;y+=dy*distance;points.push({x,y});
   if(hit||dy>0&&vertical<=side||segment===2)break;
   banks.push({x,y});
   if(Math.abs(distance-side)<.001)dx=-dx;
   if(Math.abs(distance-vertical)<.001)dy=-dy;
  }
  metrics.aimPreview={points,banks,hitId:hit?.id??null};
  c.save();c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#07121bb0';
  c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();
  c.setLineDash([4,8]);c.lineWidth=1.3;c.strokeStyle='#c7e9e1';c.globalAlpha=.68;c.stroke();c.setLineDash([]);
  for(const bank of banks){
   c.lineWidth=1.1;poly(c,[[bank.x,bank.y-5],[bank.x+5,bank.y],[bank.x,bank.y+5],[bank.x-5,bank.y]],'#10242e','#f0d79a');
  }
  if(hit){
   c.globalAlpha=.9;c.lineWidth=1.4;circle(c,x,y,7,'#0b1c2588','#f0d79a');
   circle(c,x,y,2,'#fff2cc');
  }
  c.restore();
 }
 function enemy(c,e,t){const boss=e.kind==='boss',r=e.r,foot=e.y+r*.9,name=actorName(e),size=actorSize[name],bossColor=boss?RF.BOSSES[e.bossId||'bell'].color:'#e7a0ef';
  const walk=[0,1,0,2],moving=(e.age||0)+(e.seed||0),casting=['seer','icewitch'].includes(e.kind)||boss;
  let frame=walk[Math.floor(moving*(['runner','icehound'].includes(e.kind)?7:3))%4];
  // Melee wind-up and lunge align with the real breach damage threshold.
  if(!casting){const gap=RF.FLOOR-e.y-e.r,speed=e.speed*(e.slow>0?.55:1);if(gap<speed*.45)frame=3;if(gap<speed*.16)frame=4;}
  if(casting&&e.shot<(boss?bossWindups[e.bossId||'bell']:.48))frame=3;if((e.cast||0)>0)frame=4;if(e.flash>.075)frame=5;
  if(e.kind==='icehound'&&e.flash<=.075){if(e.windup>0)frame=3;else if(e.rush>0)frame=4;}
  const bob=reduced?0:Math.sin(moving*(e.kind==='runner'?9:3))*(e.kind==='seer'?3:1.2);
  shadow(c,e.x,foot+1,r*.95);if(boss)rune(c,e.x,foot,r*1.12,e.hp<e.maxHp*.5?'#f18a76':bossColor,.65);
  if(casting&&!boss&&e.shot<.48){const p=1-e.shot/.48;glow(c,e.x,e.y,r*1.4,bossColor,.3+p*.25);rune(c,e.x,foot+1,r*(.6+p*.5),bossColor,.8);}
  elements.frostGround(c,e,t);
  const recoil=reduced?0:Math.max(0,e.flash-.045)*35;
  sprite(c,name,frame,e.x,foot+bob-recoil,size,1,e.flash>.075?(reduced?0:.04):0,e.flash,e.slow||0);
  if(e.kind==='iceguard'&&e.guard>0){c.save();c.globalAlpha=.55;c.lineWidth=1.7;c.strokeStyle='#bdf5ff';c.beginPath();c.ellipse(e.x,e.y+12,r*.94,r*.7,0,0,Math.PI);c.stroke();for(let i=0;i<e.guard;i++)poly(c,[[e.x-9+i*9,foot+10],[e.x-6+i*9,foot+14],[e.x-9+i*9,foot+18],[e.x-12+i*9,foot+14]],'#aeeaff');c.restore();}
  if(e.kind==='icehound'&&e.windup>0){rune(c,e.x,foot,r*1.3,'#c4e7ff',.8);c.save();c.setLineDash([4,6]);c.strokeStyle='#c4e7ff';c.globalAlpha=.6;c.beginPath();c.moveTo(e.x,foot);c.lineTo(e.targetX,486);c.stroke();c.restore();}
  elements.status(c,e,t);
  if(e.hp<e.maxHp&&!boss){const w=r*1.7;c.fillStyle='#06101ce8';round(c,e.x-w/2-1,foot+5,w+2,5,2);c.fill();c.fillStyle=e.poison>0?'#98d482':'#d6b787';c.fillRect(e.x-w/2,foot+6,w*Math.max(0,e.hp/e.maxHp),2);}
 }
 function hero(c,s,t){const step=[1,0,2,0],shoot=s.fireAnim||0;let frame=s.moveDir&&!reduced?step[Math.floor(t*10)%4]:0;
  if(shoot>0)frame=4;else if(s.shotCd<.065)frame=3;
  const hurt=s.fx.some(f=>f.type==='hurt');if(hurt)frame=5;
  let death=s.phase==='lose'?Math.min(1,(t-s.time)/.8):0;
  const form=heroAppearance(s.character,s.level),tier=form.tier;
  metrics.hero={level:s.level,tier,sprite:form.sprite};
  shadow(c,s.x,539,23);rune(c,s.x,537,28,s.charge>=100?'#efdda8':'#a3d7d9',s.charge>=100?.65:.25);
  if(!death&&tier>=2){
   rune(c,s.x,537,29+(tier-2)*5,form.color,.42);glow(c,s.x,515,25+tier*4,form.color,.09+tier*.02);
   heroCorona(c,s.character,form,s.x,t);
  }
  if(s.charge>=100)glow(c,s.x,522,44,form.color,.2);
  if(s.chill>0){rune(c,s.x,538,32,'#c3ecff',.85);glow(c,s.x,525,28,'#98c6ff',.2);}
  if(s.invuln>0&&!hurt){c.save();c.strokeStyle='#bde8e1';c.lineWidth=1.6;c.globalAlpha=.5;circle(c,s.x,520,25,null,'#bde8e1');c.restore();}
  const stride=reduced||!s.moveDir?0:Math.sin(t*20)*.8;
  const kick=reduced?0:Math.min(1,shoot/.14)*1.4;
  const lean=death*.7+(reduced||death?0:s.moveDir*.022+kick*.012);
  sprite(c,form.sprite,frame,s.x,540+death*8+stride+kick,form.size*(1-death*.25),(1-death*.8)*(s.invuln>0&&hurt?.72:1),lean,hurt?(reduced?.035:.09):0);
  if(!death){const core=s.lastCore||'ember';glow(c,s.x+14,493,(shoot>0?17:9)*(1+(tier-1)*.16),RF.TYPES[core].color,shoot>0?.55:.2);if(tier>=3)glow(c,s.x+18,506,7+tier,form.color,.4);}
 }
 function dangerArt(c,h,outline=false){
  const progress=RF.clamp(1-h.life/h.max,0,1);
  const x=h.x,width=h.width+2*RF.HAZARD_PADDING,left=x-width/2;
  const cold=['ice','blizzard'].includes(h.kind);
  const color=cold?'#d9f8ff':h.kind==='star'?'#edcaff':'#ffe0a8';
  c.save();
  if(!outline){
   c.fillStyle='#090b1668';
   c.fillRect(left,RF.TOP,width,456);
   c.fillStyle=cold?'#79b6eb24':h.kind==='star'?'#b56fe524':'#e77b4528';
   c.fillRect(left,RF.TOP,width,456);
   c.fillStyle=cold?'#a8dcff24':h.kind==='star'?'#cb95f824':'#ff9e6030';
   c.fillRect(left,RF.TOP+456*(1-progress),width,456*progress);
   c.strokeStyle=color+'70';
   c.lineWidth=1;
   c.beginPath();
   for(let y=108;y<516;y+=58){
    c.moveTo(left+8,y);
    c.lineTo(x,y+14);
    c.lineTo(left+width-8,y);
   }
   c.stroke();
  }else {
   // This exact outer rectangle is also the player's collision extent.
   c.lineWidth=4.5;
   c.strokeStyle='#050a12';
   c.strokeRect(left,RF.TOP,width,456);
   c.lineWidth=2.3;
   c.strokeStyle=color;
   c.setLineDash([7,4]);
   c.strokeRect(left,RF.TOP,width,456);
   c.setLineDash([]);

   // Keep the countdown above the head of a player standing in the lane.
   const labelTop=399;
   c.fillStyle='#070d16f5';
   round(c,x-35,labelTop,70,36,3);
   c.fill();
   c.strokeStyle=color+'90';
   c.lineWidth=1;
   c.beginPath();
   c.moveTo(x-35,labelTop+8);
   c.lineTo(x-35,labelTop);
   c.lineTo(x-26,labelTop);
   c.moveTo(x+26,labelTop);
   c.lineTo(x+35,labelTop);
   c.lineTo(x+35,labelTop+8);
   c.stroke();
   const name={ice:'冰刃',blizzard:'暴雪',star:'星隕',fissure:'熔裂',bell:'鐘擊'}[h.kind]||'危險';
   label(c,name,x,labelTop+13,11,color,'center');
   label(c,Math.max(0,h.life).toFixed(1)+'s',x,labelTop+28,12,'#fff5e4','center');
   c.fillStyle=color;
   c.fillRect(x-30,labelTop+33,60*progress,2);

   // Repeat the warning at the actual movement rail, inside the same bounds.
   c.fillStyle='#08101cf0';
   c.fillRect(left+1,509,width-2,19);
   c.fillStyle=color;
   c.fillRect(left+1,510,width-2,2);
   c.globalAlpha=.45+progress*.55;
   c.fillRect(left+1,525,width-2,2);
   c.beginPath();
   for(let i=0;i<3;i++){
    const center=x+(i-1)*Math.min(23,width/4);
    c.moveTo(center-4,515);
    c.lineTo(center,520);
    c.lineTo(center+4,515);
   }
   c.stroke();
  }
  c.restore();
 }
 function heroDash(c,f,remain){
  const form=heroAppearance(f.character,f.heroLevel),count=reduced?1:quality==='lite'?2:3+form.tier;
  for(let i=0;i<count;i++){
   const x=f.x+(f.x2-f.x)*i/count;
   sprite(c,form.sprite,1,x,540,form.size,remain*(.09+i*.025));
  }
  const lines=quality==='lite'||reduced?1:2+form.tier;
  for(let j=0;j<lines;j++){
   const y=515+j*5;c.strokeStyle=j===1?(form.accent||'#e6fffa'):form.color;
   c.lineWidth=j===1?2:1;c.globalAlpha=remain*(j===1?.65:.4);
   c.beginPath();c.moveTo(f.x,y);c.quadraticCurveTo((f.x+f.x2)/2,y-5,f.x2,y);c.stroke();
  }
  if(quality==='full')glow(c,f.x2,520,28,form.color,remain*.3);
 }
 function rolePulse(c,f,p,t){
  const remain=1-p,r=20+p*720;
  c.lineWidth=2;c.globalAlpha=remain;
  if(f.character==='storm'){
   // A broken golden bowstring and blue electrical forks, rather than a filled flash.
   const count=quality==='full'?8:4;
   for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count;
    c.strokeStyle='#f4d792';c.lineWidth=2.2;
    c.beginPath();c.arc(f.x,f.y,r,a+.08,a+Math.PI*1.35/count);c.stroke();
    const x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r;
    elements.bolt(c,f.x+Math.cos(a)*r*.82,f.y+Math.sin(a)*r*.82,x,y,t+i,'#a9baff',.65,false);
   }
   c.lineWidth=1;circle(c,f.x,f.y,r*.93,null,'#d7e8ff');
  }else if(f.character==='briar'){
   const count=quality==='full'?8:4;
   c.lineWidth=2.2;circle(c,f.x,f.y,r,null,'#ed97b0');
   c.lineWidth=1.2;circle(c,f.x,f.y,r*.92,null,'#c5e992');
   for(let i=0;i<count;i++){
    c.save();c.translate(f.x,f.y);c.rotate(i*Math.PI*2/count);
    c.strokeStyle='#c5e992';c.lineWidth=1.5;c.beginPath();
    c.moveTo(r*.74,0);c.quadraticCurveTo(r*.85,-12*remain,r,0);c.stroke();
    poly(c,[[r,0],[r-12*remain,-7*remain],[r-8*remain,4*remain]],'#c5e992');
    c.restore();
   }
   // The recovery sigil stays at the caster; it is not an enemy damage marker.
   c.strokeStyle='#ed97b0';c.lineWidth=2;c.beginPath();
   c.moveTo(f.x-7,f.y-15-p*20);c.lineTo(f.x+7,f.y-15-p*20);
   c.moveTo(f.x,f.y-22-p*20);c.lineTo(f.x,f.y-8-p*20);c.stroke();
  }
 }
 function effect(c,f,t,simpleImpact=false){const p=1-f.life/f.max,remain=1-p,color=f.color;
  c.save();c.globalAlpha=remain;c.lineCap='round';c.strokeStyle=color;c.fillStyle=color;c.lineWidth=1.8;
  if(f.type==='impact'){
   if(quality==='lite'||simpleImpact)liteImpact(c,f,p);
   else elements.impact(c,f,p,t);
  }else if(f.type==='hazard'){c.globalAlpha=remain*.55;c.fillRect(f.x-f.size/2,82,f.size,457);c.lineWidth=4*remain+.5;c.beginPath();c.moveTo(f.x,82);for(let i=1;i<12;i++)c.lineTo(f.x+Math.sin(i*4)*f.size*.22,82+i*40);c.stroke();glow(c,f.x,517,f.size,color,.5);circle(c,f.x,517,p*f.size,null,'#fff2da');if(['ice','blizzard'].includes(f.core))for(let i=0;i<7;i++){const y=115+i*64,x=f.x+Math.sin(i*3)*f.size*.22;poly(c,[[x,y-32*remain],[x+9*remain,y],[x,y+18*remain],[x-9*remain,y]],'#81b9df','#e5fbff');}
  }else if(f.type==='shatter'){for(let i=0;i<8;i++){const a=i*Math.PI/4,r=12+p*36,x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r;c.save();c.translate(x,y);c.rotate(a);poly(c,[[0,-8*remain],[4*remain,0],[0,8*remain],[-4*remain,0]],'#95d9f0','#e5fbff');c.restore();}
  }else if(f.type==='siphon'){elements.siphon(c,f,p);
  }else if(f.type==='arc'){
   elements.bolt(c,f.x,f.y,f.x2,f.y2,t,f.core==='spark'?'#85baff':f.core==='tempest'?'#7fffe0':color,RF.spellArt(f.core,f.level,f.heroLevel).scale,true);glow(c,f.x2,f.y2,24,color,.4);
  }else if(f.type==='dash'){heroDash(c,f,remain);
  }else if(f.type==='pulse'&&['storm','briar'].includes(f.character)){rolePulse(c,f,p,t);
  }else if(f.type==='pulse'&&f.character==='warden'){const r=20+p*720;c.lineWidth=4*remain+1;circle(c,f.x,f.y,r,null,'#b6faff');c.lineWidth=1.5;circle(c,f.x,f.y,r*.93,null,'#9fdfac');for(let i=0;i<(quality==='full'?16:8);i++){const a=i*Math.PI*2/(quality==='full'?16:8);c.save();c.translate(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r);c.rotate(a);poly(c,[[-8,-4],[15,0],[-8,4],[-3,0]],'#b6faff','#eeffff');c.restore();}
  }else if(f.type==='pulse'){const r=20+p*720,tier=RF.heroForm(f.heroLevel).tier;c.lineWidth=(8+tier*2)*remain+1;c.globalAlpha=remain*.22;circle(c,f.x,f.y,r,null,'#c5f3e2');c.globalAlpha=remain;c.lineWidth=2;circle(c,f.x,f.y,r,null,'#e9ffe8');circle(c,f.x,f.y,r*.96,null,'#79cdc5');if(tier>=3){c.lineWidth=1;circle(c,f.x,f.y,r*.88,null,'#ffe4a2');}if(quality==='full')for(let i=0;i<12+tier*4;i++){const a=i*Math.PI*2/(12+tier*4);c.save();c.translate(f.x+Math.cos(a)*r*.97,f.y+Math.sin(a)*r*.97);c.rotate(a);poly(c,[[0,-3],[-8,0],[0,3],[6,0]],null,'#c5f3e2');c.restore();}
  }else if(f.type==='ascend'||f.type==='levelup'){
   const form=heroAppearance(f.character,f.heroLevel),tint=form.color,accent=form.accent||'#e6ffff';
   const big=f.type==='ascend',r=12+(1-Math.pow(1-p,3))*(big?62:34);
   glow(c,f.x,f.y,40*remain,tint,big?.5:.3);c.lineWidth=2*remain+.5;
   c.save();c.translate(f.x,535);c.scale(1,.38);circle(c,0,0,r,null,tint);
   if(big)circle(c,0,0,r*.76,null,accent);c.restore();
   const count=quality==='lite'||reduced?4:big?10:5;
   for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count,x=f.x+Math.cos(a)*r*.6,y=f.y-10-Math.sin(a)*r*.35-p*(reduced?12:36);
    if(f.character==='storm')poly(c,[[x+2,y-7*remain],[x-3,y],[x+1,y],[x-2,y+6*remain],[x+5,y-1]],i%2?tint:accent);
    else if(f.character==='briar')poly(c,[[x-3,y+5*remain],[x-4,y-2],[x+3,y-7*remain],[x+4,y]],i%2?tint:accent);
    else poly(c,[[x,y-5*remain],[x+2*remain,y],[x,y+5*remain],[x-2*remain,y]],i%2?tint:accent);
   }
  }else if(f.type==='nova'||f.type==='bloom'){elements.burst(c,f,p,t);
  }else if(f.type==='ring'){const r=4+(1-Math.pow(1-p,2))*27*f.size;c.lineWidth=3*remain+.5;circle(c,f.x,f.y,r,null,color);
  }else if(f.type==='muzzle'){elements.muzzle(c,f,p,t);
  }else if(f.type==='catch'){c.beginPath();c.ellipse(f.x,f.y,3+p*22,2+p*7,0,0,Math.PI*2);c.stroke();}
  else if(f.type==='wall'){c.lineWidth=2*remain+.5;circle(c,f.x,f.y,3+p*17,null,color);glow(c,f.x,f.y,14*remain,color,.3);}
  else {const count=quality==='lite'?4:f.type==='death'?10:7,spread=f.type==='wall'?12:f.type==='death'?42:24;
   for(let i=0;i<count;i++){const a=i*Math.PI*2/count+.35,r=p*spread*f.size,x=f.x+Math.cos(a)*r,y=f.y+Math.sin(a)*r+p*p*8;c.save();c.translate(x,y);c.rotate(a+p*2);
    if(f.core==='frost'||f.core==='steam')poly(c,[[0,-5*remain],[2*remain,0],[0,6*remain],[-2*remain,0]],i%2?color:'#e9ffff');
    else if(f.core==='thorn'||f.core==='plague'){circle(c,0,0,1+remain*2.5,null,color);}
    else if(f.core==='echo'||f.core==='tempest')poly(c,[[0,-4*remain],[3*remain,0],[0,4*remain],[-3*remain,0]],color);
    else {c.lineWidth=Math.max(.6,remain*2);c.beginPath();c.moveTo(0,0);c.lineTo(5*remain,0);c.stroke();}c.restore();}
  }c.restore();
 }
 function draw(s,wallTime){metrics.drawCalls++;const begin=performance.now();let t=s?s.time:wallTime;
  if(s!==previousState){terminalTime=null;previousState=s;}if(s&&['win','lose'].includes(s.phase)){if(terminalTime===null)terminalTime=wallTime;t=s.time+Math.min(1.2,wallTime-terminalTime);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#050b12';ctx.fillRect(0,0,innerWidth,innerHeight);ctx.translate(ox,oy);ctx.scale(scale,scale);
  ctx.drawImage(s?.chapter===2?frostStone:stone,0,0);
  ctx.drawImage(courtFinishes[s?.chapter===2?1:0],0,0);
  metrics.chapter=s?.chapter||1;
  metrics.aimPreview=null;
  if(s?.trial===true)trialDecor(ctx,s);
  if(!s){if(status.ready){[['guard',440,230],['runner',660,285],['seer',750,195],['boss',535,125]].forEach(([kind,x,y],i)=>enemy(ctx,{kind,x,y,r:kind==='boss'?54:24,hp:1,maxHp:1,age:t,seed:i,shot:2},t));}return;}
  // Combat effects stay inside the arena and below the HUD.
  ctx.save();ctx.beginPath();ctx.rect(106,78,748,466);ctx.clip();
  if(quality==='full'){
   for(const x of [120,840]){
    glow(ctx,x,280,82,s.chapter===2?'#90c9e3':'#c29161',.09);
    glow(ctx,x,470,46,s.chapter===2?'#9ecfdf':'#e3aa72',.12);
   }
   if(s.chapter===2){
    for(let i=0;i<10;i++){
     const x=124+(i*139%712),y=110+((i*47+(reduced?0:t*12))%370);
     ctx.globalAlpha=.12+(i%3)*.06;
     circle(ctx,x+Math.sin(i+(reduced?0:t*.2))*8,y,1,'#ccedff');
    }
    ctx.globalAlpha=1;
   }
  }
  for(const h of s.hazards||[])dangerArt(ctx,h);
  if(s.telegraph>0){const p=1-s.telegraph/1.3;ctx.fillStyle='#8b283b30';ctx.fillRect(s.lane-43,82,86,457);ctx.fillStyle='#ce465e30';ctx.fillRect(s.lane-43,82,86,457*p);ctx.strokeStyle='#ffb58d';ctx.lineWidth=2;ctx.setLineDash([9,5]);ctx.strokeRect(s.lane-43,82,86,457);ctx.setLineDash([]);label(ctx,'閃 避',s.lane,472,13,'#fff1cc','center');}
  if(!s.auto)manualAim(ctx,s);
  const target=s.auto?s.enemies.filter(e=>!e.dead).sort((a,b)=>(b.y*1.8-Math.abs(b.x-s.x))-(a.y*1.8-Math.abs(a.x-s.x)))[0]:null;
  if(target){let dx=target.x-(s.x+14),dy=Math.min(-55,target.y-493),len=Math.hypot(dx,dy);dx/=len;dy/=len;let x=s.x+14,y=493;ctx.strokeStyle='#aacfd2';ctx.globalAlpha=s.auto?.24:.52;ctx.lineWidth=1.2;ctx.setLineDash([3,8]);ctx.beginPath();ctx.moveTo(x,y);for(let n=0;n<48;n++){x+=dx*6;y+=dy*6;if(x<118||x>842){dx=-dx;x=RF.clamp(x,118,842);}if(y<88){dy=-dy;y=88;}ctx.lineTo(x,y);}ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
   const radius=s.auto?(target.r||20)+5:13;ctx.strokeStyle=s.auto?'#d9be8577':'#d4f4ed';ctx.lineWidth=1.5;for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.beginPath();ctx.arc(target.x,target.y,radius,a+.15,a+.6);ctx.stroke();}}
  for(const g of s.ghosts||[]){const p=Math.min(1,1-(g.life-(t-s.time))/g.max),name=actorName(g),sz=actorSize[name];sprite(ctx,name,5,g.x,g.y+g.r*.9+p*7,sz*(1-p*.15),Math.max(0,1-p)*.65,p*.16,0);}
  [...s.enemies].sort((a,b)=>a.y-b.y).forEach(e=>enemy(ctx,e,t));
  const denseVolley=s.balls.length>60;
  for(const b of s.balls)projectile(ctx,b,t,denseVolley);
  for(const b of s.bullets)enemyProjectile(ctx,b);
  for(const f of s.fx)if(f.type==='dash')effect(ctx,f,t);
  hero(ctx,s,t);
  const reach=52+s.passives.catch*18;ctx.strokeStyle=s.charge>=100?'#f3d392':'#73b7c0';ctx.lineWidth=2;ctx.globalAlpha=.6;ctx.beginPath();ctx.moveTo(s.x-reach,535);ctx.lineTo(s.x-reach,530);ctx.moveTo(s.x-reach,535);ctx.lineTo(s.x+reach,535);ctx.lineTo(s.x+reach,530);ctx.stroke();ctx.globalAlpha=1;
  // Lite mode budgets cosmetic bursts only. Enemy projectiles, ground strikes,
  // player skills and all warning outlines always render in full.
  metrics.effectsDrawn=0;metrics.effectsSkipped=0;
  const cosmeticStart=quality==='lite'?Math.max(0,s.fx.length-36):0;
  // A crowded full-quality volley keeps the latest 12 hits fully detailed.
  // Older hits still draw their elemental fragments; skills and danger are unchanged.
  let detailedImpactStart=0;
  if(denseVolley&&s.fx.length>60){
   let remaining=12;
   for(let i=s.fx.length-1;i>=0;i--){
    const f=s.fx[i];
    if(f.type==='impact'&&f.life>t-s.time&&--remaining===0){
     detailedImpactStart=i;
     break;
    }
   }
  }
  for(let i=0;i<s.fx.length;i++){const f=s.fx[i];if(f.type==='dash'||f.life<=t-s.time)continue;
   if(i<cosmeticStart&&(cosmeticEffects.has(f.type)||f.type==='arc'&&(f.core==='spark'||f.core==='tempest'))){metrics.effectsSkipped++;continue;}
   effect(ctx,{...f,life:f.life-(t-s.time)},t,i<detailedImpactStart);metrics.effectsDrawn++;
  }
  // Cast motifs, danger edges and countdowns stay above player effects in all modes.
  for(const e of s.enemies)if(e.kind==='boss')bossCharge(ctx,e);
  for(const h of s.hazards||[])dangerArt(ctx,h,true);
  for(const d of s.texts){ctx.globalAlpha=Math.min(1,d.life*3);ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#06101bee';ctx.strokeText(d.text,d.x,d.y-18);ctx.fillStyle=d.color;ctx.fillText(d.text,d.x,d.y-18);}ctx.globalAlpha=1;ctx.restore();
  const boss=s.enemies.find(e=>e.kind==='boss');if(boss){const info=RF.BOSSES[boss.bossId||'bell'],rage=boss.hp<boss.maxHp*.5;ctx.fillStyle='#060d16ef';round(ctx,280,82,400,28,4);ctx.fill();ctx.fillStyle=rage?'#e8877d':info.color;ctx.fillRect(284,104,392*Math.max(0,boss.hp/boss.maxHp),3);label(ctx,info.name+(rage?' · 狂暴階段':''),480,97,12,'#eadac0','center');ctx.fillStyle='#060d16';ctx.fillRect(479,103,2,5);
   const windup=bossWindups[boss.bossId||'bell'];
   if(boss.shot>=0&&boss.shot<=windup){
    ctx.fillStyle='#060d16ef';round(ctx,382,113,196,27,4);ctx.fill();
    label(ctx,'蓄勢 · '+bossAttackName(boss),480,129,12,info.color,'center');
    ctx.fillStyle=info.color;ctx.fillRect(390,135,180*(1-boss.shot/windup),2);
   }
  }
  if(s.chill>0)label(ctx,'寒霜緩速 · 閃避解除',480,556,11,'#c4e7ff','center');
  else if(s.pact?.wave===s.wave)label(ctx,'裂隙共鳴：傷害 +35% / 承傷 +25%',480,563,10,'#ccb1e9','center');
  if(s.hp<s.maxHp*.25){ctx.strokeStyle='#ce58647a';ctx.lineWidth=2;ctx.strokeRect(105,76,750,468);}
  const elapsed=performance.now()-begin;drawMs+=elapsed;drawCount++;if(drawCount===120){metrics.averageDrawMs=Number((drawMs/drawCount).toFixed(2));metrics.frames+=drawCount;drawMs=0;drawCount=0;}
 }
 resize();addEventListener('resize',resize);
 return {draw,point,resize,ready,load,status,setQuality,metrics,portrait,icon:id=>iconCache[id]};
}
