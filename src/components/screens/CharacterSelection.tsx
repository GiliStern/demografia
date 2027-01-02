import { styled } from "@linaria/react";
import { ArrowRight } from "lucide-react";
import type { CharacterId } from "@/types";
import { CHARACTERS } from "@/data/config/characters";
import { getWeapon } from "@/data/config/weaponsNormalized";
import { UI_STRINGS } from "@/data/config/ui";
import { Button } from "../ui/Button";
import { IconSlot } from "../ui/IconSlot";
import { Screen } from "../ui/Screen";

interface CharacterSelectionProps {
  onSelectCharacter: (characterId: CharacterId) => void;
  onBack: () => void;
}

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: calc(var(--px) * 5);
  width: min(1000px, 100%);
  padding: var(--px);
  box-sizing: border-box;
`;

const Card = styled.button`
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 4);
  padding: calc(var(--px) * 3);
  border: 0;
  background: var(--c-panel);
  box-shadow: var(--frame-raised);
  text-align: start;
  cursor: pointer;
  touch-action: manipulation;

  &:hover,
  &:focus-visible {
    background: var(--c-panel-hi);
    outline: var(--px) solid var(--c-gold);
    outline-offset: var(--px);
  }

  &:active {
    transform: translateY(var(--px));
  }
`;

const Text = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--px);
`;

const Name = styled.span`
  color: var(--c-gold);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1;
`;

const Description = styled.span`
  color: var(--c-muted);
  font-size: var(--fs-xs);
`;

const StartingWeapon = styled.span`
  display: inline-flex;
  align-items: center;
  gap: calc(var(--px) * 2);
  font-size: var(--fs-xs);

  img {
    width: 20px;
    height: 20px;
    object-fit: contain;
  }
`;

export const CharacterSelection = ({
  onSelectCharacter,
  onBack,
}: CharacterSelectionProps) => (
  <Screen
    title={UI_STRINGS.character_select.title}
    footer={
      <Button onClick={onBack}>
        <ArrowRight aria-hidden /> {UI_STRINGS.common.back}
      </Button>
    }
  >
    <Grid>
      {Object.values(CHARACTERS).map((character) => {
        const weapon = getWeapon(character.starting_weapon_id);
        return (
          <Card
            key={character.id}
            type="button"
            onClick={() => onSelectCharacter(character.id)}
          >
            <IconSlot src={character.sprite_config.iconUrl} size={96} />
            <Text>
              <Name>{character.name_he}</Name>
              <Description>{character.description_he}</Description>
              {weapon && (
                <StartingWeapon>
                  {weapon.spriteConfig.iconUrl && (
                    <img src={weapon.spriteConfig.iconUrl} alt="" aria-hidden />
                  )}
                  {weapon.name_he}
                </StartingWeapon>
              )}
            </Text>
          </Card>
        );
      })}
    </Grid>
  </Screen>
);
