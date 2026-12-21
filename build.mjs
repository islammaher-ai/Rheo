import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=path=>readFileSync(path,'utf8')
const html=read('public/index.html')
const editor=html.replace('/* CLOUD_STORE */',()=>read('public/app.js'))
const reader=html.split('<div class="scrim"')[0]+read('public/reader.html')
mkdirSync('worker',{recursive:true})
writeFileSync('worker/index.js','const assets='+JSON.stringify({editor,reader})+'\n'+read('worker.mjs'))
