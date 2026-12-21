import './build.mjs'
import app from './worker/index.js'
import http from 'node:http'
import {readFileSync} from 'node:fs'
const host='127.0.0.1:4197', origin='http://'+host
const env={OWNER_EMAIL:'local',PLAYBOOK_ACCESS:readFileSync('.access','utf8').trim()}
http.createServer(async(req,res)=>{
 try{
  if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!==origin)||req.headers['sec-fetch-site']==='cross-site'){
   res.writeHead(403);res.end();return
  }
  const headers={'oai-authenticated-user-email':'local','oai-authenticated-user-id':'local','x-kanban':req.headers['x-kanban']||'',origin:req.headers.origin||''}
  const response=await app.fetch(new Request(origin+req.url,{method:req.method,headers,...(req.method==='PUT'?{body:req,duplex:'half'}:{})}),env)
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text())
 }catch{res.writeHead(500);res.end()}
}).listen(4197,'127.0.0.1',()=>console.log(origin))
