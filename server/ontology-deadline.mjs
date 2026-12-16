// Leave room for the response to reach the demo browser's 60 s deadline.
export const ONTOLOGY_REQUEST_DEADLINE_MS=55000;
export function ontologyDeadline(response){
 const disconnected=new AbortController();
 const closed=()=>disconnected.abort(new DOMException('Client disconnected','AbortError'));
 response.once('close',closed);
 return {
  signal:AbortSignal.any([AbortSignal.timeout(ONTOLOGY_REQUEST_DEADLINE_MS),disconnected.signal]),
  dispose:()=>response.off('close',closed),
 };
}
