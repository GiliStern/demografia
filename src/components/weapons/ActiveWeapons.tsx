import { useMemo } from "react";
import { buildWeaponRenderList } from "@/utils/weapons/weaponUtils";
import type { WeaponComponentRegistry } from "@/types";
import { useWeaponsStore } from "@/store/weaponsStore";
import { WeaponId } from "../../types";
import { ProjectileWeapon } from "./ProjectileWeapon";
import { NearestProjectileWeapon } from "./NearestProjectileWeapon";
import { BounceWeapon } from "./BounceWeapon";
import { OrbitWeapon } from "./OrbitWeapon";
import { ArcWeapon } from "./ArcWeapon";
import { RadialWeapon } from "./RadialWeapon";
import { MeleeSlashWeapon } from "./MeleeSlashWeapon";
import { AuraWeapon } from "./AuraWeapon";

const weaponComponentRegistry: WeaponComponentRegistry = {
  [WeaponId.Sabra]: NearestProjectileWeapon,
  [WeaponId.KeterChairs]: BounceWeapon,
  [WeaponId.Pitas]: ArcWeapon,
  [WeaponId.StarOfDavid]: ProjectileWeapon,
  [WeaponId.Crowbar]: MeleeSlashWeapon,
  [WeaponId.Amba]: AuraWeapon,
  [WeaponId.HolyCactus]: NearestProjectileWeapon,
  [WeaponId.NoFuture]: BounceWeapon,
  [WeaponId.BurekasOfDeath]: RadialWeapon,
  [WeaponId.ThousandEdge]: ProjectileWeapon,
  [WeaponId.Kaparot]: OrbitWeapon,
  [WeaponId.UnholySelichot]: OrbitWeapon,
};

export const ActiveWeapons = () => {
  const activeWeaponIds = useWeaponsStore((state) => state.activeWeapons);

  const renderList = useMemo(
    () =>
      buildWeaponRenderList({
        activeWeaponIds,
        registry: weaponComponentRegistry,
      }),
    [activeWeaponIds]
  );

  return (
    <>
      {renderList.map(({ key, Component, weaponId }) => (
        <Component key={key} weaponId={weaponId} />
      ))}
    </>
  );
};
