import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/table-insights.test.ts','tests/rules.test.ts','tests/simulation.test.ts','tests/table-events.test.ts','tests/tutorial-guide.test.ts'],bundle:true,platform:'node',format:'esm',outdir:'.sites-runtime/tests',outExtension:{'.js':'.mjs'}});
const r=spawnSync(process.execPath,['--test','.sites-runtime/tests/table-insights.test.mjs','.sites-runtime/tests/rules.test.mjs','.sites-runtime/tests/simulation.test.mjs','.sites-runtime/tests/table-events.test.mjs','.sites-runtime/tests/tutorial-guide.test.mjs'],{stdio:'inherit'});process.exit(r.status??1);
