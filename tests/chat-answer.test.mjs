import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const output=resolve('artifacts/chat-answer-test.mjs');
await build({entryPoints:['src/ChatAnswer.tsx'],outfile:output,bundle:true,platform:'node',format:'esm',jsx:'automatic',external:['react','react/jsx-runtime'],loader:{'.css':'empty'}});
const {default:ChatAnswer}=await import(pathToFileURL(output).href);
test('structured answers remain semantic and untrusted HTML and links cannot execute',()=>{
 const html=renderToStaticMarkup(createElement(ChatAnswer,{text:'### Premières étapes\n1. **Lire** la fiche.\n2. Vérifier les pièces.\n\n<img src=x onerror=alert(1)>\n[ouvrir](javascript:alert(1))'}));
 assert.match(html,/<h3>Premières étapes<\/h3>/);assert.match(html,/<ol>/);assert.match(html,/<strong>Lire<\/strong>/);
 assert.doesNotMatch(html,/<img|<script|href=/);assert.match(html,/&lt;img/);
});
test('only provided, verified sources become buttons',()=>{
 const html=renderToStaticMarkup(createElement(ChatAnswer,{text:'Lire le compte rendu [source:0]. Autre [source:9].',sources:[{index:0,label:'Compte rendu validé',open:()=>{}}]}));
 assert.equal((html.match(/<button/g)||[]).length,1);assert.match(html,/Ouvrir la source : Compte rendu validé/);assert.doesNotMatch(html,/source:9/);
});

test('grouped model citations open each verified source once and omit unknown sources',()=>{
 const html=renderToStaticMarkup(createElement(ChatAnswer,{text:'Julie fournit les pièces [source:0, 1, 1, 99].',sources:[{index:0,label:'Collecte',open:()=>{}},{index:1,label:'Contact',open:()=>{}}]}));
 assert.equal((html.match(/<button/g)||[]).length,2);assert.match(html,/Ouvrir la source : Collecte/);assert.match(html,/Ouvrir la source : Contact/);assert.doesNotMatch(html,/source:|99/);
});
