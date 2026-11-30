import {cp,mkdir,readdir,readFile,writeFile} from 'node:fs/promises';import {join,resolve} from 'node:path';
const base=resolve('artifacts/cohesion-release/site'),out=resolve('artifacts/product-suite-release/site');await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
let value=await readFile('public/landing-value.js','utf8');
if(value.includes('lv-bottom-line')){
 const start=value.indexOf(' <div class="lv-bottom-line"'),end=value.indexOf('`;\n tour.after(value)',start);
 if(start<0||end<0)throw Error('Calculator boundary missing');
 value=value.slice(0,start)+'</div>'+value.slice(end);
 const formStart=value.indexOf(" const form=value.querySelector('form');"),formEnd=value.indexOf(' const originalSecurity=',formStart);
 if(formStart<0||formEnd<0)throw Error('Calculator listeners missing');value=value.slice(0,formStart)+value.slice(formEnd);
 value=value.replace('tour.after(value);const disposeMatrix=installLandingMatrix(home,value);',"const suite=document.createElement('div');suite.className='product-suite';tour.after(suite);suite.append(value);const disposeMatrix=installLandingMatrix(home,value);");
 value=value.replace('value.remove();security.remove();','value.remove();suite.remove();security.remove();');
 value=value.replace('Rapprochez les documents<br><span>et les échanges du dossier.</span>','Connectez les documents<br><span>et les e-mails du dossier.</span>').replace('La procédure dans SharePoint. Le dernier échange dans Gmail.<br> Rapprochez les informations et gardez les passages qui les expliquent.','Rapprochez une procédure, un document et le dernier échange du client. Consultez les passages cités pour vérifier les informations avant de préparer la reprise.');
}
value=value.replaceAll('cohesion-1','product-suite-1');await writeFile('public/landing-value.js',value);
let matrix=await readFile('public/landing-matrix.js','utf8');matrix=matrix.replace('Partagez le travail.','Dossiers partagés').replace('Les documents et les contributions de l’équipe, par dossier.','Rassemblez les documents et les contributions de l’équipe par dossier, avec un accès réservé aux membres autorisés.').replace('Comparez plusieurs dossiers.','Matrice de dossiers').replace('Les mêmes questions, un tableau commun.','Comparez les contacts, les pièces manquantes et les prochaines actions dans un tableau personnalisable.');await writeFile('public/landing-matrix.js',matrix);
let tour=await readFile('public/landing-tour.js','utf8');tour=tour.replaceAll('cohesion-1','product-suite-1');await writeFile('public/landing-tour.js',tour);
for(const name of ['landing-value.js','landing-matrix.js','landing-tour.js','product-suite.css'])await cp('public/'+name,join(out,name));
for(const name of await readdir(out)){if(!name.endsWith('.html')||name.startsWith('_'))continue;const file=join(out,name);let html=await readFile(file,'utf8');html=html.replaceAll('landing-tour.js?v=cohesion-1','landing-tour.js?v=product-suite-1').replace('</head>','<link rel="stylesheet" href="/product-suite.css?v=product-suite-1"></head>');await writeFile(file,html)}
console.log('Prepared three adjoining product cards; removed calculator and excess tour padding.');
