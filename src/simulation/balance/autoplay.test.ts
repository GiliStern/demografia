import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PermanentUpgradeId } from "@/data/config/permanentUpgrades";
import { autoplay, type AutoplayResult } from "./autoplay";

/** `new` or `shop`: which player to report on. Unset in a normal test run. */
const REPORT = process.env.BALANCE;
const REPORT_FILE = process.env.BALANCE_OUT ?? "balance-report.txt";
const RUNS = Number(process.env.BALANCE_RUNS ?? 12);

/** A player a good few runs in. */
const SHOP = {
  [PermanentUpgradeId.Might]: 5,
  [PermanentUpgradeId.MaxHealth]: 3,
  [PermanentUpgradeId.Armor]: 3,
  [PermanentUpgradeId.Cooldown]: 2,
  [PermanentUpgradeId.MoveSpeed]: 2,
  [PermanentUpgradeId.Recovery]: 3,
  [PermanentUpgradeId.Area]: 2,
  [PermanentUpgradeId.Amount]: 1,
  [PermanentUpgradeId.Revival]: 1,
};

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

/** One line per minute: the median of every run still going at that time. */
const writeReport = (name: string, results: AutoplayResult[]) => {
  const ends = results.map((run) => run.seconds).sort((a, b) => a - b);
  const won = results.filter((run) => run.won).length;
  const lines = [`== ${name}: ends ${ends.join(" ")} | won ${won}/${results.length}`];
  const times = [15, 30, 45, 60, 90, 120, 150, 180, 210, 240, 300, 360, 420, 480, 540, 600, 660, 720, 840];
  for (const t of times) {
    const at = results.flatMap(
      (run) => run.samples.find((sample) => Math.abs(sample.t - t) <= 1) ?? [],
    );
    if (at.length === 0) break;
    const kinds = new Set(at.flatMap((sample) => sample.kinds));
    lines.push(
      [
        `${String(t).padStart(3)}s`,
        `alive ${at.length}`,
        `lvl ${median(at.map((s) => s.level))}`,
        `kills ${median(at.map((s) => s.kills))}`,
        `hp ${Math.round(median(at.map((s) => s.health)) * 100)}%`,
        `enemies ${median(at.map((s) => s.enemies))}`,
        `screen ${median(at.map((s) => s.onScreen))}`,
        [...kinds].join(","),
      ].join(" | "),
    );
  }
  writeFileSync(REPORT_FILE, `${lines.join("\n")}\n`);
};

describe("headless player", () => {
  it("plays the first minute: kills, levels up and survives", () => {
    const run = autoplay({ maxSeconds: 60 });
    const last = run.samples[run.samples.length - 1]!;
    expect(run.died).toBe(false);
    expect(last.kills).toBeGreaterThan(20);
    expect(last.level).toBeGreaterThan(1);
  });

  // BALANCE=new BALANCE_OUT=report.txt vitest --run src/simulation/balance
  it.runIf(REPORT)(
    "writes a balance report",
    () => {
      const upgradeRanks = REPORT === "shop" ? SHOP : {};
      const results = Array.from({ length: RUNS }, (_, index) =>
        autoplay({ seed: index + 1, upgradeRanks }),
      );
      writeReport(REPORT ?? "", results);
    },
    120_000,
  );
});
