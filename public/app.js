'use strict'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const reader=document.body.dataset.reader==='true'
const entries=new Map(), pending=new Map(), prefix='rheo.pending.'
const statusEl=$('#sync'), retry=$('#retry'), edit=$('#edit'), writer=$('#writer'), draft=$('#draft')
let ready=false,busy=false,timer,active
function status(message,failed=false){
  statusEl.textContent=message
  statusEl.classList.toggle('warn',failed)
  retry.hidden=!failed
}
async function api(path,rows){
  const response=await fetch('/'+path,{method:rows?'POST':'GET',headers:{'x-playbook':'1','Content-Type':'application/json'},body:JSON.stringify(rows)})
  if(!response.ok)throw Error('Database request failed')
  return response.json()
}
function register(key,initial,render){
  entries.set(key,{initial,render,value:initial})
}
function change(key,value){
  if(!ready)return
  const entry=entries.get(key)
  entry.value=value
  pending.set(key,value)
  try{localStorage.setItem(prefix+key,value)}catch{}
  status('Saving…')
  clearTimeout(timer)
  timer=setTimeout(flush,320)
}
async function flush(){
  if(busy||!pending.size||!ready)return
  busy=true
  const batch=Array.from(pending,([entry_key,value])=>({entry_key,value}))
  try{
    const result=await api('entries',batch)
    if(result.length!==batch.length)throw Error('Incomplete save')
    for(const {entry_key:k,value:v} of result){
      if(pending.get(k)===v){
        pending.delete(k)
        try{if(localStorage.getItem(prefix+k)===v)localStorage.removeItem(prefix+k)}catch{}
      }
    }
    if(pending.size)timer=setTimeout(flush,100)
    else status('Saved ✓')
  }catch{
    status('Unsaved edits',true)
    timer=setTimeout(flush,5000)
  }finally{busy=false}
}
function source(node){
  if(node.nodeType===3)return node.textContent
  const text=Array.from(node.childNodes,source).join('')
  switch(node.tagName){
    case 'BR':return '\n'
    case 'B':return '**'+text+'**'
    case 'CODE':return '`'+text+'`'
    case 'A':return '['+text+']('+node.href+')'
    default:return text
  }
}
function renderText(el,text){
  el.replaceChildren()
  if(el.tagName==='PRE'){el.textContent=text;return}
  const pattern=/\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\n/g
  let start=0
  for(const match of text.matchAll(pattern)){
    el.append(text.slice(start,match.index))
    const tag=document.createElement(match[1]?'b':match[2]?'code':match[3]?'a':'br')
    if(match[3])Object.assign(tag,{href:match[4],target:'_blank',rel:'noopener noreferrer'})
    if(match[0]!=='\n')tag.textContent=match[1]||match[2]||match[3]
    el.append(tag)
    start=match.index+match[0].length
  }
  el.append(text.slice(start))
}
const fields=all('.pages h1,.pages h2,.pages p:not(.cover-rule),.pages pre,.pages footer,.reserved,.the-label,.os-name,.os-task,.stepno')
fields.forEach((el,index)=>{
  const key=el.id?'prompt_'+el.id:'text_'+index
  el.dataset.field=key
  const original=el.cloneNode(true)
  const initial=source(el)
  register(key,initial,value=>{
    if(value===initial)el.replaceChildren(...original.cloneNode(true).childNodes)
    else renderText(el,value)
  })
  if(reader)return
  function openEditor(e){
    if(edit.getAttribute('aria-pressed')!=='true')return
    e.preventDefault()
    e.stopPropagation()
    active=key
    draft.value=entries.get(key).value
    writer.showModal()
    draft.focus()
  }
  el.addEventListener('click',openEditor)
  el.addEventListener('keydown',e=>{if(e.key==='Enter')openEditor(e)})
})
if(!reader){
draft.oninput=()=>{
  entries.get(active).render(draft.value)
  change(active,draft.value)
}
$('#restore').onclick=()=>{draft.value=entries.get(active).initial;draft.oninput()}
edit.onclick=()=>{
  const enabled=document.body.classList.toggle('editing')
  edit.setAttribute('aria-pressed',String(enabled))
  edit.textContent=enabled?'Finish editing':'Edit text'
  fields.forEach(el=>enabled?el.tabIndex=0:el.removeAttribute('tabindex'))
}
}
function progress(){
  const count=all('.study input:checked').length
  $('#count').textContent=count+' / 7 complete'
  $('#desk progress').value=count
}
const os=$('#osSelect')
if(!reader){
os.disabled=true
register('os','mac',v=>{os.value=v;os.dispatchEvent(new Event('change'))})
os.addEventListener('change',()=>change('os',os.value))
all('.stepbody').forEach((body,i)=>{
  const bar=document.createElement('div')
  bar.className='study'
  bar.innerHTML='<label><input type="checkbox" disabled> Complete</label><textarea disabled rows="1" maxlength="30000" placeholder="Add a note…"></textarea>'
  body.prepend(bar)
  const box=bar.querySelector('input'), note=bar.querySelector('textarea')
  note.setAttribute('aria-label','Notes for '+body.parentElement.querySelector('h2').textContent)
  register('note_'+i,'',v=>note.value=v)
  register('done_'+i,'false',v=>box.checked=v==='true')
  note.oninput=()=>change('note_'+i,note.value)
  box.onchange=()=>{progress();change('done_'+i,String(box.checked))}
})
all('details').forEach((el,i)=>{
  register('open_'+i,'true',v=>el.open=v==='true')
  el.ontoggle=()=>{if(entries.get('open_'+i).value!==String(el.open))change('open_'+i,String(el.open))}
})
}
async function init(){
  status('Connecting…')
  try{
    if(reader){
      os.disabled=false
      const published=new Map((await api('published')).map(r=>[r.entry_key,r.value]))
      for(const [key,e] of entries){
        if(!published.has(key))throw Error('Missing published field')
        e.render(published.get(key))
      }
      status('View only')
      return
    }
    let rows=await api('entries')
    const known=new Set(rows.map(row=>row.entry_key))
    const missing=Array.from(entries,([entry_key,e])=>({entry_key,value:e.initial})).filter(r=>!known.has(r.entry_key))
    if(missing.length){
      await api('seed',missing)
      rows=await api('entries')
    }
    const data=new Map(rows.map(r=>[r.entry_key,r.value]))
    for(const [key,e] of entries){
      if(!data.has(key))throw Error('Missing field')
      let saved=null
      try{saved=localStorage.getItem(prefix+key)}catch{}
      e.value=saved??data.get(key)
      if(saved!==null)pending.set(key,saved)
      e.render(e.value)
    }
    progress()
    ready=true
    all('#edit,#osSelect,.study input,.study textarea').forEach(el=>el.disabled=false)
    status(pending.size?'Saving…':'Saved ✓')
    flush()
  }catch(err){console.error(err);status('Read only',true)}
}
retry.onclick=()=>ready?flush():init()
window.addEventListener('online',()=>ready?flush():init())
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
init()
