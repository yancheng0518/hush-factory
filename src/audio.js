let ctx,master,bed,noise,reverb,active=false
let level=.6, broadcast=null, broadcastId=0
const samples={}
export function silence(){
  broadcastId++
  if(broadcast)broadcast.stop()
  broadcast=null
}
export async function radio(name,rate=1,delay=.16){
  if(!active)return
  silence()
  const id=broadcastId
  if(!samples[name]){
    const wav=JSON.parse(document.getElementById('recordings').textContent)[name]
    const bytes=Uint8Array.from(atob(wav),c=>c.charCodeAt(0))
    samples[name]=await ctx.decodeAudioData(bytes.buffer)
  }
  if(id!==broadcastId||!active)return
  const player=ctx.createBufferSource()
  broadcast=player
  player.buffer=samples[name]
  player.playbackRate.value=rate
  const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter(),amp=ctx.createGain()
  high.type='highpass';high.frequency.value=310;low.frequency.value=3350
  amp.gain.value=2.18
  player.connect(high);high.connect(low);low.connect(amp)
  amp.connect(master);amp.connect(reverb)
  const echo=ctx.createDelay(),mix=ctx.createGain()
  echo.delayTime.value=.157;mix.gain.value=.213
  amp.connect(echo);echo.connect(mix);mix.connect(master)
  const length=player.buffer.duration/rate
  note(1770,439,.177,.24,'noise',0,delay)
  note(2050,2380,length,.042,'noise',0,delay,.12)
  note(2050,327,.154,.19,'noise',0,delay+Math.max(.1,length-.65))
  player.start(ctx.currentTime+delay+.089)
}
const rand=Math.random
function buffer(duration,decay=0){
  const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate)
  const d=b.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=(rand()*2-1)*Math.pow(1-i/d.length,decay)
  return b
}
export function volume(v){
  level=v
  if(master&&active)master.gain.setTargetAtTime(v*.71,ctx.currentTime,.02)
}
export function begin(){
  if(!window.AudioContext)return
  if(!ctx){
    ctx=new AudioContext()
    const compressor=ctx.createDynamicsCompressor()
    compressor.threshold.value=-13;compressor.ratio.value=7
    compressor.connect(ctx.destination)
    master=ctx.createGain();master.connect(compressor)
    reverb=ctx.createConvolver();reverb.buffer=buffer(1.58,3)
    const wet=ctx.createGain();wet.gain.value=.31
    reverb.connect(wet);wet.connect(master)
    noise=buffer(2)
    bed=ctx.createGain();bed.gain.value=.45;bed.connect(master)
    for(const h of [42,43.4,84,126.52,210.42]){
      const o=ctx.createOscillator(),g=ctx.createGain()
      o.frequency.value=h;g.gain.value=3.2/h;o.connect(g);g.connect(bed);o.start()
    }
    const air=ctx.createBufferSource(),f=ctx.createBiquadFilter()
    air.buffer=noise;air.loop=true;f.type='lowpass';f.frequency.value=292
    air.connect(f);f.connect(bed);air.start()
  }
  active=true;ctx.resume().catch(()=>{});volume(level)
}
export function hush(){
  silence();active=false
  if(ctx)master.gain.setTargetAtTime(0,ctx.currentTime,.072)
}
function note(freq,end,duration,amp,type='sine',pan=0,delay=0,attack=.009){
  if(!active)return
  const t=ctx.currentTime+delay,g=ctx.createGain(),p=ctx.createStereoPanner()
  p.pan.value=Math.max(-1,Math.min(1,pan))
  g.gain.setValueAtTime(.0001,t)
  g.gain.exponentialRampToValueAtTime(amp,t+attack)
  g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  g.connect(p);p.connect(master);p.connect(reverb)
  let n,f
  if(type==='noise'){
    n=ctx.createBufferSource();n.buffer=noise;n.loop=true
    f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=1.3
    n.connect(f);f.connect(g)
  }else{
    n=ctx.createOscillator();n.type=type;n.connect(g);f=n
  }
  f.frequency.setValueAtTime(freq,t)
  f.frequency.exponentialRampToValueAtTime(end,t+duration)
  n.start(t);n.stop(t+duration+.02)
}
export function chime(i=0,pan=0,strength=1,delay=0){
  const f=[659.3,783.99,523.25,622.25][i]
  for(const [m,a] of [[1,.2],[2.012,.062],[2.76,.022],[5.41,.015]])
    note(f*m,f*m*.982,1.85/m,a*strength,'sine',pan,delay)
  note(4100,980,.073,.123*strength,'noise',pan,delay)
}
export function step(running,carpet){
  note(112+rand()*23,36,.17,running?.31:.19)
  note(carpet?540:1420,184,.24,running?.36:.19,'noise')
}
export function effect(event){
  switch(event){
    case 'click':note(820,164,.083,.18,'triangle');note(3160,1000,.15,.21,'noise');break
    case 'cable':
      note(314,1476,.183,.094,'triangle');note(5170,416,.261,.35,'noise')
      note(112,57,.32,.36,'triangle',0,.159);break
    case 'wrong':note(131,64,.51,.18,'sawtooth');note(141,66,.43,.14,'sawtooth');break
    case 'open':
      note(90,42,1.29,.47);note(166,710,1.27,.26,'noise');note(420,29,.72,.41,'noise',0,.64)
      note(66,35,.39,.58,'triangle',0,.71);break
    case 'servo':
      note(256,1024,.413,.11,'triangle');note(2030,140,.37,.23,'noise')
      chime(2,0,.62,.28);chime(0,0,.62,.44);break
    case 'warp':
      note(227,24,1.65,.46,'triangle');note(1500,88,1.21,.47,'noise');note(53,39,2,.46)
      break
    case 'sting':
      for(const h of [240,257,380,491,892])note(h,h*.38,1.93,.085,'sawtooth')
      note(864,105,1.47,.57,'noise');note(86,29,1.53,.72);break
    case 'caught':
      for(const h of [310,342,724,853,1146])note(h,h*1.76,1.19,.121,'sawtooth')
      note(165,24,1.14,.82);note(2757,270,1.38,.72,'noise');break
    case 'win':
      for(const [i,n] of [2,0,1,3].entries())chime(n,0,.72,i*.33)
  }
}
export function pulse(s,dt,threat,pan){
  if(!active)return
  const w=s.audio
  const chase=s.phase==='run',hunt=s.phase==='maze'&&s.monster.visible
  for(const k in w)w[k]-=dt
  bed.gain.setTargetAtTime(.42+threat*.96,ctx.currentTime,.12)
  if(w.heart<=0&&threat>.05){
    note(82,32,.28,.47*threat);note(66,33,.23,.32*threat,'sine',0,.183)
    w.heart=.96-.54*threat
  }
  if((hunt||chase)&&w.stride<=0){
    const a=.06+.91*threat
    note(105,30,.38,.47*a,'triangle',pan)
    note(2170,323,.31,.35*a,'noise',pan)
    note(1380,1320,.75,.083*a,'sine',pan,.013)
    w.stride=chase?.293:.49
  }
  if(w.siren<=0&&chase){
    note(344,620,1.37,.119,'triangle',-.3,0,.54)
    note(608,320,1.3,.103,'triangle',.4,.7,.25)
    w.siren=1.8
  }
  if(w.toy<=0&&!chase){
    const side=rand()*2-1
    if(rand()<.5) {
      chime(3,side,.35);chime(2,side,.24,.49);chime(0,side,.17,1.1)
    }else{
      note(120,42,.37,.3,'noise',side);note(97,39,.53,.4,'noise',side,.37)
      note(1830,600,1.52,.09,'noise',side,.68,.4)
    }
    w.toy=7+rand()*7
  }
}
