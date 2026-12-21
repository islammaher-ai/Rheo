import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=path=>readFileSync(path,'utf8')
const assets={'/':['text/html',read('public/index.html')],'/app.js':['text/javascript',read('public/app.js')],'/app.css':['text/css',read('public/app.css')]}
mkdirSync('worker',{recursive:true})
writeFileSync('worker/index.js','const assets='+JSON.stringify(assets)+'\n'+read('worker.mjs'))
