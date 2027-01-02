import { describe, expect, it } from "vitest";
import {
  applyEvolution,
  getAvailableEvolution,
  hasEvolvedForm,
  isEvolutionChoice,
  pickUpgradeChoices,
  type EvolutionState,
} from "./weaponEvolution";
import { WEAPONS } from "@/data/config/weaponsConfig";
import { PASSIVES } from "@/data/config/passives";
import { buildUpgradeChoices, collectUpgradeChoices } from "@/store/gameStore";
import { useWeaponsStore } from "@/store/weaponsStore";
import { ItemKind, PassiveId, WeaponId, type UpgradeOption } from "@/types";

const EVOLUTIONS: [WeaponId, PassiveId, WeaponId][] = [
  [WeaponId.Sabra, PassiveId.Wassach, WeaponId.HolyCactus],
  [WeaponId.KeterChairs, PassiveId.Protection, WeaponId.NoFuture],
  [WeaponId.Kaparot, PassiveId.Extension, WeaponId.UnholySelichot],
  [WeaponId.Pitas, PassiveId.ShabbatCandles, WeaponId.BurekasOfDeath],
  [WeaponId.StarOfDavid, PassiveId.OutstretchedArm, WeaponId.ThousandEdge],
];

const readyState = (
  base: WeaponId,
  passive: PassiveId,
): EvolutionState & { passiveLevels: Partial<Record<PassiveId, number>> } => ({
  activeWeapons: [base],
  weaponLevels: { [base]: WEAPONS[base].maxLevel ?? 1 },
  activeItems: [passive],
  passiveLevels: { [passive]: 1 },
});

const weaponChoice = (weaponId: WeaponId): UpgradeOption => ({
  kind: ItemKind.Weapon,
  weaponId,
  isNew: true,
  currentLevel: 0,
});

describe("evolution config", () => {
  it.each(EVOLUTIONS)("%s + %s -> %s", (base, passive, evolved) => {
    expect(WEAPONS[base].evolution).toEqual({
      passiveRequired: passive,
      evolvesTo: evolved,
    });
    expect(PASSIVES[passive]).toBeDefined();
    // The evolved weapon fires with its base weapon's family of patterns.
    expect(WEAPONS[evolved].type).toMatch(/^(projectile_|orbital)/);
    expect(WEAPONS[evolved].sprite_config.iconUrl).toBeTruthy();
    // An evolved weapon is final: no levels and no further evolution.
    expect(WEAPONS[evolved].maxLevel).toBeUndefined();
    expect(WEAPONS[evolved].evolution).toBeUndefined();
  });
});

describe("getAvailableEvolution", () => {
  const [base, passive, evolved] = EVOLUTIONS[0]!;

  it("is available at max level with the required passive", () => {
    expect(getAvailableEvolution(base, readyState(base, passive))).toEqual({
      passiveRequired: passive,
      evolvesTo: evolved,
    });
  });

  it("needs max level", () => {
    const state = readyState(base, passive);
    state.weaponLevels[base] = 7;
    expect(getAvailableEvolution(base, state)).toBeUndefined();
  });

  it("needs the matching passive", () => {
    const state = readyState(base, PassiveId.Gat);
    expect(getAvailableEvolution(base, state)).toBeUndefined();
  });

  it("needs the base weapon to be held, and only evolves once", () => {
    const state = readyState(base, passive);
    expect(
      getAvailableEvolution(base, { ...state, activeWeapons: [] }),
    ).toBeUndefined();
    expect(
      getAvailableEvolution(base, {
        ...state,
        activeWeapons: [base, evolved],
      }),
    ).toBeUndefined();
  });

  it("is never available for weapons without an evolution", () => {
    const state: EvolutionState = {
      activeWeapons: [WeaponId.Crowbar, WeaponId.HolyCactus],
      weaponLevels: { [WeaponId.Crowbar]: 8, [WeaponId.HolyCactus]: 1 },
      activeItems: Object.values(PassiveId),
    };
    expect(getAvailableEvolution(WeaponId.Crowbar, state)).toBeUndefined();
    expect(getAvailableEvolution(WeaponId.HolyCactus, state)).toBeUndefined();
  });
});

describe("applyEvolution", () => {
  it("replaces the base weapon in its slot at level 1", () => {
    const next = applyEvolution(
      {
        activeWeapons: [WeaponId.Crowbar, WeaponId.Sabra, WeaponId.Pitas],
        weaponLevels: {
          [WeaponId.Crowbar]: 3,
          [WeaponId.Sabra]: 8,
          [WeaponId.Pitas]: 2,
        },
      },
      WeaponId.Sabra,
      WeaponId.HolyCactus,
    );
    expect(next.activeWeapons).toEqual([
      WeaponId.Crowbar,
      WeaponId.HolyCactus,
      WeaponId.Pitas,
    ]);
    expect(next.weaponLevels).toEqual({
      [WeaponId.Crowbar]: 3,
      [WeaponId.HolyCactus]: 1,
      [WeaponId.Pitas]: 2,
    });
  });

  it("does nothing when the base weapon is not held", () => {
    const state = {
      activeWeapons: [WeaponId.Pitas],
      weaponLevels: { [WeaponId.Pitas]: 8 },
    };
    expect(applyEvolution(state, WeaponId.Sabra, WeaponId.HolyCactus)).toBe(
      state,
    );
  });
});

describe("pickUpgradeChoices", () => {
  it("always keeps evolutions and lists them first", () => {
    const evolution: UpgradeOption = {
      kind: ItemKind.Weapon,
      weaponId: WeaponId.HolyCactus,
      isNew: false,
      currentLevel: 8,
      evolvesFrom: WeaponId.Sabra,
    };
    const shuffled = [
      weaponChoice(WeaponId.Pitas),
      weaponChoice(WeaponId.Crowbar),
      weaponChoice(WeaponId.Amba),
      weaponChoice(WeaponId.Kaparot),
      evolution,
    ];
    expect(pickUpgradeChoices(shuffled, 3)).toEqual([
      evolution,
      weaponChoice(WeaponId.Pitas),
      weaponChoice(WeaponId.Crowbar),
    ]);
    expect(isEvolutionChoice(evolution)).toBe(true);
    expect(isEvolutionChoice(weaponChoice(WeaponId.Pitas))).toBe(false);
  });
});

describe("evolution in the level-up flow", () => {
  it.each(EVOLUTIONS)(
    "offers %s's evolution in every level-up once it is ready",
    (base, passive, evolved) => {
      const state = readyState(base, passive);
      for (let i = 0; i < 25; i++) {
        const choices = buildUpgradeChoices(state);
        expect(choices).toHaveLength(3);
        expect(choices[0]).toEqual({
          kind: ItemKind.Weapon,
          weaponId: evolved,
          isNew: false,
          currentLevel: WEAPONS[base].maxLevel,
          evolvesFrom: base,
        });
      }
    },
  );

  it("does not offer an evolution before the weapon is maxed", () => {
    const state = readyState(WeaponId.Sabra, PassiveId.Wassach);
    state.weaponLevels[WeaponId.Sabra] = 7;
    expect(collectUpgradeChoices(state).some(isEvolutionChoice)).toBe(false);
  });

  it.each(EVOLUTIONS)(
    "after %s evolves, neither form is offered again",
    (base, passive, evolved) => {
      useWeaponsStore.setState(useWeaponsStore.getInitialState(), true);
      useWeaponsStore.setState(readyState(base, passive));
      useWeaponsStore.getState().evolveWeapon(base, evolved);

      const state = useWeaponsStore.getState();
      expect(state.activeWeapons).toEqual([evolved]);
      expect(state.weaponLevels).toEqual({ [evolved]: 1 });
      expect(hasEvolvedForm(base, state.activeWeapons)).toBe(true);
      // The evolved weapon has usable stats, so it can fire.
      const stats = state.getWeaponStats(evolved);
      expect(stats.damage).toBeGreaterThan(0);
      expect(Number.isFinite(stats.cooldown)).toBe(true);

      const offered = collectUpgradeChoices(state).flatMap((choice) =>
        choice.kind === ItemKind.Weapon ? [choice.weaponId] : [],
      );
      expect(offered).not.toContain(base);
      expect(offered).not.toContain(evolved);
    },
  );
});
