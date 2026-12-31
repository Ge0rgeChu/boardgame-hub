import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/world/balanced.test.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/balanced.test.mjs'});
const result=spawnSync(process.execPath,['--test','.sites-runtime/balanced.test.mjs'],{stdio:'inherit'});
process.exit(result.status??1);
