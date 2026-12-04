import * as THREE from 'three';

const RIGGED_RANGER_JOINTS = [
  'DEF-spine', 'DEF-spine001', 'DEF-spine002',
  'DEF-upper_armL', 'DEF-forearmL', 'DEF-handL',
  'DEF-upper_armR', 'DEF-forearmR', 'DEF-handR',
  'DEF-thighL', 'DEF-shinL', 'DEF-footL',
  'DEF-thighR', 'DEF-shinR', 'DEF-footR'
];

const PROCEDURAL_RANGER_JOINTS = [
  'hips', 'torso', 'headGroup',
  'leftArmPivot', 'rightArmPivot',
  'leftLegPivot', 'rightLegPivot', 'weaponGroup'
];

const clamp = THREE.MathUtils.clamp;
const AXES = ['x', 'y', 'z'];

/** Return an impact only when a meaningful fraction of a movement step was blocked. */
export function getBlockedMoveImpact(dx, dz, actualDx, actualDz) {
  const requested = Math.hypot(dx, dz);
  if (requested < 0.06) return null;
  const actual = Math.hypot(actualDx, actualDz);
  const blocked = Math.max(0, requested - actual);
  if (blocked < Math.max(0.055, requested * 0.55)) return null;
  return {
    x: dx / requested,
    z: dz / requested,
    strength: clamp(blocked / requested, 0.55, 1)
  };
}

function gravityTorqueFor(name) {
  const lower = name.toLowerCase();
  const side = lower.endsWith('l') || lower.includes('left') ? 1 : -1;
  if (lower.includes('forearm') || lower.includes('hand') || lower.includes('weapon')) {
    return new THREE.Vector3(-0.24, 0.1 * side, 0.62 * side);
  }
  if (lower.includes('arm')) return new THREE.Vector3(0.55, 0.18 * side, 0.48 * side);
  if (lower.includes('thigh') || lower.includes('leg') || lower.includes('shin') || lower.includes('foot')) {
    return new THREE.Vector3(-0.42, 0.06 * side, 0.22 * side);
  }
  if (lower.includes('spine') || lower.includes('torso') || lower.includes('hips')) {
    return new THREE.Vector3(0.18, 0, 0.12 * side);
  }
  return new THREE.Vector3(0.25, 0, 0.18 * side);
}

function makeJoint(object, name, strength, random) {
  const side = name.toLowerCase().endsWith('l') || name.toLowerCase().includes('left') ? 1 : -1;
  return {
    object,
    name,
    base: object.quaternion.clone(),
    angle: new THREE.Vector3(),
    velocity: new THREE.Vector3(
      (random() - 0.5) * 3.6 * strength + side * 0.55,
      (random() - 0.5) * 2.8 * strength,
      (random() - 0.5) * 4.2 * strength - side * 0.8
    ),
    gravityTorque: gravityTorqueFor(name),
    euler: new THREE.Euler(0, 0, 0, 'XYZ'),
    delta: new THREE.Quaternion()
  };
}

/** Start a mobile-friendly spring/damping ragdoll on the active Ranger rig. */
export function startRagdollPhysics(rig, impact = {}) {
  if (!rig) return null;
  const strength = clamp(Number(impact.strength) || 0.8, 0.55, 1.35);
  const rigged = Boolean(rig.userData.riggedRanger);
  const joints = [];
  let seed = (Math.floor(Math.abs(rig.position.x * 911 + rig.position.z * 357)) + 1337) >>> 0;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  if (rigged) {
    for (const name of RIGGED_RANGER_JOINTS) {
      const bone = rig.getObjectByName(name);
      if (bone) joints.push(makeJoint(bone, name, strength, random));
    }
  } else {
    const parts = rig.userData.parts || {};
    for (const name of PROCEDURAL_RANGER_JOINTS) {
      if (parts[name]) joints.push(makeJoint(parts[name], name, strength, random));
    }
  }
  if (!joints.length) return null;

  const impactLength = Math.hypot(Number(impact.x) || 0, Number(impact.z) || 0);
  const impactX = impactLength > 0 ? (Number(impact.x) || 0) / impactLength : 0;
  const impactZ = impactLength > 0 ? (Number(impact.z) || 0) / impactLength : 1;
  const yaw = rig.rotation.y;
  const localRight = impactX * Math.cos(yaw) - impactZ * Math.sin(yaw);
  const localForward = impactX * Math.sin(yaw) + impactZ * Math.cos(yaw);
  const targetRoll = (localRight >= 0 ? -1 : 1) * (0.82 + strength * 0.38);
  const targetPitch = (localForward >= 0 ? 1 : -1) * (0.68 + strength * 0.32);

  if (rig.userData.parts?.auraRing) rig.userData.parts.auraRing.visible = false;
  const fallHeight = Math.max(0, Number(impact.fallHeight) || 0);
  const floorY = Number.isFinite(Number(impact.floorY)) ? Number(impact.floorY) : rig.position.y;
  const basePosition = rig.position.clone();
  basePosition.y = floorY;
  return {
    elapsed: 0,
    duration: 2.65,
    recoveryWindow: 0.46,
    baseYaw: yaw,
    basePosition,
    targetRoll,
    targetPitch,
    roll: 0,
    pitch: 0,
    rollVelocity: targetRoll * 3.2,
    pitchVelocity: targetPitch * 2.8,
    fallHeight,
    fallVelocity: 0,
    bounceHeight: 0,
    bounceVelocity: fallHeight > 0 ? 0 : 0.48 * strength,
    joints,
    strength
  };
}

function integrateSpring(value, velocity, target, stiffness, damping, dt) {
  const acceleration = (target - value) * stiffness - velocity * damping;
  velocity += acceleration * dt;
  value += velocity * dt;
  return [value, velocity];
}

/** Advance one short physics step; returns false when the Ranger can recover. */
export function stepRagdollPhysics(rig, state, deltaSeconds) {
  if (!rig || !state || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return Boolean(state);
  const dt = Math.min(0.05, deltaSeconds);
  state.elapsed += dt;
  const recovery = clamp(
    (state.elapsed - (state.duration - state.recoveryWindow)) / state.recoveryWindow,
    0,
    1
  );
  const rollTarget = state.targetRoll * (1 - recovery);
  const pitchTarget = state.targetPitch * (1 - recovery);
  [state.roll, state.rollVelocity] = integrateSpring(state.roll, state.rollVelocity, rollTarget, 22, 8.2, dt);
  [state.pitch, state.pitchVelocity] = integrateSpring(state.pitch, state.pitchVelocity, pitchTarget, 20, 8, dt);
  state.roll = clamp(state.roll, -1.48, 1.48);
  state.pitch = clamp(state.pitch, -1.35, 1.35);

  // Falls descend to the detected floor, then settle with a small damped rebound.
  if (state.fallHeight > 0) {
    state.fallVelocity -= 9.81 * dt;
    state.fallHeight += state.fallVelocity * dt;
    if (state.fallHeight <= 0) {
      const landingSpeed = -state.fallVelocity;
      state.fallHeight = 0;
      state.fallVelocity = 0;
      state.bounceHeight = 0;
      state.bounceVelocity = Math.min(1.8, landingSpeed * 0.18);
    }
  } else {
    state.bounceVelocity -= 9.81 * dt;
    state.bounceHeight += state.bounceVelocity * dt;
    if (state.bounceHeight < 0) {
      state.bounceHeight = 0;
      state.bounceVelocity = Math.max(0, -state.bounceVelocity * 0.12);
    }
  }
  const verticalOffset = state.fallHeight + state.bounceHeight;
  rig.position.set(state.basePosition.x, state.basePosition.y + verticalOffset, state.basePosition.z);
  rig.rotation.order = 'YXZ';
  rig.rotation.set(state.pitch, state.baseYaw, state.roll, 'YXZ');

  const jointRecovery = recovery;
  for (const joint of state.joints) {
    const stiffness = 4.2 + jointRecovery * 27;
    const damping = 2.3 + jointRecovery * 10;
    const torqueScale = 1 - jointRecovery;
    for (const axis of AXES) {
      const acceleration = joint.gravityTorque[axis] * torqueScale
        - joint.angle[axis] * stiffness
        - joint.velocity[axis] * damping;
      joint.velocity[axis] += acceleration * dt;
      joint.angle[axis] += joint.velocity[axis] * dt;
      joint.angle[axis] = clamp(joint.angle[axis], -1.15, 1.15);
    }
    joint.euler.set(joint.angle.x, joint.angle.y, joint.angle.z, 'XYZ');
    joint.delta.setFromEuler(joint.euler);
    joint.object.quaternion.copy(joint.base).multiply(joint.delta).normalize();
  }

  return state.elapsed < state.duration;
}
