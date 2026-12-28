const $=s=>document.querySelector(s)
const initialWeights=[
 [[.2,-.2],[-.2,.2],[-.2,-.2]],
 [[.5,-.5,.5],[.5,.5,.5],[.5,.5,-.5]],
 [[-.8,.8,.8],[.8,-.8,.8]]
]
function forward(W){
const values=[[.3,.5]]
for(const matrix of W){
 const input=values.at(-1)
 const z=matrix.map(row=>row.reduce((sum,w,i)=>sum+w*input[i],0))
 values.push(z)
 if(matrix!==W[2]) values.push(z.map(x=>Math.max(0,x)))
}
const logits=values[5], total=logits.reduce((s,x)=>s+Math.exp(x),0)
values.push(logits.map(x=>Math.exp(x)/total))
return values
}
let W=initialWeights,values=forward(W),updated
const fmt=n=>String(+n.toFixed(5))
const steps=['Linear 1','ReLU 1','Linear 2','ReLU 2','Linear 3','Softmax','Loss']
const labels=['i','h¹ (pre)','h¹','h² (pre)','h²','o','ŷ','L']
const symbols=['i','h^{(1)}_{\\rm pre}','h^{(1)}','h^{(2)}_{\\rm pre}','h^{(2)}','o','\\hat y','L']
const X=[46,217,402,617,802,989,1174,1366]
const Y=[[109,221],[55,165,275],[55,165,275],[55,165,275],[55,165,275],[109,221],[109,221],[165]]
let step=0,back=false
const grad=[],dW=[]
const transpose=M=>M[0].map((_,j)=>M.map(row=>row[j]))
function differentiate(target,W0=W,values0=values,grad0=grad,dW0=dW){
 const W=W0,values=values0,grad=grad0,dW=dW0
 grad[7]=[1]
 grad[6]=values[6].map((p,j)=>j===target?-1/p:0)
 grad[5]=values[6].map((p,j)=>p-Number(j===target))
 for(let k=4;k>=0;k-=2){
  const delta=grad[k+1]
  dW[k/2]=delta.map(d=>values[k].map(x=>d*x))
  grad[k]=transpose(W[k/2]).map(row=>row.reduce((sum,w,j)=>sum+w*delta[j],0))
  if(k)grad[k-1]=grad[k].map((g,j)=>values[k-1][j]>0?g:0)
 }
}
function diagram(step,weights=W,nodes=values){
 const update=step===-1
 let svg=''
 const text=(x,y,t,c='',angle=0)=>svg+='<text class="'+c+'" transform="translate('+x+' '+y+') rotate('+angle+')">'+t+'</text>'
 const line=(x,y,u,v,on,dash=false)=>svg+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+(on?'#038966':'#b9c6bf')+'" stroke-width="'+(on?2.3:1.55)+'" '+(dash?'stroke-dasharray="4 4"':'')+'/>'
 const box=(x,y,w,h,fill,on)=>svg+='<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="12" stroke="'+(on?'#007656':'#45574f')+'" stroke-width="1.8" fill="'+(on?'#b9efd7':fill)+'"/>'
 for(let k=0;k<7;k++){
  const a=X[k],b=X[k+1],m=(a+b)/2,on=update?k%2===0&&k<5:k===step
  if(k<5 && k%2===0){
   const matrix=weights[k/2]
   matrix.forEach((row,j)=>row.forEach((w,i)=>line(a,Y[k][i],b,Y[k+1][j],on)))
   matrix.forEach((row,j)=>row.forEach((w,i)=>{
    const y=Y[k][i],dy=Y[k+1][j]-y
    const t=k===0 ? .65 : k===2 ? (i===j ? .32 : .235) : (Math.abs(dy)>150 ? .25 : .37)
    const angle=Math.atan2(dy,b-a)*180/Math.PI
    svg+='<g transform="translate('+(a+(b-a)*t)+' '+(y+t*dy)+') rotate('+angle+')">'
    text(0,-9,fmt(w),'weight'+(update&&w!==W[k/2][j][i]?' changed':''))
    if(back && !update && k>=step)text(0,9,+dW[k/2][j][i].toFixed(4),'weight gradient')
    svg+='</g>'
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
   svg+='<circle cx="'+x+'" cy="'+y+'" r="30" fill="'+(k===(back?step:step+1)?'#c3f4dc':k===0?'#fff1d9':'white')+'" stroke="'+(active?'#007656':'#53635b')+'" stroke-width="'+(active?2.6:1.8)+'"/>'
   const showGradient=back && !update && k>=step
   if(back || k<=step+1)text(x,y-(showGradient?9:0),fmt(nodes[k][i]),'value')
   if(showGradient)text(x,y+9,fmt(grad[k][i]),'gradient')
  })
 })
 $('#graph').innerHTML=svg
 for(const el of document.querySelectorAll("#graph .label"))explain(el,el.textContent,true)
 const width=$('#graph').clientWidth
 $('#network').scrollLeft=update?width:(X[step]+X[step+1])/2800*width-$('#network').clientWidth/2
}
const tex=String.raw
const mat=rows=>tex`\begin{bmatrix}${rows.map(r=>Array.isArray(r)?r.map(fmt).join('&'):typeof r==='number'?fmt(r):r).join('\\\\')}\end{bmatrix}`
const requestedView=new URLSearchParams(location.search).get('view')
let plane=requestedView!=='scores'&&requestedView!=='two'
let twoWeights=requestedView==='two'
const scoreAxes=$('#axes').textContent
const sessions=new Map()
function point(){
 return twoWeights?[W[0][1][1],W[2][0][1],-Math.log(values[6][0])]:[...values[5],W.flat(2)]
}
function selectView(next){
 if(next===twoWeights)return
 stopTraining()
 sessions.set(twoWeights,{W,trail,remaining})
 twoWeights=next
 const old=sessions.get(next)
 W=old?.W??initialWeights
 values=forward(W)
 trail=old?.trail??[point()]
 remaining=old?.remaining??0
 stopTraining()
 render()
}
$('#weightView').onclick=()=>selectView(true)
$('#scoreView').onclick=()=>fullView(false)
function fullView(projected){
 plane=projected
 if(twoWeights)selectView(false)
 else render()
}
$('#planeView').onclick=()=>fullView(true)
function gradientForUpdate(){
 return twoWeights?dW.map((m,k)=>m.map((r,j)=>r.map((v,i)=>
  i===1&&((k===0&&j===1)||(k===2&&j===0))?v:0))):dW
}
function nextWeights(rate,g){
 return W.map((m,k)=>m.map((r,j)=>r.map((w,i)=>w-rate*g[k][j][i])))
}
function renderUpdate(target){
 const rate=Number($('#rate').value)
 const applied=gradientForUpdate();updated=nextWeights(rate,applied)
 const after=forward(updated)
 after[7]=[-Math.log(after[6][target])]
 diagram(-1,updated,after)
 $('h1').textContent='Update weights'
 $('p').textContent=twoWeights?'Only the two plotted weights can change. The mask M sets all other updates to zero.':'All three layers use the same backward pass. Green weights changed. Next pass continues with these weights.'
 $('#lossChange').textContent='Loss: '+fmt(values[7][0])+' → '+fmt(after[7][0])
 const math=$('#math')
 math.replaceChildren()
 const equation=source=>{
  const line=document.createElement('div')
  line.className='formula'
  katex.render(source,line)
  math.append(line)
 }
 equation(twoWeights?tex`W_{\rm new}=W-\eta\,(M\odot\nabla_W L)`:tex`W_{\rm new}=W-\eta\,\nabla_W L`)
 updated.forEach((m,k)=>equation(tex`W_{\rm new}^{(${k+1})}=${mat(W[k])}-${rate}\cdot${mat(applied[k])}\approx\color{#007656}{${mat(m)}}`))
 math.scrollLeft=0
}
const meanings={
 i:'Input vector (2 × 1). The two numbers fed into the network.',
 'W¹':'Weight matrix 1 (3 × 2). Connects the two inputs to the three neurons in hidden layer 1.',
 'W²':'Weight matrix 2 (3 × 3). Connects hidden layer 1 to hidden layer 2.',
 'W³':'Weight matrix 3 (2 × 3). Maps the second hidden layer to the two output scores.',
 W:'Weight matrix. Each entry is a learnable connection between two neurons.',
 h:'Hidden layer activations. The superscript identifies the layer.',
 o:'Logits (2 × 1). Raw class scores before softmax.',
 'ŷ':'Predicted probabilities (2 × 1). Softmax converts the logits into probabilities that sum to 1.',
 y:'Target vector. The correct class has value 1 and the other class has value 0.',
 L:'Cross-entropy loss. The negative natural log of the probability assigned to the target class.',
 'η':'Learning rate. Controls the size of each weight update.'
}
for(const [n,suffix] of [[1,'¹'],[2,'²']]){
 meanings['h'+suffix+' (pre)']='Hidden layer '+n+' before ReLU (3 × 1). Each value is a weighted sum of the incoming signals.'
 meanings['h'+suffix]='Hidden layer '+n+' activations (3 × 1). ReLU keeps positive values and sets negative values to zero.'
}
const tip=$('#meaning')
function hideTip(){tip.hidden=true}
function explain(el,key,focusable=false){
 if(!Object.hasOwn(meanings,key))return
 el.dataset.meaning=key
 if(focusable){
  el.setAttribute('tabindex','0')
  el.setAttribute('aria-label',key+'. '+meanings[key])
 }
 function show(){
  tip.textContent=meanings[key]
  tip.hidden=false
  const r=el.getBoundingClientRect()
  tip.style.left=Math.max(10,Math.min(innerWidth-tip.offsetWidth-10,r.left+(r.width-tip.offsetWidth)/2))+'px'
  tip.style.top=(r.top>tip.offsetHeight+16?r.top-tip.offsetHeight-10:r.bottom+10)+'px'
 }
 el.addEventListener('pointerenter',show)
 el.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hideTip()})
 el.addEventListener('click',show)
 el.addEventListener('focus',show)
 el.addEventListener('blur',hideTip)
}
function explainMath(){
 for(const el of document.querySelectorAll('.katex-html .mathnormal')){
  const base=el.textContent
  const node=el.nextElementSibling?.classList.contains('msupsub')?el.parentElement:el
  const layer=node.textContent.match(/\(([123])\)/)
  let key=base
  if(layer && (base==='W'||base==='h'))key+='¹²³'[layer[1]-1]+(node.textContent.includes('pre')?' (pre)':'')
  if(base==='y'&&el.closest('.accent'))key='ŷ'
  explain(node,key)
 }
}
document.addEventListener('pointerdown',hideTip)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()})
window.addEventListener('scroll',hideTip,true)
window.addEventListener('resize',hideTip)
function render(){
 hideTip()
 const target=0
 values[7]=[-Math.log(values[6][target])]
 differentiate(target)
 $('#weightView').setAttribute('aria-pressed',twoWeights)
 $('#scoreView').setAttribute('aria-pressed',!twoWeights)
 $('#viewInfo').textContent=twoWeights?'Training two weights. The other 19 stay fixed.':'Training all weights. The axes show output scores.'
 $('#axes').textContent=twoWeights?'X is row 2, column 2 of W¹ (input 2 to hidden neuron 2). Y is row 1, column 2 of W³ (hidden neuron 2 to output 1). Height is the actual Class 1 loss. The flat region appears when ReLU switches off. The white dot marks the start and the black dot tracks training. Each view keeps its own progress.':scoreAxes
 const projecting=plane&&!twoWeights
 $('#planeView').setAttribute('aria-pressed',projecting)
 $('#scoreView').setAttribute('aria-pressed',!plane&&!twoWeights)
 if(projecting){
  $('#viewInfo').textContent='Training all 21 weights. The dot shows their projection onto a fixed plane.'
  $('#axes').textContent='X follows the change from the starting weights to step 100 in a reference run at η = 0.1. Y captures the perpendicular part of the change at step 20. Each grid point runs the network with weights on this plane. The actual weights can leave the plane, so their loss can differ from the dot’s height. Scores shows the same training run.'
 }
 drawSurface(trail,twoWeights,initialWeights,forward,projecting)
 const update=back&&step===7
 $('#lossChange').hidden=!update
 $('#math').classList.toggle('update',update)
 if(!update)diagram(back?6-step:step)
 $('nav').setAttribute('aria-label',back?'Backward steps':'Forward steps')
 $('#legend').hidden=!back||update
 $('#forward').setAttribute('aria-pressed',!back)
 $('#backward').setAttribute('aria-pressed',back)
 document.title=(back?'Backward':'Forward')+' pass · Backprop'
 $('nav').innerHTML= (back?[...steps].reverse().concat('Update'):steps).map((s,i)=>`<button ${i===step?'aria-current="step"':''} onclick="go(${i})"><b>${i+1}</b>${s}</button>`).join('')
 if(!timer)$('[aria-current]').scrollIntoView({block:'nearest',inline:'nearest'})
 $('#prev').disabled=!step&&!back
 $('#next').textContent=update?'Next pass →':step===6?(back?'Update →':'Backward ←'):'Next step →'
 $('small').textContent=(update?'':back?'GRADIENTS · ':'')+'STEP 0'+(step+1)+(back?' / 08':' / 07')

 renderChain()
 if(update){renderUpdate(target);explainMath();return}
 const input=values[step],out=values[step+1],a=symbols[step],b=symbols[step+1]
 let title,desc,eq,detail
 const result=tex`\color{#007656}{${mat(out)}}`
 if(back){
  const k=6-step,g=grad[k+1],answer=tex`\color{#007656}{${mat(grad[k])}}`
  if(k===6){
   title='Loss gradient'
   desc='Start with ∂L/∂L = 1. Only the target probability contributes to the loss. The loss stays fixed. Its derivative with respect to itself is 1.'
   eq=tex`\nabla_{\hat y}L=-y\oslash\hat y=-${mat([1,0])}\oslash${mat(values[6])}\approx${answer}`
   detail=tex`\frac{\partial L}{\partial \hat y_j}=-\frac{y_j}{\hat y_j}`
  }else if(k===5){
   title='Softmax gradient'
   desc='The softmax Jacobian mixes both probability gradients. With cross-entropy, this simplifies to prediction minus target.'
   eq=tex`\nabla_o L=\hat y-y\approx${mat(values[6])}-${mat([1,0])}\approx${answer}`
   detail=tex`\nabla_o L=(\operatorname{diag}(\hat y)-\hat y\hat y^T)\nabla_{\hat y}L`
  }else if(k%2){
   const mask=values[k].map(x=>Number(x>0))
   title='ReLU gradient'
   desc='Pass the gradient through where the pre-activation was positive. Set it to zero everywhere else.'
   eq=tex`\nabla_{${symbols[k]}}L\approx${mat(g)}\odot${mat(mask)}\approx${answer}`
   detail=tex`\operatorname{ReLU}'(z)=\begin{cases}1&z>0\\0&z\leq0\end{cases}\quad\text{(zero chosen at }z=0\text{)}`
  }else{
   const n=k/2+1
   title='Linear layer '+n
   desc='The outer product of the incoming gradient and the saved input gives each weight gradient. Multiply by the transposed weights to get the '+(k?'previous layer’s gradient.':'input gradient.')
   eq=tex`\nabla_{W^{(${n})}}L\approx${mat(g)}${mat([values[k]])}\approx\color{#007656}{${mat(dW[k/2])}}`
   detail=tex`\nabla_{${symbols[k]}}L=(W^{(${n})})^T\nabla_{${symbols[k+1]}}L\approx${mat(transpose(W[k/2]))}${mat(g)}\approx${answer}`
  }
 }else if(step<5 && step%2===0){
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
  desc='The loss is the negative natural log of the probability assigned to the target class. The target is always Class 1.'
  eq=tex`L=-\sum_j y_j\ln \hat y_j=-\ln \hat y_{${target+1}}\approx\color{#007656}{${fmt(out[0])}}`
  detail=tex`y=${mat([1,0])}\qquad \hat y\approx${mat(input)}`
 }
 $('h1').textContent=title
 $('p').textContent=desc
 $('#math').innerHTML='<div class="formula"></div><div class="formula" id="detail"></div>'
 katex.render('\\displaystyle '+eq,$('.formula'))
 katex.render(detail,$('#detail'))
 explainMath()
 $('#math').scrollLeft=0
}
let trail=[point()],timer=null,remaining=0
function advance(){
 const rate=Number($('#rate').value)
 W=nextWeights(rate,gradientForUpdate())
 values=forward(W)
 trail.push(point())
}
function stopTraining(){
 clearInterval(timer)
 timer=null
 $('#train').textContent=remaining?'Resume ('+remaining+')':'Train 100 steps'
 $('#single').disabled=false
}
$('#train').onclick=()=>{
 if(timer)return stopTraining()
 if(!remaining)remaining=100
 $('#train').textContent='Pause'
 $('#single').disabled=true
 timer=setInterval(()=>{
  advance()
  render()
  if(!--remaining)stopTraining()
 },150)
}
$('#single').onclick=()=>{advance();render()}
$('#clearRun').onclick=()=>$('#reset').click()
function go(i){stopTraining();step=Math.max(0,Math.min(back?7:6,i));render()}
function mode(reverse,i=0){
 back=reverse
 if(location.protocol.startsWith('http')){
  const url=new URL(location.href)
  url.searchParams.delete("step")
  if(back)url.searchParams.set('pass','backward')
  else url.searchParams.delete('pass')
  history.replaceState(null,'',url)
 }
 go(i)
}
$('#forward').onclick=()=>mode(false)
$('#backward').onclick=()=>mode(true)
$('#prev').onclick=()=>step?go(step-1):mode(false,6)
$('#next').onclick=()=>{
 if(back&&step===7){
  advance()

  mode(false)
 }else if(!back&&step===6)mode(true)
 else go(step+1)
}
$('#reset').onclick=()=>{
 W=initialWeights
 values=forward(W)
 trail=[point()];remaining=0;stopTraining()
 $('#rate').value='0.1'
 mode(false)
}
$('#rate').onchange=render

document.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT')return
 if(e.key==='ArrowRight')$('#next').click()
 if(e.key==='ArrowLeft')$('#prev').click()
})
back=new URLSearchParams(location.search).get('pass')==='backward'
if(back&&new URLSearchParams(location.search).get('step')==='update')step=7
render()
