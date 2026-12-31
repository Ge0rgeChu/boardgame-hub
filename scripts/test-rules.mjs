import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
const suites=['start-order','paired','session-features','table-insights','rules','simulation','table-events','tutorial-guide','room-poll','isle-ai','isle-ai-room','base-path','isle-duo','isle-duo-ai'];
await build({entryPoints:suites.map(s=>`tests/${s}.test.ts`),bundle:true,platform:'node',format:'esm',outdir:'.sites-runtime/tests',outExtension:{'.js':'.mjs'}});
const r=spawnSync(process.execPath,['--test',...suites.map(s=>`.sites-runtime/tests/${s}.test.mjs`)],{stdio:'inherit'});process.exit(r.status??1);
