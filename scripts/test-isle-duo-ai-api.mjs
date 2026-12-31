import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/isle/isle-duo-ai-api.test.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/isle-duo-ai-api.test.mjs',logLevel:'error'});
const r=spawnSync(process.execPath,['.sites-runtime/isle-duo-ai-api.test.mjs'],{stdio:'inherit'});process.exit(r.status??1);
