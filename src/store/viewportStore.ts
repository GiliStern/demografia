import type { StoreCreator, ViewportStore } from "../types";

export const createViewportStore: StoreCreator<ViewportStore> = (set) => ({
  viewportBounds: null,

  // Called every frame: only publish when the viewport actually changed size.
  updateViewportBounds: (bounds) =>
    set((state) => {
      const current = state.viewportBounds;
      if (
        current === bounds ||
        (current &&
          bounds &&
          current.width === bounds.width &&
          current.height === bounds.height &&
          current.halfWidth === bounds.halfWidth &&
          current.halfHeight === bounds.halfHeight)
      ) {
        return state;
      }
      return { viewportBounds: bounds };
    }),
});
