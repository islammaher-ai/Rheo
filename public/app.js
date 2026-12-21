const pendingKey='rheo.kanban.pending'
let revision,queued,sending=false,conflict=false
function syncStatus(message){
  $('#sync').textContent=message
}
async function loadWorkspace(){
  const response=await fetch('/workspace',{cache:'no-store'})
  if(!response.ok)throw Error('Cannot load workspace')
  const row=await response.json()
  MEMBERS=row.members
  revision=row.revision
  let local
  try{local=JSON.parse(localStorage.getItem(pendingKey))}catch{}
  if(local&&local.next!==revision){
    if(local.base!==revision){conflict=true;syncStatus('Conflict · export your copy');return local.data}
    queued=local
    syncStatus('Saving…')
    flush()
    return local.data
  }
  syncStatus('Saved ✓')
  return row.data
}
function save(){
 if(!revision||conflict)return
 queued={base:revision,next:crypto.randomUUID(),data:structuredClone(state)}
 try{localStorage.setItem(pendingKey,JSON.stringify(queued))}catch{}
 syncStatus('Saving…')
 clearTimeout(saveTimer)
 saveTimer=setTimeout(flush,180)
}
async function flush(){
 if(sending||!queued||conflict)return
 sending=true
 const item=queued
 try{
  const response=await fetch('/workspace',{method:'PUT',headers:{'Content-Type':'application/json','x-kanban':'1'},body:JSON.stringify({revision:item.base,next:item.next,data:item.data})})
  if(response.status===409){
   const current=await fetch('/workspace').then(r=>r.json())
   if(current.revision!==item.next){
    conflict=true
    syncStatus('Conflict · export your copy')
    return
   }
  }else if(!response.ok|| (await response.json()).revision!==item.next)throw Error('Write failed')
  revision=item.next
  if(queued===item){queued=null;syncStatus('Saved ✓')}
  else queued.base=revision
  try{
   if(JSON.parse(localStorage.getItem(pendingKey))?.next===(queued||item).next){
    if(queued)localStorage.setItem(pendingKey,JSON.stringify(queued))
    else localStorage.removeItem(pendingKey)
   }
  }catch{}
  if(queued)setTimeout(flush,0)
 }catch{
  syncStatus('Unsaved · retrying')
  setTimeout(flush,4000)
 }finally{sending=false}
}
window.addEventListener('online',flush)
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
