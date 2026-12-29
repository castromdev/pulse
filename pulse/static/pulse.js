const $ = s => document.querySelector(s)
const buttons = [...document.querySelectorAll('.channels button')]
const colors=['#c4ff57','#78dce8','#ffaf68']
const clock = t => new Date(1000*t).toLocaleTimeString('pt-BR')
const gb = n => (n/2**30).toFixed(1).replace('.',',')+' GiB'
let channel=0, paused=false, records=[], last, version=0
const canvas=$('canvas')
function plot(){
  if(!records.length)return
  const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio
  canvas.width=w*d;canvas.height=h*d
  const ctx=canvas.getContext('2d')
  ctx.scale(d,d)
  ctx.strokeStyle='#353c36'
  for(let i=0;i<=24;i++){
    ctx.beginPath();ctx.moveTo(i*w/24,0);ctx.lineTo(i*w/24,h);ctx.stroke()
  }
  for(let i=0;i<=4;i++){
    ctx.beginPath();ctx.moveTo(0,i*h/4);ctx.lineTo(w,i*h/4);ctx.stroke()
  }
  const end=records.at(-1)[0], range=Number($('select').value)*3
  const values=records.map(row=>row[channel+1])
  let previous=0
  ctx.lineWidth=2;ctx.strokeStyle=ctx.fillStyle=colors[channel]
  ctx.beginPath()
  records.forEach(([t],i)=>{
    const x=4+(w-8)*(1-(end-t)/range),y=4+(h-8)*(1-values[i]/100)
    if(t-previous>7){ctx.moveTo(x,y);ctx.fillRect(x-1,y-1,3,3)}
    else ctx.lineTo(x,y)
    if(i===records.length-1){ctx.stroke();ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill()}
    previous=t
  })
  $('#stats').textContent=records.length+' leituras · média '+(values.reduce((a,b)=>a+b)/values.length).toFixed(1)+'% · pico '+Math.max(...values)+'%'
  canvas.setAttribute('aria-label',$('#titulo').textContent+' — '+$('#stats').textContent)
}
buttons.forEach((btn,i)=>btn.onclick=()=>{
  channel=i
  document.documentElement.style.setProperty('--signal',colors[i])
  buttons.forEach(b=>b.setAttribute('aria-pressed',b===btn))
  $('#titulo').textContent=['Uso de CPU','Memória em uso','Disco em uso'][i]
  plot()
})
async function update(){
  if(paused||document.hidden)return
  const id=++version, n=Number($('select').value)
  try{
    const resp=await fetch('/medidas?limite='+n,{cache:'no-store'})
    if(!resp.ok)throw Error()
    const data=await resp.json()
    if(id!==version)return
    last=data.dados.at(-1)
    records=data.dados.filter(r=>last[0]-r[0]<=n*3)
    const desc=[data.nucleos+' threads',gb(last[4])+' livres',gb(last[5])+' livres']
    buttons.forEach((b,i)=>{
      b.querySelector('strong').textContent=last[i+1].toFixed(1).replace('.',',')+'%'
      b.querySelector('small').textContent=desc[i]
    })
    $('#estado').textContent='Ao vivo'
    $('time').textContent=clock(last[0])
    $('#sistema').textContent=data.sistema+' / '+data.arquitetura+' · '+gb(data.memoria)+' RAM · '+gb(data.volume)+' disco'
    const alerts=data.alertas.length?data.alertas:['Nenhum limite de alerta atingido nas leituras disponíveis.']
    if($('#alertas').textContent!==alerts.join(''))$('#alertas').replaceChildren(...alerts.map(text=>{const p=document.createElement('p');p.textContent=text;return p}))
    $('#exportar').disabled=false
    plot()
  }catch{if(id===version)$('#estado').textContent='Sem conexão'}
}
$('#pausa').onclick=()=>{
  paused=!paused;version++
  $('select').disabled=paused
  $('#pausa').textContent=paused?'▶ Retomar':'Ⅱ Pausar'
  $('#estado').textContent=paused?'Pausado':'Conectando'
  update()
}
$('#exportar').onclick=()=>{
  const csv=['hora_utc,cpu_pct,ram_pct,disco_pct,ram_livre_bytes,disco_livre_bytes',...records.map(([t,...r])=>[new Date(t*1000).toISOString(),...r].join(','))].join('\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
  a.download='pulse-'+last[0]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('select').onchange=update
window.addEventListener('resize',plot)
document.addEventListener('visibilitychange',update)
update();setInterval(update,3000)
