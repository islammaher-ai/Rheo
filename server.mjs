import http from 'node:http'
import {readFileSync} from 'node:fs'
const host='127.0.0.1:4173'
const url='https://hxglkucmxfnqmbgfrxnl.supabase.co/rest/v1/playbook_entries'
const headers={apikey:'sb_publishable_gIua65xSl2RBQTWf5Bpaeg_vfeVKJjs','x-playbook-access':readFileSync(new URL('.access',import.meta.url),'utf8').trim(),'Content-Type':'application/json'}
const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/app.css':['app.css','text/css']}
http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'")
  function fail(code){res.writeHead(code);res.end('Request failed')}
  if(req.headers.host!==host || (req.headers.origin && req.headers.origin!=='http://'+host))return fail(403)
  try {
    if(Object.hasOwn(files,req.url)&&req.method==='GET'){
      const [file,type]=files[req.url]
      res.setHeader('Content-Type',type+'; charset=utf-8')
      return res.end(readFileSync(new URL('public/'+file,import.meta.url)))
    }
    if(!['/entries','/seed'].includes(req.url)||req.headers['x-playbook']!=='1')return fail(403)
    const options={headers:{...headers},signal:AbortSignal.timeout(15000)}
    if(req.method==='POST'){
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;if(raw.length>2000000)return fail(413)}
      const rows=JSON.parse(raw)
      if(!Array.isArray(rows)||!rows.length||!rows.every(r=>typeof r.entry_key==='string'&&typeof r.value==='string'))return fail(400)
      options.method='POST'
      options.body=JSON.stringify(rows.map(({entry_key,value})=>({entry_key,value})))
      options.headers.Prefer='return=representation,resolution='+(req.url==='/seed'?'ignore':'merge')+'-duplicates'
    }else if(req.method!=='GET')return fail(405)
    const response=await fetch(url,options)
    const result=await response.text()
    if(!response.ok){console.error(response.status,result.slice(0,300));return fail(502)}
    res.setHeader('Content-Type','application/json')
    res.end(result)
  }catch(e){console.error(e.message,e.cause?.code);fail(503)}
}).listen(4173,'127.0.0.1',()=>console.log('http://'+host))
