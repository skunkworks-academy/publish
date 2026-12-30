import assert from 'node:assert/strict'
import {server,courses,fields,authorised} from './server.mjs'
assert.equal(new Set(courses.map(c=>c.code)).size,4)
assert.equal(authorised([],undefined),false)
assert.equal(authorised([],process.env.TENANT_ID),false)
delete process.env.DAYS_FIELD
assert.throws(fields)
server.listen(0,'127.0.0.1')
await new Promise(resolve=>server.once('listening',resolve))
try{
 for(const method of ['GET','POST']){
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/release',{method})
  assert.equal(r.status,401)
 }
}finally{server.close()}
