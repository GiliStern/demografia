import { icons } from "@/assets/assetPaths";
import { CHARACTERS } from "@/data/config/characters";
import { PASSIVES } from "@/data/config/passives";
import { UI_STRINGS } from "@/data/config/ui";
import type { UnlockReward } from "@/data/config/unlocks";
import { WEAPONS } from "@/data/config/weaponsConfig";

export interface RewardView {
  name: string;
  iconUrl: string | undefined;
}

/** The name and picture of what a quest opens. */
export const getRewardView = (reward: UnlockReward): RewardView => {
  switch (reward.kind) {
    case "character": {
      const character = CHARACTERS[reward.id];
      return {
        name: character.name_he,
        iconUrl: character.sprite_config.iconUrl,
      };
    }
    case "weapon": {
      const sprite = WEAPONS[reward.id].sprite_config;
      return {
        name: WEAPONS[reward.id].name_he,
        iconUrl: sprite.iconUrl ?? sprite.textureUrl,
      };
    }
    case "passive": {
      const sprite = PASSIVES[reward.id].sprite_config;
      return {
        name: PASSIVES[reward.id].name_he,
        iconUrl: sprite.iconUrl ?? sprite.textureUrl,
      };
    }
    case "feature":
      return { name: UI_STRINGS.menu.bestiary, iconUrl: icons.stickerAlbum };
  }
};
