# Weapon Runtime

All weapon logic runs in the simulation, outside React. React components only draw.

## Flow

1. `GameLoop` calls `getWeaponManager().tick()` once per frame while the run is not paused.
2. The manager (`src/simulation/weapons/weaponManager.ts`) keeps one system per weapon the player holds and drops the system when the weapon is gone (for example after an evolution).
3. Each system works on game time (the sum of unpaused frame deltas), reads the world through `GameplayContext`, and either adds projectiles or hits enemies directly.

## Patterns

`src/data/config/weaponPatterns.ts` maps every `WeaponId` to a pattern. The compiler rejects a weapon without one.

| Pattern | System | What it does | Drawn by |
| --- | --- | --- | --- |
| `projectile_directional`, `_closest`, `_bounce`, `_arc`, `_radial` | `projectileSystem.ts` | Fires volleys into the projectile manager | `BatchedProjectileRenderer` |
| `melee_slash` | `meleeSlashSystem.ts` | Hits a box beside the player on each swing | `SlashView` |
| `aura` | `auraSystem.ts` | Hits everything in a circle around the player, per-enemy timer | `AuraView` |
| `orbital` | `orbitSystem.ts` | Orbiters circle the player and hit what they touch | `OrbitView` |

Area hits (slash, aura, orbit) share `hits.ts`, which damages enemies and breaks parking meters.

Projectiles themselves (movement, expiry, collision, bounce, arc) live in `src/simulation/projectileManager.ts`.

## Adding a weapon

- **Existing pattern:** add its stats to `weaponsConfig.ts` and one line to `weaponPatterns.ts`. No new code.
- **New pattern:** add a system in `src/simulation/weapons/`, register it in `weaponManager.ts`, and add a view in `src/components/weapons/WeaponViews.tsx` only if it draws something that is not a projectile.

## No physics engine

The game has no physics engine. Every collision is a distance or box check in the simulation: player movement is `stepPlayerPosition`, contact damage is in `enemyManager`, pickups and XP orbs measure their distance to the player.
