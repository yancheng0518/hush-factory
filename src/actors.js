import * as T from './vendor/three.module.js'
import {group,box,oval,mesh,tube,ring,glow,maps,shadow,cam,scene} from './render'
import {mask} from './art'
import {clamp} from './level'
const brass=0xc98b46,ivory=0xead4a5,bone=0xd4be98,dark=0x231c1b,red=0x962516,teal=0x47ffdd
export function jester(){
  const body=group(scene),chest=group(body,0,1.54,0),head=group(chest,0,.92,.13)
  shadow(body,0,0,2.8,2)
  oval(chest,0xffffff,0,.05,0,.355,.622,.262,maps.cloth)
  tube(chest,brass,0,-.227,0,.338,.104,maps.metal)
  for(let j=0;j<3;j++)oval(chest,brass,0,-.05+.182*j,.258,.047,.047,.044,null,.4)
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    const fold=group(chest,0,.51,0)
    fold.rotation.y=a
    oval(fold,i%2?ivory:bone,0,.027,.284,.09,.096,.309,maps.metal).rotation.x=.32
  }
  oval(head,dark,0,.01,-.103,.502,.51,.395)
  const dome=new T.SphereGeometry(1,56,32,0,Math.PI)
  const {position,uv}=dome.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+.493*position.getX(i),.5+.493*position.getY(i))
  const face=mesh(head,dome,0xfff5e6,0,-.008,-.026,mask(),.21)
  face.scale.set(.488,.504,.381)
  oval(head,0xe4d0b4,0,-.046,.358,.052,.067,.052,maps.metal)
  oval(head,0xffffff,0,.32,-.123,.527,.276,.396,maps.cloth)
  const arms=[],legs=[],bells=[]
  for(const k of [-1,1]){
    oval(head,0x100d0b,k*.19,.107,.32,.121,.123,.05)
    oval(head,0xffeaab,k*.19,.107,.372,.014,.014,.018,null,1)
    glow(head,0xff8d21,k*.19,.107,.392,.104,.85)
    const curve=new T.CatmullRomCurve3([
      new T.Vector3(k*.16,.379,-.101),new T.Vector3(k*.427,.537,-.064),
      new T.Vector3(k*.68,.477,.014),new T.Vector3(k*.798,.054,.013)])
    for(let j=0;j<10;j++){
      const a=curve.getPoint(j/10),b=curve.getPoint((j+1)/10),mid=a.clone().lerp(b,.5)
      const horn=tube(head,j%2?dark:red,mid.x,mid.y,mid.z,.202-.018*j,a.distanceTo(b)*1.21,maps.metal,'y',.184-.018*j)
      horn.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
    }
    const bell=group(head,k*.8,.051,.013)
    bells.push(bell)
    oval(bell,brass,0,-.065,0,.078,.075,.078,null,.31)
    tube(bell,dark,0,-.083,0,.079,.012)
    const shoulder=group(chest,.396*k,.273,0)
    arms.push(shoulder)
    oval(shoulder,0xffdfc3,0,0,0,.208,.232,.212,maps.cloth)
    tube(shoulder,0xffffff,0,-.444,0,.096,.831,maps.cloth,'y',.145)
    oval(shoulder,brass,0,-.867,0,.105,.12,.112)
    const elbow=group(shoulder,0,-.864,0)
    tube(elbow,dark,0,-.419,0,.058,.791,maps.metal,'y',.071)
    for(let j=0;j<6;j++)tube(elbow,j%2?red:dark,0,-.154-j*.101,0,.088-j*.004,.103)
    tube(elbow,bone,0,-.733,0,.126,.08,maps.metal)
    oval(elbow,dark,0,-.876,0,.106,.164,.082)
    for(let j=-2;j<=2;j++){
      const finger=group(elbow,j*.044,-.973,0)
      finger.rotation.z=.154*j
      tube(finger,dark,0,-.093,0,.021,.195)
      oval(finger,brass,0,-.185,0,.022,.025,.024)
      tube(finger,dark,0,-.252,.035,.013,.154,null,'y',.019).rotation.x=-.49
    }
    shoulder.userData.forearm=elbow
    const hip=group(body,k*.166,1.247,0)
    legs.push(hip)
    tube(hip,0xffffff,0,-.288,0,.106,.595,maps.cloth,'y',.15)
    oval(hip,brass,0,-.594,0,.103,.11,.097)
    const knee=group(hip,0,-.596,0)
    tube(knee,0xffffff,0,-.291,0,.062,.559,maps.cloth,'y',.093)
    oval(knee,dark,0,-.56,.077,.122,.097,.245)
    hip.userData.knee=knee
  }
  function pose(t,speed,lunging=false){
    const a=t*3.08, intensity=clamp(speed/5,0,1.5)
    chest.position.y=1.537+Math.sin(t*2.5)*.024+Math.cos(a*2)*.066*intensity
    chest.rotation.x=.098+.28*intensity
    chest.rotation.z=Math.sin(a)*.082*intensity
    head.rotation.z=(lunging?.32:.21*Math.sin(t*1.92)+.15*Math.sign(Math.sin(t*1.41)))
    head.rotation.x=-chest.rotation.x+.22+.073*Math.sin(8*t)
    for(let i=0;i<2;i++){
      const s=i?1:-1,walk=s*Math.sin(a)*intensity
      legs[i].rotation.x=.69*walk-.21*intensity
      legs[i].userData.knee.rotation.x=Math.max(0,Math.cos(a)*s)*intensity*.91
      arms[i].rotation.z=s*(.137+.19*intensity)
      arms[i].rotation.x=lunging?-1.4:-.68*walk-.073
      arms[i].userData.forearm.rotation.x=lunging?-.65:-.55-.28*intensity+.14*Math.sin(t*3+s)
      bells[i].rotation.z=.67*Math.sin(a+s)*(.23+intensity)
    }
  }
  return {body,head,pose}
}
export function gear(){
  const rig=group(cam,.31,-.296,-.45)
  rig.scale.setScalar(.81)
  const cuff=group(rig)
  tube(cuff,0x36281c,0,-.046,.185,.135,.42,maps.metal,'z')
  for(let j=0;j<7;j++)tube(cuff,dark,0,-.042,.11+j*.034,.139,.014,null,'z')
  tube(cuff,0x203132,0,0,0,.149,.338,maps.metal,'z')
  for(const z of [-.165,.156])tube(cuff,brass,0,0,z,.151,.027,maps.metal,'z')
  for(let i=0;i<10;i++)tube(cuff,i%2?0x804325:brass,0,0,-.216-i*.014,.094,.014,null,'z')
  const magnet=group(cuff,0,0,-.363)
  tube(magnet,dark,0,0,0,.102,.087,null,'z')
  ring(magnet,teal,0,0,-.039,.098,.012,.96)
  for(const k of [-1,1])box(magnet,brass,k*.094,0,-.052,.046,.095,.167,maps.metal).rotation.y=k*.24
  const dial=group(cuff,0,.144,.038)
  dial.rotation.x=-.91
  tube(dial,brass,0,0,0,.096,.066,null,'z')
  tube(dial,0x0e2426,0,0,.033,.086,.02,null,'z')
  ring(dial,teal,0,0,.046,.074,.003,.88)
  for(let i=-5;i<=5;i++){
    const a=i*.426
    box(dial,ivory,.062*Math.sin(a),.062*Math.cos(a),.049,.003,.012,.002,null,.82).rotation.z=-a
  }
  const needle=group(dial,0,0,.052)
  box(needle,0xff5934,0,.026,0,.006,.068,.004,null,1)
  oval(dial,brass,0,0,.054,.012,.012,.004)
  const cord=mesh(scene,new T.CylinderGeometry(.012,.012,1,8),0xfcb449,0,0,0,null,.78)
  const hook=oval(scene,teal,0,0,0,.092,.092,.092,null,.96)
  const v=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3(0,1,0)
  return function update({clock,step,motion,shot,player},shake,visible){
    rig.visible=visible
    rig.position.set(.38+shake*.022*Math.sin(step),-.338+.012*shake*Math.sin(clock*2)+motion*.015*Math.cos(2*step)*shake,-.493)
    rig.rotation.set(.038+Math.sin(clock*2)*.012,.26,-.12+Math.sin(step)*motion*.05*shake)
    needle.rotation.z=2.15-player.stamina*4.3
    hook.visible=cord.visible=visible&&!!shot
    if(!shot)return
    rig.position.z+=.065*Math.sin(shot.t*Math.PI)
    magnet.getWorldPosition(v)
    end.copy(v).lerp(shot.target,Math.min(1,Math.sin(shot.t*Math.PI)*1.25))
    hook.position.copy(end)
    cord.position.copy(v).lerp(end,.5)
    cord.scale.y=end.distanceTo(v)
    cord.quaternion.setFromUnitVectors(axis,end.sub(v).normalize())
  }
}
