import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/isle/seafarers-api.test.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/seafarers-api.test.mjs'});
const result=spawnSync(process.execPath,['.sites-runtime/seafarers-api.test.mjs'],{stdio:'inherit'});process.exit(result.status??1);
