import { BOSSES } from "@/data/config/bosses";
import { ENEMIES } from "@/data/config/enemies";
import { MINIBOSSES } from "@/data/config/minibosses";
import { SWARMS } from "@/data/config/swarms";
import { UI_STRINGS } from "@/data/config/ui";
import type { WaveId } from "@/data/config/waves";
import { getDueBosses } from "@/simulation/bossSystem";
import { getDueMinibosses } from "@/utils/entities/miniboss";
import { getDueSwarms } from "@/utils/entities/swarm";

/** How long before an event its warning goes up. */
export const EVENT_WARNING_SECONDS = 3;

/**
 * The warning to show at `time`: what arrives within the next few seconds.
 * A boss outranks a miniboss, which outranks a swarm; a flock of birds gets
 * no warning. Null when nothing is about to happen.
 */
export const getEventWarning = (
  stage: WaveId,
  time: number,
  lead = EVENT_WARNING_SECONDS,
): string | null => {
  const until = time + lead;
  const strings = UI_STRINGS.warnings;

  const boss = getDueBosses(BOSSES[stage], time, until)[0];
  if (boss) return `${strings.boss}: ${boss.nameHe}`;

  const miniboss = getDueMinibosses(MINIBOSSES[stage], time, until)[0];
  if (miniboss) {
    return `${strings.miniboss}: ${ENEMIES[miniboss.enemyId].name_he}`;
  }

  // A flock of birds arrives unannounced.
  const swarm = getDueSwarms(SWARMS[stage], time, until).find(
    (due) => due.kind !== "flyby",
  );
  if (swarm) {
    const name = swarm.nameHe ?? ENEMIES[swarm.enemyId].name_he;
    const label = {
      ring: strings.swarm,
      flyby: strings.flock,
      wall: strings.wall,
      charge: strings.charge,
    }[swarm.kind];
    return `${label}: ${name}`;
  }

  return null;
};
