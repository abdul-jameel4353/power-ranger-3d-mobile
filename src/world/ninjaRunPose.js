import * as THREE from 'three';

const runScratchByModel = new WeakMap();

function getRunScratch(model) {
  let scratch = runScratchByModel.get(model);
  if (!scratch) {
    scratch = {
      lean: new THREE.Quaternion(),
      modelWorld: new THREE.Quaternion(),
      parentWorld: new THREE.Quaternion(),
      targetSwordWorld: new THREE.Quaternion(),
      inverseSwordLocal: new THREE.Quaternion(),
      targetHandWorld: new THREE.Quaternion(),
      targetHandLocal: new THREE.Quaternion()
    };
    runScratchByModel.set(model, scratch);
  }
  return scratch;
}

/**
 * Sample a compact, arms-behind sprint pose from the Ranger's own Run clip.
 * The legs keep their animated gait; only the upper body and arms use this pose.
 */
export function createNinjaRunPose(runClip) {
  if (!runClip) return null;

  const sampleQuaternion = (boneName, time) => {
    const track = runClip.tracks.find((item) => item.name === `${boneName}.quaternion`);
    if (!track) return null;
    const sampleTime = Math.min(time, runClip.duration);
    return new THREE.Quaternion().fromArray(track.createInterpolant().evaluate(sampleTime));
  };

  const pose = {
    upperArmL: sampleQuaternion('DEF-upper_armL', 0),
    forearmL: sampleQuaternion('DEF-forearmL', 0),
    upperArmR: sampleQuaternion('DEF-upper_armR', 0.4),
    forearmR: sampleQuaternion('DEF-forearmR', 0.4),
    torsoLean: new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(1, 0, 0),
      THREE.MathUtils.degToRad(4)
    ),
    swordBack: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))
  };
  if (!Object.values(pose).every(Boolean)) return null;

  // A small mirrored elbow curl keeps the wrists tucked back, rather than hanging
  // just behind the hips; the sword stays in the right hand's trailing line.
  pose.forearmL.multiply(new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(-30)
  ));
  pose.forearmR.multiply(new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(30)
  ));
  return pose;
}

/** Blend the sampled ninja pose over the live run cycle without accumulating transforms. */
export function applyNinjaRunPose(model, pose, weight) {
  const blend = THREE.MathUtils.clamp(weight, 0, 1);
  if (!model || !pose || blend <= 0.001) return;
  const scratch = getRunScratch(model);

  const blendBone = (name, target) => {
    const bone = model.getObjectByName(name);
    if (bone) bone.quaternion.slerp(target, blend);
  };
  blendBone('DEF-upper_armL', pose.upperArmL);
  blendBone('DEF-forearmL', pose.forearmL);
  blendBone('DEF-upper_armR', pose.upperArmR);
  blendBone('DEF-forearmR', pose.forearmR);

  const spine = model.getObjectByName('DEF-spine');
  if (spine) {
    scratch.lean.identity().slerp(pose.torsoLean, blend);
    spine.quaternion.multiply(scratch.lean).normalize();
  }

  // Rotate only the sword-holding wrist during the run so the blade trails behind
  // Red instead of pointing sideways. The Attack/Idle clips restore their own hand pose.
  const rightHand = model.getObjectByName('DEF-handR');
  const sword = rightHand?.getObjectByName('rigged_red_spin_sword');
  if (rightHand?.parent && sword) {
    model.updateMatrixWorld(true);
    model.getWorldQuaternion(scratch.modelWorld);
    rightHand.parent.getWorldQuaternion(scratch.parentWorld);
    scratch.targetSwordWorld.copy(scratch.modelWorld).multiply(pose.swordBack);
    scratch.inverseSwordLocal.copy(sword.quaternion).invert();
    scratch.targetHandWorld.copy(scratch.targetSwordWorld).multiply(scratch.inverseSwordLocal);
    scratch.targetHandLocal.copy(scratch.parentWorld).invert().multiply(scratch.targetHandWorld);
    rightHand.quaternion.slerp(scratch.targetHandLocal, blend);
  }
}
