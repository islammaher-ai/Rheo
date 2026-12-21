const endpoint='https://hxglkucmxfnqmbgfrxnl.supabase.co/rest/v1/playbook_entries'
export default {
 async fetch(req,env){
  const {pathname,origin}=new URL(req.url)
  // Sites strips visitor-supplied identity headers and supplies authenticated identity.
  const email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
  const owner=Boolean(req.headers.get('oai-authenticated-user-id') && email && email===env.OWNER_EMAIL)
  const respond=(body,status=200,type='text/plain')=>new Response(body,{status,headers:{'content-type':type+'; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','x-frame-options':'DENY'}})
  if(pathname==='/' && req.method==='GET' && (!owner || new URL(req.url).searchParams.has('preview'))){
    return respond(assets['/'][1].replace('<body>','<body data-reader="true">')
      .replace(/<nav id="desk"[\s\S]*?<\/dialog>/, `<nav id="desk" aria-label="Playbook"><strong>Playbook</strong>
      <span role="status" id="sync">Loading…</span><button id="retry" hidden>Retry</button>
      <a style="color:#ebc784" target="_top" href="${owner?'/':'/signin-with-chatgpt?return_to=%2F'}">${owner?'Back to editor':'Owner sign in'}</a></nav>`),200,'text/html')
  }
  if(Object.hasOwn(assets,pathname)&&req.method==='GET')return respond(assets[pathname][1],200,assets[pathname][0])
  const published=pathname==='/published'
  if(!published && !owner)return respond('Forbidden',403)
  if(published && req.method!=='GET')return respond('Read only',405)
  if(!published && !['/entries','/seed'].includes(pathname))return respond('Not found',404)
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
   const target=published?endpoint+'?select=entry_key,value&or=(entry_key.like.text*,entry_key.like.prompt*)':endpoint
   const result=await fetch(target,opts)
   if(!result.ok)return respond('Database request failed',502)
   if(published){
     const visible=(await result.json()).filter(r=>/^(text_[0-9]+|prompt_(sk-win|sk-mac|sk-run|lp1|la1|w1))$/.test(r.entry_key))
     return respond(JSON.stringify(visible.map(({entry_key,value})=>({entry_key,value}))),200,'application/json')
   }
   return respond(await result.text(),200,'application/json')
  }catch(error){console.error(error.message);return respond('Request failed',503)}
 }
}
