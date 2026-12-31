import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/isle/session-api.test.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/session-api.test.mjs'});
const r=spawnSync(process.execPath,['.sites-runtime/session-api.test.mjs'],{stdio:'inherit'});process.exit(r.status??1);
