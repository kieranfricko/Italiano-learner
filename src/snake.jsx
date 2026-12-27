import {useState,useRef,useEffect,useLayoutEffect} from 'react'
import {Apple,Pause,Play} from 'lucide-react'
import {shuffle} from './model'

const n=15,keys=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'],vectors=[[1,0],[0,1],[-1,0],[0,-1]]
const initial=()=>({body:[[5,7],[4,7],[3,7]],dir:0,queue:[],progress:0,fresh:true})
const wrap=x=>(x+n)%n
const diff=x=>x>1?x-n:x< -1?x+n:x
const point=(g,t=g.progress)=>g.body[0].map((v,i)=>v+t*vectors[g.dir][i])
const eats=([a,b],x,y)=>b===y&&Math.abs(a-x)<=2

function spawn({body,fresh},w,pool){
 const free=[]
 for(let y=0;y<n;y++)for(let x=2;x<n-2;x++)
  if(!(fresh&&(y>=1&&y<=3||Math.abs(y-7)<=2&&Math.abs(x-5)<=4))&&!body.some(([a,b])=>eats([x,y],a,b)))free.push([x,y])
 const [hx,hy]=body[0]
 const distance=(a,b)=>Math.min(Math.abs(a-b),n-Math.abs(a-b))
 const close=([a,b])=>Math.max(0,distance(a,hx)-2)+distance(b,hy)<5
 const sorted=shuffle(free).sort((a,b)=>Number(close(a))-Number(close(b)))
 const a=sorted[0],b=sorted.find(([,y])=>distance(a[1],y)>=3)
 if(!b)return null
 const other=shuffle(pool.filter(x=>x.id!==w.id)).sort((x,y)=>Number(y.tags.some(t=>w.tags.includes(t)))-Number(x.tags.some(t=>w.tags.includes(t))))[0]
 return shuffle([w,other]).map((word,k)=>({word,pos:k?a:b}))
}

// Keep collision checks on whole cells. Trace the head and tail between them
// along the actual route, including turns and the two ends of each wrap.
function paint(canvas,g){
 const ctx=canvas.getContext('2d'),{body,dir,progress:t}=g
 const [x,y]=point(g),[tx,ty]=body.at(-1),[px,py]=body.at(-2)
 const tail=[tx+diff(px-tx)*t,ty+diff(py-ty)*t]
 const points=[ [x,y],...body.slice(0,-1),tail ]
 ctx.setTransform(canvas.width/n,0,0,canvas.height/n,0,0)
 ctx.clearRect(0,0,n,n)
 ctx.translate(.5,.5)
 ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=.87
 ctx.beginPath()
 for(let j=1;j<points.length;j++){
  const [a,b]=points[j-1],[c,d]=points[j]
  const dx=diff(c-a),dy=diff(d-b)
  ctx.moveTo(a,b);ctx.lineTo(a+dx,b+dy)
  if(Math.abs(c-a)>1||Math.abs(d-b)>1){ctx.moveTo(c,d);ctx.lineTo(c-dx,d-dy)}
 }
 ctx.strokeStyle='#3063dd';ctx.stroke()
 function dot(a,b,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill()
 }
 function face(a,b){
  ctx.save();ctx.translate(a,b);ctx.rotate(dir*Math.PI/2)
  dot(0,0,.56,'#4179f3')
  for(const side of [-1,1]){
   dot(.09,.34*side,.208,'white');dot(.155,.34*side,.115,'#142964')
   dot(.405,.12*side,.039,'#234baf')
  }
  ctx.restore()
 }
 face(x,y)
 if(x<.08||x>n-1.08)face(x+(x<.08?n:-n),y)
 if(y<.08||y>n-1.08)face(x,y+(y<.08?n:-n))
}
export function Serpente({s,w,grade,leave,onCrash}){
 const [g]=useState(initial),canvas=useRef(),input=useRef(null),latest=useRef()
 const [status,S]=useState('Tap or swipe to start'),[note,N]=useState('')
 const [fruit,F]=useState(()=>spawn(g,w,s.pool))
 const stop=!!status||leave
 useLayoutEffect(()=>{latest.current={grade,onCrash,w,fruit,score:s.score}})
 useLayoutEffect(()=>{paint(canvas.current,g)},[])
 useEffect(()=>{
  if(!note)return
  const id=setTimeout(()=>N(''),1250)
  return ()=>clearTimeout(id)
 },[note,s.answer.length])
 function turn(d){
  if(leave)return
  const last=g.queue.at(-1)??g.dir
  if(g.fresh){
   g.fresh=false;g.dir=d
   g.body=[0,1,2].map(k=>[5-k*vectors[d][0],7-k*vectors[d][1]])
   paint(canvas.current,g)
  }else if((last+2)%4!==d&&d!==last&&g.queue.length<2)g.queue.push(d)
  S('')
 }
 useEffect(()=>{
  const key=e=>{const d=keys.indexOf(e.key);if(d!==-1){e.preventDefault();if(!e.repeat)turn(d)}}
  const hide=()=>{if(document.hidden)S('Paused')}
  window.addEventListener('keydown',key);document.addEventListener('visibilitychange',hide)
  return ()=>{window.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',hide)}
 })
 useLayoutEffect(()=>{
  if(stop)return
  let id,prev=performance.now()
  function frame(now){
   const {grade,onCrash,w,fruit,score}=latest.current
   const dt=Math.min(72,Math.max(0,now-prev));prev=now
   g.fresh=false
   g.progress+=dt/Math.max(100,165-score*3)
   if(g.progress>=1){
    const [x,y]=point(g,1).map(wrap)
    if(g.body.slice(0,-1).some(([a,b])=>a===x&&b===y)){
     Object.assign(g,initial());paint(canvas.current,g)
     F(spawn(g,w,s.pool));N('');S('Tail hit · Tap to resume');onCrash();return
    }
    const food=fruit.find(({pos})=>eats(pos,x,y)),ok=food?.word.id===w.id
    g.body.unshift([x,y])
    if(!ok)g.body.pop()
    g.progress-=1
    g.dir=g.queue.shift()??g.dir
    if(food){
     N((ok?'Correct! ':'−1 life · ')+w.it+' = '+w.en)
     grade(w,ok,food.word.it)
    }
   }
   paint(canvas.current,g)
   id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
  return ()=>cancelAnimationFrame(id)
 },[stop])
 useLayoutEffect(()=>{
  if(!s.answer.length)return
  let next=spawn(g,w,s.pool)
  if(!next){
   Object.assign(g,initial());S('New board · Tap to resume');paint(canvas.current,g)
   next=spawn(g,w,s.pool)
  }
  F(next)
 },[s.answer.length])
 function steer(e,end){
  if(!input.current||!e.isPrimary)return
  let x=e.clientX-input.current[0],y=e.clientY-input.current[1]
  if(Math.max(Math.abs(x),Math.abs(y))<9){
   if(!end)return
   const rect=e.currentTarget.getBoundingClientRect(),[hx,hy]=point(g)
   x=(e.clientX-rect.left)*n/rect.width-(hx+.5)
   y=(e.clientY-rect.top)*n/rect.height-(hy+.5)
   if(Math.max(Math.abs(x),Math.abs(y))<.6){input.current=null;turn(g.dir);return}
  }
  input.current=null
  turn(Math.abs(x)>Math.abs(y)?x>0?0:2:y>0?1:3)
 }
 return <div className="serpente">
 <div className="snake-panel"><b><Apple fill="#f74d31" color="#ea3925"/> {s.score}</b><strong>{w.en}</strong>
 <button aria-label={status?'Start moving':'Pause'} disabled={leave} onClick={()=>S(status?'':'Paused')}>{status?<Play/>:<Pause/>}</button></div>
 <div className="field" style={{'--cells':n}} onPointerDown={e=>{
  if(!e.isPrimary||e.button!==0)return
  input.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)
 }} onPointerMove={e=>steer(e,false)} onPointerUp={e=>steer(e,true)} onPointerCancel={()=>input.current=null}>
 <canvas ref={canvas} width={1200} height={1200} aria-label="Serpente board"/>
 {fruit.map(({word,pos:[x,y]})=><div key={word.id} className="fruit" style={{left:(x-2)*100/n+'%',top:y*100/n+'%',fontSize:Math.min(3.9,47/word.it.length)+'cqw'}}>{word.it}</div>)}
 {status&&<span className="snake-tip">{status}</span>}
 </div>
 <div className="snake-caption" role="status">{note||'Tap to steer, swipe, or use arrow keys'}</div>
 </div>
}
