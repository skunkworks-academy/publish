const preview=document.querySelector('#previewBatch')
const publish=document.querySelector('#publishBatch')
const output=document.querySelector('#batchStatus')
let revision
async function run(write){
 preview.disabled=publish.disabled=true
 output.textContent=write?'Publishing and verifying…':'Reading Dataverse…'
 try{
  const r=await fetch('/api/release',{method:write?'POST':'GET',headers:write?{'If-Match':revision}:{},cache:'no-store',redirect:'error'})
  if(!r.ok)throw Error(String(r.status))
  const {results,version,id}=await r.json()
  if(!results.length||!version||!id)throw Error()
  revision=version
  output.textContent=results.map(c=>c.code+' · '+c.title+' · '+c.days+' days · '+c.status).join('\\n')+'\\nReference '+id
  publish.disabled=write||results.some(c=>c.status==='conflict')||!results.some(c=>c.status==='absent')
 }catch(e){
  output.textContent=['401','403'].includes(e.message)?'Sign in with an Academy publisher account.':'Unable to verify the batch. Refresh the preview before retrying. Some records may already exist.'
 }finally{preview.disabled=false}
}
preview.onclick=()=>run(false)
publish.onclick=()=>run(true)
