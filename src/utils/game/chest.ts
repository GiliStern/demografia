import { ItemKind, type UpgradeOption } from "@/types";

/**
 * What a chest offers out of a set of upgrade choices: when a weapon can
 * evolve, only the evolutions; otherwise the choices as they are.
 */
export const pickChestChoices = (choices: UpgradeOption[]): UpgradeOption[] => {
  const evolutions = choices.filter(
    (choice) => choice.kind === ItemKind.Weapon && Boolean(choice.evolvesFrom),
  );
  return evolutions.length > 0 ? evolutions : choices;
};
