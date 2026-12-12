import * as T from './vendor/three.module.js'
import {cam,init,scene,render,uniforms,group,box,glow,ring} from './render'
import {setUp,updateSet,guide} from './set'
import {graphics} from './art'
import {gear,jester} from './actors'
import {begin,hush,volume,effect} from './audio'
import {clamp,tune,notes,pads,machine,lever} from './level'
import {state as s,keys,goals,reset,tick,focus,use,lure,scan,readSave,forget} from './game'

const $=id=>document.getElementById(id)
const viewport=$('viewport'),menu=$('menu')
let actor,device,bait,ready=false,drag=false,locked=false,inGame=false
let last=0,held=null
const settings={}
function setupSettings(){
  for(const name of ['volume','sens','bright','shake','safe']){
    const el=$(name)
    const check=name==='safe'
    try{
      const value=localStorage.getItem('hush.'+name)
      if(value!==null){
        if(check)el.checked=value==='true'
        else el.value=value
      }
    }catch{}
    function sync(){
      settings[name]=check?el.checked:Number(el.value)/100
      if(name==='volume')volume(settings.volume)
      if(name==='safe')document.body.classList.toggle('safe',settings.safe)
    }
    el.oninput=()=>{
      sync()
      try{localStorage.setItem('hush.'+name,check?el.checked:el.value)}catch{}
    }
    sync()
  }
  $('full').onchange=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{$('full').checked=!!document.fullscreenElement}
  }
  document.onfullscreenchange=()=>{$('full').checked=!!document.fullscreenElement}
}
function page(id){
  for(const item of document.querySelectorAll('section'))item.hidden=item.id!==id
  menu.classList.toggle('detail',id!=='home'&&id!=='intermission')
  menu.hidden=false
  if(id==='home')$('resume').hidden=!(held||readSave())
}
function unlock(){
  locked=drag=false
  if(document.pointerLockElement)document.exitPointerLock()
}
function lock(){
  if(!document.pointerLockElement&&!drag&&inGame){
    try{viewport.requestPointerLock()?.catch(()=>{})}catch{}
  }
}
function overlay(kind){
  keys.clear();inGame=false;s.session=kind;unlock()
  $('hud').hidden=true
  menu.className=''
  const won=kind==='won',dead=kind==='dead'
  $('category').textContent=won?'记录结束　/　Δ-07':dead?'信号丢失　/　Δ-07':'记录暂停　/　SITE 07'
  $('heading').textContent=won?'逃离零层':dead?'你被找到了':'游戏暂停'
  const time=Math.floor(s.elapsed)
  $('summary').innerText=won?
    '用时 '+Math.floor(time/60)+' 分 '+time%60+' 秒　·　被捕 '+s.deaths+' 次\n电梯称重显示两人。你身后的广播响了。\n“现在，请第二位小朋友报到。”':
    dead?(s.phase==='run'?'沿绿色箭头一直冲刺。圆环在 14 米内就能拉开。\n按 Q 可以让它减速。':'绕过拐角，关掉手电，再把诱饵丢向另一条走廊。\n按住空格可看到通往目标的路线。'):
    (s.phase==='maze'?'回声机已静音　'+s.done.length+' / 3':goals[s.phase][1])
  $('continue').textContent=won?'重新开始':dead?'从检查点重试':'继续游戏'
  if(won){held=null;setTimeout(()=>{if(s.session==='won')hush()},7200)}
  else hush()
  page('intermission')
}
function pause(){if(inGame&&s.session==='play')overlay('paused')}
function startGame(mode){
  if(!ready)return
  begin()
  if(mode==='new'){
    forget();held=null;reset()
  }else if(mode==='saved'&&!held)reset(readSave())
  else if(mode==='retry'){
    const elapsed=s.elapsed,deaths=s.deaths
    reset(s.save);s.deaths=deaths;s.elapsed=elapsed
  }
  held=null
  inGame=true;s.session='play'
  menu.hidden=true;$('hud').hidden=false
  $('blink').style.opacity='0'
  keys.clear();lock()
  last=performance.now()
}
function setupInput(){
  document.querySelectorAll('[data-to]').forEach(btn=>btn.onclick=()=>page(btn.dataset.to))
  document.querySelectorAll('.back').forEach(btn=>btn.onclick=()=>page(menu.classList.contains('title')?'home':'intermission'))
  $('new').onclick=()=>startGame('new')
  $('resume').onclick=()=>startGame('saved')
  $('continue').onclick=()=>startGame(s.session==='dead'?'retry':s.session==='won'?'new':'continue')
  $('quit').onclick=()=>{
    held=s.session==='paused'
    menu.className='title';hush();page('home')
  }
  window.addEventListener('keydown',e=>{
    if(!inGame){
      if(e.code==='Escape'&&menu.classList.contains('detail'))page(menu.classList.contains('title')?'home':'intermission')
      return
    }
    if(e.code==='Escape'||e.code==='KeyP'){pause();return}
    if(s.session!=='play')return
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
    keys.add(e.code)
    if(e.repeat)return
    if(e.code==='KeyF'){s.player.light=!s.player.light;effect('click')}
    if(e.code==='KeyQ')lure()
    if(e.code==='KeyE')use()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.onblur=pause
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  document.onpointerlockchange=()=>{
    if(document.pointerLockElement===viewport)locked=true
    else if(locked){locked=false;pause()}
  }
  viewport.oncontextmenu=e=>e.preventDefault()
  viewport.onmousedown=e=>{
    if(!inGame)return
    if(e.button===2)drag=true
    if(e.button===0){lock();use()}
  }
  window.addEventListener('mouseup',()=>{drag=false})
  document.onmousemove=e=>{
    if(!inGame||s.session!=='play'||!(locked||drag))return
    const p=s.player,sens=settings.sens*.00222
    p.yaw-=e.movementX*sens
    p.pitch=clamp(p.pitch-e.movementY*sens,-1.26,1.26)
  }
}
function label(id,value){
  if($(id).textContent!==value)$(id).textContent=value
}
function hud(){
  const t=focus(),p=s.player
  const [zone,task]=goals[s.phase]
  label('zone',zone)
  label('task',s.phase==='maze'&&s.done.length===3?'进入北侧隔离门':task)
  let score=''
  if(s.phase==='music')score=tune.map((n,i)=>i<s.adv?'<b>'+notes[n]+'</b>':notes[n]).join('  ')
  if(s.phase==='maze')score=[0,1,2].map(i=>s.done.includes(i)?'<b>✓</b>':'ABC'[i]).join('  ')
  if($('score').innerHTML!==score)$('score').innerHTML=score
  const hint=t===machine?'转动发条':t===lever?'启动紧急释放':t?.gate?'拉开闸门':pads.includes(t)?'拉响 '+t.symbol:'关闭回声机 '+t?.name
  label('act',t?'左键 / E　'+hint:'')
  $('aim').classList.toggle('focus',!!t)
  label('subtitle',s.subTime>0?s.sub:'')
  const danger=s.threat>.64&&!s.lure&&s.phase!=='door'
  label('alert',danger?'它就在附近':s.lure?'诱饵正在响铃':'')
  label('sound',s.phase==='run'?'紧急冲刺　∞':p.exhausted?'喘息中':s.running?'脚步　▂ ▅ ▇':'体力')
  $('energy').style.width=p.stamina*100+'%'
  $('energy').style.background=p.stamina<.3?'#ff745c':'#f4eddd'
  label('wind',s.phase==='maze'||s.phase==='run'?'Q　诱饵'+(s.cooldown>0?' '+Math.ceil(s.cooldown)+'s':''):'')
  label('torch',p.light?'F　手电 亮':'F　手电 关')
  label('signal',s.phase==='run'?'':keys.has('Space')?'扫描中':'空格　按住寻路')
  const info=scan()
  label('locator',info?.label||'')
  guide(info?.dots||[])
}
const eye=new T.Vector3()
function draw(){
  const p=s.player,m=s.monster,caught=s.session==='caught'||s.session==='dead'
  const t=s.clock+s.scare
  const intensity=settings.shake*s.trauma**2
  const bob=s.motion*settings.shake
  cam.rotation.order='YXZ'
  cam.rotation.set(p.pitch+Math.sin(t*37)*intensity*.055,p.yaw+Math.cos(t*41)*intensity*.055,
    bob*.014*Math.sin(s.step)+intensity*.066*Math.sin(t*24),'YXZ')
  cam.position.set(p.x,p.y+Math.sin(2*s.step)*bob*.038+Math.sin(t*2.1)*.011*settings.shake,p.z)
  const targetFov=s.running&&settings.shake>0?78:72
  cam.fov+=(targetFov-cam.fov)*.14
  cam.updateProjectionMatrix()
  actor.body.visible=m.visible
  actor.body.position.set(m.x,0,m.z)
  actor.body.rotation.y=m.yaw
  actor.pose(m.walk+t*.26,m.speed,caught)
  if(caught){
    // Put the mask on the view axis, even if the pursuer reached the player from behind.
    cam.rotation.set(intensity*.1*Math.sin(t*39),0,intensity*.13*Math.sin(t*44),'YXZ')
    cam.position.set(-100,1.7,0)
    actor.body.rotation.y=0
    actor.head.rotation.x=-actor.head.parent.rotation.x
    actor.head.getWorldPosition(eye)
    const offset=actor.body.position.clone().sub(eye)
    actor.body.position.copy(cam.position).add(offset)
    actor.body.position.z-=.907+Math.exp(-s.scare*12)*1.23+.053*Math.sin(t*34)
    guide([])
  }
  $('hud').hidden=caught
  if(!caught)hud()
  device(s,settings.shake,!caught)
  bait.visible=!!s.lure
  if(s.lure){
    const f=Math.min(1,(5.2-s.lure.life)*2.35),a=s.lure.start
    bait.position.set(a.x+(s.lure.x-a.x)*f,1.34*(1-f)+Math.sin(f*Math.PI)*.85+.14,a.z+(s.lure.z-a.z)*f)
    bait.rotation.y=t*5
  }
  updateSet(s,t)
  $('danger').style.opacity=Math.min(.95,s.threat*.73*(.91+.09*Math.sin(t*7)))
  $('blink').style.opacity=caught?clamp((s.scare-.82)*3,0,1):s.blink
  uniforms.lamp.value=p.light||caught?1:0
  uniforms.alarm.value=s.phase==='run'?(settings.safe?.29:.98):0
  uniforms.shock.value=settings.safe?0:s.shock
  const power=s.phase==='maze'?1-s.done.length*.152:1
  const outage=settings.safe?0:clamp(s.blackout,0,1)*.72
  const flicker=settings.safe?0:.069*Math.max(0,Math.cos(t*1.67))**18*Math.sin(29*t)
  uniforms.light.value=caught?1:power*(1-outage-flicker)
  uniforms.brightness.value=settings.bright
  render(t)
}
function loop(now){
  if(inGame){
    let dt=clamp((now-last)*.001,0,.1)
    while(dt>0){
      const part=Math.min(.01667,dt)
      tick(part);dt-=part
    }
    draw()
    if(s.session==='dead'||s.session==='won')overlay(s.session)
  }
  last=now
  requestAnimationFrame(loop)
}
function boot(){
  graphics();setupSettings();setupInput();page('home')
  init();setUp();device=gear();actor=jester()
  bait=group(scene)
  box(bait,0xffb230,0,0,0,.25,.23,.23,null,.78)
  ring(bait,0xffe765,0,.17,0,.072,.021,1)
  glow(bait,0xffbb48,0,.15,0,1.21,.78)
  reset();draw();$('hud').hidden=true
  ready=true
  requestAnimationFrame(loop)
}
try{boot()}catch(e){
  console.error(e);$('failure').hidden=false
  $('failure').textContent='无法启动 3D 场景。请在开启硬件加速的 Edge 或 Chrome 中打开。　'+e.message
}
