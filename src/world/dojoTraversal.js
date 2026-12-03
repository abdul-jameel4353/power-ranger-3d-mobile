// Lightweight arcade-style collision and walkable-height map for the uploaded dojo.
// Coordinates match the GLB's gameplay placement: yaw +90°, 13.5 world units tall,
// centered at (0, 0, -22). The ramp zones follow its visible staircases.
const DECK_Y = 1.66;
const INTERIOR_Y = 1.56;
const PLAYER_RADIUS = 0.42;
const PLAYER_HEIGHT = 2.45;
const MAX_STEP_UP = 0.44;
const MAX_SUBSTEP = 0.14;

const DECK = { minX: -4.74, maxX: 4.74, minZ: -24.2, maxZ: -16.73 };
const INTERIOR = { minX: -3.42, maxX: 3.42, minZ: -24.0, maxZ: -18.48 };
const FRONT_STAIRS = { minX: -1.05, maxX: 1.05, minZ: -16.90, maxZ: -14.27 };
const LEFT_STAIRS = { minX: -7.24, maxX: -4.62, minZ: -23.20, maxZ: -21.65 };
const RIGHT_STAIRS = { minX: 4.62, maxX: 7.24, minZ: -23.20, maxZ: -21.65 };

// Simplified colliders for the first-floor shell, doorway opening, and raised platform edge.
// Door panels themselves are hidden on the gameplay copy of the GLB.
const SOLIDS = [
  // Main facade: leave the centered doorway open.
  { minX: -4.02, maxX: -1.18, minZ: -18.80, maxZ: -18.42, minY: 1.42, maxY: 5.55 },
  { minX: 1.18, maxX: 4.02, minZ: -18.80, maxZ: -18.42, minY: 1.42, maxY: 5.55 },
  // Side walls and rear wall of the interior.
  { minX: -4.02, maxX: -3.68, minZ: -24.22, maxZ: -18.46, minY: 1.42, maxY: 5.55 },
  { minX: 3.68, maxX: 4.02, minZ: -24.22, maxZ: -18.46, minY: 1.42, maxY: 5.55 },
  { minX: -4.02, maxX: 4.02, minZ: -24.24, maxZ: -23.92, minY: 1.42, maxY: 5.55 },

  // Raised foundation: block walking underneath it from ground level.
  { minX: -4.90, maxX: -4.56, minZ: -24.30, maxZ: -23.68, minY: 0, maxY: 1.54 },
  { minX: -4.90, maxX: -4.56, minZ: -21.18, maxZ: -16.62, minY: 0, maxY: 1.54 },
  { minX: 4.56, maxX: 4.90, minZ: -24.30, maxZ: -23.68, minY: 0, maxY: 1.54 },
  { minX: 4.56, maxX: 4.90, minZ: -21.18, maxZ: -16.62, minY: 0, maxY: 1.54 },
  // Front edge has a gap only where the broad central staircase meets the porch.
  { minX: -4.90, maxX: -1.56, minZ: -16.94, maxZ: -16.60, minY: 0, maxY: 1.54 },
  { minX: 1.56, maxX: 4.90, minZ: -16.94, maxZ: -16.60, minY: 0, maxY: 1.54 },
  // Rear foundation edge.
  { minX: -4.90, maxX: 4.90, minZ: -24.42, maxZ: -24.12, minY: 0, maxY: 1.54 }
];

function contains(rect, x, z) {
  return x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;
}

function rampHeight(progress) {
  return DECK_Y * Math.max(0, Math.min(1, progress));
}

export function getDojoWalkHeight(x, z) {
  // Interior first: the mat/floor sits just below the outside porch deck.
  if (contains(INTERIOR, x, z)) return INTERIOR_Y;
  if (contains(DECK, x, z)) return DECK_Y;

  if (contains(FRONT_STAIRS, x, z)) {
    return rampHeight((FRONT_STAIRS.maxZ - z) / (FRONT_STAIRS.maxZ - FRONT_STAIRS.minZ));
  }
  if (contains(LEFT_STAIRS, x, z)) {
    return rampHeight((x - LEFT_STAIRS.minX) / (LEFT_STAIRS.maxX - LEFT_STAIRS.minX));
  }
  if (contains(RIGHT_STAIRS, x, z)) {
    return rampHeight((RIGHT_STAIRS.maxX - x) / (RIGHT_STAIRS.maxX - RIGHT_STAIRS.minX));
  }
  return 0;
}

function intersectsWall(x, z, footY, wall) {
  const closestX = Math.max(wall.minX, Math.min(wall.maxX, x));
  const closestZ = Math.max(wall.minZ, Math.min(wall.maxZ, z));
  const dx = x - closestX;
  const dz = z - closestZ;
  const horizontalHit = dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS;
  const verticalHit = footY < wall.maxY && footY + PLAYER_HEIGHT > wall.minY;
  return horizontalHit && verticalHit;
}

function intersectsTree(x, z, footY, tree) {
  const dx = x - tree.x;
  const dz = z - tree.z;
  const combinedRadius = PLAYER_RADIUS + (tree.radius ?? 0.46);
  const horizontalHit = dx * dx + dz * dz < combinedRadius * combinedRadius;
  const baseY = tree.baseY ?? 0;
  const topY = baseY + (tree.height ?? 5.5);
  const verticalHit = footY < topY && footY + PLAYER_HEIGHT > baseY;
  return horizontalHit && verticalHit;
}

function canOccupy(x, z, currentY, dojoActive, treeColliders) {
  const nextY = dojoActive ? getDojoWalkHeight(x, z) : 0;
  if (dojoActive && nextY - currentY > MAX_STEP_UP) return false;
  if (dojoActive && SOLIDS.some((solid) => intersectsWall(x, z, nextY, solid))) return false;
  if (treeColliders.some((tree) => intersectsTree(x, z, nextY, tree))) return false;
  return true;
}

/** Move on a stage with optional Dojo walls/ramps and solid sakura trunks. */
export function moveOnStage(x, z, dx, dz, { dojoActive = false, treeColliders = [] } = {}) {
  let y = dojoActive ? getDojoWalkHeight(x, z) : 0;
  const distance = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(distance / MAX_SUBSTEP));
  const stepX = dx / steps;
  const stepZ = dz / steps;

  for (let i = 0; i < steps; i++) {
    const nextX = x + stepX;
    const nextZ = z + stepZ;
    if (canOccupy(nextX, nextZ, y, dojoActive, treeColliders)) {
      x = nextX;
      z = nextZ;
      y = dojoActive ? getDojoWalkHeight(x, z) : 0;
      continue;
    }

    // If a diagonal step hits a wall or trunk, try each axis for natural sliding.
    if (canOccupy(nextX, z, y, dojoActive, treeColliders)) {
      x = nextX;
      y = dojoActive ? getDojoWalkHeight(x, z) : 0;
    }
    if (canOccupy(x, nextZ, y, dojoActive, treeColliders)) {
      z = nextZ;
      y = dojoActive ? getDojoWalkHeight(x, z) : 0;
    }
  }

  return { x, y, z };
}

/** Backwards-compatible helper used by the Dojo traversal tests. */
export function moveOnDojo(x, z, dx, dz, treeColliders = []) {
  return moveOnStage(x, z, dx, dz, { dojoActive: true, treeColliders });
}
