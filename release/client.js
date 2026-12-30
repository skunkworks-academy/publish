import {PublicClientApplication} from './msal.js'
const clientId='e22672ae-61a6-434e-b135-3360557819ec'
const scope='api://'+clientId+'/access_as_user'
const auth=new PublicClientApplication({auth:{clientId,authority:'https://login.microsoftonline.com/338a8916-80d9-467c-a94a-7f61d04ef7d5',redirectUri:'https://publish.skunkworksacademy.com/release/auth.html'},cache:{cacheLocation:'memoryStorage'}})
let account
const preview=document.querySelector('#previewBatch')
const publish=document.querySelector('#publishBatch')
const output=document.querySelector('#batchStatus')
let revision
async function run(write){
 preview.disabled=publish.disabled=true
 output.textContent=write?'Publishing and verifying…':'Reading Dataverse…'
 try{
  const login=write?await auth.acquireTokenSilent({account,scopes:[scope]}):await auth.loginPopup({scopes:[scope],prompt:'select_account'})
  if(!login.account||!login.accessToken||write&&login.account.homeAccountId!==account.homeAccountId)throw Error('401')
  account=login.account
  const r=await fetch('https://api.skunkworksacademy.com/api/release',{method:write?'POST':'GET',headers:{Authorization:'Bearer '+login.accessToken,...(write?{'If-Match':revision}:{})},cache:'no-store',redirect:'error'})
  if(!r.ok)throw Error(String(r.status))
  const {results,version,id}=await r.json()
  if(results.length!==4||!version||!id)throw Error()
  revision=version
  output.textContent=results.map(c=>c.code+' · '+c.title+' · '+c.days+' days · '+c.status).join('\\n')+'\\nReference '+id
  publish.disabled=write||results.some(c=>c.status==='conflict')||!results.some(c=>c.status==='absent')
 }catch(e){
  output.textContent=e.errorCode?'Microsoft sign-in failed. '+e.errorCode:e.message==='503'?'Release configuration or Dataverse access unavailable. Preview again before retrying.':['401','403'].includes(e.message)?'Sign in with an Academy publisher account.':'Unable to verify the batch. Refresh the preview before retrying. Some records may already exist.'
 }finally{preview.disabled=false}
}
preview.disabled=publish.disabled=true
preview.textContent='Sign in and preview'
auth.initialize().then(()=>{preview.disabled=false}).catch(()=>{output.textContent='Microsoft sign-in unavailable.'})
document.getElementById('signOut')?.addEventListener('click',()=>location.replace('/?signedout=1'))
preview.onclick=()=>run(false)
publish.onclick=()=>run(true)
