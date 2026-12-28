const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d')
c.scale(2,2)
const {sin,cos,hypot}=Math
function model(x,y){
 const d=y-.55*sin(1.7*x)
 return {x,y,z:.45*x*x+1.2*d*d,g:[.9*x-2.244*d*cos(1.7*x),2.4*d]}
}
const path=[model(1.65,-1.5)]
for(let i=0;i<18;i++){
 const {x,y,g}=path[i]
 path.push(model(x-.18*g[0],y-.18*g[1]))
}
let angle=.96
const grid=Array.from({length:45},(_,i)=>Array.from({length:45},(_,j)=>model((i-22)/10,(j-22)/10)))
function draw(){
 const n=+$('input').value,p=path[n],a=cos(angle),b=sin(angle)
 const depth=({x,y})=>a*y-b*x
 const project=q=>[410+119*(a*q.x+b*q.y),365+70*depth(q)-15*q.z]
 function line(points,color,width,fill){
  c.beginPath()
  points.forEach(q=>c.lineTo(...project(q)))
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function dot(q,r,fill,stroke){
  c.beginPath();c.arc(...project(q),r,0,Math.PI*2);c.fillStyle=fill;c.fill()
  c.strokeStyle=stroke;c.lineWidth=2;c.stroke()
 }
 c.clearRect(0,0,820,610)
 const cells=[]
 for(let i=0;i<44;i++)for(let j=0;j<44;j++){
  const pts=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]]
  const z=pts.reduce((s,q)=>s+q.z,0)/4
  const hue=Math.max(0,235-39*z)
  cells.push({pts,hue,d:depth(pts[0])})
  for(let level=.25;level<9;level+=.5){
   const hits=[]
   pts.forEach((v,k)=>{
    const u=pts[(k+1)%4]
    if((v.z<level)!==(u.z<level)){
     const f=(level-v.z)/(u.z-v.z)
     hits.push({x:v.x+f*(u.x-v.x),y:v.y+f*(u.y-v.y),z:-1})
    }
   })
   if(hits.length)line(hits,'hsla('+hue+',75%,45%,.45)',1)
  }
 }
 for(const {pts,hue} of cells.sort((u,v)=>u.d-v.d))
  line(pts,'#152c4366',.85,'hsl('+hue+',85%,62%)')
 c.font='bold 20px Arial';c.fillStyle='#20362f';c.textAlign='center'
 c.fillText('Loss ↑',52,32)
 for(const [x,y,t] of [[0,2.52*Math.sign(a||1),'w₁'],[-2.52*Math.sign(b||1),0,'w₂']])
  c.fillText(t,...project({x,y,z:-1}))
 const route=path.slice(0,Math.min(n+2,path.length))
 line(path,'#ffffffaa',6);line(path,'#17212e',3)
 line(route,'#101d2b',4)
 const length=hypot(...p.g)
 const tangent=t=>({x:p.x-t*p.g[0]/length,y:p.y-t*p.g[1]/length,z:p.z-t*length})
 c.setLineDash([9,5]);line([tangent(-.42),tangent(1)],'white',7);line([tangent(-.42),tangent(1)],'#8420c4',4);c.setLineDash([])
 dot(path[0],6,'#162331','white')
 if(n===18)dot(p,14,'white','#162331')
 if(n<18)dot(path[n+1],6,'white','#162331')
 dot(p,10,'#142238','white')
 const f=x=>+x.toFixed(4)
 $('#numbers').innerHTML=[['Weights',f(p.x)+' , '+f(p.y)],['Loss',f(p.z)],['Gradient',p.g.map(f).join(' , ')],['Downhill slope',f(-length)]].map(([k,v])=>'<div class="row"><span>'+k+'</span><b>'+v+'</b></div>').join('')
 $('#count').textContent='Step '+n+' / 18'
 $('#prev').disabled=!n
 $('#next').disabled=n===18
 $('#note').textContent=n===18?'The slope is getting flatter near the minimum. The same learning rate now gives smaller steps.':'The black dot marks your current weights. The next update moves to the white dot and lowers the loss from '+f(p.z)+' to '+f(path[n+1].z)+'.'
 $('#calc').textContent=n===18?'':p.g.map((g,i)=>'w'+(i?'₂':'₁')+' = '+f(i?p.y:p.x)+' − 0.18 × ('+f(g)+') ≈ '+f(i?path[n+1].y:path[n+1].x)).join('  ·  ')
}
$('input').oninput=draw
$('#prev').onclick=()=>{$('input').stepDown();draw()}
$('#next').onclick=()=>{$('input').stepUp();draw()}
$('#restart').onclick=()=>{$('input').value=0;angle=.96;draw()}
let last
canvas.onpointerdown=e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-last)*.009;last=e.clientX;draw()}}
draw()
