const fs = require('node:fs')
const path = require('node:path')
const {execFileSync}=require('node:child_process')
process.chdir(__dirname)
const read=file=>fs.readFileSync(file,'utf8')
const localTool=path.resolve('../工具/nightflight-esbuild-0.25.5/package/esbuild.exe')
const bundle=execFileSync(fs.existsSync(localTool)?localTool:'esbuild',
  ['src/main.js','--bundle','--minify','--legal-comments=none'],{encoding:'utf8',maxBuffer:8388608})
const recordings={}
for(const file of fs.readdirSync('assets').filter(f=>f.endsWith('.wav'))){
  recordings[path.basename(file,'.wav')]=fs.readFileSync('assets/'+file).toString('base64')
}
const css=read('src/style.css').replace('IMAGE','data:image/png;base64,'+fs.readFileSync('assets/title.png').toString('base64'))
const code=bundle.replace(/<\/script/gi,'<\\/script')
const license=read('src/vendor/LICENSE')
const html=read('src/index.html').replace('/* VOICE */',()=>JSON.stringify(recordings)).replace('/* CSS */',()=>css).replace('/* GAME */',()=> '/* Three.js\n'+license+' */\n'+code)
fs.writeFileSync('失声乐园.html',html)
fs.mkdirSync('docs',{recursive:true})
fs.writeFileSync('docs/index.html',html)
