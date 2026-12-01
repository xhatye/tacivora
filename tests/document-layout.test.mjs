import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutPage} from '../src/document-layout.ts';
import {parseDoclingDocument} from '../src/docling-import.ts';
const item=(str,x,y,width=40,hasEOL=false)=>({str,transform:[10,0,0,10,x,y],width,height:10,hasEOL});
test('PDF text layout retains separate lines and visible table columns',()=>{
 assert.equal(layoutPage([item('Échéance',20,100),item('15/12/2026',140,100),item('Responsable',20,82),item('Julie',140,82)]),'Échéance | 15/12/2026\nResponsable | Julie');
});
const fixture={schema_name:'DoclingDocument',version:'1.12.0',body:{children:[{$ref:'#/texts/0'},{$ref:'#/tables/0'}]},texts:[{text:'Procédure de collecte',prov:[{page_no:1}],children:[]}],tables:[{prov:[{page_no:2}],children:[],data:{num_rows:2,num_cols:2,table_cells:[{start_row_offset_idx:0,start_col_offset_idx:0,end_col_offset_idx:1,text:'Pièce',column_header:true},{start_row_offset_idx:0,start_col_offset_idx:1,end_col_offset_idx:2,text:'Échéance',column_header:true},{start_row_offset_idx:1,start_col_offset_idx:0,text:'Facture fournisseur'},{start_row_offset_idx:1,start_col_offset_idx:1,text:'15/12/2026'}]}}]};
test('Docling JSON import retains page provenance and labels table cells',()=>{
 const text=parseDoclingDocument(fixture);
 assert.match(text,/\[Page 1\]\nProcédure de collecte/);assert.match(text,/\[Page 2\]/);assert.match(text,/Pièce: Facture fournisseur \| Échéance: 15\/12\/2026/);
 assert.throws(()=>parseDoclingDocument({...fixture,schema_name:'Other'}),/DoclingDocument/);
 assert.throws(()=>parseDoclingDocument({...fixture,body:{children:[{$ref:'https://example.com/data'}]}}),/Référence/);
 const circular=structuredClone(fixture);circular.texts[0].children=[{$ref:'#/texts/0'}];assert.throws(()=>parseDoclingDocument(circular),/circulaire/);
});
