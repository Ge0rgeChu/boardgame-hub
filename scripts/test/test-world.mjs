import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/world/world.test.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/world.test.mjs'});
const r=spawnSync(process.execPath,['--test','.sites-runtime/world.test.mjs'],{stdio:'inherit'});process.exit(r.status??1);
