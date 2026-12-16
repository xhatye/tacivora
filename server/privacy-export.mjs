// A cabinet export is a data return, not a credential backup.
// Reconnection takes place through each provider's authorization flow.
export function exportCabinetRecords(records){
 return records.flatMap(row=>{
  if(row.kind==='connection-states')return [];
  if(row.kind!=='connection-grants')return [row];
  const {provider,actorId,scope,revoked}=row.payload||{};
  return [{...row,payload:{provider,actorId,scope,revoked:!!revoked,reconnectRequired:!revoked}}];
 });
}
