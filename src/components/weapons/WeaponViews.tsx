import type { ComponentType } from "react";
import type { WeaponId } from "@/types";
import {
  WEAPON_PATTERNS,
  type WeaponPattern,
} from "@/data/config/weaponPatterns";
import { useWeaponsStore } from "@/store/weaponsStore";
import { AuraView } from "./AuraView";
import { ColumnView } from "./ColumnView";
import { OrbitView } from "./OrbitView";
import { SlashView } from "./SlashView";

export interface WeaponViewProps {
  weaponId: WeaponId;
}

/**
 * Patterns that draw something of their own. Projectile weapons are missing on
 * purpose: their projectiles are drawn by BatchedProjectileRenderer.
 */
const VIEWS: Partial<Record<WeaponPattern, ComponentType<WeaponViewProps>>> = {
  aura: AuraView,
  column: ColumnView,
  melee_slash: SlashView,
  orbital: OrbitView,
};

/** Draws the active weapons. All weapon logic lives in simulation/weapons. */
export const WeaponViews = () => {
  const activeWeapons = useWeaponsStore((state) => state.activeWeapons);

  return (
    <>
      {activeWeapons.map((weaponId) => {
        const View = VIEWS[WEAPON_PATTERNS[weaponId]];
        return View ? <View key={weaponId} weaponId={weaponId} /> : null;
      })}
    </>
  );
};
