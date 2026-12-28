// Simulation units are grass squares and seconds. All state is serializable.
export const towers=[
 ['Arcieri',45,9,.49,3.15,'Fast single shots','Tiro lungo','Doppia freccia','Longer range and 2.8× damage','Hit two enemies at once'],
 ['Cannone',90,37,1.6,3.35,'Blast clustered enemies','Bombarda','Raffica','Nearly double the blast radius','Fire twice as often'],
 ['Gelo',65,7,.97,2.85,'Slow a group for 1.5s','Bufera','Permafrost','Double the slow radius','Nearly stop enemies for 1s'],
 ['Fuoco',105,18,.72,2.8,'Burn a target for 3s','Inferno','Vulcano','Double the burn damage','Set a whole group on fire'],
 ['Fulmine',145,20,.84,3.1,'Chain lightning hits 3 enemies','Tempesta','Tuono','Chain to 6 enemies','Double each lightning hit'],
 ['Balestra',115,60,1.44,4.55,'Heavy bolts against tough enemies','Gigante','Gemella','Triple damage against bosses','Fire two bolts per shot'],
 ['Caserma',85,12,.74,2.5,'A soldier holds back one enemy','Legione','Paladino','Hold back 3 enemies at once','Longer hold and triple damage'],
 ['Veleno',95,12,.65,3.25,'Poison one enemy for 4s','Peste','Cicuta','Spread poison to a group','Triple poison damage'],
 ['Cecchino',80,6,.55,Infinity,'Light shots anywhere on the map','Mirino','Rimbalzo','Every third shot deals 5× damage','Ricochet to two nearby enemies'],
 ['Spine',60,13,.9,2.15,'Shoot spikes in 8 directions','Riccio','Spiedini','Fire in 16 directions','Pierce every enemy in each line']
]
export const hues=['#59cf73','#92a9c5','#78eaff','#ff7439','#c397ff','#fabe47','#ff6983','#beea53','#66ebd2','#ff9272']
export const foes=[['Mazzapegul',1,1],['Monaciello',.72,1.48],['Orco',2.55,.71],['Janara',1.3,1.18],['Lupo mannaro',1.05,1.63],['Basilisco',3.1,.87]]
export const bosses=['Il re dei folletti','La grande Janara','Il principe degli orchi','Il lupo della luna','Il drago di Terni']
export const health=(w,i,boss=false)=>(26+5*w)*1.082**(w-1)*(boss?10:foes[i][1])
export const bossIndex=w=>[0,3,2,4,5][(w/10-1)%5]
export const targets=['First','Last','Strongest','Closest']
export const priority=t=>t.target??(t.i===5?2:0)
export const road=[[ -1,2],[4,2],[4,7],[8,7],[8,1],[13,1],[13,6],[16,6]]
export const path=[]
for(let i=1;i<road.length;i++){
 const [a,b]=road[i-1],[x,y]=road[i],n=Math.abs(x-a)+Math.abs(y-b)
 for(let k=0;k<n;k++)path.push([a+Math.sign(x-a)*k,b+Math.sign(y-b)*k])
}
path.push(road.at(-1))
export const end=path.length-1
export function position(p){
 const i=Math.floor(p),[x,y]=path[i],[a,b]=path[i+1]||path[i]
 return {x:x+(a-x)*(p-i),y:y+(b-y)*(p-i)}
}
export function grass(x,y){
 return x>=0&&x<18&&y>=0&&y<10&&!path.some(([a,b])=>x===a&&y===b)&&
 y!==0&&!(x<3&&y>=6)&&!(x>=15&&y>=3&&y<=7)&&!(x>=14&&y<3)&&!(x>=10&&y>=8)&&!(x<6&&y===9)
}
export function available(s,x,y){
 return grass(x,y)&&!s.towers.some(t=>t.x===x&&t.y===y)&&!(s.hero.x===x&&s.hero.y===y)
}
export const cost=t=>Math.round(towers[t.i][1]*(t.lv===1?.8:1.45))
export const unit=(i,x,y)=>({i,x,y,lv:1,spent:i<0?0:towers[i][1],cd:0,hits:0,kills:0})
export function stats(t){
 if(t.i<0)return {power:12+4*t.lv,delay:.75,range:3.1}
 const [,,d,c,r]=towers[t.i],a=t.branch===1,b=t.branch===2
 return {power:Math.round(d*[0,1,1.72,2.45][t.lv]*(a&&t.i===0?2.8:b&&t.i===4?2:b&&t.i===6?3:1)),delay:c*(b&&t.i===1?.5:1),range:r+(t.lv-1)*.25+(a&&t.i===0?1.4:0)}
}
export function newRun(id,tags){
 return {id,tags,wave:1,phase:'plan',money:100,lives:20,combo:0,peak:0,xp:0,correct:0,count:0,kills:0,earned:0,elapsed:0,hero:unit(-1,5,4),towers:[],foes:[],fx:[],history:[],used:[],serial:0}
}
export function begin(s){
 s.phase='fight';s.used=[];s.livesBefore=s.lives;s.killsBefore=s.kills;s.sent=0;s.toSend=8+Math.min(60,Math.floor(s.wave*1.25));s.wait=0;s.frost=0;s.rush=0
}
export function payout(s,n){s.earned+=n;s.money+=n}
export function reward(s,ok){
 s.combo=ok?s.combo+1:0;s.peak=Math.max(s.peak,s.combo);s.count++;s.right+=+ok;s.correct+=+ok
 const extra=s.combo&&s.combo%30===0?150:s.combo&&s.combo%20===0?75:s.combo&&s.combo%10===0?35:0
 const perfect=s.right===5?25:0
 const n=(ok?10:0)+extra+perfect
 payout(s,n);s.prize+=n
 return {n,extra,perfect}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function hurt(s,e,n,t){
 if(e.hp<=0)return
 if(t)t.hits+=Math.min(n,e.hp)
 e.hp-=n;e.flash=.1
 if(e.hp<=0){
  if(t)t.kills++
  s.kills++;s.fx.push({x:e.x,y:e.y,life:.32,kind:'dust'})
 }
}
export function spell(s,i){
 if(s.phase!=='fight'||s.used.includes(i)||!s.foes.length)return
 s.used.push(i)
 if(i===0)s.frost=3
 if(i===1)s.rush=5
 if(i===2)for(const e of s.foes){
  hurt(s,e,e.max*(e.boss?.18:.65))
  s.fx.push({x:e.x,y:e.y,life:.45,kind:'fire'})
 }
}
function shoot(s,t,dt){
 t.cd-=dt*(s.rush>0?2:1)
 if(t.cd>0)return
 const {power,delay,range}=stats(t),i=t.i,a=t.branch===1,b=t.branch===2
 const near=s.foes.filter(e=>e.hp>0&&dist(t,e)<=range)
 if(!near.length)return
 if(i===9){
  t.cd=delay
  const rays=a?16:8
  // Each enemy belongs to at most one spike lane in this volley.
  const lanes=Array.from({length:rays},()=>[])
  for(const e of near){
   const j=(Math.round(Math.atan2(e.y-t.y,e.x-t.x)*rays/(2*Math.PI))+rays)%rays
   const angle=j*2*Math.PI/rays
   if(Math.abs((e.x-t.x)*Math.sin(angle)-(e.y-t.y)*Math.cos(angle))<.43)lanes[j].push(e)
  }
  lanes.forEach((lane,j)=>{
   lane.sort((x,y)=>dist(t,x)-dist(t,y))
   for(const e of b?lane:lane.slice(0,1))hurt(s,e,power,t)
   const angle=j*2*Math.PI/rays,length=(!b&&lane.length)?dist(t,lane[0]):range
   s.fx.push({kind:'spike',life:.23,x:t.x,y:t.y,dx:Math.cos(angle)*length,dy:Math.sin(angle)*length})
  })
  return
 }
 if(priority(t)===1)near.reverse()
 if(priority(t)===2)near.sort((l,r)=>r.hp-l.hp)
 if(priority(t)===3)near.sort((l,r)=>dist(t,l)-dist(t,r))
 if(i===8)t.shots=(t.shots||0)+1
 const first=near[0],area=i===1?(a?2:1.08):i===2?(a?2.1:1.05):i===3&&b||i===7&&a?1.23:0
 const victims=area?s.foes.filter(e=>e.hp>0&&dist(e,first)<=area):near.slice(0,i===4?(a?6:3):i===6&&a?3:b&&(i===0||i===5)?2:1)
 if(i===8&&b)victims.push(...near.slice(1).filter(e=>dist(first,e)<=2.5).sort((l,r)=>dist(first,l)-dist(first,r)).slice(0,2))
 t.cd=delay
 if(area)s.fx.push({x:first.x,y:first.y,life:.32,kind:'ring',area,i})
 let from=t
 for(const e of victims){
  if(!area||e===first)s.fx.push({x:e.x,y:e.y,ox:from.x,oy:from.y,life:.17,kind:'shot',i})
  if(i===4||i===8)from=e
  if(i===2){e.slow=1.5;if(b)e.stop=Math.max(e.stop,1)}
  if(i===6)e.stop=Math.max(e.stop,b?1.5:.54)
  if(i===3||i===7)e[i===3?'burn':'toxin']={left:i===3?3:4,power:power*(i===3?(a?1.6:.8):(b?3:1)),idx:s.towers.indexOf(t)}
  hurt(s,e,power*(i===5&&a&&e.boss?3:i===8&&a&&t.shots%3===0?5:1),t)
 }
}
export function tick(s,dt){
 if(s.phase!=='fight')return
 s.elapsed+=dt;s.wait-=dt;s.frost-=dt;s.rush-=dt
 s.fx=s.fx.filter(f=>(f.life-=dt)>0)
 const w=s.wave
 if(s.sent<s.toSend&&s.wait<=0){
  const boss=w%10===0&&s.sent===s.toSend-1
  const i=boss?bossIndex(w):(s.sent*7+w+Math.floor(s.sent/3))%Math.min(6,1+Math.floor((w-1)/3))
  const max=health(w,i,boss)
  s.foes.push({i,boss,max,hp:max,speed:(boss?.94:foes[i][2]*1.62)*(1+Math.min(.95,w*.019)),p:0,x:-1,y:2,stop:0,slow:0,flash:0,id:++s.serial})
  s.sent++;s.wait=Math.max(.29,1.12-w*.032)
 }
 for(const e of s.foes){
  for(const k of ['burn','toxin'])if(e[k]?.left>0){
   e[k].left-=dt;hurt(s,e,e[k].power*dt,s.towers[e[k].idx])
  }
  if(e.hp<=0)continue
  e.flash-=dt;e.slow-=dt;e.stop-=dt
  if(s.frost<=0)e.p+=dt*e.speed*(e.stop>0?(e.boss?.6:.14):e.slow>0?.54:1)
  if(e.p>=end){s.lives=Math.max(0,s.lives-(e.boss?5:1));e.hp=0;continue}
  Object.assign(e,position(e.p))
 }
 s.foes=s.foes.filter(e=>e.hp>0).sort((a,b)=>b.p-a.p)
 if(!s.lives){s.phase='over';return}
 for(const t of [s.hero,...s.towers])shoot(s,t,dt)
 if(!s.foes.length&&s.sent===s.toSend){
  s.phase='quiz';s.fx=[];s.right=0;s.prize=0;s.q=0;s.feedback=null
  s.hero.lv=1+Math.floor(w/3)
  if(w%10===0)payout(s,100)
 }
}
