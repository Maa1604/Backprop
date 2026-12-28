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
 return trail=>{
  const path=trail.map(([x,y])=>sample(compress(x),compress(-y)))
  const p=path.at(-1)
  document.querySelector('#points').innerHTML='<b>Step '+(path.length-1)+'</b><b>Loss '+Number(p.z.toPrecision(5))+'</b><span>Class 1</span>'
  paint=()=>{
   const a=Math.cos(angle),b=Math.sin(angle)
   const depth=({x,y})=>b*(x-.5)+a*(y-.5)
   const project=v=>[360+445*(a*(v.x-.5)-b*(v.y-.5)),300+165*depth(v)-170*(v.z-low)/scale]
   function line(points,color,width,fill){
    ctx.beginPath()
    points.forEach(v=>ctx.lineTo(...project(v)))
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
   }
   ctx.clearRect(0,0,720,460)
   const faces=[]
   for(let i=0;i<30;i++)for(let j=0;j<30;j++){
    const pts=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]]
    const avg=pts.reduce((s,v)=>s+v.z,0)/4
    faces.push({pts,d:depth(pts[0]),hue:222-220*(avg-low)/Math.max(range,1e-10)})
   }
   for(const f of faces.sort((u,v)=>u.d-v.d))line(f.pts,'#17304088',1,'hsl('+f.hue+',82%,62%)')
   ctx.font='bold 23px Arial';ctx.textAlign='center';ctx.fillStyle='#192923'
   ctx.fillText('Loss ↑',52,36)
   for(const [x,y,t] of [[.5,a>0?.965:0,'X · o₁'],[b>0?.965:0,.5,'Y · −o₂']]){
    const [u,v]=project(sample(x,y))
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
