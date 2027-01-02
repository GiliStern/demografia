/**
 * Keeps an open tab from running an old build. A phone can hold the page in
 * memory for weeks, and GitHub Pages lets browsers cache index.html, so a
 * returning player may never load what was published since.
 *
 * Every build writes its id into `version.json` next to index.html. The page
 * fetches that file uncached and, when the id differs from its own, reloads
 * once with the id in the address, which no cache has seen before.
 */

const RELOAD_GUARD_KEY = "demografia-reloaded-for";

/** True when the published build is a different one from the running build. */
export const isNewerBuild = (running: string, published: unknown): boolean =>
  typeof published === "string" && published !== "" && published !== running;

/** The address to load a build from, whatever was cached for the old one. */
export const getFreshUrl = (href: string, build: string): string => {
  const url = new URL(href);
  url.searchParams.set("v", build);
  return url.toString();
};

export interface FreshBuildDeps {
  running: string;
  fetchPublished: () => Promise<unknown>;
  /** The build this tab already reloaded for; stops a reload loop. */
  getGuard: () => string | null;
  setGuard: (build: string) => void;
  reload: (build: string) => void;
}

/** Reloads into the published build when it is not the running one. */
export const reloadIfStale = async (deps: FreshBuildDeps): Promise<boolean> => {
  let published: unknown;
  try {
    published = await deps.fetchPublished();
  } catch {
    return false; // Offline or blocked: keep playing what we have.
  }
  if (!isNewerBuild(deps.running, published)) return false;
  const build = published as string;
  if (deps.getGuard() === build) return false;
  deps.setGuard(build);
  deps.reload(build);
  return true;
};

/** Loads the page again past every cache. Saved coins and scores stay. */
export const forceReload = (): void => {
  window.location.replace(
    getFreshUrl(window.location.href, Date.now().toString(36)),
  );
};

/**
 * Checks now and every time the tab comes back to the front. `canReload`
 * says whether a reload would cost the player nothing (no run in progress).
 */
export const watchForNewBuild = (canReload: () => boolean): void => {
  // The dev server has no version.json and reloads on its own.
  if (!import.meta.env.PROD) return;

  const check = () => {
    if (!canReload()) return;
    void reloadIfStale({
      running: APP_BUILD,
      fetchPublished: async () => {
        const response = await fetch(
          `${import.meta.env.BASE_URL}version.json?t=${Date.now()}`,
          { cache: "no-store" },
        );
        if (!response.ok) throw new Error(String(response.status));
        return ((await response.json()) as { build?: unknown }).build;
      },
      getGuard: () => sessionStorage.getItem(RELOAD_GUARD_KEY),
      setGuard: (build) => sessionStorage.setItem(RELOAD_GUARD_KEY, build),
      reload: (build) =>
        window.location.replace(getFreshUrl(window.location.href, build)),
    });
  };

  check();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
  });
  // A page restored from the back/forward cache does not run its scripts again.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) check();
  });
};
