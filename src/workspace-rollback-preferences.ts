const resetKey='tacivora:software-rollback:v1';

/** Match the published rollback once, then leave later user preferences alone. */
export function resetLegacyWorkspaceStart(storage:Pick<Storage,'getItem'|'setItem'>,startKey:string){
  if(storage.getItem(resetKey)==='1')return;
  storage.setItem(startKey,'dashboard');
  storage.setItem('tacivora:hide-sidebar','0');
  storage.setItem(resetKey,'1');
}
