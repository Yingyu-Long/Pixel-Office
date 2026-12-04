import {
  BASE_WORLD_W,
  TERRACE_WORLD_W,
  WORLD_W,
  WORLD_H,
  getWorldW,
  isTerraceUnlocked,
  setTerraceUnlocked,
  AVATAR_OPTIONS,
  FURNITURE_SPECS,
  DESKS,
  COLLIDERS,
  ZONES,
  LAYOUT_EXTRAS,
  createDefaultDecor,
} from "./config.js";
import {
  isBlocked,
  resolveMovement,
  computePath,
  detectInteraction,
  getDaylightInfo,
  applyLayout,
  hitTestLayout,
} from "./physics.js";
import { drawAvatarSprite, drawAvatarPreview } from "./avatar/sprite.js";
import { drawFurnitureItem, drawFurniturePreview } from "./furniture/index.js";
import { OfficeRenderer } from "./renderer/office-renderer.js";

export const OfficeWorld = {
  get WORLD_W() {
    return getWorldW();
  },
  BASE_WORLD_W,
  TERRACE_WORLD_W,
  WORLD_H,
  getWorldW,
  isTerraceUnlocked,
  setTerraceUnlocked,
  AVATAR_OPTIONS,
  FURNITURE_SPECS,
  DESKS,
  COLLIDERS,
  ZONES,
  LAYOUT_EXTRAS,
  OfficeRenderer,
  drawAvatarSprite,
  drawAvatarPreview,
  drawFurnitureItem,
  drawFurniturePreview,
  isBlocked,
  resolveMovement,
  computePath,
  detectInteraction,
  getDaylightInfo,
  applyLayout,
  hitTestLayout,
  createDefaultDecor,
};

if (typeof window !== "undefined") {
  window.OfficeWorld = OfficeWorld;
}

export default OfficeWorld;
export {
  BASE_WORLD_W,
  TERRACE_WORLD_W,
  WORLD_W,
  WORLD_H,
  getWorldW,
  isTerraceUnlocked,
  setTerraceUnlocked,
  AVATAR_OPTIONS,
  FURNITURE_SPECS,
  DESKS,
  COLLIDERS,
  ZONES,
  LAYOUT_EXTRAS,
  OfficeRenderer,
  drawAvatarSprite,
  drawAvatarPreview,
  drawFurnitureItem,
  drawFurniturePreview,
  isBlocked,
  resolveMovement,
  computePath,
  detectInteraction,
  getDaylightInfo,
  applyLayout,
  hitTestLayout,
  createDefaultDecor,
};
