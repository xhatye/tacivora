import test from 'node:test';
import assert from 'node:assert/strict';
import {introElapsed} from '../src/motion-clock.ts';
test('intro : la relève interactive conserve le temps écoulé même après la fin de l’animation',()=>{assert.equal(introElapsed(100,500,400),400);assert.equal(introElapsed(100,4000,980),3900)});
test('intro : une horloge absente ou invalide ne produit pas de délai CSS invalide',()=>{assert.equal(introElapsed(null,null,350),350);assert.equal(introElapsed(null,null,null),0);assert.equal(introElapsed(100,90,0),0);assert.equal(introElapsed(NaN,500,0),0)});
