import * as T from './vendor/three.module.js'
export function rng(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
const random=rng(42)
export function canvas(w,h=w){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
export function texture(c){
  const t=new T.CanvasTexture(c.canvas)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}
function rect(c,color,x,y,w,h){
  c.fillStyle=color
  c.fillRect(x,y,w,h)
}
function disc(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
export function line(c,color,w,...xy){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath()
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
  c.stroke()
}
export function text(c,str,y,size,color,font='Arial,"Microsoft YaHei"'){
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=color;c.font='bold '+size+'px '+font
  c.fillText(str,c.canvas.width/2,y,c.canvas.width*.94)
}
function weather(c,strength=1){
  const {width:w,height:h}=c.canvas
  const p=c.getImageData(0,0,w,h)
  const noise=Array.from({length:65536},()=>random()-.5)
  function cloud(x,y,n){
    const u=x/w*n,v=y/h*n, a=Math.floor(u), b=Math.floor(v)
    const mix=(i,j,t)=>i+(j-i)*t
    const get=(i,j)=>noise[(i%n)+(j%n)*256]
    return mix(mix(get(a,b),get(a+1,b),u-a),mix(get(a,b+1),get(a+1,b+1),u-a),v-b)
  }
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
    const n=cloud(x,y,6)*34+cloud(x,y,24)*26+cloud(x,y,96)*21+(random()-.5)*47
    const grime=(n-Math.max(0,-n-10)*.85)*strength
    for(let i=0;i<3;i++)p.data[k+i]+=grime
  }
  c.putImageData(p,0,0)
}
function stain(c,n=120){
  for(let i=0;i<n;i++){
    const x=random()*512,y=random()*512
    rect(c,'#36140619',x,y,random()*6,random()**3*143)
    rect(c,'#fff0ba35',x,y,random()*22,1)
  }
}
function tileArt(base,draw,quality=1){
  const c=canvas(512)
  rect(c,base,0,0,512,512)
  draw(c)
  weather(c,quality)
  return texture(c)
}
export function surfaces(){
  const yellow=tileArt('#ccad5d',c=>{
    for(let i=0;i<512;i+=64){
      for(let j=-64;j<540;j+=64)for(let o=0;o<2;o++){
        const x=i+o*32,y=j+o*32
        for(let k=0;k<3;k++)line(c,'#70572859',2,x-13+k*3,y+9,x,y-10+k*5,x+13-k*3,y+9)
        disc(c,x,y+12,2,'#74562999')
      }
    }
    for(let i=0;i<512;i+=128)rect(c,'#47311c50',i,0,2,512)
    stain(c,75)
    rect(c,'#836132',0,491,512,21);rect(c,'#342414',0,495,512,17)
    rect(c,'#382c19',0,0,512,5)
  },.77)
  const tile=tileArt('#232327',c=>{
    for(let x=0;x<6;x++)for(let y=0;y<6;y++){
      const a=512/6
      rect(c,(x+y)%2?'#b9b3a2':'#445153',x*a+1,y*a+1,a-2,a-2)
      rect(c,'#fdf4dd6a',x*a+1,y*a+1,a-3,1)
    }
    stain(c)
  },.92)
  const wall=tileArt('#b7ae92',c=>{
    rect(c,'#305f62',0,300,512,212)
    rect(c,'#94382c',0,267,512,26);rect(c,'#976424',0,255,512,6)
    for(let x=0;x<512;x+=64)for(let y=300;y<512;y+=42){
      rect(c,'#121d2077',x,y,2,42);rect(c,'#121d2077',x,y,64,2)
    }
    stain(c,370)
    rect(c,'#191f21',0,490,512,22)
  },1.3)
  const carpet=tileArt('#a28b53',c=>{
    for(let i=0;i<512;i+=3)rect(c,'#3c1b0a2d',0,i,512,1)
    for(let i=0;i<13;i++)disc(c,random()*512,random()*512,random()*60,'#51331b1a')
  },1.4)
  const roof=tileArt('#aaa48d',c=>{
    for(let i=0;i<512;i+=128){
      rect(c,'#433e34',0,i,512,5)
      rect(c,'#433e34',i,0,5,512)
    }
    for(let i=0;i<17000;i++)rect(c,'#2117077b',random()*512,random()*512,2,1)
  })
  const iron=tileArt('#828784',c=>{
    for(let i=0;i<512;i+=128){
      rect(c,'#343737',i,0,4,512)
      rect(c,'#c4c3ae',i+4,0,2,512)
      for(let y=12;y<512;y+=122)disc(c,i+13,y,4,'#2b2620')
    }
    stain(c,250)
  },1.2)
  const metal=tileArt('#b5b8ae',c=>stain(c,240),1.27)
  const stripe=tileArt('#d88a18',c=>{
    for(let i=-512;i<512;i+=128)line(c,'#242425',46,i,0,i+512,512)
  })
  const cloth=tileArt('#901f16',c=>{
    for(let i=0;i<512;i+=128)rect(c,'#191b20',i,0,64,512)
    for(let i=0;i<512;i+=4)rect(c,'#0001',0,i,512,2)
  },.76)
  return {yellow,tile,wall,carpet,roof,iron,metal,stripe,cloth}
}
export function sign(top,bottom,bg='#153232',fg='#e8debb'){
  const c=canvas(512,256)
  rect(c,bg,0,0,512,256)
  c.lineWidth=4;c.strokeStyle=fg;c.strokeRect(10,10,492,236)
  text(c,top,bottom?95:132,bottom?86:135,fg)
  if(bottom)text(c,bottom,188,38,fg)
  weather(c,.65)
  return texture(c)
}
export function poster(){
  const c=canvas(448,640)
  rect(c,'#dbc170',0,0,448,640)
  for(let i=0;i<24;i++){
    c.save();c.translate(224,286);c.rotate(i*Math.PI/12)
    c.fillStyle='#b54227';c.beginPath();c.moveTo(0,0);c.lineTo(0,550);c.lineTo(70,550);c.fill();c.restore()
  }
  disc(c,224,290,170,'#233f3d')
  for(let k of [-1,1]){
    line(c,'#bd3a24',53,224,238,224+94*k,158,224+153*k,256)
    disc(c,224+153*k,256,22,'#edbb46')
  }
  disc(c,224,302,112,'#ffe7ae')
  for(let k of [-1,1]){
    disc(c,224+k*47,279,23,'#281d16');disc(c,224+k*48,270,7,'#ffeeaa')
    disc(c,224+k*76,325,19,'#de4b2b')
  }
  c.beginPath();c.arc(224,306,60,.15,Math.PI-.15);c.fillStyle='#39211d';c.fill()
  rect(c,'#992e1a',0,467,448,173)
  text(c,'快乐开演',531,74,'#f5e8bd','SimSun')
  text(c,'掌 声 大 一 点 ！',602,29,'#f9ca69')
  rect(c,'#223633',0,0,448,85)
  text(c,'乐 园 玩 具 厂',46,41,'#f3cd73')
  weather(c,1.38)
  return texture(c)
}
export function mask(){
  const c=canvas(640)
  rect(c,'#d9c9a9',0,0,640,640)
  for(const s of [-1,1]){
    const x=320+s*123
    for(let j=0;j<6;j++)line(c,'#27150ca8',random()*7,x+random()*39-20,278,x+s*random()*30,320+random()*129)
    line(c,'#27150c',14,x-51,164+s*12,x,149,x+51,164-s*12)
    disc(c,x,248,97,'#25181377')
    disc(c,x,248,86,'#170c09')
    disc(c,x,248,77,'#070609')
    disc(c,320+s*211,367,42,'#9b261e')
  }
  for(let i=0;i<316;i++){
    const u=(i-158)/158
    rect(c,'#1c0c09',162+i,424-52*u*u,2,119*(1-u*u)+9)
  }
  for(let i=-6;i<=6;i++){
    const x=320+i*22, y=438-53*(i/7)**2,h=90*(1-(i/7)**2)
    rect(c,'#cdad73',x-9,y,18,h*.52)
    rect(c,'#a78758',x-9,y+h*.52+6,18,h*.48)
  }
  for(let i=0;i<17;i++){
    let x=random()*640,y=random()*640
    for(let j=0;j<7;j++){
      const X=x+random()*46-23,Y=y+random()*38
      line(c,'#2a1b0fe6',random()*3+.5,x,y,X,Y)
      x=X;y=Y
    }
  }
  weather(c,.76)
  return texture(c)
}
export function halo(shadow=false){
  const c=canvas(128),g=c.createRadialGradient(64,64,0,64,64,64)
  const rgb=shadow?'0,0,0':'255,255,255'
  for(const [d,a] of [[0,1],[.18,.52],[.5,.16],[1,0]])g.addColorStop(d,'rgba('+rgb+','+a+')')
  rect(c,g,0,0,128,128)
  return texture(c)
}
export function graphics(){
  const gl=document.getElementById('logo').getContext('2d')
  const c=canvas(192)
  for(let i=0;i<19000;i++)rect(c,'rgba(255,255,255,'+random()+')',random()*192,random()*192,1,1)
  document.getElementById('grain').style.backgroundImage='url('+c.canvas.toDataURL()+')'
  gl.fillStyle='#ede5d1';gl.font='900 320px SimSun,serif';gl.textAlign='center';gl.textBaseline='middle'
  gl.strokeStyle='#ede5d1';gl.lineWidth=5
  for(const [i,ch] of [...'失声乐园'].entries()){
    gl.save();gl.translate(207+i*342,220);gl.rotate([-.04,.03,-.025,.014][i])
    gl.fillText(ch,0,0);gl.strokeText(ch,0,0);gl.restore()
  }
  gl.globalCompositeOperation='destination-out'
  for(let i=0;i<41000;i++){
    const x=random()*1440,y=random()*410
    rect(gl,'rgba(0,0,0,'+random()+')',x,y,random()**6*7+1,random()*4)
    if(i%125===0)line(gl,'#0007',random()*2,x,y,x-10,y+random()*121)
  }
  const dust=document.getElementById('dust'), dc=dust.getContext('2d')
  dust.width=1600;dust.height=900
  const motes=Array.from({length:107},()=>[random()*1600,random()*900,random()*1.6+.3])
  function animate(t){
    if(!document.getElementById('menu').hidden){
      dc.clearRect(0,0,1600,900)
      for(const [x,y,r] of motes)disc(dc,(x+t*r*.006)%1600,(y+Math.sin(t*.0007+x)*12+t*.003)%900,r,'#f9edce44')
    }
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}
