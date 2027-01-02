import { useEffect, useRef } from "react";
import { styled } from "@linaria/react";
import { FLOOR_PICKUPS } from "@/data/config/floorPickups";
import { useFloorPickupsStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";
import { readCompass } from "@/utils/game/relicCompass";

const Marker = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  display: none;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  direction: ltr;
  font-size: var(--fs-xs);
  font-weight: 800;
  line-height: 1;
  color: var(--c-green);

  img {
    width: 28px;
    height: 28px;
  }
`;

const Arrow = styled.div`
  width: 0;
  height: 0;
  border-top: 8px solid transparent;
  border-bottom: 8px solid transparent;
  border-left: 14px solid var(--c-green);
  filter: drop-shadow(0 0 0 var(--c-ink)) drop-shadow(2px 2px 0 var(--c-ink));
`;

/** How far from the centre the arrows sit, as a share of the half screen. */
const ORBIT = 0.72;

/**
 * An arrow at the edge of the screen for every stage relic still lying on the
 * map, like the green arrows of Vampire Survivors. Moved every frame straight
 * on the DOM, so the HUD does not re-render with the player.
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
        const x = reading.x * ORBIT * (parent.clientWidth / 2);
        const y = reading.y * ORBIT * (parent.clientHeight / 2);
        marker.style.display = "flex";
        marker.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
        const arrow = marker.firstElementChild as HTMLElement | null;
        if (arrow) arrow.style.transform = `rotate(${reading.angle}deg)`;
        const label = marker.lastElementChild;
        if (label) label.textContent = `${Math.round(reading.distance)}`;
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
          <Arrow />
          <img
            src={FLOOR_PICKUPS[relic.pickupId].sprite_config?.textureUrl}
            alt=""
            aria-hidden
          />
          <span />
        </Marker>
      ))}
    </>
  );
};
