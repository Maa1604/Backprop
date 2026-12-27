const $=s=>document.querySelector(s)
const W=[
 [[.2,-.2],[-.2,.2],[-.2,-.2]],
 [[.5,-.5,.5],[.5,.5,.5],[.5,.5,-.5]],
 [[-.8,.8,.8],[.8,-.8,.8]]
]
const values=[[.3,.5]]
for(const matrix of W){
 const input=values.at(-1)
 const z=matrix.map(row=>row.reduce((sum,w,i)=>sum+w*input[i],0))
 values.push(z)
 if(matrix!==W[2]) values.push(z.map(x=>Math.max(0,x)))
}
const logits=values[5], total=logits.reduce((s,x)=>s+Math.exp(x),0)
values.push(logits.map(x=>Math.exp(x)/total))
const fmt=n=>String(+n.toFixed(5))
const steps=['Linear 1','ReLU 1','Linear 2','ReLU 2','Linear 3','Softmax','Loss']
const labels=['i','h¹ (pre)','h¹','h² (pre)','h²','o','ŷ','L']
const symbols=['i','h^{(1)}_{\\rm pre}','h^{(1)}','h^{(2)}_{\\rm pre}','h^{(2)}','o','\\hat y','L']
const X=[46,217,402,617,802,989,1174,1366]
const Y=[[109,221],[55,165,275],[55,165,275],[55,165,275],[55,165,275],[109,221],[109,221],[165]]
let step=0
function diagram(){
 let svg=''
 const text=(x,y,t,c='',angle=0)=>svg+='<text class="'+c+'" transform="translate('+x+' '+y+') rotate('+angle+')">'+t+'</text>'
 const line=(x,y,u,v,on,dash=false)=>svg+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+(on?'#038966':'#b9c6bf')+'" stroke-width="'+(on?2.3:1.55)+'" '+(dash?'stroke-dasharray="4 4"':'')+'/>'
 const box=(x,y,w,h,fill,on)=>svg+='<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="12" stroke="'+(on?'#007656':'#45574f')+'" stroke-width="1.8" fill="'+(on?'#b9efd7':fill)+'"/>'
 for(let k=0;k<7;k++){
  const a=X[k],b=X[k+1],m=(a+b)/2,on=k===step
  if(k<5 && k%2===0){
   const weights=W[k/2]
   weights.forEach((row,j)=>row.forEach((w,i)=>line(a,Y[k][i],b,Y[k+1][j],on)))
   weights.forEach((row,j)=>row.forEach((w,i)=>{
    const y=Y[k][i],dy=Y[k+1][j]-y
    const t=k===0?.68:k===2?.23:.29
    text(a+(b-a)*t,y+t*dy-8,w,'weight',Math.atan2(dy,b-a)*180/Math.PI)
   }))
   text(m,326,['W¹','W²','W³'][k/2],'label')
  }else if(k===6){
   Y[k].forEach(y=>line(a,y,1264,y,on))
   line(1264,165,b,165,on)
   box(1264,165,94,164,'#ffd9cd',false)
   ;['Cross-','entropy','loss'].forEach((s,i)=>text(1264,144+i*21,s))
  }else{
   Y[k].forEach(y=>line(a,y,b,y,on,true))
   if(k===5){box(m,165,57,174,'#e6ebe9',on);text(m,165,'Softmax','',90)}
   else Y[k].forEach(y=>{box(m,y,72,48,'#e6ebe9',on);text(m,y,'ReLU')})
  }
 }
 X.forEach((x,k)=>{
  text(x,326,labels[k],'label')
  Y[k].forEach((y,i)=>{
   const active=k===step||k===step+1
   svg+='<circle cx="'+x+'" cy="'+y+'" r="30" fill="'+(k===step+1?'#c3f4dc':k===0?'#fff1d9':'white')+'" stroke="'+(active?'#007656':'#53635b')+'" stroke-width="'+(active?2.6:1.8)+'"/>'
   text(x,y,k<=step+1?+values[k][i].toFixed(4):'')
  })
 })
 $('#graph').innerHTML=svg
 const width=$('#graph').clientWidth
 $('#network').scrollLeft=(X[step]+X[step+1])/2800*width-$('#network').clientWidth/2
}
const tex=String.raw
const mat=rows=>tex`\begin{bmatrix}${rows.map(r=>Array.isArray(r)?r.map(fmt).join('&'):typeof r==='number'?fmt(r):r).join('\\\\')}\end{bmatrix}`
function render(){
 const target=$('select').selectedIndex
 values[7]=[-Math.log(values[6][target])]
 diagram()
 $('nav').innerHTML=steps.map((s,i)=>`<button ${i===step?'aria-current="step"':''} onclick="go(${i})"><b>${i+1}</b>${s}</button>`).join('')
 $('[aria-current]').scrollIntoView({block:'nearest',inline:'nearest'})
 $('#prev').disabled=!step
 $('#next').textContent=step===6?'Start over ↺':'Next step →'
 $('small').textContent='STEP 0'+(step+1)+' / 07'
 $('label').hidden=step!==6
 const input=values[step],out=values[step+1],a=symbols[step],b=symbols[step+1]
 let title,desc,eq,detail
 const result=tex`\color{#007656}{${mat(out)}}`
 if(step<5 && step%2===0){
  const n=step/2+1,M=W[n-1]
  title=step===4?'Output logits':'Hidden layer '+n
  desc='Multiply each row of the weight matrix by the '+(step?'previous layer’s activations':'input vector')+' and sum the products. '+(step===4?'These scores are called logits.':'No bias is added.')
  eq=tex`${b}=W^{(${n})}${a}=${mat(M)}${mat(input)}=${result}`
  detail=tex`\text{Row 1:}\quad ${M[0].map((w,i)=>'('+w+')('+fmt(input[i])+')').join('+')}=${fmt(out[0])}`
 }else if(step<5){
  title='ReLU activation'
  desc='Set negative values to zero and keep positive values unchanged. The result feeds into the next layer.'
  eq=tex`${b}=\operatorname{ReLU}\left(${mat(input)}\right)=${result}`
  detail=tex`\operatorname{ReLU}(x)=\max(0,x)`
 }else if(step===5){
  title='Softmax'
  desc='Exponentiate each logit and divide by the sum of both exponentials. The two class probabilities add up to one.'
  const e=input.map(v=>'e^{'+fmt(v)+'}')
  eq=tex`\hat y=\frac{1}{${e.join('+')}}${mat(e)}\approx${result}`
  detail=tex`\hat y_j=\frac{e^{o_j}}{\sum_k e^{o_k}}`
 }else{
  title='Cross-entropy'
  desc='The loss is the negative natural log of the probability assigned to the target class. Change the target to compare the two outcomes.'
  eq=tex`L=-\sum_j y_j\ln \hat y_j=-\ln \hat y_{${target+1}}\approx\color{#007656}{${fmt(out[0])}}`
  detail=tex`y=${mat(target?[0,1]:[1,0])}\qquad \hat y\approx${mat(input)}`
 }
 $('h1').textContent=title
 $('p').textContent=desc
 $('#math').innerHTML='<div class="formula"></div><div class="formula" id="detail"></div>'
 katex.render('\\displaystyle '+eq,$('.formula'))
 katex.render(detail,$('#detail'))
 $('#math').scrollLeft=0
}
function go(i){step=Math.max(0,Math.min(6,i));render()}
$('#prev').onclick=()=>go(step-1)
$('#next').onclick=()=>go((step+1)%7)
$('#reset').onclick=()=>{$('select').selectedIndex=0;go(0)}
$('select').onchange=render
document.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT')return
 if(e.key==='ArrowRight')go(step+1)
 if(e.key==='ArrowLeft')go(step-1)
})
render()

