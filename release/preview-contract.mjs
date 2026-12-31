const expectedCodes = new Set(['AZ-040T00','MD-102T00','MB-310T00-A','MB-800T00-A'])
const nonempty = value => typeof value === 'string' && value.trim().length > 0
export function validatePreview(value){
 if(!value||value.publicationEnabled!==false||!nonempty(value.id)||!nonempty(value.version)||
    !Array.isArray(value.results)||value.results.length!==expectedCodes.size)throw Error('contract')
 const seen=new Set()
 for(const row of value.results){
  if(!row||!expectedCodes.has(row.code)||seen.has(row.code)||row.vendor!=='microsoft'||
     !nonempty(row.expectedTitle)||!(row.title===null||nonempty(row.title))||
     row.days!==null||!(row.published===null||typeof row.published==='boolean')||
     !['absent','verified','conflict'].includes(row.status))throw Error('contract')
  if(row.status==='absent'&&(row.title!==null||row.published!==null))throw Error('contract')
  if(row.status==='verified'&&(row.title!==row.expectedTitle||row.published!==true))throw Error('contract')
  seen.add(row.code)
 }
 return value
}
export function formatPreview({results,id}){
 return results.map(c=>c.code+' · '+(c.title??(c.status==='absent'?'No matching Dataverse record':'Record title not verified'))+
  ' · Duration: not recorded · '+c.status+(c.published===null?'':c.published?' · Published flag set':' · Unpublished')).join('\n')+
  '\nRead-only preview. Publication disabled.\nReference '+id
}
