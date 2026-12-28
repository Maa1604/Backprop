const drawSurface=(()=>{
 const canvas=document.querySelector('#surface canvas'),ctx=canvas.getContext('2d')
 ctx.scale(2,2)
 let angle=.14,last,paint
 canvas.onpointerdown=e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return
  angle+=(e.clientX-last)*.01
  last=e.clientX
  paint()
 }
 return (weights,gradients,target,rate,forward)=>{
  function sample(x,y){
   const trial=weights.map((m,k)=>m.map((row,j)=>row.map((w,i)=>w-(k?y:x)*rate*gradients[k][j][i])))
   return {x,y,z:-Math.log(forward(trial)[6][target])}
  }
  const grid=Array.from({length:31},(_,i)=>Array.from({length:31},(_,j)=>sample(i/10-1,j/10-1)))
  const heights=grid.flat().map(p=>p.z)
  const low=Math.min(...heights),high=Math.max(...heights),range=high-low
  const p=grid[10][10],q=grid[20][20]
  const slope=-rate*gradients.flat(2).reduce((sum,g)=>sum+g*g,0)
  const path=Array.from({length:11},(_,i)=>grid[10+i][10+i])
  const tangent=t=>({x:t,y:t,z:p.z+t*slope})
  const scale=Math.max(range,Math.abs(slope)*1.5,1e-10)
  const fmt=v=>String(+v.toFixed(5))
  document.querySelector('#points').innerHTML='<b>● Now '+fmt(p.z)+'</b><b>○ Next '+fmt(q.z)+'</b><span>η = '+rate+' · Class '+(target+1)+'</span>'
  paint=()=>{
   const a=Math.cos(angle),b=Math.sin(angle)
   const depth=({x,y})=>b*(x-.5)+a*(y-.5)
   const project=v=>[360+145*(a*(v.x-.5)-b*(v.y-.5)),290+57*depth(v)-145*(v.z-low)/scale]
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
   for(const [x,y,t] of [[.5,a>0?2:-1,'X · W¹'],[b>0?2:-1,.5,'Y · W², W³']]){
    const [u,v]=project(sample(x,y))
    ctx.lineWidth=7;ctx.strokeStyle='#f8faf6';ctx.strokeText(t,u,v+32);ctx.fillText(t,u,v+32)
   }
   line(path,'white',12);line(path,'#142238',7)
   ctx.setLineDash([12,6])
   line([tangent(-.45),tangent(1.35)],'white',8)
   line([tangent(-.45),tangent(1.35)],'#7228b9',4)
   ctx.setLineDash([])
   for(const v of [p,q]){
    ctx.beginPath();ctx.arc(...project(v),13,0,Math.PI*2)
    ctx.fillStyle=v===p?'#142238':'white';ctx.fill()
    ctx.strokeStyle=v===p?'white':'#142238';ctx.lineWidth=4;ctx.stroke()
   }
  }
  paint()
 }
})()
