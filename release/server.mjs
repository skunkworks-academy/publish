import {createServer} from 'node:http'
import {createHash, randomUUID} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const env=process.env
const origin='https://publish.skunkworksacademy.com'
const org='https://sw.crm14.dynamics.com'
const table=org+'/api/data/v9.2/sw_academycourses'
export const courses=[
 ['AZ-040T00','Automate Administration with PowerShell',5],
 ['MD-102T00','Manage and secure Microsoft 365 endpoints by using Intune',5],
 ['MB-310T00-A','Manage Financial Operations with Dynamics 365 Finance',4],
 ['MB-800T00-A','Manage business solutions with Microsoft Dynamics 365 Business Central',5]
].map(([code,title,days])=>({code,title,days,vendor:'microsoft'}))
export const version=createHash('sha256').update(JSON.stringify(courses)).digest('hex')
export function authorised(claims,tenant){
 const has=(key,val)=>claims.some(c=>c.typ===key&&c.val===val)
 return Boolean(tenant && (has('tid',tenant)||has('http://schemas.microsoft.com/identity/claims/tenantid',tenant)) &&
 (has('roles','Academy.Publisher')||has('http://schemas.microsoft.com/ws/2008/06/identity/claims/role','Academy.Publisher')))
}
async function token(){
 const url=new URL(env.IDENTITY_ENDPOINT)
 url.searchParams.set('api-version','2019-08-01')
 url.searchParams.set('resource',org)
 const res=await fetch(url,{headers:{'X-IDENTITY-HEADER':env.IDENTITY_HEADER},redirect:'error',signal:AbortSignal.timeout(5000)})
 const data=await res.json()
 if(!res.ok||!data.access_token)throw Error('identity')
 return data.access_token
}
export function fields(){
 const names=[env.TITLE_FIELD,env.DAYS_FIELD]
 if(names.some(k=>!/^sw_[a-z][a-z0-9_]*$/.test(k||''))||
 new Set([...names,'sw_code','sw_vendorkey','sw_ispublished']).size!==5)throw Error('mapping')
 return names
}
async function release(write){
 const [title,days]=fields()
 const headers={Authorization:'Bearer '+await token(),Accept:'application/json','Content-Type':'application/json'}
 async function request(path,options={}){
  const r=await fetch(table+path,{headers,redirect:'error',signal:AbortSignal.timeout(8000),...options})
  if(!r.ok)throw Error('dataverse '+r.status)
  return r.status===204?null:r.json()
 }
 const results=[]
 for(const c of courses){
  const row={sw_code:c.code,sw_vendorkey:c.vendor,[title]:c.title,[days]:c.days,sw_ispublished:true}
  const filter="sw_vendorkey eq 'microsoft' and sw_code eq '"+c.code+"'"
  const read=async()=> (await request('?'+new URLSearchParams({'$filter':filter,'$select':Object.keys(row).join(','),'$top':'2'}))).value
  let rows=await read()
  if(write&&!rows.length){
   await request("(sw_vendorkey='microsoft',sw_code='"+c.code+"')",{method:'PATCH',headers:{...headers,'If-None-Match':'*'},body:JSON.stringify(row)})
   rows=await read()
  }
  const status=!rows.length?'absent':rows.length===1&&Object.entries(row).every(([k,v])=>rows[0][k]===v)?'verified':'conflict'
  results.push({...c,status})
 }
 return results
}
// Azure App Service Authentication must require Entra login and strip incoming identity headers.
export const server=createServer(async(req,res)=>{
 const id=randomUUID()
 function send(status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({id,...data}))}
 try{
  if(req.url!='/api/release')return send(404,{})
  if(!env.WEBSITE_SITE_NAME||!req.headers['x-ms-client-principal'])return send(401,{})
  const principal=JSON.parse(Buffer.from(req.headers['x-ms-client-principal'],'base64'))
  const actor=req.headers['x-ms-client-principal-id']
  if(!actor||principal.auth_typ!=='aad'||!authorised(principal.claims,env.TENANT_ID))return send(403,{})
  const write=req.method==='POST'
  if(!write&&req.method!=='GET')return send(405,{})
  if(write&&(req.headers.origin!==origin||req.headers['if-match']!==version))return send(412,{})
  console.info(JSON.stringify({id,actor,version,write,event:'start'}))
  const results=await release(write)
  console.info(JSON.stringify({id,actor,version,results}))
  send(200,{version,results})
 }catch(e){console.error(JSON.stringify({id,event:'incomplete'}));send(503,{})}
})
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)server.listen(Number(env.PORT||8080))
