import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  FLOATING_DAMAGE_FLOAT_SPEED,
  MAX_FLOATING_DAMAGE_NUMBERS,
  getFloatingDamageManager,
  getFloatingDamageOpacity,
} from "@/simulation/floatingDamageManager";

/** Keeps the numbers above every other overlay, as they have always been. */
const OVERLAY_Z_INDEX = 16777271;

const scratchPosition = new THREE.Vector3();

interface NumberElement {
  span: HTMLSpanElement;
  /** Serial of the slot content this span currently shows; 0 when hidden. */
  shownSerial: number;
}

function createOverlay(): { overlay: HTMLDivElement; numbers: NumberElement[] } {
  const overlay = document.createElement("div");
  Object.assign(overlay.style, {
    position: "absolute",
    top: "0",
    left: "0",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    pointerEvents: "none",
    userSelect: "none",
    zIndex: String(OVERLAY_Z_INDEX),
  });

  const numbers: NumberElement[] = [];
  for (let i = 0; i < MAX_FLOATING_DAMAGE_NUMBERS; i++) {
    const span = document.createElement("span");
    Object.assign(span.style, {
      position: "absolute",
      top: "0",
      left: "0",
      display: "none",
      whiteSpace: "nowrap",
      color: "red",
      fontSize: "14px",
      textShadow: "0 1px 2px rgba(0,0,0,0.8), 0 0 4px rgba(0,0,0,0.5)",
      willChange: "transform, opacity",
    });
    overlay.appendChild(span);
    numbers.push({ span, shownSerial: 0 });
  }
  return { overlay, numbers };
}

/**
 * FloatingDamageNumbers - Damage numbers that rise and fade over each hit.
 * One fixed pool of DOM nodes laid over the canvas, moved imperatively in a
 * single frame callback; hits never mount React components.
 */
export const FloatingDamageNumbers = () => {
  const gl = useThree((state) => state.gl);
  const numbersRef = useRef<NumberElement[]>([]);

  useEffect(() => {
    const parent = gl.domElement.parentElement;
    if (!parent) return;
    const { overlay, numbers } = createOverlay();
    parent.appendChild(overlay);
    numbersRef.current = numbers;
    return () => {
      numbersRef.current = [];
      overlay.remove();
    };
  }, [gl]);

  useFrame(({ camera, size }) => {
    const numbers = numbersRef.current;
    if (numbers.length === 0) return;

    // Wall-clock time: a number finishes its rise and fade even while paused.
    const now = performance.now() / 1000;
    const manager = getFloatingDamageManager();
    manager.expire(now);
    const slots = manager.getSlots();
    let cameraUpdated = false;

    for (let i = 0; i < numbers.length; i++) {
      const element = numbers[i]!;
      const slot = slots[i];

      if (!slot?.active) {
        if (element.shownSerial !== 0) {
          element.span.style.display = "none";
          element.shownSerial = 0;
        }
        continue;
      }

      if (!cameraUpdated) {
        camera.updateMatrixWorld();
        cameraUpdated = true;
      }

      const { span } = element;
      if (element.shownSerial !== slot.serial) {
        span.textContent = String(Math.round(slot.damage));
        span.style.display = "block";
        element.shownSerial = slot.serial;
      }

      const elapsed = now - slot.createdAt;
      scratchPosition
        .set(slot.x, slot.y + elapsed * FLOATING_DAMAGE_FLOAT_SPEED, 0)
        .project(camera);
      const screenX = (scratchPosition.x * 0.5 + 0.5) * size.width;
      const screenY = (-scratchPosition.y * 0.5 + 0.5) * size.height;
      span.style.transform = `translate3d(${screenX}px,${screenY}px,0) translate(-50%,-50%)`;
      span.style.opacity = String(getFloatingDamageOpacity(elapsed));
    }
  });

  return null;
};
