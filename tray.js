const icons=[0,1,2].map(i=>{let im=new Image();im.src='face'+i+'.png';return im})
const labels=['Провал','Успех','Критический успех']
function legend(nums){
 return labels.map((s,i)=>`<span style="display:inline-flex;align-items:center;gap:8px;margin-right:15px"><img style="background:#fde9be;padding:4px;border-radius:6px;object-fit:contain" width="32" height="36" src="${icons[i].src}" alt="">${s} <b>${nums[i]}</b></span>`).join('')
}

let duel=false
const pools=[3,3]
function playerTag(i){
 return '<b data-player="'+(i+1)+'" style="color:'+palette[i+1]+'">● Игрок '+(i+1)+'</b>'
}
function dice(){
 const controls=pools.slice(0,duel?2:1).map((n,j)=>
  '<label>'+(duel?playerTag(j):'Кубики')+' <select id="'+(j?'count2':'count')+'" onchange="pools['+j+']=+this.value;dice()">'+
  Array.from({length:12},(_,k)=>'<option '+(k+1===n?'selected':'')+' value="'+(k+1)+'">'+(k+1)+' × D8</option>').join('')+'</select></label>'
 ).join('')
 main.innerHTML='<small>Боевой пул • D8</small><h1>Бросок кубиков</h1><div class="bar" id="settings">'+
 ['Обычный','Встречный'].map((name,i)=>'<button aria-pressed="'+(duel===!!i)+'" class="'+(duel===!!i?'on':'')+'" onclick="duel='+!!i+';dice()">'+name+'</button>').join('')+
 controls+colorSettings()+'<button class="gold" id="roll" onclick="roll()">Бросить</button>'+link(6,'Правила броска')+'</div><article><div class="bar" aria-live="polite" id="result">Выберите число кубиков</div><canvas width="1600" height="830"></canvas>'+legend(['3/8','4/8','1/8'])+'</article>'
 const el=$('canvas'),preview=table(pools[0],duel?pools[1]:0)
 preview.bodies.forEach((b,i)=>{
  const j=b.player===2?i-pools[0]:i,n=pools[b.player===2?1:0]
  const cols=Math.min(duel?4:7,n),rows=Math.ceil(n/cols)
  const x=(j%cols-(Math.min(cols,n-Math.floor(j/cols)*cols)-1)/2)*2.25
  b.position.set(x+(duel?(b.player===1?-5:5):0),((rows-1)/2-Math.floor(j/cols))*2.3,1/Math.sqrt(3))
  b.quaternion.setFromVectors(shape.faceNormals[[0,1,7][j%3]],new V(0,0,1))
 })
 draw(el,preview.bodies)
 Promise.all(icons.map(im=>im.decode())).then(()=>{if(el.isConnected&&!el.started)draw(el,preview.bodies)})
}
function roll(){
 const el=$('canvas'),out=$('#result')
 if($('#roll').disabled)return
 const sim=table(pools[0],duel?pools[1]:0)
 const lock=state=>document.querySelectorAll('#settings button,#settings select').forEach(ctrl=>ctrl.disabled=state)
 impacts(sim,el)
 out.classList.remove('done')
 el.started=true
 lock(true)
 out.textContent='Бросок…'
 let last=performance.now(),acc=0
 function frame(now){
  if(!el.isConnected)return
  acc+=2*Math.min(.1,(now-last)/1000);last=now
  let values
  while(acc>=step&&!values){values=sim.advance();acc-=step}
  draw(el,sim.bodies)
  if(!values)return requestAnimationFrame(frame)
  lock(false)
  out.classList.add('done')
  const tally=pool=>legend(labels.map((_,i)=>pool.filter(v=>v===i).length))
  out.innerHTML=duel?pools.map((n,j)=>{
   const pool=values.filter((_,k)=>sim.bodies[k].player===j+1)
   return '<div style="flex:1 1 400px;background:#101818;border-radius:9px;padding:12px">'+playerTag(j)+' · '+n+' D8<div class="bar">'+tally(pool)+'</div></div>'
  }).join(''):tally(values)
 }
 requestAnimationFrame(frame)
}
function draw(el,bodies){
 el.scene=bodies
 const c=el.getContext('2d')
 c.clearRect(0,0,1600,830)
 function polygon(pts,color,line,width=2){
  c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath()
  c.fillStyle=color;c.fill();c.strokeStyle=line;c.lineWidth=width;c.stroke()
 }
 function project({x,y,z}){
  let s=72/(1+.012*y-.019*z)
  return [800+x*s,426-(.95*y+.312*z)*s]
 }
 const ring=z=>[[-10,5],[10,5],[10,-5],[-10,-5]].map(([x,y])=>project({x,y,z}))
 let base=ring(0),rim=ring(1.35)
 polygon(rim,'#352111','#97673b',24)
 const felt=c.createRadialGradient(800,380,10,800,400,830)
 felt.addColorStop(0,palette[3]);felt.addColorStop(1,shade(palette[3],-.66))
 polygon(base,felt,'#181917')
 function rail(i){
  let j=(i+1)%4
  polygon([base[i],base[j],rim[j],rim[i]],i===2?'#704326':'#432919','#291a12')
  c.beginPath();c.moveTo(...rim[i]);c.lineTo(...rim[j])
  for(let [w,color] of [[17,'#915632'],[5,'#e1b976']]){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 }
 rail(0);rail(1);rail(3)
 for(let b of bodies){
  let {x,y,z}=b.position
  c.save();c.translate(...project({x:x+.12*z,y:y-.14*z,z:0}));c.scale(1,.79)
  let g=c.createRadialGradient(0,0,10,0,0,77)
  g.addColorStop(0,'rgba(0,0,0,'+(.66/Math.max(1,z))+')');g.addColorStop(1,'transparent')
  c.fillStyle=g;c.fillRect(-78,-78,156,156);c.restore()
  impactRing(c,b,project)
 }
 const depth=b=>b.position.z*.95-b.position.y*.312
 for(let b of [...bodies].sort((a,b)=>depth(a)-depth(b))){
  let pts=b.shapes[0].vertices.map(v=>project(b.quaternion.vmult(v).vadd(b.position)))
  faces.forEach((f,i)=>{
   let [a,d,e]=f.map(k=>pts[k])
   let ux=d[0]-a[0],uy=d[1]-a[1],vx=(a[0]+d[0])/2-e[0],vy=(a[1]+d[1])/2-e[1]
   if(ux*vy-uy*vx<=0)return
   let n=b.quaternion.vmult(shape.faceNormals[i])
   let light=52+36*n.z-10*n.x+7*n.y
   const tint=palette[b.player]
   polygon([a,d,e],shade(tint,(light-64)/78),shade(tint,-.62),2)
   let im=icons[marks[i]]
   if(!im.naturalWidth)return
   c.save()
   c.transform(ux,uy,vx,vy,(a[0]+d[0]+e[0])/3,(a[1]+d[1]+e[1])/3)
   let h=marks[i]===0?.45:.55,w=h*.866*im.naturalWidth/im.naturalHeight
   c.shadowColor="white";c.shadowBlur=4;c.drawImage(im,-w/2,-h/2,w,h)
   c.restore()
  })
 }
 rail(2)
}
go(0)
