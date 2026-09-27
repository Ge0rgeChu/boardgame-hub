import type {GameView} from './game';
const roundKey=(g:GameView)=>`${g.code}:${g.board.tiles.map(t=>t.resource+t.number).join(',')}`;
export function turnCueKey(g:GameView|null){return !g||['lobby','finished'].includes(g.phase)?'':`${roundKey(g)}:${g.players[g.current].id}:${g.phase.startsWith('setup')?'setup-'+g.setupStep:'turn-'+g.turn}`}
export function discardCueKey(g:GameView|null){return g?.phase==='discard'&&g.pendingDiscards[g.self]?`${roundKey(g)}:${g.turn}:discard`:''}
