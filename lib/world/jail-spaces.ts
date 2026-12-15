import { lookup, type Lang, type Ref } from "../i18n/core";
import { SPACES } from "./data";
import { worldCards } from "./card-text";

/** A space's name in the item-card versions, where some spaces are renamed. */
export function jailSpaceRef(id: number, version = 1): Ref {
  const k = (name: string) => ({ k: `world.jailSpace.${name}` });
  if (version === 2)
    return SPACES[id].kind === "chance"
      ? k("chance")
      : SPACES[id].kind === "chest"
        ? k("chest")
        : id === 10
          ? k("jail")
          : id === 30
            ? k("goJail")
            : { k: `world.space.${id}` };
  return [4, 38].includes(id)
    ? k("normalJail")
    : id === 10
      ? k("jail")
      : id === 30
        ? k("superJail")
        : SPACES[id].kind === "chance"
          ? k("escape")
          : SPACES[id].kind === "chest"
            ? k("heist")
            : { k: `world.space.${id}` };
}
export function jailSpaceName(id: number, version = 1, lang: Lang = "zh") {
  return lookup([worldCards], lang, jailSpaceRef(id, version).k)!;
}
