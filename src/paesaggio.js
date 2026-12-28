import {hues,road,grass,available,stats} from './borgo'
const ink='#492f36',gold='#ffd35c',cream='#fff2c5'
let c
function paint(fill,edge,w=2.5){
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function oval(x,y,a,b,f,s,w){
 c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);paint(f,s,w)
}
function box(x,y,a,b,f,s,r=3){
 c.beginPath();c.roundRect(x,y,a,b,r);paint(f,s)
}
function poly(pts,f,s,w){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(f)c.closePath();paint(f,s,w)
}
function local(x,y,k,fn){
 c.save();c.translate(x,y);c.scale(k,k);fn();c.restore()
}
function setup(ctx){c=ctx;c.lineJoin='round';c.lineCap='round'}
function shadow(r=21){oval(3,13,r,7,'#283c4550')}
function tree(x,y,k,tall=false){
 local(x,y,k,()=>{
  shadow();box(-4,-8,8,21,'#ac6540','#624633')
  if(tall){
   oval(0,-20,12,36,'#166044','#2e5136')
   oval(-3,-27,7,26,'#31884a');oval(-5,-33,3,13,'#75b84b')
  }else{
   oval(0,-12,24,21,'#35783d','#325433')
   for(const [i,j] of [[-12,-16],[10,-16],[-2,-25]]){
    oval(i,j,14,12,'#60ab3c');oval(i-3,j-5,8,5,'#9dce3d')
   }
   for(const [i,j] of [[-12,-21],[10,-10],[4,-29]])oval(i,j,3,3,'#ffb333','#9e5428',1)
  }
 })
}
function home(x,y,k){
 local(x,y,k,()=>{
  shadow(29);box(-25,-25,50,38,'#e9ad64',ink)
  box(-22,-24,32,33,'#ffe4a2');box(12,-49,8,20,'#eca565',ink)
  poly([[-31,-21],[-20,-42],[18,-42],[31,-21]],'#b64132',ink)
  for(let i=0;i<3;i++)poly([[-19-i*4,-40+i*6],[17+i*4,-40+i*6]],null,'#fa8247',4)
  box(-8,-10,14,22,'#7e4931',ink,6);box(11,-13,8,11,'#458584',ink)
  box(-21,-13,8,11,'#458584',ink)
 })
}
function flag(x,y,t=0){
 poly([[x,y],[x,y-26]],null,ink,2.5)
 const h=Math.sin(t*3)*2
 for(let j=0;j<3;j++)box(x+7*j,y-26+Math.sin(j)*h,7.5,12,['#168c5c','#fff8da','#ee4740'][j],null,1)
}
function castle(t){
 local(817,288,1.12,()=>{
  shadow(57)
  box(-30,-42,60,72,'#ebbf87',ink)
  box(-19,-76,38,48,'#ffe0a1',ink)
  flag(0,-98,t)
  poly([[-25,-71],[0,-102],[25,-71]],'#d3432d',ink)
  box(-5,-63,10,17,'#593937',ink,5)
  for(const a of [-33,33])local(a,0,1,()=>{
   box(-13,-48,26,79,'#ffd88e',ink)
   box(4,-45,7,73,'#df975a')
   box(-16,-48,32,9,'#fcbd69',ink)
   poly([[-18,-48],[0,-78],[18,-48]],'#dc4931',ink)
   poly([[-11,-51],[-1,-71]],null,'#ff9660',4)
   box(-4,-31,8,17,'#563b42',ink)
   for(let z=0;z<3;z++)box(-11+(z%2)*9,z*9,9,4,'#d89661')
  })
  for(let j=-2;j<2;j++)box(j*10,-47,8,11,cream,ink,1)
  box(-16,-13,32,45,'#b86e40',ink,15);box(-12,-8,24,40,'#4b3133',ink,12)
  poly([[-10,-31],[10,-31],[9,-19],[0,-12],[-9,-19]],'#ed4138',ink)
  poly([[0,-28],[0,-17]],null,cream,3);poly([[-6,-24],[6,-24]],null,cream,3)
 })
}
function base(){
 const a=document.createElement('canvas');a.width=1800;a.height=1000
 setup(a.getContext('2d'));c.scale(2,2)
 let seed=329
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const g=c.createLinearGradient(0,0,0,500);g.addColorStop(0,'#8ec454');g.addColorStop(.53,'#b0d75b');g.addColorStop(1,'#8ebc42')
 box(0,0,900,500,g)
 for(let i=0;i<310;i++)oval(rnd()*900,rnd()*500,8+rnd()*42,6+rnd()*13,i%2?'#ffff7520':'#55974216')
 for(let i=0;i<640;i++){
  const x=rnd()*900,y=rnd()*500
  poly([[x-3,y-3],[x,y],[x+2,y-4]],null,'#57973974',1.7)
  if(i%5===0)oval(x+3,y,2,2,i%3?cream:'#ff8652')
 }
 // Terraced vineyard, red tile farmhouses, orchard, cypress border
 for(let k=0;k<5;k++)for(let j=0;j<7;j++){
  const x=6+k*25,y=314+j*21-k*4
  box(x,y,15,22,'#a4773e');oval(x+6,y,10,10,'#428236','#43642a',1.5)
  oval(x+4,y-4,7,5,'#81b93b');oval(x+7,y+3,3,4,'#70447f')
 }
 for(let i=0;i<6;i++)tree(i*49+9,26+rnd()*10,.85,i%3===0)
 for(let i=0;i<6;i++)tree(710+i*39,37+rnd()*13,.99,i%3===1)
 tree(730,103,1.18,true);home(781,105,1.04);home(834,123,1.12);tree(882,117,1.25,true)
 for(let i=0;i<9;i++)tree(511+i*46,480+rnd()*20,1.15,i%3===0)
 home(611,470,1.1);home(670,480,1.32);tree(722,483,1.25,true)
 tree(878,359,1.05);tree(771,357,.91,true)
 home(55,470,1.2);tree(105,473,1.1,true);tree(153,494,1.1);tree(268,494,1.16)
 // worn stone edges and sandy switchbacks
 const p=road.map(([x,y])=>[x*50+25,y*50+25])
 for(const [w,col] of [[56,'#608e3c'],[52,'#b8834c'],[48,'#edb966'],[41,'#ffdb90']])poly(p,null,col,w)
 for(let i=1;i<p.length;i++){
  const [x,y]=p[i-1],[u,v]=p[i],l=Math.hypot(u-x,v-y)
  for(let j=0;j<l;j+=4+rnd()*5){
   const px=x+(u-x)*j/l,py=y+(v-y)*j/l
   oval(px+16*(rnd()*2-1),py+16*(rnd()*2-1),rnd()*5+1,rnd()*2+1,j%2?'#f1bc7099':'#fff2b6')
   if(rnd()<.5&&j>30&&l-j>30){
    const z=rnd()<.5?-24:24
    oval(px+(u===x?z:0),py+(v===y?z:0),4,3,'#f5dfac','#b88856',1)
   }
  }
 }
 for(let i=0;i<4;i++)poly([[8+i*8,114],[18+i*8,125],[8+i*8,136]],null,'#97512688',3)
 return a
}
export function fort(i,lv=1,branch=0){
 const h=hues[i]
 shadow()
 box(-17,-13,34,29,'#b4896d',ink)
 box(-13,-10,20,23,'#ecd49e')
 for(let j=0;j<3;j++)box(5-(j%2)*7,-6+j*7,9,4,'#906554')
 box(-6,1,12,15,'#513339',ink,5)
 box(-20,-17,40,9,h,ink)
 if(lv>1){box(-19,12,38,5,gold,ink);flag(-16,-17)}
 if(i===8){
  oval(-4,-24,13,12,'#324451',ink)
  poly([[-9,-18],[20,-36]],null,ink,8)
  poly([[-9,-19],[20,-37]],null,h,3)
  oval(0,-30,7,7,h,ink);oval(2,-32,2,2,cream)
  box(-15,-15,30,5,'#438977',ink)
 }else if(i===9){
  for(let n=0;n<8;n++){
   c.save();c.translate(0,-21);c.rotate(n*Math.PI/4)
   poly([[-5,-12],[0,-24],[5,-12]],cream,ink,2);c.restore()
  }
  oval(0,-21,15,15,'#cc4933',ink);oval(0,-21,10,10,h,ink)
  oval(0,-21,4,4,gold,ink)
 }else if(i===0||i===6){
  box(-15,-31,30,15,'#efc891',ink)
  poly([[-21,-27],[0,-44],[21,-27]],h,ink)
  box(-5,-24,10,8,ink)
  if(i===6)poly([[-10,-17],[10,-17],[8,-5],[0,0],[-8,-5]],h,ink)
 }else if(i===1||i===5){
  oval(0,-19,13,12,'#535771',ink)
  if(i===1){
   poly([[-5,-22],[13,-38],[23,-24],[3,-14]],'#727a94',ink)
   oval(17,-32,7,9,ink,'#b0c6cf',3)
  }else{
   poly([[-17,-27],[0,-36],[17,-27],[0,-18],[-17,-27]],null,gold,3)
   poly([[0,-12],[0,-42]],null,ink,4);poly([[-6,-36],[0,-45],[6,-36]],cream,ink)
  }
 }else{
  for(let j of [-1,1])poly([[j*8,-15],[j*17,-32],[j*19,-16]],h,ink)
  poly([[0,-13],[-11,-27],[0,-45],[11,-27]],h,ink)
  poly([[0,-19],[-6,-27],[0,-38]],cream)
 }
 if(branch){oval(14,11,9,9,branch===1?gold:'#7cf5fc',ink);c.fillStyle=ink;c.font='bold 13px Arial';c.fillText(branch===1?'A':'B',9,16)}
}
export function icon(i){
 const a=document.createElement('canvas');a.width=104;a.height=140;setup(a.getContext('2d'));local(52,97,2,()=>fort(i));return a.toDataURL()
}
function creature(i,t,hero=false){
 const f=hero?'#2769a2':['#dd4033','#8055bf','#78ab3d','#743581','#74738b','#40a66d'][i]
 shadow(15)
 for(const j of [-1,1])oval(6*j,11+Math.sin(t*12)*j*2,5,4,ink)
 box(-10,-8,20,19,f,ink,6)
 if(i===5){
  poly([[-6,3],[-26,-5],[-22,4],[-36,9],[-10,12]],'#469443',ink)
  for(const side of [-1,1])poly([[side*11,-11],[side*26,-16],[side*18,-8],[side*24,-4],[side*10,1]],'#c97d3c',ink)
 }
 if(i===4||i===5)for(let j of [-1,1])poly([[j*6,-13],[j*16,-27],[j*14,-6]],f,ink)
 oval(0,-8,14,13,i===2||i>3?f:'#ffbd81',ink)
 if(i===2||i===0)for(let j of [-1,1])poly([[j*11,-10],[j*20,-15],[j*13,-3]],i===2?f:'#ffbd81',ink)
 if(i<2||i===3||hero){
  poly([[-16,-13],[-9,-24],[i===3?0:13,i===3?-35:-27],[16,-12]],f,ink)
  box(-16,-16,32,5,hero?gold:f,ink)
 }
 for(let j of [-1,1]){
  oval(j*6,-7,3,4,cream);oval(j*6+1,-7,1.9,3,ink)
  if(!hero)poly([[j*9,-12],[j*3,-10]],null,ink,2)
 }
 if(i===2||i===4)for(const side of [-1,1])poly([[side*5,5],[side*6,-1],[side*9,4]],cream,ink,1.2)
 if(i===5)poly([[-4,2],[0,9],[4,2]],'#fa5652',ink,1.3)
 if(i===3)for(const side of [-1,1])poly([[side*11,-13],[side*16,6],[side*8,0]],'#693983',ink,1.2)
 if(i===1&&!hero){box(-4,4,8,5,gold,ink);oval(0,6,1,1,ink)}
 if(hero){poly([[11,7],[21,-18]],null,ink,6);poly([[11,7],[21,-18]],null,cream,3);poly([[9,-3],[20,2]],null,gold,4)}
}
export function portrait(i){
 const a=document.createElement('canvas');a.width=92;a.height=112;setup(a.getContext('2d'));local(46,75,2,()=>creature(i,0));return a.toDataURL()
}
export function renderer(canvas){
 const bg=base(),ctx=canvas.getContext('2d')
 return (s,mode,selected,hover,t)=>{
  setup(ctx);c.setTransform(2,0,0,2,0,0);c.drawImage(bg,0,0,900,500);castle(t)
  const here=(v,fn)=>local(v.x*50+25,v.y*50+25,1,fn)
  if(mode!=null)for(let x=0;x<18;x++)for(let y=0;y<10;y++)if(available(s,x,y))
   box(x*50+2,y*50+2,46,46,'#eaffb944','#faffceaa',5)
  const focus=selected||(hover&&mode!=null&&available(s,hover.x,hover.y)?{...hover,lv:1,i:mode}:null)
  if(focus){
   const r=stats(focus).range*50
   if(Number.isFinite(r))here(focus,()=>oval(0,0,r,r,'#1a546830','#fffbd4',2))
   else box(3,3,894,494,'#1a546824','#9effeb',12)
   here(focus,()=>box(-24,-24,48,48,'#fff5a433',cream,8))
  }
  for(const v of s.towers)here(v,()=>fort(v.i,v.lv,v.branch))
  here(s.hero,()=>{creature(0,t,true);poly([[-6,-34],[6,-34],[0,-28]],gold,ink,1.3)})
  for(const e of s.foes)here(e,()=>local(0,Math.sin(t*10+e.id)*2,e.boss?1.55:.97,()=>{
   if(s.frost>0||e.slow>0)oval(0,2,22,18,'#71f1ffaa')
   if(e.toxin?.left>0||e.burn?.left>0)oval(0,6,18,11,e.burn?.left>0?'#ff6427':'#bf35c9')
   creature(e.i,t+e.id)
   if(e.boss)poly([[-11,-23],[-14,-36],[-5,-31],[0,-39],[6,-31],[14,-36],[11,-23]],gold,ink)
   if(e.flash>0)oval(0,-6,14,14,'#ffffff66')
   if(e.hp<e.max||e.boss){box(-16,-45,32,6,ink);box(-15,-44,30*Math.max(0,e.hp/e.max),4,e.boss?gold:'#42ed85')}
  }))
  for(const f of s.fx)here(f,()=>{
   const col=hues[f.i]||gold
   if(f.kind==='spike'){
    const m=1-f.life/.23
    c.translate(50*f.dx*m,50*f.dy*m);c.rotate(Math.atan2(f.dy,f.dx))
    poly([[-7,-4],[8,0],[-7,4]],cream,ink,1.6)
   }else if(f.kind==='shot'){
    const x=50*(f.ox-f.x),y=50*(f.oy-f.y)-20
    if(f.i===8){
     c.globalAlpha=f.life/.17;poly([[x,y],[0,0]],null,'#233341',4);poly([[x,y],[0,0]],null,col,2)
    }else if(f.i===4)poly([[x,y],[x*.6-7,y*.6],[x*.4+7,y*.4],[0,0]],null,'#f9eeff',4)
    else if(f.i===6)local(x*.36,y*.36,1,()=>creature(1,t,true))
    else{const q=f.life/.17;poly([[x*(q+.11),y*(q+.11)],[x*q,y*q]],null,cream,4);oval(x*q,y*q,6,6,col,ink,1.6)}
   }else{
    c.globalAlpha=Math.min(1,f.life*4)
    const r=(1-f.life/(f.kind==='fire'?.45:.32))*(f.area||.7)*50
    if(f.kind==='dust')for(let j=0;j<6;j++)oval(r*Math.cos(j),r*Math.sin(j),4,4,cream)
    else oval(0,0,r,r,(f.kind==='fire'?'#ff5322':col)+'66',col,3)
   }
  })
 }
}
