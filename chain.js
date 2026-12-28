// Backpropagation starts with the derivative of the loss with respect to itself.
function renderChain(){
 const panel=$('#chain'),menu=$('#component')
 panel.hidden=!back
 if(!back)return
 const update=step===7,k=update?0:6-step
 const layer=k/2+1,rows=grad[k+1].length,cols=grad[k].length
 const linear=k<5&&k%2===0
 const pair=k>=5
 const container=$('#derivation')
 container.replaceChildren()
 container.classList.toggle('paired',pair)
 menu.hidden=pair
 if(pair){
  for(let i=0;i<2;i++){
   const column=document.createElement('section')
   const title=document.createElement('b')
   title.textContent=(k===6?'Probability ':'Logit ')+(i+1)
   column.append(title)
   container.append(column)
   showDerivative(column,'x,'+i,k,update,linear,layer,rows)
  }
  return
 }
 if(menu.dataset.stage!==String(step)){
  menu.dataset.stage=step
  menu.replaceChildren()
  if(linear){
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
    menu.add(new Option('Weight · row '+(j+1)+', column '+(i+1),j+','+i))
  }
  if(!update)for(let i=0;i<cols;i++)
   menu.add(new Option((linear?'Layer input ':'Neuron ')+(i+1),'x,'+i))
  menu.value=linear?(k===4?'0,1':'1,1'):'x,'+(k===1||k===3?1:0)
  menu.onchange=renderChain
 }
 showDerivative(container,menu.value,k,update,linear,layer,rows)
}
function showDerivative(deriv,choice,k,update,linear,layer,rows){
 const [row,col]=choice.split(','),i=+col,j=+row
 const D=(f,x)=>tex`\frac{\partial ${f}}{\partial ${x}}`
 const incoming=t=>tex`\textcolor{#6630ae}{${t}}`
 const local=t=>tex`\textcolor{#995000}{${t}}`
 const out=t=>tex`\textcolor{#00694e}{${t}}`
 const product=(a,b)=>incoming(a)+tex`\,\cdot\,`+local(b)
 const numeric=(a,b)=>product('('+fmt(a)+')','('+fmt(b)+')')


 const line=t=>{
  const div=document.createElement('div')
  katex.render('\\displaystyle '+t,div)
  deriv.append(div)
 }
 const node=(s,r)=>['i','z^{(1)}','h^{(1)}','z^{(2)}','h^{(2)}','o','\\hat y'][s]+'_{'+(r+1)+'}'
 let x=node(k,i),why,terms=[],result=grad[k][i]
 if(k===6){
  why='We start with 1 because the slope of L with respect to itself is 1. Multiply this by the derivative of cross-entropy with respect to each probability.'
  line(D('L','L')+'=1')
  line('L=-\\ln(\\hat y_1),\\qquad '+D('L',x)+'=-\\frac{'+(i?0:1)+'}{'+x+'}')
  terms.push(['L',1,result])
 }else if(k===5){
  why='Each logit affects both probabilities. The indicator is 1 when the indices match and 0 otherwise. Multiply along each path and add the two contributions. The second path contributes zero because Class 1 is the target.'
  const p=values[6]
  line(D('\\hat y_r',x)+'=\\hat y_r\\left(\\mathbf{1}_{r='+(i+1)+'}-'+node(6,i)+'\\right)')
  p.forEach((v,r)=>terms.push([node(6,r),grad[6][r],v*(Number(i===r)-p[i])]))
 }else if(!linear){
  const y=node(k+1,i),z=values[k][i]
  why='Here z means the pre-activation. ReLU passes the gradient through for positive z and blocks it otherwise. We use slope 0 at zero.'
  line(y+'=\\max(0,'+x+'),\\qquad '+x+'='+fmt(z))
  terms.push([y,grad[k+1][i],Number(z>0)])
 }else{
  const w=r=>'W^{('+layer+')}_{'+(r+1)+','+(i+1)+'}'
  const z=r=>node(k+1,r)
  why=k===4?'The layer output o is a logit. ':'Here z means the pre-activation. '
  if(row==='x'){
   why+='This input feeds every output in the layer. Each local slope is the connecting weight. Add the contributions from all outputs.'
   for(let r=0;r<rows;r++)terms.push([z(r),grad[k+1][r],W[k/2][r][i]])
  }else{
   x=w(j)
   result=dW[k/2][j][i]
   why+='Only one output uses this weight. The derivative of weight × input with respect to the weight is just the input.'
   line(D(z(j),x)+'='+node(k,i)+'='+fmt(values[k][i]))
   terms.push([z(j),grad[k+1][j],values[k][i]])
  }
 }
 const lhs=D('L',x)
 const symbolic=terms.map(([v])=>product(D('L',v),D(v,x)))
 const numbers=terms.map(([,a,b])=>numeric(a,b))
 if(k===5){
  line(lhs+'='+symbolic.join('+'))
  line('\approx '+numbers[0])
  line('+'+numbers[1])
  line(lhs+'\approx '+out(fmt(result)))
 }else if(k===6){
  line(lhs+'='+symbolic[0])
  line('\\approx '+numbers[0]+'\\approx '+out(fmt(result)))
 }else{
  line(lhs+'='+symbolic.join('+'))
  line(lhs+'\approx '+numbers.join('+')+'\approx '+out(fmt(result)))
 }
 if(update){
  const rate=Number($('#rate').value),old=W[0][j][i],applied=gradientForUpdate()[0][j][i]
  why+=' The update uses this gradient after the chain rule is complete.'
  if(twoWeights&&(j!==1||i!==1))why+=' This weight is frozen in the two-weight view.'
  line('w_{\\rm new}='+fmt(old)+'-'+rate+'\\cdot('+fmt(applied)+')\\approx '+out(fmt(old-rate*applied)))
 }
 $('#why').innerHTML=why+'<br><b class="incoming">Incoming gradient</b> × <b class="local">local derivative</b>'+(terms.length>1?' for each path, then add.':'.')
}

