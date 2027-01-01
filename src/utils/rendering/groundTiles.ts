/**
 * Ground tile set: a horizontal atlas of equally sized tiles that all share the
 * same edges, so any tile can sit next to any other. Tile 0 is the plain one.
 */
export interface GroundTileSet {
  /** Number of tiles in the atlas row. */
  tileCount: number;
  /** Width/height of one tile in atlas pixels. */
  tilePixels: number;
  /** World units covered by one tile. */
  tileWorldSize: number;
  /** Share of cells that show the plain tile (0..1). */
  plainWeight: number;
}

export const TEL_AVIV_GROUND: GroundTileSet = {
  tileCount: 10,
  tilePixels: 128,
  tileWorldSize: 2.56,
  plainWeight: 0.82,
};

/** Stable pseudo-random value in [0, 1) for a grid cell. Mirrors the GLSL hash. */
export const hashCell = (cellX: number, cellY: number): number => {
  const fract = (v: number) => v - Math.floor(v);
  let px = fract(cellX * 0.1031);
  let py = fract(cellY * 0.1030);
  let pz = fract(cellX * 0.0973);
  const d = px * (py + 33.33) + py * (pz + 33.33) + pz * (px + 33.33);
  px += d;
  py += d;
  pz += d;
  return fract((px + py) * pz);
};

/** Which tile of the set a cell shows, given its random value. */
export const pickTileIndex = (
  randomValue: number,
  { tileCount, plainWeight }: Pick<GroundTileSet, "tileCount" | "plainWeight">,
): number => {
  if (tileCount <= 1 || randomValue < plainWeight) return 0;
  const decorated = tileCount - 1;
  const t = (randomValue - plainWeight) / (1 - plainWeight);
  return Math.min(tileCount - 1, 1 + Math.floor(t * decorated));
};

export const GROUND_TILE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xy;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const GROUND_TILE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uTileCount;
  uniform float uTileSize;
  uniform float uTilePixels;
  uniform float uPlainWeight;
  varying vec2 vWorld;

  float hashCell(vec2 cell) {
    vec3 p = fract(vec3(cell.x, cell.y, cell.x) * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec2 t = vWorld / uTileSize;
    vec2 cell = floor(t);
    vec2 f = fract(t);

    float h = hashCell(cell);
    float idx = 0.0;
    if (h >= uPlainWeight && uTileCount > 1.0) {
      float k = (h - uPlainWeight) / (1.0 - uPlainWeight);
      idx = min(uTileCount - 1.0, 1.0 + floor(k * (uTileCount - 1.0)));
    }

    // Stay half a texel inside the tile so neighbours in the atlas never bleed in.
    float halfTexel = 0.5 / uTilePixels;
    f = clamp(f, halfTexel, 1.0 - halfTexel);

    gl_FragColor = texture2D(uAtlas, vec2((idx + f.x) / uTileCount, f.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
