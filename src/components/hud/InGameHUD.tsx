import { styled } from "@linaria/react";
import { Pause, Skull } from "lucide-react";
import { usePlayerStore } from "@/store/playerStore";
import { useSessionStore } from "@/store/sessionStore";
import { useWeaponsStore } from "@/store/weaponsStore";
import { useBossStore } from "@/store/bossStore";
import { getEventWarning } from "@/utils/game/eventWarning";
import { WaveId } from "@/data/config/waves";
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
`;

const PauseButton = styled.button`
  display: none;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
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
    getEventWarning(WaveId.TelAviv, state.runTimer),
  );
  const frozenSeconds = useSessionStore((state) =>
    Math.max(0, Math.ceil(state.freezeEndTime - state.runTimer)),
  );

  return (
    <Layer>
      <XpRow>
        <LevelBadge>
          {UI_STRINGS.common.level} {level}
        </LevelBadge>
        <Meter tone="xp" value={xp / nextLevelXp} height={16} />
      </XpRow>

      <Items>
        <ItemRow>
          {activeWeapons.map((weaponId) => {
            const weapon = getWeapon(weaponId);
            return (
              <IconSlot
                key={weaponId}
                size={44}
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
                size={36}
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
        {frozenSeconds > 0 && (
          <Frozen>
            {UI_STRINGS.hud.frozen} {frozenSeconds}
          </Frozen>
        )}
      </Status>

      <Health>
        <Meter
          tone="health"
          value={currentHealth / maxHealth}
          label={`${Math.ceil(currentHealth)} / ${Math.ceil(maxHealth)}`}
          height={24}
        />
      </Health>
    </Layer>
  );
};
