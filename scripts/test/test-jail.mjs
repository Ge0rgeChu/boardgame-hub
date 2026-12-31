import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/world/jail.test.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/jail.test.mjs'});
const r=spawnSync(process.execPath,['--test','.sites-runtime/jail.test.mjs'],{stdio:'inherit'});process.exit(r.status??1);
