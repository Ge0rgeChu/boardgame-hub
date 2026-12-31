import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
// AI-only ISLE games without a browser or server. Arguments: games per table, first seed, tables, json output.
await build({entryPoints:['tests/isle/isle-ai-selfplay-cli.ts'],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/tests/isle-ai-selfplay-cli.mjs',logLevel:'error'});
const r=spawnSync(process.execPath,['.sites-runtime/tests/isle-ai-selfplay-cli.mjs',...process.argv.slice(2)],{stdio:'inherit'});process.exit(r.status??1);
