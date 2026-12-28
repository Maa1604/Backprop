const drawSurface=(()=>{
 const canvas=document.querySelector('#surface canvas'),ctx=canvas.getContext('2d')
 ctx.scale(2,2)
 let angle=-.32,last,paint
 canvas.onpointerdown=e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return
  angle+=(e.clientX-last)*.01
  last=e.clientX
  paint()
 }
 const compress=s=>s/(2+s)
 const sample=(x,y)=>({x,y,z:Math.log1p(Math.exp(-2*x/(1-x)-2*y/(1-y)))})
 const grid=Array.from({length:31},(_,i)=>Array.from({length:31},(_,j)=>sample(i/31,j/31)))
 const low=0,range=Math.log(2),scale=range
 let cached,extent=4
 let slice
 function makeSlice(initial,forward){
  const origin=initial.flat(2)
  const diff=w=>w.map((v,i)=>v-origin[i])
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
  const normalize=v=>v.map(t=>t/Math.hypot(...v))
  let ref=initial,early
  for(let n=1;n<=100;n++){
   const gradients=[]
   differentiate(0,ref,forward(ref),[],gradients)
   ref=ref.map((m,k)=>m.map((r,j)=>r.map((v,i)=>v-.1*gradients[k][j][i])))
   if(n===20)early=diff(ref.flat(2))
  }
  const end=diff(ref.flat(2)),u=normalize(end)
  const v=normalize(early.map((x,i)=>x-u[i]*dot(early,u)))
  const length=Math.hypot(...end)
  let width=1.65*length,grid
  function evaluate(x,y){
   let i=0
   const trial=initial.map(m=>m.map(r=>r.map(w=>{
    const j=i++
    return w+(x*width-.25*length)*u[j]+(y-.5)*length*v[j]
   })))
   return {x,y,z:-Math.log(forward(trial)[6][0])}
  }
  return trail=>{
   const coords=trail.map(t=>{const d=diff(t[2]);return [dot(d,u)+.25*length,dot(d,v)/length+.5]})
   if(coords.at(-1)[0]>.96*width){width*=1.5;grid=null}
   grid??=Array.from({length:31},(_,i)=>Array.from({length:31},(_,j)=>evaluate(i/30,j/30)))
   return {grid,evaluate,path:coords.map(([x,y])=>evaluate(x/width,y))}
  }
 }
 return (trail,weights,initial,forward,projecting)=>{
  const view=projecting?(slice??=makeSlice(initial,forward))(trail):null
  canvas.setAttribute('aria-label',view?'Projected weight landscape':weights?'Class 1 loss against two weights':'Class 1 loss against output scores')
  const span=Math.max(4,Math.ceil(Math.max(...trail.at(-1).slice(0,2))))
  const weightSample=(u,v)=>{
   const trial=initial.map(m=>m.map(r=>r.slice()))
   trial[0][1][1]=u*(span+1)-1
   trial[2][0][1]=v*(span+1.6)-1.6
   return {x:u,y:v,z:-Math.log(forward(trial)[6][0])}
  }
  if(weights&&(!cached||extent!==span)){
   extent=span
   cached=Array.from({length:31},(_,i)=>Array.from({length:31},(_,j)=>weightSample(i/30,j/30)))
  }
  const mesh=view?view.grid:weights?cached:grid
  const height=weights||view?Math.max(...mesh.flat().map(v=>v.z)):range
  const path=view?view.path:weights?trail.map(([x,y,z])=>({x:(x+1)/(span+1),y:(y+1.6)/(span+1.6),z})):trail.map(([x,y])=>sample(compress(x),compress(-y)))
  const p=path.at(-1)
  document.querySelector('#points').innerHTML='<b>Step '+(path.length-1)+'</b><b>Loss '+Number(p.z.toPrecision(5))+'</b><span>Class 1</span>'
  if(view){
   const [x,y]=trail.at(-1)
   document.querySelector('#points').innerHTML='<b>Step '+(path.length-1)+'</b><b>Actual '+Number(Math.log1p(Math.exp(y-x)).toPrecision(5))+'</b><span>Projected '+Number(p.z.toPrecision(5))+'</span>'
  }
  paint=()=>{
   const a=Math.cos(angle),b=Math.sin(angle)
   const depth=({x,y})=>b*(x-.5)+a*(y-.5)
   const project=v=>[360+445*(a*(v.x-.5)-b*(v.y-.5)),300+165*depth(v)-170*(v.z-low)/height]
   function line(points,color,width,fill){
    ctx.beginPath()
    points.forEach(v=>ctx.lineTo(...project(v)))
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
   }
   ctx.clearRect(0,0,720,460)
   const faces=[]
   for(let i=0;i<30;i++)for(let j=0;j<30;j++){
    const pts=[mesh[i][j],mesh[i+1][j],mesh[i+1][j+1],mesh[i][j+1]]
    const avg=pts.reduce((s,v)=>s+v.z,0)/4
    faces.push({pts,d:depth(pts[0]),hue:222-220*(avg-low)/height})
   }
   for(const f of faces.sort((u,v)=>u.d-v.d))line(f.pts,'#17304088',1,'hsl('+f.hue+',82%,62%)')
   ctx.font='bold 23px Arial';ctx.textAlign='center';ctx.fillStyle='#192923'
   ctx.fillText('Loss ↑',52,36)
   for(const [x,y,t] of [[.5,a>0?.965:0,view?'X':weights?'X · W¹₂₂':'X · o₁'],[b>0?.965:0,.5,view?'Y':weights?'Y · W³₁₂':'Y · −o₂']]){
    const [u,v]=project(view?view.evaluate(x,y):weights?weightSample(x,y):sample(x,y))
    ctx.lineWidth=7;ctx.strokeStyle='#f8faf6';ctx.strokeText(t,u,v+32);ctx.fillText(t,u,v+32)
   }
   line(path,'white',12);line(path,'#142238',7)
   if(path.length>1){
    ctx.beginPath();ctx.arc(...project(path[0]),8,0,Math.PI*2)
    ctx.fillStyle='white';ctx.fill();ctx.strokeStyle='#142238';ctx.lineWidth=3;ctx.stroke()
   }
   ctx.beginPath();ctx.arc(...project(p),14,0,Math.PI*2)
   ctx.fillStyle='#142238';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke()
  }
  paint()
 }
})()
