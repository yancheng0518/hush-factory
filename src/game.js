import {S,cell,xyz,dist,clamp,blocked,clear,move,route,gates,machine,pads,tune,stations,lever,locks,start,path} from './level.js'
import {chime,effect,pulse,step,radio,silence} from './audio.js'
export const keys=new Set()
export const state={}
const s=state
export const goals={
  start:['玩具厂　/　装配线','靠近八音盒，转动发条'],
  music:['玩具厂　/　乐园剧场','按乐谱顺序，用磁索拉响音符'],
  door:['玩具厂　/　舞台后门','绕过舞台，进入黄色走廊'],
  maze:['后室　/　零层','关闭三台回声机'],
  lab:['SITE 07　/　隔离间','启动紧急释放，准备撤离'],
  run:['收容失效　/　紧急疏散','按住 Shift 跑！用磁索拉开闸门']
}
const saveKey='hush-factory.checkpoint.v1'
export function readSave(){
  try{
    const data=JSON.parse(localStorage.getItem(saveKey))
    if(['door','maze','lab'].includes(data?.phase)&&Array.isArray(data.done)&&data.done.length<=3&&
       data.done.every(i=>Number.isInteger(i)&&i>=0&&i<3)&&new Set(data.done).size===data.done.length)return data
  }catch{}
  return null
}
export function forget(){
  try{localStorage.removeItem(saveKey)}catch{}
}
export function checkpoint(){
  s.save={phase:s.phase,done:[...s.done],time:s.elapsed,deaths:s.deaths}
  try{localStorage.setItem(saveKey,JSON.stringify(s.save))}catch{}
}
function say(line,seconds=4){
  s.sub=line;s.subTime=seconds
}
function impact(size){
  s.trauma=clamp(s.trauma+size,0,1)
  s.shock=size
}
function open(i){
  gates[i].up=true
  effect('open');impact(.34)
}
function relocate(obj,point){
  obj.x=point.x;obj.z=point.z
}
export function reset(save=null){
  keys.clear()
  const phase=save?.phase||'start'
  Object.assign(s,{
    phase,save,clock:0,elapsed:save?.time||0,deaths:save?.deaths||0,done:save?[...save.done]:[],
    player:{...start,y:1.61,yaw:0,pitch:0,stamina:1,exhausted:false,light:true},
    monster:{...xyz(9,19),yaw:0,visible:false,pace:0,walk:0,speed:0,wait:0,memory:0,target:null,turn:0,patrol:0},
    shot:null,lure:null,cooldown:0,step:0,motion:0,stepWait:0,adv:0,pulse:0,lastPad:-1,trauma:0,shock:0,
    threat:0,sub:'',subTime:0,running:false,blink:.97,scare:0,blackout:0,session:'play',
    audio:{toy:6,heart:0,stride:0,siren:0},tuneTimer:0,noise:0,runTime:0,chase:-3.4
  })
  gates.forEach((g,i)=>{
    g.up=i===0&&phase==='door'||i===1&&phase==='lab'
    g.open=Number(g.up)
  })
  if(phase==='start')radio('intro',.99)
  if(phase==='start')say('值班录音　“八音盒还在响，就说明它还没走。”\nW A S D 移动　·　鼠标环顾　·　空格寻路',6)
  if(phase==='door'){
    relocate(s.player,xyz(9,21.55))
    say('顺着黄光走。听到铃声，别回头。')
  }
  if(phase==='maze'){
    const last=stations[s.done.at(-1)]
    relocate(s.player,last?{x:last.x,z:last.z+1.64}:xyz(9,18.2))
    if(last){
      s.player.yaw=Math.PI
      if(last.i===2)s.player.yaw=-Math.PI/2
      spawn(true)
    }
    if(s.done.length===3){gates[1].up=true;gates[1].open=1}
    say('按住空格追踪目标　·　Q 投掷发条诱饵')
  }
  if(phase==='lab'){
    relocate(s.player,xyz(9,3.7))
    gates[1].up=false;gates[1].open=0
    say('拉下开关后，沿绿色箭头跑。瞄准闸门圆环按左键。',6)
  }
}
function mission(){
  switch(s.phase){
    case 'start':return [machine]
    case 'music':return pads
    case 'door':return [xyz(9,17.6,1.52)]
    case 'maze':return s.done.length===3?[xyz(9,4,1.52)]:stations.filter(st=>!s.done.includes(st.i))
    case 'lab':return [lever]
    case 'run':return locks.filter(l=>!l.gate.up).slice(0,1)
  }
}
export function focus(){
  const p=s.player
  if(s.phase==='door'||s.phase==='maze'&&s.done.length===3)return null
  let best=null,score=-1
  for(const t of mission()){
    const range=dist(p,t),gate=!!t.gate
    const limit=gate?14:t===lever?9:t===machine?3.7:s.phase==='music'?10:6.5
    if(range>limit||!clear(p,t))continue
    const dx=t.x-p.x,dz=t.z-p.z,dy=t.y-p.y
    const dot=((-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)*Math.cos(p.pitch)+dy*Math.sin(p.pitch))/Math.hypot(dx,dz,dy)
    const angle=gate?.205:s.phase==='music'?.095:.152
    if((dot>Math.cos(angle+Math.atan2(.43,range))||t===machine&&range<2.4&&dot>.67||range<1.21&&s.phase!=='music')&&dot>score){score=dot;best=t}
  }
  return best
}
export function use(){
  if(s.session!=='play'||s.shot)return
  const t=focus()
  if(!t){
    effect('click')
    if(s.phase==='music')say('瞄准金色音环，按左键或 E。',1.6)
    return
  }
  s.shot={target:{...t,z:t.z+(t===machine?.38:.177)},t:0}
  effect('cable');impact(.134)
  if(t===machine){
    s.phase='music';s.tuneTimer=.14;s.preview=0
    say('抬头看舞台。照左上角的乐谱，用磁索拉响四个音。',5.7)
  }else if(pads.includes(t)){
    s.tuneTimer=0
    s.pulse=.62;s.lastPad=t.i
    if(t.i!==tune[s.adv]){
      s.adv=0;effect('wrong');impact(.33);say('走调了。重新从星星开始。',2.3);return
    }
    chime(t.i);s.adv++
    if(s.adv===tune.length){
      s.phase='door';s.monster.visible=true;s.monster.z=19.23*S
      open(0);checkpoint()
      radio('invite',.9,.31)
      say('厂内广播　“请最后一位小朋友，来后台报到。”',5)
    }
  }else if(stations.includes(t)){
    s.done.push(t.i);s.noise=1.15;s.blackout=2.1
    effect('servo');impact(.32)
    if(s.done.length===1){
      spawn()
      radio('chase',1.1)
      say('铃响了。它会循声赶来。\n按 Q 把发条诱饵丢进岔路。',5.2)
    }else if(s.done.length===2){
      radio('feet',.94)
      say('值班录音　“以前我以为，是它在学我们的脚步声。”',4.6)
    }else{
      radio('release')
      open(1)
      say('北侧隔离门已开。按住空格找出口。',3.55)
    }
    checkpoint()
  }else if(t===lever){
    s.phase='run';s.player.stamina=1;s.player.exhausted=false
    s.subTime=0;s.cooldown=0;s.lure=null
    relocate(s.monster,xyz(9,4.9))
    s.monster.visible=true;s.monster.yaw=Math.PI
    open(2);effect('sting');impact(.76)
    radio('escape',1.03,.63)
    say('跑！　对准闸门亮环按左键！',3)
  }else if(t.gate){
    open(gates.indexOf(t.gate));chime(1)
  }
}
function spawn(retrying=false){
  const m=s.monster,p=s.player
  const options=[xyz(9,14),xyz(13,11),xyz(5,11),xyz(9,6),xyz(2,10),xyz(16,10),xyz(9,16)]
  const choices=options.map(pos=>({pos,n:route(p,pos).length})).filter(c=>c.n>=5)
  choices.sort((a,b)=>Math.abs(a.n-8)-Math.abs(b.n-8))
  relocate(m,choices[0].pos)
  m.visible=!retrying
  m.wait=retrying?5.2:1.3
  m.memory=10;m.target={...p};m.turn=0
  chime(3,.5,.97,.24);chime(3,-.5,.9,.54);chime(3,.2,.8,.94)
}
export function lure(){
  if(s.cooldown>0||s.session!=='play')return
  if(s.phase!=='maze'&&s.phase!=='run'){
    say('进入后室后，可投掷发条诱饵。',2.3);return
  }
  const p=s.player
  const point={x:p.x,z:p.z}
  for(let i=0;i<48;i++){
    const x=point.x-Math.sin(p.yaw)*.25,z=point.z-Math.cos(p.yaw)*.25
    if(blocked(x,z,.15))break
    point.x=x;point.z=z
  }
  s.lure={...point,life:5.2,start:{...p},bell:0}
  if(s.monster.visible)s.monster.target=point
  s.cooldown=13
  s.monster.memory=0;s.monster.turn=0
  effect('servo')
}
function kill(){
  silence();s.session='caught';s.scare=0;s.deaths++
  s.trauma=1;s.shock=.62;effect('caught')
}
function steer(m,target,speed,dt){
  const dx=target.x-m.x,dz=target.z-m.z,d=Math.hypot(dx,dz)
  if(d<.03)return
  const step=Math.min(d,speed*dt)
  move(m,dx/d*step,dz/d*step,true)
  m.yaw=Math.atan2(dx,dz)
  m.walk+=step*.84
}
function stalk(dt){
  const m=s.monster,p=s.player
  const d=dist(m,p),canSee=clear(m,p)
  if(m.wait>0){
    m.wait-=dt
    if(m.wait<=0&&!m.visible){
      // A checkpoint's wind-up sound pulls the jester to the room just vacated.
      if(dist(m.target,p)>9)relocate(m,m.target)
      m.visible=true
      m.target={...p}
      chime(3,0,.84)
    }
    return
  }
  const heard=s.running?d<24:s.motion>.25&&d<7.5
  const chasing=!s.lure&&(canSee&&d<(p.light?17:7.6)||heard||s.noise>0||d<3.5)
  if(chasing){
    m.memory=5;m.target={...p}
  }else m.memory-=dt
  if(!s.lure&&(m.memory<=0||!m.target||dist(m,m.target)<.39&&!chasing)){
    const junctions=[[9,14],[2,11],[5,7],[9,6],[13,7],[16,11],[9,16],[6,10],[12,10]]
    if(m.patrol===0)m.patrol=1+Math.floor(Math.random()*7)
    m.target=xyz(...junctions[m.patrol%junctions.length])
    m.patrol++;m.memory=8
  }
  const dest=s.lure||m.target
  m.turn-=dt
  if(m.turn<=0||!m.next||dist(m,m.next)<.16){
    m.turn=.175
    const way=route(m,dest)
    m.next=way[0]||dest
    // Center at tight bends so a wide body can clear the inside corner.
    const center=xyz(cell(m.x),cell(m.z))
    const check={x:m.x+(m.next.x-m.x)*.39,z:m.z+(m.next.z-m.z)*.39}
    if(blocked(check.x,check.z,.36,true))m.next=center
    if(clear(m,dest)&&d<5&&!s.lure)m.next=dest
  }
  const speed=s.lure?4.94:chasing?4.13+.32*s.done.length:2.89+s.done.length*.22
  m.speed=s.lure&&dist(m,s.lure)<.68?0:speed
  steer(m,m.next,m.speed,dt)
  if(d<1.03&&canSee)kill()
}
function trackPosition(p){
  let index=0,best=Infinity
  for(const [i,pt] of path.entries()){
    const x=p.x/S-pt.x,z=p.z/S-pt.z
    const t=clamp(x*pt.dx+z*pt.dz,0,1)
    const distance=(x-t*pt.dx)**2+(z-t*pt.dz)**2
    if(distance<best){best=distance;index=i+t}
  }
  return index
}
function run(dt){
  const p=s.player,m=s.monster
  s.runTime+=dt
  const progress=trackPosition(p)
  const gap=(progress-s.chase)*S
  if(s.runTime>1.65){
    const catchUp=clamp((gap-9)*.37,0,2.7)
    m.speed=s.lure?3.21:5.38+catchUp
    s.chase+=dt*m.speed/S
  }
  const i=clamp(Math.floor(s.chase),0,path.length-1),pt=path[i]
  m.x=(pt.x+pt.dx*(s.chase-i))*S
  m.z=(pt.z+pt.dz*(s.chase-i))*S
  m.yaw=Math.atan2(pt.dx,pt.dz)
  m.walk+=dt*m.speed*.82
  if(p.z<-19.82*S){
    s.session='won';forget();effect('win');radio('end',.81,.71);return
  }
  if(dist(p,m)<1.59||s.chase>=progress&&s.runTime>1.65)kill()
}
function progression(dt){
  const p=s.player,m=s.monster
  if(s.phase==='music'&&s.tuneTimer>0){
    s.tuneTimer-=dt
    if(s.tuneTimer<=0){
      s.lastPad=tune[s.preview++];s.pulse=.405;chime(s.lastPad)
      if(s.preview<tune.length)s.tuneTimer=.62
    }
  }
  if(s.phase==='door'){
    if(m.visible&&p.z<21.06*S){
      m.speed=8.5
      steer(m,p,m.speed,dt)
      if(dist(m,p)<2.9){
        m.visible=false;m.speed=0;s.blackout=1.6;effect('sting');s.blink=.98;impact(.78)
      }
    }
    if(p.z<16.48*S){
      p.z+=2.05*S
      gates[0].up=false
      s.phase='maze';m.visible=false;s.blink=1;impact(.53);effect('warp')
      radio('lost',.76,.3)
      say('广播　“你怎么又回来了？”\n按住空格，跟随绿色光点关闭回声机。',5.4)
      checkpoint()
    }
  }
  if(s.phase==='maze'){
    if(s.done.length===3&&p.z<4.77*S){
      s.phase='lab';m.visible=false;s.threat=0;s.lure=null
      gates[1].up=false;s.cooldown=0
      checkpoint();effect('open')
      radio('hurry',1.01)
      say('控制室　“隔离门只能挡住它一会儿。\n拉下开关，按住 Shift 冲向绿色出口！”',6)
    }else if(s.done.length)stalk(dt)
  }else if(s.phase==='run')run(dt)
}
function walk(dt){
  const p=s.player
  const x=+keys.has('KeyD')-keys.has('KeyA'),z=+keys.has('KeyW')-keys.has('KeyS')
  p.yaw+=(+keys.has('ArrowLeft')-keys.has('ArrowRight'))*dt*2.33
  p.pitch=clamp(p.pitch+(+keys.has('ArrowUp')-keys.has('ArrowDown'))*dt*1.62,-1.26,1.26)
  const length=Math.hypot(x,z)
  s.running=length>0&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&!p.exhausted
  const escape=s.phase==='run'
  p.stamina=clamp(p.stamina+dt*(s.running&&!escape?-.143:.181),0,1)
  if(p.stamina<=0)p.exhausted=true
  if(p.stamina>.29)p.exhausted=false
  const speed=s.running?escape?6.95:6.05:3.41
  const v=speed*dt/Math.max(1,length),a=p.yaw
  const last={...p}
  move(p,(Math.cos(a)*x-Math.sin(a)*z)*v,(-Math.sin(a)*x-Math.cos(a)*z)*v)
  const delta=dist(last,p)
  s.motion+=((delta>.001?1:0)-s.motion)*Math.min(1,dt*8)
  s.step+=delta*(s.running?1.83:2.38)
  s.stepWait-=delta
  if(s.stepWait<0){
    step(s.running,s.phase==='maze')
    s.stepWait=s.running?1.91:1.55
  }
}
export function tick(dt){
  if(s.session==='caught'){
    s.scare+=dt;s.trauma=Math.max(0,s.trauma-dt*.75)
    if(s.scare>1.23)s.session='dead'
    return
  }
  if(s.session!=='play')return
  s.elapsed+=dt;s.clock+=dt
  for(const k of ['cooldown','pulse','subTime','noise','blackout'])s[k]=Math.max(0,s[k]-dt)
  s.trauma=Math.max(0,s.trauma-dt*1.66);s.shock=Math.max(0,s.shock-dt*3)
  s.blink=Math.max(0,s.blink-dt*1.7)
  if(s.shot){
    s.shot.t+=dt*2.98
    if(s.shot.t>=1)s.shot=null
  }
  for(const g of gates)g.open=clamp(g.open+(g.up?1:-1)*dt*1.75,0,1)
  if(s.lure){
    s.lure.life-=dt;s.lure.bell-=dt
    if(s.lure.bell<=0){
      chime(Math.max(0,Math.floor(s.lure.life*2)%3),.2,.61);s.lure.bell=.49
    }
    if(s.lure.life<=0){s.lure=null;s.monster.turn=0}
  }
  walk(dt);progression(dt)
  const p=s.player,m=s.monster,d=dist(m,p)
  const danger=m.visible&&s.phase!=='door'?clamp(1-d/20,0,1):0
  s.threat=Math.max(s.phase==='run'?.48:0,danger)
  const pan=((m.x-p.x)*Math.cos(p.yaw)-(m.z-p.z)*Math.sin(p.yaw))/Math.max(1,d)
  pulse(s,dt,s.threat,pan)
}
export function scan(){
  if(!keys.has('Space')||s.phase==='run'||s.session!=='play')return null
  const p=s.player
  const targets=s.phase==='music'?[pads[tune[s.adv]]]:mission()
  const candidates=targets.map(t=>{
    let nodes=route(p,t)
    if(s.phase==='door'&&p.z>22.15*S){
      const around=xyz(p.x>9*S?10:8,22.35)
      nodes=[around,xyz(around.x/S,21.33),xyz(9,20.8),t]
      if(p.z>machine.z+.55)nodes.unshift(xyz(around.x/S,23.98))
    }
    if(s.phase==='music'||s.phase==='start')nodes=[t]
    const length=nodes.reduce((n,item,i)=>n+dist(i?nodes[i-1]:p,item),0)
    return {t,nodes,length}
  }).filter(c=>c.nodes.length).sort((a,b)=>a.length-b.length)
  if(!candidates.length)return null
  const {t,nodes,length}=candidates[0],dots=[]
  let offset=(s.clock*1.6)%.78,a=p
  for(const b of nodes){
    const d=dist(a,b)
    while(offset<d&&dots.length<40){
      dots.push({x:a.x+(b.x-a.x)*offset/d,z:a.z+(b.z-a.z)*offset/d})
      offset+=.78
    }
    offset-=d;a=b
    if(dots.length===40)break
  }
  const point=nodes.find(n=>dist(n,p)>.8)||t
  const angle=Math.atan2(p.x-point.x,p.z-point.z)-p.yaw
  const diff=Math.atan2(Math.sin(angle),Math.cos(angle))
  const arrow=Math.abs(diff)>2.2?'回头':diff>.51?'← 左转':diff<-.51?'右转 →':'↑ 前方'
  return {dots,label:arrow+'　'+(t.name?'回声机 '+t.name+'　':'')+Math.ceil(length)+' m'}
}
