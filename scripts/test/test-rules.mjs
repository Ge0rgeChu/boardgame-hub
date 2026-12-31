import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
const suites=['start-order','isle/paired','isle/session-features','isle/table-insights','isle/rules','isle/simulation','isle/table-events','isle/tutorial-guide','room-poll','isle/isle-ai','isle/isle-ai-room','base-path','isle/isle-duo','isle/isle-duo-ai'];
await build({entryPoints:suites.map(s=>`tests/${s}.test.ts`),bundle:true,platform:'node',format:'esm',outbase:'tests',outdir:'.sites-runtime/tests',outExtension:{'.js':'.mjs'}});
const r=spawnSync(process.execPath,['--test',...suites.map(s=>`.sites-runtime/tests/${s}.test.mjs`)],{stdio:'inherit'});process.exit(r.status??1);
