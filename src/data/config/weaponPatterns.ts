import { WeaponId } from "@/types";

/**
 * How a weapon behaves. Each pattern is implemented once as a system in
 * src/simulation/weapons; a new weapon only needs an entry here and its stats
 * in weaponsConfig.
 */
export type WeaponPattern =
  | "projectile_directional" // fires where the player faces
  | "projectile_closest" // aims at the nearest enemy
  | "projectile_bounce" // random direction, bounces off the screen edges
  | "projectile_arc" // lobbed upwards, falls with gravity
  | "projectile_radial" // a ring in every direction
  | "orbital" // circles the player
  | "melee_slash" // swings next to the player
  | "aura" // permanent circle around the player
  | "column"; // a pulse above and below the player

export const WEAPON_PATTERNS: Record<WeaponId, WeaponPattern> = {
  [WeaponId.Sabra]: "projectile_closest",
  [WeaponId.HolyCactus]: "projectile_closest",
  [WeaponId.KeterChairs]: "projectile_bounce",
  [WeaponId.NoFuture]: "projectile_bounce",
  [WeaponId.Pitas]: "projectile_arc",
  [WeaponId.BurekasOfDeath]: "projectile_radial",
  [WeaponId.StarOfDavid]: "projectile_directional",
  [WeaponId.ThousandEdge]: "projectile_directional",
  [WeaponId.Kaparot]: "orbital",
  [WeaponId.UnholySelichot]: "orbital",
  [WeaponId.Crowbar]: "melee_slash",
  [WeaponId.Amba]: "aura",
  [WeaponId.WomensSong]: "column",
};
