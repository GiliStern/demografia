import { Fragment } from "react";
import { styled } from "@linaria/react";
import { UI_STRINGS } from "@/data/config/ui";
import { getPassive } from "@/data/config/passivesNormalized";
import { getWeapon } from "@/data/config/weaponsNormalized";
import { usePlayerStore } from "@/store/playerStore";
import { useSessionStore } from "@/store/sessionStore";
import { useWeaponsStore } from "@/store/weaponsStore";
import { getStatRows } from "@/utils/player/statView";
import { Button } from "../ui/Button";
import { IconSlot } from "../ui/IconSlot";
import { OptionsPanel } from "../ui/OptionsPanel";
import { Panel, Title } from "../ui/Panel";
import { Screen } from "../ui/Screen";

const Layout = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: flex-start;
  gap: calc(var(--px) * 5);
  width: min(900px, 100%);
`;

const Box = styled(Panel)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 4);
  flex: 1 1 320px;
  max-width: 440px;
  padding: calc(var(--px) * 4);
`;

const Heading = styled.h2`
  margin: 0;
  color: var(--c-gold);
  font-size: var(--fs-md);
  font-weight: 800;
`;

const Stats = styled.div`
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--px) calc(var(--px) * 5);
  width: 100%;
  font-size: var(--fs-xs);
`;

const StatValue = styled.span`
  direction: ltr;
  text-align: end;
  font-weight: 700;
`;

const Items = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--px);
`;

const Buttons = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: calc(var(--px) * 3);
  width: 100%;
`;

/** The pause screen: carry on or leave, the build so far, and the settings. */
export const PauseMenu = () => {
  const resumeGame = useSessionStore((state) => state.resumeGame);
  const resetToMainMenu = useSessionStore((state) => state.resetToMainMenu);
  const revivalsLeft = useSessionStore((state) => state.revivalsLeft);
  const stats = usePlayerStore((state) => state.getEffectivePlayerStats());
  const { activeWeapons, weaponLevels, activeItems, passiveLevels } =
    useWeaponsStore();

  return (
    <Screen overlay focusKey="pause">
      <Title data-size="md">{UI_STRINGS.common.paused}</Title>
      <Layout>
        <Box>
          <Buttons>
            <Button tone="primary" size="lg" onClick={resumeGame}>
              {UI_STRINGS.common.resume}
            </Button>
            <Button onClick={resetToMainMenu}>
              {UI_STRINGS.common.main_menu}
            </Button>
          </Buttons>
          <Heading>{UI_STRINGS.options.title}</Heading>
          <OptionsPanel />
        </Box>
        <Box>
          <Heading>{UI_STRINGS.stats.title}</Heading>
          <Items>
            {activeWeapons.map((weaponId) => (
              <IconSlot
                key={weaponId}
                size={44}
                src={getWeapon(weaponId)?.spriteConfig.iconUrl}
                alt={getWeapon(weaponId)?.name_he ?? ""}
                badge={weaponLevels[weaponId] ?? 1}
              />
            ))}
            {activeItems.map((passiveId) => (
              <IconSlot
                key={passiveId}
                size={44}
                src={getPassive(passiveId)?.spriteConfig.iconUrl}
                alt={getPassive(passiveId)?.name_he ?? ""}
                badge={passiveLevels[passiveId] ?? 1}
              />
            ))}
          </Items>
          <Stats>
            {getStatRows(stats).map((row) => (
              <Fragment key={row.key}>
                <span>{row.label}</span>
                <StatValue>{row.value}</StatValue>
              </Fragment>
            ))}
            <span>{UI_STRINGS.stats.revivals}</span>
            <StatValue>{revivalsLeft}</StatValue>
          </Stats>
        </Box>
      </Layout>
    </Screen>
  );
};
