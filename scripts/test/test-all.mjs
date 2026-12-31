import {spawnSync} from 'node:child_process';
const suites=['rules','seafarers','seafarers-advanced','world','jail','balanced','avalon','sanguosha','i18n'];
for (const suite of suites) {
  console.log(`\nRunning ${suite} checks`);
  const result=spawnSync(process.execPath,[`scripts/test/test-${suite}.mjs`],{stdio:'inherit'});
  if(result.error) console.error(result.error.message);
  if(result.status!==0) process.exit(result.status??1);
}
