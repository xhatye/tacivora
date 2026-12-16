type Row=Record<string,any>;
export const ontology:Row;
export function ontologyInput(body:Row):Row;
export function ontologySnapshot(store:Row,user:Row,options?:Row):Promise<Row>;
export function validateOntologyResult(output:unknown,snapshot:Row,input:Row):Row;
export function saveOntologyRun(store:Row,user:Row,snapshot:Row,input:Row,result:Row):Promise<Row>;
export function applyOntologyRun(store:Row,user:Row,id:string,snapshot:Row,options?:{persistPointLinks?:boolean}):Promise<Row>;
