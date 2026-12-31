import assert from 'node:assert/strict'
import {server} from './server.mjs'
import {validatePreview,formatPreview} from './preview-contract.mjs'
const codes=['AZ-040T00','MD-102T00','MB-310T00-A','MB-800T00-A']
// Contract-only validation: empty Dataverse result representation, no persisted or sample course rows.
const preview={id:'test-reference',version:'test-revision',publicationEnabled:false,results:codes.map(code=>({
 code,expectedTitle:code,vendor:'microsoft',title:null,days:null,published:null,status:'absent'
}))}
assert.equal(validatePreview(preview).results.length,4)
assert.match(formatPreview(preview),/No matching Dataverse record/)
for(const invalid of [
 {...preview,publicationEnabled:true},{...preview,publicationEnabled:undefined},
 {...preview,results:preview.results.slice(1)},
 {...preview,results:[preview.results[0],...preview.results.slice(0,3)]},
 {...preview,results:preview.results.map(c=>({...c,status:'verified'}))}
])assert.throws(()=>validatePreview(invalid))
server.listen(0,'127.0.0.1')
await new Promise(resolve=>server.once('listening',resolve))
try{
 for(const [method,status] of [['GET',410],['POST',405],['PATCH',405],['PUT',405],['DELETE',405],['OPTIONS',405]]){
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/release',{method})
  assert.equal(r.status,status)
  assert.equal((await r.json()).publicationEnabled,false)
 }
}finally{await new Promise(resolve=>server.close(resolve))}
console.log('Preview contract and retired server checks passed.')
