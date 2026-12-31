import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/isle/seafarers-advanced.test.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/tests/seafarers-advanced.test.mjs'});
const r=spawnSync(process.execPath,['--test','.sites-runtime/tests/seafarers-advanced.test.mjs'],{stdio:'inherit'});process.exit(r.status??1);
