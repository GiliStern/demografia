/**
 * "Add to home screen". Chrome and Edge hand the page an install prompt it may
 * show later from a button; Safari on iOS has no such thing, so there the
 * button explains where the share menu hides it.
 */

/** The event Chrome fires when the page can be installed. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallMode = "prompt" | "ios" | "none";

/** What the install button should do on this device, if anything. */
export const getInstallMode = (device: {
  hasPrompt: boolean;
  isStandalone: boolean;
  isIos: boolean;
}): InstallMode => {
  if (device.isStandalone) return "none"; // Already running as an app.
  if (device.hasPrompt) return "prompt";
  return device.isIos ? "ios" : "none";
};

/** iPhones and iPads, including iPadOS that calls itself a Mac. */
export const isIosDevice = (userAgent: string, maxTouchPoints: number) =>
  /iPhone|iPad|iPod/.test(userAgent) ||
  (userAgent.includes("Macintosh") && maxTouchPoints > 1);

let pending: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Starts listening. Call before React mounts: the event fires early, once. */
export const watchInstallPrompt = (): void => {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // Keep it for our own button.
    pending = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    pending = null;
    notify();
  });
};

export const subscribeInstall = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const readInstallMode = (): InstallMode =>
  typeof window === "undefined"
    ? "none"
    : getInstallMode({
        hasPrompt: pending !== null,
        isStandalone:
          window.matchMedia("(display-mode: standalone)").matches ||
          (navigator as { standalone?: boolean }).standalone === true,
        isIos: isIosDevice(navigator.userAgent, navigator.maxTouchPoints),
      });

/** Shows the browser's install dialog. The prompt can be used only once. */
export const promptInstall = async (): Promise<void> => {
  const event = pending;
  if (!event) return;
  pending = null;
  await event.prompt();
  await event.userChoice;
  notify();
};
