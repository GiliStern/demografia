import { TEL_AVIV_OBSTACLES } from "@/data/config/obstacles";
import { createObstacleField, type ObstacleField } from "./obstacles";

let field: ObstacleField | null = null;

/** The obstacle field of the current stage. */
export const getObstacleField = (): ObstacleField =>
  (field ??= createObstacleField(TEL_AVIV_OBSTACLES));
