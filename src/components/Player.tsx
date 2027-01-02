import { Sprite } from "./Sprite";
import { getCharacter } from "../data/config/charactersNormalized";
import { useSessionStore } from "@/store/sessionStore";
import { usePlayerBehavior } from "../hooks/entities/usePlayerBehavior";

export const Player = () => {
  const selectedCharacterId = useSessionStore(
    (state) => state.selectedCharacterId,
  );
  const charData = getCharacter(selectedCharacterId);
  const { groupRef, isFacingLeft, frameIndex } = usePlayerBehavior();

  if (!charData) return null;

  return (
    <group ref={groupRef}>
      <Sprite
        {...charData.spriteConfig}
        index={frameIndex}
        flipX={isFacingLeft}
      />
    </group>
  );
};
