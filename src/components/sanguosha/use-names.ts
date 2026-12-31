"use client";
import { useT } from "@/lib/i18n/react";
import { GENERAL_SKILLS, type GeneralId } from "@/lib/sanguosha/skills";
import { cardById, GENERALS } from "@/lib/sanguosha/catalog";
import { sgsNames, factionKey, kindKey, type SgsNameKey } from "@/lib/sanguosha/names";

/** Names of generals, abilities, cards and roles in the current language, by catalog id. */
export function useNames() {
  const tn = useT(sgsNames);
  const general = (id: string) => tn(`sgs.general.${id}` as SgsNameKey);
  return {
    general,
    /** A general's name, or the id itself when the catalog doesn't know it. */
    generalOr: (id: string) => (GENERALS.some((g) => g.id === id) ? general(id) : id),
    card: (id: string) => (cardById(id) ? tn(`sgs.card.${id}` as SgsNameKey) : id),
    cardText: (id: string) => tn(`sgs.cardText.${id}` as SgsNameKey),
    skills: (id: string) =>
      (GENERAL_SKILLS[id as GeneralId] ?? []).map((s) => tn(`sgs.skill.${s}` as SgsNameKey)),
    skill: (id: string) => tn(`sgs.skill.${id}` as SgsNameKey),
    skillText: (id: string) => tn(`sgs.skillText.${id}` as SgsNameKey),
    faction: (f: string) => tn(factionKey(f)),
    kind: (k: string) => tn(kindKey(k)),
    role: (id: string) => tn(`sgs.role.${id}` as SgsNameKey),
    goal: (id: string) => tn(`sgs.roleGoal.${id}` as SgsNameKey),
    edition: tn("sgs.edition"),
  };
}
