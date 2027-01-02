import { styled } from "@linaria/react";
import { Pause, Skull } from "lucide-react";
import { usePlayerStore } from "@/store/playerStore";
import { useSessionStore } from "@/store/sessionStore";
import { useWeaponsStore } from "@/store/weaponsStore";
import { useBossStore } from "@/store/bossStore";
import { getEventWarning } from "@/utils/game/eventWarning";
import { icons } from "@/assets/assetPaths";
import { useMobileDetection } from "@/hooks/utils/useMobileDetection";
import { RelicCompass } from "./RelicCompass";
import { UI_STRINGS } from "@/data/config/ui";
import { getWeapon } from "@/data/config/weaponsNormalized";
import { getPassive } from "@/data/config/passivesNormalized";
import { formatTime } from "@/utils/format/time";
import { CoinCounter } from "../ui/CoinCounter";
import { IconSlot } from "../ui/IconSlot";
import { Meter } from "../ui/Meter";

const Layer = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  grid-template-rows: auto auto auto 1fr auto;
  grid-template-areas:
    "xp xp xp"
    "items timer stats"
    "boss boss boss"
    "status status status"
    "health health health";
  gap: calc(var(--px) * 3);
  padding: calc(var(--px) * 3);
  box-sizing: border-box;
  direction: rtl;
  pointer-events: none;
  text-shadow: var(--text-shadow);
`;

const XpRow = styled.div`
  grid-area: xp;
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 3);
`;

const LevelBadge = styled.div`
  flex-shrink: 0;
  padding: var(--px) calc(var(--px) * 3);
  background: var(--c-gold);
  color: var(--c-ink);
  box-shadow: 0 0 0 var(--px) var(--c-ink);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1;
  text-shadow: none;

  /* On a phone the HUD gives the screen back to the game. */
  @media (max-width: 768px) {
    padding: 2px calc(var(--px) * 2);
    font-size: var(--fs-sm);
  }
`;

const Items = styled.div`
  grid-area: items;
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 2);
`;

const ItemRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--px);
`;

const Timer = styled.div`
  grid-area: timer;
  font-size: var(--fs-lg);
  font-weight: 800;
  line-height: 1;
  direction: ltr;

  @media (max-width: 768px) {
    font-size: var(--fs-md);
  }
`;

const Stats = styled.div`
  grid-area: stats;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: calc(var(--px) * 2);
  text-shadow: none;
`;

const Kills = styled.div`
  display: inline-flex;
  align-items: center;
  gap: calc(var(--px) * 2);
  padding: var(--px) calc(var(--px) * 3);
  background: var(--c-inset);
  box-shadow: var(--frame-sunken);
  font-size: var(--fs-md);
  font-weight: 700;
  line-height: 1;
  direction: ltr;

  svg {
    width: 0.9em;
    height: 0.9em;
  }

  @media (max-width: 768px) {
    font-size: var(--fs-sm);
  }
`;

const PauseButton = styled.button`
  display: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  background: var(--c-panel);
  box-shadow: var(--frame-raised);
  cursor: pointer;
  pointer-events: auto;

  @media (max-width: 768px) {
    display: flex;
  }
`;

const Boss = styled.div`
  grid-area: boss;
  justify-self: center;
  width: min(560px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--px);
`;

const Status = styled.div`
  grid-area: status;
  justify-self: center;
  align-self: start;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 2);
`;

/** Goes up a few seconds before a boss or a swarm arrives. */
const Warning = styled.div`
  padding: var(--px) calc(var(--px) * 3);
  background: var(--c-gold);
  box-shadow: 0 0 0 var(--px) var(--c-ink);
  color: var(--c-ink);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1.2;
  animation: warning-blink 0.4s steps(2) infinite;

  @keyframes warning-blink {
    50% {
      background: var(--c-red);
      color: var(--c-text);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/** A relic was found, or the player got back up. */
const Notice = styled.div`
  padding: var(--px) calc(var(--px) * 3);
  background: var(--c-green);
  box-shadow: 0 0 0 var(--px) var(--c-ink);
  color: var(--c-ink);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1.2;
  text-shadow: none;
`;

const Revivals = styled.div`
  display: flex;
  justify-content: center;
  gap: var(--px);
  margin-bottom: var(--px);

  img {
    width: 20px;
    height: 20px;
  }
`;

/** Shown while the red light holds the enemies. */
const Frozen = styled.div`
  padding: var(--px) calc(var(--px) * 3);
  background: var(--c-red);
  box-shadow: 0 0 0 var(--px) var(--c-ink);
  color: var(--c-text);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1.2;
`;

const BossName = styled.span`
  color: var(--c-red-hi);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1;
`;

const Health = styled.div`
  grid-area: health;
  justify-self: center;
  width: min(420px, 100%);

  /* Leave room for the touch joystick. */
  @media (max-width: 768px) {
    width: min(280px, 100%);
    margin-bottom: calc(80px + env(safe-area-inset-bottom, 0px));
  }
`;

export const InGameHUD = () => {
  const currentHealth = usePlayerStore((state) => state.currentHealth);
  const maxHealth = usePlayerStore(
    (state) => state.getEffectivePlayerStats().maxHealth,
  );
  const level = useSessionStore((state) => state.level);
  const xp = useSessionStore((state) => state.xp);
  const nextLevelXp = useSessionStore((state) => state.nextLevelXp);
  // Whole seconds only: the raw timer changes every frame and would re-render the HUD 60x/s.
  const runSeconds = useSessionStore((state) => Math.floor(state.runTimer));
  const gold = useSessionStore((state) => state.gold);
  const killCount = useSessionStore((state) => state.killCount);
  const togglePause = useSessionStore((state) => state.togglePause);
  const activeWeapons = useWeaponsStore((state) => state.activeWeapons);
  const weaponLevels = useWeaponsStore((state) => state.weaponLevels);
  const activeItems = useWeaponsStore((state) => state.activeItems);
  const passiveLevels = useWeaponsStore((state) => state.passiveLevels);
  const bossName = useBossStore((state) => state.name);
  const bossHp = useBossStore((state) => state.hpRatio);
  const warning = useSessionStore((state) =>
    getEventWarning(state.stageId, state.runTimer),
  );
  const notice = useSessionStore((state) =>
    state.runTimer < state.noticeEndTime ? state.notice : null,
  );
  const revivalsLeft = useSessionStore((state) => state.revivalsLeft);
  const isMobile = useMobileDetection();
  const weaponSize = isMobile ? 30 : 44;
  const passiveSize = isMobile ? 24 : 36;
  const frozenSeconds = useSessionStore((state) =>
    Math.max(0, Math.ceil(state.freezeEndTime - state.runTimer)),
  );

  return (
    <Layer>
      <RelicCompass />
      <XpRow>
        <LevelBadge>
          {UI_STRINGS.common.level} {level}
        </LevelBadge>
        <Meter tone="xp" value={xp / nextLevelXp} height={isMobile ? 10 : 16} />
      </XpRow>

      <Items>
        <ItemRow>
          {activeWeapons.map((weaponId) => {
            const weapon = getWeapon(weaponId);
            return (
              <IconSlot
                key={weaponId}
                size={weaponSize}
                src={weapon?.spriteConfig.iconUrl}
                alt={weapon?.name_he ?? ""}
                badge={weaponLevels[weaponId] ?? 1}
              />
            );
          })}
        </ItemRow>
        <ItemRow>
          {activeItems.map((passiveId) => {
            const passive = getPassive(passiveId);
            return (
              <IconSlot
                key={passiveId}
                size={passiveSize}
                src={passive?.spriteConfig.iconUrl}
                alt={passive?.name_he ?? ""}
                badge={passiveLevels[passiveId] ?? 1}
              />
            );
          })}
        </ItemRow>
      </Items>

      <Timer>{formatTime(runSeconds)}</Timer>

      <Stats>
        <CoinCounter amount={gold} />
        <Kills aria-label={`${UI_STRINGS.game_over.kills}: ${killCount}`}>
          <Skull aria-hidden />
          <span>{killCount}</span>
        </Kills>
        <PauseButton
          type="button"
          onClick={togglePause}
          aria-label={UI_STRINGS.common.pause}
        >
          <Pause size={24} strokeWidth={3} />
        </PauseButton>
      </Stats>

      {bossName && (
        <Boss>
          <BossName>{bossName}</BossName>
          <Meter tone="health" value={bossHp} height={18} />
        </Boss>
      )}

      <Status>
        {warning && <Warning role="status">{warning}</Warning>}
        {notice && <Notice role="status">{notice}</Notice>}
        {frozenSeconds > 0 && (
          <Frozen>
            {UI_STRINGS.hud.frozen} {frozenSeconds}
          </Frozen>
        )}
      </Status>

      <Health>
        {revivalsLeft > 0 && (
          <Revivals aria-label={`${UI_STRINGS.hud.revivals}: ${revivalsLeft}`}>
            {Array.from({ length: revivalsLeft }, (_, index) => (
              <img key={index} src={icons.revival} alt="" aria-hidden />
            ))}
          </Revivals>
        )}
        <Meter
          tone="health"
          value={currentHealth / maxHealth}
          label={`${Math.ceil(currentHealth)} / ${Math.ceil(maxHealth)}`}
          height={isMobile ? 18 : 24}
        />
      </Health>
    </Layer>
  );
};
