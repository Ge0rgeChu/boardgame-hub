import type { Harvest } from "./table-events";

export const DICE_THROW_MS = 1400;
export const DICE_REVEAL_MS = 1600;
export const harvestStartMs = (reduced = false) => (reduced ? 0 : DICE_THROW_MS) + DICE_REVEAL_MS;
export const RESOURCE_FLIGHT_MS = 1900;
export const RECIPIENT_STAGGER_MS = 180;
const TILE_PAUSE_MS = 280;
export type HarvestBatch = { tile: number; harvest: Harvest[]; start: number; duration: number };

// Group by the actual source tile, including multiple buildings owned by one player.
export function harvestBatches(harvest: Harvest[]): HarvestBatch[] {
  const tiles = new Map<number, Harvest[]>();
  for (const item of harvest) {
    const recipients = tiles.get(item.tile) ?? [];
    const existing = recipients.find(
      (h) => h.player === item.player && h.resource === item.resource,
    );
    if (existing) existing.amount += item.amount;
    else recipients.push({ ...item });
    tiles.set(item.tile, recipients);
  }
  let start = 0;
  return Array.from(tiles, ([tile, recipients]) => {
    const duration =
      RESOURCE_FLIGHT_MS + (recipients.length - 1) * RECIPIENT_STAGGER_MS + TILE_PAUSE_MS;
    const batch = { tile, harvest: recipients, start, duration };
    start += duration;
    return batch;
  });
}

export function rollPresentationMs(harvest: Harvest[], reduced = false) {
  if (reduced) return harvestStartMs(true) + 1700;
  const batches = harvestBatches(harvest),
    last = batches.at(-1);
  return harvestStartMs() + (last ? last.start + last.duration : 1200);
}
