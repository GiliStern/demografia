import { bg } from "../../assets/assetPaths";
import { RelicId } from "./unlocks";
import { FloorPickupId } from "../../types";
import { JERUSALEM_STAGE_ID } from "./stageIds";
import { WaveId } from "./waves";

export interface StageRelic {
  relicId: RelicId;
  pickupId: FloorPickupId;
  /** Where it waits, in world units from the starting point. */
  position: { x: number; y: number };
}

export interface Stage {
  id: string;
  name_he: string;
  description_he: string;
  imageUrl?: string;
  /** The waves it plays; a stage without any is still being built. */
  waveId?: WaveId;
  /** One-time finds far from the start, pointed at by an arrow on screen. */
  relics: StageRelic[];
}

export const STAGES: readonly Stage[] = [
  {
    id: WaveId.TelAviv,
    name_he: "תל אביב",
    description_he: "חתולי רחוב, היפסטרים, קורקינטים ועבודות הרכבת הקלה.",
    imageUrl: bg.telAvivLoop,
    waveId: WaveId.TelAviv,
    relics: [
      {
        relicId: RelicId.StickerAlbum,
        pickupId: FloorPickupId.StickerAlbum,
        // About a minute's walk through the crowd.
        position: { x: -130, y: 95 },
      },
      {
        relicId: RelicId.MitzvahTank,
        pickupId: FloorPickupId.MitzvahTank,
        // About two minutes' walk.
        position: { x: 260, y: -190 },
      },
    ],
  },
  {
    id: JERUSALEM_STAGE_ID,
    name_he: "ירושלים",
    description_he: "בקרוב.",
    relics: [],
  },
];

export const getStage = (waveId: WaveId): Stage | undefined =>
  STAGES.find((stage) => stage.waveId === waveId);

export const getRelicByPickup = (
  pickupId: FloorPickupId,
): StageRelic | undefined =>
  STAGES.flatMap((stage) => stage.relics).find(
    (relic) => relic.pickupId === pickupId,
  );
