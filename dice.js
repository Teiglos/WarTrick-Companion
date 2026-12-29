const V=CANNON.Vec3
const vertices=[new V(1,0,0),new V(-1,0,0),new V(0,1,0),new V(0,-1,0),new V(0,0,1),new V(0,0,-1)]
const faces=Array.from({length:8},(_,k)=>{
 let a=k&1,b=k>>1&1,c=k>>2
 return (a^b^c)?[2+b,a,4+c]:[a,2+b,4+c]
})
const shape=new CANNON.ConvexPolyhedron(vertices,faces)
const marks=[0,1,1,0,1,0,1,2],step=1/120
function upper(body){
 let dots=shape.faceNormals.map(n=>body.quaternion.vmult(n).z)
 let z=Math.max(...dots)
 return z>.995?marks[dots.indexOf(z)]:-1
}
function table(count,second=0){
 const radius=count+second>12?.76:1
 const mesh=radius===1?shape:new CANNON.ConvexPolyhedron(vertices.map(v=>v.scale(radius)),faces)
 const world=new CANNON.World()
 world.gravity.set(0,0,-34)
 world.solver.iterations=18
 world.defaultContactMaterial.friction=.43
 world.defaultContactMaterial.restitution=.38
 function wall(x,y,z,rx,ry){
  let b=new CANNON.Body({mass:0,shape:new CANNON.Plane()})
  b.position.set(x,y,z);b.quaternion.setFromEuler(rx,ry,0);world.addBody(b)
 }
 const half=Math.PI/2
 wall(0,0,0,0,0)
 for(let s of [-1,1]){
  wall(10*s,0,0,0,-s*half)
  wall(0,5*s,0,s*half,0)
 }
 const random=(a,b)=>a+Math.random()*(b-a)
 const bodies=Array.from({length:count+second},(_,i)=>{
  let b=new CANNON.Body({mass:1,shape:mesh,linearDamping:.32,angularDamping:.42})
  b.player=second?(i<count?1:2):0
  let side=second?(b.player===1?-1:1):(i%2?1:-1)
  let slot=second?(i<count?i:i-count):i>>1
  b.position.set(side*(2.5+2.15*Math.floor(slot/4)),(slot%4-1.5)*2.15,random(2,3.8))
  b.quaternion.setFromEuler(random(0,6.28),Math.asin(random(-1,1)),random(0,6.28))
  b.velocity.set(-side*random(9,16),random(-9,9),random(-4,1))
  b.angularVelocity.set(random(-18,18),random(-18,18),random(-18,18))
  world.addBody(b);return b
 })

 let quiet=0,ticks=0,targets=null,settling=0
 function advance(){
  if(targets){
   // Ease out over 0.2 seconds at double speed. Keep the highest face.
   const t=Math.min(1,++settling/48),a=t*t*(3-2*t)
   bodies.forEach((b,i)=>{
    const {start,end,q,r}=targets[i]
    start.lerp(end,a,b.position)
    for(const key of ['x','y','z','w'])b.quaternion[key]=q[key]+(r[key]-q[key])*a
    b.quaternion.normalize()
   })
   if(t===1)return bodies.map(upper)
   return
  }
  world.step(step)
  ticks++
  quiet=bodies.every(b=>b.velocity.length()<.13&&b.angularVelocity.length()<.22)?quiet+1:0
  if(quiet<14&&ticks<320)return
  const result=bodies.map(upper)
  if(quiet>=14&&!result.includes(-1))return result
  targets=restingPoses(bodies,radius)
 }
 return {advance,bodies,world}
}

function restingPoses(bodies,radius){
 const up=new V(0,0,1)
 const poses=bodies.map(b=>{
  const q=b.quaternion.clone()
  const normal=shape.faceNormals.map(n=>q.vmult(n)).reduce((a,b)=>a.z>b.z?a:b)
  const correction=new CANNON.Quaternion()
  correction.setFromVectors(normal,up)
  const r=correction.mult(q)
  const start=b.position.clone()
  return {start,q,r,end:new V(start.x,start.y,radius/Math.sqrt(3))}
 })
 // A face-down octahedron projects to a hexagon inside this circle.
 const gap=radius*Math.sqrt(2/3)+.016
 function clamp(p){
  p.x=Math.max(-10+gap,Math.min(10-gap,p.x))
  p.y=Math.max(-5+gap,Math.min(5-gap,p.y))
 }
 for(let pass=0;pass<150;pass++){
  let worst=0
  for(let i=0;i<poses.length;i++){
   const a=poses[i].end
   clamp(a)
   for(let j=0;j<i;j++){
    const b=poses[j].end
    let x=a.x-b.x,y=a.y-b.y
    if(!x&&!y)x=.001
    const d=Math.hypot(x,y),overlap=2*gap-d
    if(overlap<=0)continue
    worst=Math.max(worst,overlap)
    const k=overlap/(2*d)
    a.x+=x*k;a.y+=y*k;b.x-=x*k;b.y-=y*k
    clamp(a);clamp(b)
   }
  }
  if(worst<.001)break
 }
 return poses
}
