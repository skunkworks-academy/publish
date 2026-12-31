// Retired standalone server. The Portal Azure Function owns /api/release.
// Never use this static Pages repository to obtain Dataverse credentials or write catalogue records.
import {createServer} from 'node:http'
import {pathToFileURL} from 'node:url'
import {randomUUID} from 'node:crypto'
export const server=createServer((req,res)=>{
 const status=req.url!=='/api/release'?404:req.method==='GET'?410:405
 res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','Allow':'GET'})
 res.end(JSON.stringify({id:randomUUID(),publicationEnabled:false}))
})
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)server.listen(Number(process.env.PORT||8080))
