export const S = 3.6, H = 3.7
export const cell = v => Math.round(v/S)
export const xyz = (x,z,y=0) => ({x:x*S, y, z:z*S})
export const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
export const clamp = (x,a,b) => Math.max(a,Math.min(b,x))
export const dirs = [[0,-1],[1,0],[0,1],[-1,0]]
export const tiles = new Map()
export const id = (x,z) => z*100+x
export const tile = (x,z) => tiles.get(id(x,z))
function rect(x1,z1,x2,z2,zone) {
  for(let z=z1;z<=z2;z++) for(let x=x1;x<=x2;x++) tiles.set(id(x,z),{x,z,zone})
}
rect(6,21,12,26,'toy')
rect(8,20,10,20,'toy')
rect(9,19,9,19,'yellow')
const maze = [
  '.....#...#.....',
  '.##....#....##.',
  '...#.#####.#...',
  '.#...#...#...#.',
  '.###...#...###.',
  '...#.#...#.#...',
  '.#...#.#.#...#.',
  '...#...#...#...',
  '.###.#...#.###.',
  '.....##.##.....',
  '.#.##.....##.#.',
  '...#..#.#..#...',
  '......#.#......',
]
maze.forEach((row,i)=>[...row].forEach((c,j)=>{
  if(c==='.') rect(2+j,6+i,2+j,6+i,'yellow')
}))
// The entrance throat repeats once. Only its second copy has open side passages.
rect(9,2,9,5,'lab')
rect(8,3,10,4,'lab')
export const turns = [[9,2],[9,-5],[16,-5],[16,-12],[6,-12],[6,-20]]
export const path = []
for(let i=1;i<turns.length;i++){
  const [a,b]=turns[i-1], [c,d]=turns[i]
  const dx=Math.sign(c-a), dz=Math.sign(d-b)
  for(let x=a,z=b;x!==c||z!==d;x+=dx,z+=dz){
    path.push({x,z,dx,dz})
    if(z<2) rect(x,z,x,z,'run')
  }
}
rect(6,-20,6,-20,'run')

export const gates = [19.5,5.5,1.5,-3.5,-10.5].map((z,i)=>({
  ...xyz(i===4?16:9,z), open:0, up:false
}))
export const machine = xyz(9,23.42,1.19)
export const notes = ['★','☾','☀']
export const tune = [0,2,1,0]
export const pads = notes.map((symbol,i)=>({...xyz(9+(i-1)*.54,22.49,1.83),symbol,i}))
export const stations = [[2,6],[16,6],[3,17]].map(([x,z],i)=>({
  ...xyz(x,z-.37,1.44), name:'ABC'[i],i
}))
export const lever=xyz(9,1.57,1.48)
export const locks=gates.slice(3).map(g=>({x:g.x,z:g.z+.26,y:1.63,gate:g}))
export const start=xyz(9,25.45)
export const obstacles=[]
export function block(x,z,w,d){obstacles.push({x,z,w:w/2,d:d/2})}
block(machine.x,machine.z,1.6,.86)
block(9*S,22.35*S,5.55,.82)
for(const x of [7.2,10.8])block(x*S,23.8*S,2.05,11.5)
for (const st of stations)block(st.x,st.z-.18,1,.38)

export function blocked(x,z,r=.32,enemy=false){
  for(const dx of [-r,r])for(const dz of [-r,r]){
    if(!tile(cell(x+dx),cell(z+dz)))return true
  }
  for(const g of gates)if(g.open<.56 && Math.abs(g.z-z)<r+.16 && Math.abs(g.x-x)<S*.5+r)return true
  if(!enemy)for(const b of obstacles)if(Math.abs(b.x-x)<b.w+r && Math.abs(b.z-z)<b.d+r)return true
  return false
}
export function clear(a,b){
  const n= Math.ceil(dist(a,b)/.32)
  for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.045,true))return false
  return true
}
export function move(obj,dx,dz,enemy=false){
  if(!blocked(obj.x+dx,obj.z,.32,enemy))obj.x+=dx
  if(!blocked(obj.x,obj.z+dz,.32,enemy))obj.z+=dz
}
// Shortest route through the corridors. Recover the next cell from the predecessor chain.
export function route(a,b){
  const from=tile(cell(a.x),cell(a.z)),end=tile(cell(b.x),cell(b.z))
  if(!from||!end||from===end)return [b]
  const queue=[from],prev=new Map([[from,null]])
  for(const t of queue){
    if(t===end)break
    for(const [dx,dz] of dirs){
      const next=tile(t.x+dx,t.z+dz)
      if(!next||prev.has(next))continue
      if(dz&&gates.some(g=>g.open<.56&&g.x===t.x*S&&g.z===(t.z+dz*.5)*S))continue
      prev.set(next,t)
      queue.push(next)
    }
  }
  if(!prev.has(end))return []
  const chain=[]
  for(let t=end;t!==from;t=prev.get(t))chain.unshift(xyz(t.x,t.z))
  chain.push(b)
  return chain
}
