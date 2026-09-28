import {SPACES} from './data';
export function jailSpaceName(id:number){return [4,38].includes(id)?'前往普通监狱':id===10?'监狱 / 探访':id===30?'入狱格 / 超级监狱':SPACES[id].kind==='chance'?'逃脱骰':SPACES[id].kind==='chest'?'抢劫骰':SPACES[id].name;}
