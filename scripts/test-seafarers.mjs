import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/seafarers.test.ts','tests/seafarers-tutorial.test.ts'],bundle:true,platform:'node',format:'esm',outdir:'.sites-runtime/tests',outExtension:{'.js':'.mjs'}});
const r=spawnSync(process.execPath,['--test','.sites-runtime/tests/seafarers.test.mjs','.sites-runtime/tests/seafarers-tutorial.test.mjs'],{stdio:'inherit'});process.exit(r.status??1);
