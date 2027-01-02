import { useEffect, useRef } from "react";
import { styled } from "@linaria/react";
import { FLOOR_PICKUPS } from "@/data/config/floorPickups";
import { UI_STRINGS } from "@/data/config/ui";
import { useFloorPickupsStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";
import { placeOnScreenEdge, readCompass } from "@/utils/game/relicCompass";

/** Edge length of the badge that holds the relic's picture, in px. */
const BADGE = 52;
/** How far from the badge centre the arrow head sits, in px. */
const ARROW_ORBIT = 44;

const Marker = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  width: ${BADGE}px;
  height: ${BADGE}px;
  display: none;
  direction: ltr;

  @keyframes relic-pulse {
    50% {
      box-shadow:
        0 0 0 3px var(--c-ink),
        0 0 0 6px var(--c-gold-hi),
        0 0 18px 8px rgba(255, 200, 61, 0.55);
    }
  }
`;

const Badge = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--c-ink);
  box-shadow:
    0 0 0 3px var(--c-ink),
    0 0 0 6px var(--c-gold),
    0 0 10px 4px rgba(0, 0, 0, 0.5);
  animation: relic-pulse 1.4s ease-in-out infinite;

  img {
    width: 36px;
    height: 36px;
    image-rendering: pixelated;
  }
`;

/** Rotated as a whole; the head sits out on its right-hand side. */
const ArrowArm = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  filter: drop-shadow(0 0 0 var(--c-ink)) drop-shadow(0 2px 0 var(--c-ink))
    drop-shadow(0 -2px 0 var(--c-ink)) drop-shadow(2px 0 0 var(--c-ink))
    drop-shadow(-2px 0 0 var(--c-ink));

  &::after {
    content: "";
    position: absolute;
    left: ${ARROW_ORBIT - 10}px;
    top: -13px;
    width: 20px;
    height: 26px;
    background: var(--c-gold);
    clip-path: polygon(0 0, 100% 50%, 0 100%);
  }
`;

const Distance = styled.span`
  position: absolute;
  top: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--c-ink);
  box-shadow: 0 0 0 2px var(--c-gold);
  color: #fff;
  font-size: var(--fs-xs);
  font-weight: 800;
  line-height: 1.1;
  white-space: nowrap;
  direction: rtl;
`;

/** Room kept clear at each screen edge, in px (the top holds the HUD). */
const INSET = { x: 64, top: 130, bottom: 120 };

/**
 * A badge at the edge of the screen for every stage relic still lying on the
 * map: its picture, an arrow towards it and how far it is. Moved every frame
 * straight on the DOM, so the HUD does not re-render with the player.
 */
export const RelicCompass = () => {
  const pickups = useFloorPickupsStore((state) => state.floorPickupsMap);
  const relics = Array.from(pickups.values()).filter(
    (pickup) => FLOOR_PICKUPS[pickup.pickupId]?.isRelic,
  );
  const markers = useRef(new Map<string, HTMLDivElement>());

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = requestAnimationFrame(update);
      const player = usePlayerStore.getState().playerPosition;
      for (const relic of relics) {
        const marker = markers.current.get(relic.id);
        const parent = marker?.parentElement;
        if (!marker || !parent) continue;
        const reading = readCompass(player, relic.position);
        if (!reading) {
          marker.style.display = "none";
          continue;
        }
        const spot = placeOnScreenEdge(
          reading,
          parent.clientWidth,
          parent.clientHeight,
          INSET,
        );
        marker.style.display = "block";
        marker.style.transform = `translate(-50%, -50%) translate(${spot.x}px, ${spot.y}px)`;
        const arrow = marker.querySelector<HTMLElement>("[data-arrow]");
        if (arrow) arrow.style.transform = `rotate(${reading.angle}deg)`;
        const label = marker.querySelector<HTMLElement>("[data-distance]");
        if (label) {
          label.textContent = `${Math.round(reading.distance)} ${UI_STRINGS.hud.relic_distance_unit}`;
        }
      }
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [relics]);

  return (
    <>
      {relics.map((relic) => (
        <Marker
          key={relic.id}
          ref={(element) => {
            if (element) markers.current.set(relic.id, element);
            else markers.current.delete(relic.id);
          }}
        >
          <ArrowArm data-arrow />
          <Badge>
            <img
              src={FLOOR_PICKUPS[relic.pickupId].sprite_config?.textureUrl}
              alt=""
              aria-hidden
            />
          </Badge>
          <Distance data-distance />
        </Marker>
      ))}
    </>
  );
};
