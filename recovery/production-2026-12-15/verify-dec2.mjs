import {createHash} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';

const [proofPath, sourcePath, outputPath] = process.argv.slice(2);
if (!proofPath || !sourcePath || !outputPath || process.argv.length !== 5) {
  console.error('Usage: node verify-dec2.mjs PROOF.json EDITABLE_CHECKOUT BUILD_OUTPUT');
  process.exitCode = 2;
} else {
  const proof = JSON.parse(await readFile(proofPath, 'utf8'));
  const checkout = resolve(sourcePath);
  const output = resolve(outputPath, 'assets');
  const digest = b => createHash('sha256').update(b).digest('hex');
  function within(base, path) {
    const target = resolve(base, path);
    const rel = relative(base, target);
    if (!rel || rel === '..' || rel.startsWith('../') || rel.startsWith('..\\') || isAbsolute(rel))
      throw new Error('Invalid manifest entry');
    return target;
  }
  async function check(base, expected) {
    let count = 0;
    const differences = [];
    for (const [name,sha] of Object.entries(expected)) {
      const file = within(base,name);
      if (!/^[\da-f]{64}$/i.test(sha)) throw new Error('Invalid manifest digest');
      try {
        if (digest(await readFile(file)) === sha.toLowerCase()) count++;
        else differences.push({name,reason:'different bytes'});
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        differences.push({name,reason:'missing'});
      }
    }
    return {matched:count, expected:Object.keys(expected).length, differences};
  }
  const sources = await check(checkout, proof.dashboard_overlay_sha256);
  const build = await check(output, proof.matched_assets);
  const unexpected = [];
  for (const name of proof.omit_when_creating_new_candidate_only) {
    try { await stat(within(checkout,name)); unexpected.push(name); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  console.log(JSON.stringify({reference:'December 2 onboarding-simple-build',sources,build,unexpected},null,2));
  if (sources.differences.length || build.differences.length || unexpected.length) process.exitCode=1;
}
