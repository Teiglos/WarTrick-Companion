const palette=JSON.parse(localStorage.wtColors||'["#efba58","#51b1ff","#ff7250","#317260"]')
function colorSettings(){
 return (duel?[1,2,3]:[0,3]).map(i=>`<label>${['Кубики','Игрок 1','Игрок 2','Сукно'][i]} <input type="color" value="${palette[i]}" oninput="recolor(${i},this.value)"></label>`).join('')+
 '<label><input id="sound" type="checkbox" '+(localStorage.wtSound==='off'?'':'checked')+' onchange="localStorage.wtSound=this.checked?\'on\':\'off\'"> Звук</label>'
}
function recolor(i,value){
 palette[i]=value
 localStorage.wtColors=JSON.stringify(palette)
 document.querySelectorAll('[data-player]').forEach(tag=>tag.style.color=palette[tag.dataset.player])
 const el=$('canvas')
 if(el.scene)draw(el,el.scene)
}
function shade(hex,amount){
 const rgb=hex.slice(1).match(/../g).map(s=>parseInt(s,16))
 return 'rgb('+rgb.map(v=>Math.round(amount>0?v+(255-v)*amount:v*(1+amount))).join(',')+')'
}
let audioCtx
function impacts(sim,el){
 if(window.AudioContext&&localStorage.wtSound!=='off'){
  audioCtx??=new AudioContext()
  audioCtx.resume()
 }
 let last=-1
 for(const body of sim.bodies)body.addEventListener('collide',event=>{
  const strength=Math.abs(event.contact.getImpactVelocityAlongNormal())
  if(strength<2)return
  const now=performance.now()
  body.hit=now
  if(!audioCtx||localStorage.wtSound==='off'||now-last<27)return
  last=now
  const ctx=audioCtx,t=ctx.currentTime
  const floor=event.body===sim.world.bodies[0]
  const pitch=(floor?420:event.body.mass?1200:740)*(.8+Math.random()*.4)
  for(const ratio of [1,2.38,4.1]){
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.type='triangle'
   osc.frequency.setValueAtTime(pitch*ratio,t)
   osc.frequency.exponentialRampToValueAtTime(pitch*ratio*.69,t+.04)
   gain.gain.setValueAtTime(Math.min(.13,strength*.012)/ratio,t)
   gain.gain.exponentialRampToValueAtTime(.0001,t+.055)
   osc.connect(gain).connect(ctx.destination)
   osc.start(t);osc.stop(t+.06)
  }
 })
}
function impactRing(c,b,project){
 const age=(performance.now()-b.hit)/175
 if(!(age>=0&&age<1))return
 c.save()
 c.translate(...project(b.position))
 c.strokeStyle=shade(palette[b.player],.5)
 c.globalAlpha=.72*(1-age)
 c.lineWidth=4*(1-age)
 c.beginPath();c.ellipse(0,0,45+55*age,35+50*age,0,0,2*Math.PI);c.stroke()
 c.restore()
}
