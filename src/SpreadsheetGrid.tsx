import {useCallback,useEffect,useRef,useState} from 'react';
import DataEditor,{GridCellKind,type GridCell,type GridColumn,type Item,type GridSelection} from '@glideapps/glide-data-grid';
import '@glideapps/glide-data-grid/dist/index.css';
import type {MatrixCellStatus} from './matrix-review';
type Cell={text:string;status:MatrixCellStatus;count:number};
type Props={rows:{name:string;sources:string;cells:Cell[]}[];columns:{id:string;title:string}[];density:string;onSelect:(selection:{row:number;column:number}|null)=>void};
const statusLabel:Record<MatrixCellStatus,string>={empty:'',error:'Erreur',stale:'À actualiser',unproven:'Sans source',pending:'À vérifier',verified:'Vérifié'};
export default function SpreadsheetGrid({rows,columns,density,onSelect}:Props){
 const shell=useRef<HTMLDivElement>(null);
 const [dark,setDark]=useState(()=>document.querySelector('.tc-workbench')?.getAttribute('data-theme')==='dark');
 const [widths,setWidths]=useState<Record<string,number>>({});
 useEffect(()=>{const app=shell.current?.closest('.tc-workbench');if(!app)return;const update=()=>setDark(app.getAttribute('data-theme')==='dark');update();const observer=new MutationObserver(update);observer.observe(app,{attributes:true,attributeFilter:['data-theme']});return()=>observer.disconnect()},[]);
 const gridColumns:GridColumn[]=[{id:'dossier',title:'Dossier / document',width:widths.dossier||245},{id:'sources',title:'Sources',width:widths.sources||240},...columns.map(c=>({id:c.id,title:c.title,width:widths[c.id]||260}))];
 const getCellContent=useCallback(([col,row]:Item):GridCell=>{
   const item=rows[row],cell=col>=2?item?.cells[col-2]:undefined;
   const text=col===0?item?.name:col===1?item?.sources:cell?.text;
   const status=cell&&statusLabel[cell.status];
   return {kind:GridCellKind.Text,data:text??'',displayData:[text,status&&status+(cell.count?' · '+cell.count+' source'+(cell.count===1?'':'s'):'')].filter(Boolean).join('  ·  '),allowOverlay:false,readonly:true};
 },[rows]);
 const theme=dark?{bgCell:'#1c2026',bgCellMedium:'#242830',bgHeader:'#252932',bgHeaderHovered:'#30353e',bgHeaderHasFocus:'#30353e',textDark:'#edf0f3',textMedium:'#a8b0bb',textLight:'#a8b0bb',textHeader:'#edf0f3',borderColor:'#343943',accentColor:'#86a9bf',accentLight:'rgba(134,169,191,.18)'}:{bgCell:'#ffffff',bgCellMedium:'#f5f6f7',bgHeader:'#f4f5f7',textDark:'#25282e',textHeader:'#25282e',borderColor:'#e1e4e9',accentColor:'#547d99',accentLight:'rgba(84,125,153,.12)'};
 const rowHeight=density==='compact'?42:density==='expanded'?80:58;
 return <div ref={shell} className="mx-spreadsheet" role="region" aria-label="Tableur de la matrice">
   <DataEditor columns={gridColumns} rows={rows.length} getCellContent={getCellContent} rowHeight={rowHeight} headerHeight={42} freezeColumns={1} width="100%" height={Math.min(500,Math.max(180,42+rowHeight*rows.length+20))} theme={theme}
      getCellsForSelection={true} onColumnResize={(column,newWidth)=>{if(column.id)setWidths(old=>({...old,[column.id!]:Math.max(100,Math.min(600,newWidth))}))}}
      onGridSelectionChange={(selection:GridSelection)=>{const cell=selection.current?.cell;onSelect(cell?{column:cell[0],row:cell[1]}:null)}}/>
 </div>;
}
