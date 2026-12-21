// Requires owner-only Sites access. Never expose this worker publicly.
const endpoint='https://hxglkucmxfnqmbgfrxnl.supabase.co/rest/v1/playbook_entries'
export default {
 async fetch(req,env){
  const {pathname,origin}=new URL(req.url)
  const respond=(body,status=200,type='text/plain')=>new Response(body,{status,headers:{'content-type':type+'; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}})
  if(Object.hasOwn(assets,pathname)&&req.method==='GET')return respond(assets[pathname][1],200,assets[pathname][0])
  if(!['/entries','/seed'].includes(pathname))return respond('Not found',404)
  if(req.headers.get('x-playbook')!=='1'||(req.headers.has('origin')&&req.headers.get('origin')!==origin))return respond('Forbidden',403)
  if(!env.PLAYBOOK_ACCESS)return respond('Missing configuration',503)
  const headers={apikey:'sb_publishable_gIua65xSl2RBQTWf5Bpaeg_vfeVKJjs','x-playbook-access':env.PLAYBOOK_ACCESS,'Content-Type':'application/json'}
  try{
   const opts={headers,method:req.method,redirect:'manual'}
   if(req.method==='POST'){
    const rows=await req.json()
    if(!Array.isArray(rows)||!rows.length||rows.length>200||!rows.every(r=>typeof r.entry_key==='string'&&typeof r.value==='string'))return respond('Invalid input',400)
    opts.body=JSON.stringify(rows.map(({entry_key,value})=>({entry_key,value})))
    headers.Prefer='return=representation,resolution='+(pathname==='/seed'?'ignore':'merge')+'-duplicates'
   }else if(req.method!=='GET')return respond('Method not allowed',405)
   const result=await fetch(endpoint,opts)
   if(!result.ok)return respond('Database request failed',502)
   return respond(await result.text(),200,'application/json')
  }catch(error){console.error(error.message);return respond('Request failed',503)}
 }
}
