import {PublicClientApplication} from './msal.js'
const clientId='e22672ae-61a6-434e-b135-3360557819ec'
const scope='api://'+clientId+'/access_as_user'
const auth=new PublicClientApplication({auth:{clientId,authority:'https://login.microsoftonline.com/338a8916-80d9-467c-a94a-7f61d04ef7d5',redirectUri:'https://publish.skunkworksacademy.com/release/auth.html'},cache:{cacheLocation:'memoryStorage'}})
const preview=document.querySelector('#previewBatch')
const publish=document.querySelector('#publishBatch')
const output=document.querySelector('#batchStatus')
async function run(){
 preview.disabled=publish.disabled=true
 output.textContent='Signing in with Microsoft…'
 try{
  const login=await auth.loginPopup({scopes:[scope],prompt:'select_account'})
  if(!login.account||!login.accessToken)throw Error('401')
  output.textContent='Microsoft sign-in completed. Reading Dataverse…'
  const r=await fetch('https://api.skunkworksacademy.com/api/release',{method:'GET',headers:{Authorization:'Bearer '+login.accessToken},cache:'no-store',redirect:'error'})
  if(!r.ok)throw Error(String(r.status))
  const {results,version,id,publicationEnabled}=await r.json()
  if(!Array.isArray(results)||results.length!==4||!version||!id||publicationEnabled!==false||!results.every(c=>['absent','verified','conflict'].includes(c.status)))throw Error('contract')
  output.textContent=results.map(c=>c.code+' · '+(c.title??'No matching Dataverse record')+' · Duration: not recorded · '+c.status).join('\n')+'\nRead-only preview. Publication disabled.\nReference '+id
 }catch(e){
  output.textContent=e.errorCode?'Microsoft sign-in failed. '+e.errorCode:e.message==='503'?'Release configuration or Dataverse access unavailable.':['401','403'].includes(e.message)?'Publisher access could not be verified.':'Unable to verify the live batch. Publication remains disabled.'
 }finally{preview.disabled=false;publish.disabled=true}
}
preview.disabled=publish.disabled=true
publish.textContent='Publication disabled'
preview.textContent='Sign in and preview'
auth.initialize().then(()=>{preview.disabled=false}).catch(()=>{output.textContent='Microsoft sign-in unavailable.'})
document.getElementById('signOut')?.addEventListener('click',()=>location.replace('/?signedout=1'))
preview.onclick=run
