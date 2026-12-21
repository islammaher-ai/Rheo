// Only serve through Sites, which authenticates and supplies the identity headers.
const endpoint='https://hxglkucmxfnqmbgfrxnl.supabase.co/rest/v1/kanban_workspace?id=eq.1'
const respond=(body,status=200,type='application/json')=>new Response(body,{status,headers:{'content-type':type+'; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'no-referrer'}})
const error=status=>respond('{}',status)
function published(data){
 return data.boards.filter(b=>b.published===true).map(b=>({
   name:b.name, columns:b.columns.map(c=>({
     title:c.title,tasks:b.tasks.filter(t=>!t.archived&&t.colId===c.id).map(t=>({title:t.title,priority:t.priority,labels:t.labels}))
   }))
 }))
}
export default {
 async fetch(req,env){
  const {pathname,origin,searchParams}=new URL(req.url)
  const email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
  const owner=Boolean(req.headers.get('oai-authenticated-user-id')&&email&&email===env.OWNER_EMAIL)
  if(pathname==='/'&&req.method==='GET'){
   if(owner&&!searchParams.has('preview'))return respond(assets.editor,200,'text/html')
   return respond(owner?assets.reader.replace('/signin-with-chatgpt?return_to=%2F','/').replace('Owner sign in','Back to editor'):assets.reader,200,'text/html')
  }
  const read=pathname==='/published'
  if(!read&&pathname!=='/workspace')return error(404)
  if(!read&&!owner)return error(403)
  if(req.method!=='GET'&&(read||req.method!=='PUT'))return error(405)
  if(!env.PLAYBOOK_ACCESS)return error(503)
  const headers={apikey:'sb_publishable_gIua65xSl2RBQTWf5Bpaeg_vfeVKJjs','x-kanban-access':env.PLAYBOOK_ACCESS,'Content-Type':'application/json'}
  const opts={headers,redirect:'manual'}
  let url=endpoint
  try{
   if(req.method==='PUT'){
    if(req.headers.get('origin')!==origin||req.headers.get('x-kanban')!=='1')return error(403)
    const {data,revision,next}=await req.json()
    if(![revision,next].every(v=>typeof v==='string'&&/^[0-9a-f-]{36}$/.test(v))||!data?.boards?.length||!Array.isArray(data.boards))return error(400)
    opts.method='PATCH'
    opts.body=JSON.stringify({data,revision:next})
    headers.Prefer='return=representation'
    url+='&revision=eq.'+revision+'&select=revision'
   }
   const response=await fetch(url,opts)
   if(!response.ok)return error(502)
   const [row]=await response.json()
   if(!row)return error(opts.method?409:503)
   return respond(JSON.stringify(read?published(row.data):row))
  }catch{return error(503)}
 }
}
