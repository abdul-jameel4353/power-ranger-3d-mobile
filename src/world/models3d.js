import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function createHelmetVisorTexture(ranger) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // The Samurai helmets use each Ranger's element kanji as the visor silhouette.
  // Keep the canvas transparent so the symbol sits on the sculpted coloured shell.
  ctx.clearRect(0, 0, 512, 512);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 360px serif';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const maxWidth = 438;
  const metrics = ctx.measureText(ranger.kanji);
  const width = metrics.width || 360;
  const fitWidth = Math.min(maxWidth, width);

  // Stacked dark, silver, and Ranger-colour keylines make the kanji read as a
  // single shaped visor, rather than a gold glyph printed on a generic faceplate.
  ctx.strokeStyle = '#05070b';
  ctx.lineWidth = 54;
  ctx.strokeText(ranger.kanji, 256, 257, fitWidth);
  ctx.strokeStyle = '#dce2eb';
  ctx.lineWidth = 36;
  ctx.strokeText(ranger.kanji, 256, 257, fitWidth);
  ctx.strokeStyle = ranger.id === 'gold' ? '#2856a3' : ranger.accent;
  ctx.lineWidth = 18;
  ctx.strokeText(ranger.kanji, 256, 257, fitWidth);
  ctx.fillStyle = '#05070b';
  ctx.fillText(ranger.kanji, 256, 257, fitWidth);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createChestTexture(ranger, isSuper = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Samurai black inner kimono base
  ctx.fillStyle = isSuper ? '#f5f7fa' : '#11131a';
  ctx.fillRect(0, 0, 256, 256);

  // Colored outer vest panels
  ctx.fillStyle = isSuper ? '#ffffff' : (ranger.id === 'gold' ? '#102248' : ranger.color);
  ctx.fillRect(0, 0, 88, 256);
  ctx.fillRect(168, 0, 88, 256);

  // Diagonal kimono collar with gold trim
  ctx.strokeStyle = '#ffd700';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(156, 220);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(192, 0);
  ctx.lineTo(118, 150);
  ctx.stroke();

  if (isSuper) {
    // Super Samurai Black Box Armor black & gold accents
    ctx.fillStyle = '#11131a';
    ctx.fillRect(92, 20, 72, 190);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 8;
    ctx.strokeRect(92, 20, 72, 190);
  }

  // Shiba Clan Gold Pentagon Emblem on left chest
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.arc(196, 78, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#11131a';
  ctx.font = 'bold 26px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ranger.kanji, 196, 80);

  // Belt at bottom
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(0, 214, 256, 42);
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(98, 218, 60, 34);
  ctx.fillStyle = '#b71c1c';
  ctx.fillRect(108, 224, 40, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createRangerRig(ranger, options = {}) {
  const isMorphed = options.isMorphed !== undefined ? options.isMorphed : true;
  const isSuper = Boolean(options.isSuper);
  // Preserve the female Ranger silhouettes; give the male morphed suits a broader,
  // athletic build while retaining each Ranger's existing color and armor design.
  const masculineBuild = isMorphed && ['red', 'blue', 'green', 'gold'].includes(ranger.id);
  const redDesign = ranger.id === 'red' && isMorphed && !isSuper;

  const root = new THREE.Group();
  root.userData.rangerId = ranger.id;
  root.userData.bodyBuild = masculineBuild ? 'athletic' : 'original';

  const primaryMat = new THREE.MeshStandardMaterial({
    color: ranger.suitHex,
    roughness: ranger.id === 'gold' ? 0.25 : 0.26,
    metalness: ranger.id === 'gold' ? 0.62 : 0.07
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x141722,
    roughness: 0.38,
    metalness: 0.1
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6fa,
    roughness: 0.3,
    metalness: 0.06
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf33,
    roughness: 0.22,
    metalness: 0.85,
    emissive: 0x332200
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: ranger.glowHex,
    emissive: ranger.glowHex,
    emissiveIntensity: 0.9,
    roughness: 0.2
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c29b,
    roughness: 0.55
  });

  // Character Ground Aura Ring
  const auraGeo = new THREE.RingGeometry(0.68, 0.92, 32);
  const auraMat = new THREE.MeshBasicMaterial({
    color: ranger.glowHex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55
  });
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);

  // Pelvis / Hips
  const hips = new THREE.Group();
  hips.position.y = 1.02;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(
    redDesign
      ? new THREE.CapsuleGeometry(masculineBuild ? 0.22 : 0.19, masculineBuild ? 0.20 : 0.18, 4, 12)
      : new THREE.BoxGeometry(masculineBuild ? 0.62 : 0.56, masculineBuild ? 0.28 : 0.26, masculineBuild ? 0.38 : 0.34),
    blackMat
  );
  hips.add(pelvisMesh);

  // Samurai Hakama / Skirt side plates
  const skirtMat = isSuper ? whiteMat : primaryMat;
  const sidePlateGeo = masculineBuild
    ? new THREE.BoxGeometry(0.16, 0.24, 0.32)
    : new THREE.BoxGeometry(0.14, 0.36, 0.38);
  const leftSkirt = new THREE.Mesh(sidePlateGeo, skirtMat);
  leftSkirt.position.set(masculineBuild ? -0.31 : -0.28, masculineBuild ? -0.02 : -0.08, 0);
  leftSkirt.rotation.z = masculineBuild ? 0.10 : 0.15;
  leftSkirt.visible = !redDesign;
  hips.add(leftSkirt);

  const rightSkirt = new THREE.Mesh(sidePlateGeo, skirtMat);
  rightSkirt.position.set(masculineBuild ? 0.31 : 0.28, masculineBuild ? -0.02 : -0.08, 0);
  rightSkirt.rotation.z = masculineBuild ? -0.10 : -0.15;
  rightSkirt.visible = !redDesign;
  hips.add(rightSkirt);

  // Super Samurai Flowing Haori Coat Tails
  if (isSuper && isMorphed) {
    const coatBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.72, 0.08),
      whiteMat
    );
    coatBack.position.set(0, -0.22, -0.2);
    coatBack.rotation.x = 0.22;
    hips.add(coatBack);
  }

  // Torso
  const chestTex = createChestTexture(ranger, isSuper);
  const chestMat = new THREE.MeshStandardMaterial({
    map: chestTex,
    roughness: 0.3,
    metalness: 0.08
  });
  const torso = new THREE.Mesh(
    redDesign
      ? new THREE.CapsuleGeometry(0.31, 0.25, 6, 16)
      : new THREE.BoxGeometry(masculineBuild ? 0.74 : 0.62, masculineBuild ? 0.78 : 0.74, masculineBuild ? 0.42 : 0.36),
    redDesign ? primaryMat : (isMorphed ? [primaryMat, primaryMat, primaryMat, blackMat, chestMat, primaryMat] : primaryMat)
  );
  if (redDesign) {
    torso.scale.set(1.24, 1.0, 0.82);
    // White-edged black diagonal sash, overlaid on the rounded chest.
    const sashOuter = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.65, 0.018), whiteMat);
    sashOuter.position.set(0, 0.0, 0.26); sashOuter.rotation.z = -0.48;
    torso.add(sashOuter);
    const sashInner = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.65, 0.02), blackMat);
    sashInner.position.set(0, 0, 0.015); sashOuter.add(sashInner);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.105, 20), goldMat);
    belt.scale.z = 0.75; belt.position.y = -0.3; torso.add(belt);
    const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 20), goldMat);
    buckle.rotation.x = Math.PI / 2; buckle.position.set(0, -0.3, 0.205); torso.add(buckle);
  }
  torso.position.y = 0.48;
  torso.castShadow = true;
  hips.add(torso);

  // Super Samurai Shoulder Armor Pauldrons
  if (isSuper && isMorphed) {
    const leftPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.44), whiteMat);
    leftPauldron.position.set(-0.42, 0.34, 0);
    leftPauldron.rotation.z = 0.22;
    const lpTrim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.46), goldMat);
    lpTrim.position.y = -0.06;
    leftPauldron.add(lpTrim);
    torso.add(leftPauldron);

    const rightPauldron = leftPauldron.clone();
    rightPauldron.position.set(0.42, 0.34, 0);
    rightPauldron.rotation.z = -0.22;
    torso.add(rightPauldron);
  }

  // Head / Helmet
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torso.add(headGroup);

  if (isMorphed) {
    const helmet = new THREE.Mesh(
      new RoundedBoxGeometry(0.50, 0.54, 0.44, 5, 0.095),
      primaryMat
    );
    helmet.castShadow = true;
    headGroup.add(helmet);

    const visorTexture = createHelmetVisorTexture(ranger);
    const visorMaterial = new THREE.MeshStandardMaterial({
      map: visorTexture,
      transparent: true,
      depthWrite: false,
      roughness: 0.18,
      metalness: 0.52
    });
    const visor = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.47), visorMaterial);
    visor.position.set(0, -0.015, 0.228);
    headGroup.add(visor);

    // Antonio's original Gold suit keeps its navy temple accents with the gold shell.
    if (ranger.id === 'gold') {
      const navyMat = new THREE.MeshStandardMaterial({ color: ranger.secondarySuitHex || 0x102248, roughness: 0.3, metalness: 0.48 });
      for (const side of [-1, 1]) {
        const temple = new THREE.Mesh(new RoundedBoxGeometry(0.065, 0.25, 0.055, 3, 0.018), navyMat);
        temple.position.set(side * 0.208, -0.04, 0.14);
        temple.rotation.z = side * -0.08;
        headGroup.add(temple);
      }
    }

  } else {
    // Unmorphed Civilian Head + Dojo Headband
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.42), skinMat);
    headGroup.add(headMesh);
    const hairMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.46), blackMat);
    hairMesh.position.y = 0.18;
    headGroup.add(hairMesh);
    const headband = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.45), primaryMat);
    headband.position.y = 0.08;
    headGroup.add(headband);
  }

  // Left Arm & Samuraizer Morpher
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(masculineBuild ? -0.48 : -0.42, 0.28, 0);
  torso.add(leftArmPivot);

  const upperArmGeo = redDesign
    ? new THREE.CapsuleGeometry(0.13, 0.23, 4, 12)
    : new THREE.BoxGeometry(masculineBuild ? 0.25 : 0.2, masculineBuild ? 0.42 : 0.38, masculineBuild ? 0.24 : 0.2);
  if (masculineBuild) {
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), isSuper ? whiteMat : primaryMat);
    shoulderCap.scale.set(1.18, 0.88, 1.05);
    shoulderCap.position.set(0, 0.015, 0);
    leftArmPivot.add(shoulderCap);
  }
  const leftUpperArm = new THREE.Mesh(upperArmGeo, isSuper ? whiteMat : primaryMat);
  leftUpperArm.position.y = -0.16;
  leftArmPivot.add(leftUpperArm);

  const leftGauntlet = new THREE.Mesh(
    redDesign
      ? new THREE.CapsuleGeometry(0.13, 0.17, 4, 12)
      : new THREE.BoxGeometry(masculineBuild ? 0.26 : 0.22, masculineBuild ? 0.38 : 0.34, masculineBuild ? 0.24 : 0.22),
    isMorphed ? (ranger.id === 'gold' ? blackMat : whiteMat) : skinMat
  );
  leftGauntlet.position.y = -0.46;
  leftArmPivot.add(leftGauntlet);

  // Samuraizer Morpher held in left hand (visible during morph/kanji cast)
  const samuraizer = new THREE.Group();
  samuraizer.position.set(0, -0.64, 0.12);
  const morpherBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.05), goldMat);
  const morpherScreen = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.06), glowMat);
  samuraizer.add(morpherBody, morpherScreen);
  samuraizer.visible = !isMorphed;
  leftArmPivot.add(samuraizer);

  // Right Arm & Spin Sword / Mega Weapon
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(masculineBuild ? 0.48 : 0.42, 0.28, 0);
  torso.add(rightArmPivot);

  if (masculineBuild) {
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), isSuper ? whiteMat : primaryMat);
    shoulderCap.scale.set(1.18, 0.88, 1.05);
    shoulderCap.position.set(0, 0.015, 0);
    rightArmPivot.add(shoulderCap);
  }
  const rightUpperArm = new THREE.Mesh(upperArmGeo, isSuper ? whiteMat : primaryMat);
  rightUpperArm.position.y = -0.16;
  rightArmPivot.add(rightUpperArm);

  const rightGauntlet = new THREE.Mesh(
    redDesign
      ? new THREE.CapsuleGeometry(0.13, 0.17, 4, 12)
      : new THREE.BoxGeometry(masculineBuild ? 0.26 : 0.22, masculineBuild ? 0.38 : 0.34, masculineBuild ? 0.24 : 0.22),
    isMorphed ? (ranger.id === 'gold' ? blackMat : whiteMat) : skinMat
  );
  rightGauntlet.position.y = -0.46;
  rightArmPivot.add(rightGauntlet);

  // Weapon Group in Right Hand
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.62, 0.14);
  weaponGroup.rotation.x = Math.PI / 2.2;
  rightArmPivot.add(weaponGroup);

  // Hilt
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 8), blackMat);
  weaponGroup.add(hilt);

  // Spinning Power Disk on the Spin Sword guard!
  const powerDisk = new THREE.Group();
  powerDisk.position.set(0, 0.18, 0);
  const diskCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16),
    goldMat
  );
  diskCyl.rotation.z = Math.PI / 2;
  const diskInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.045, 12),
    glowMat
  );
  diskInner.rotation.z = Math.PI / 2;
  powerDisk.add(diskCyl, diskInner);
  weaponGroup.add(powerDisk);

  // Sword Blade (or Signature Mega Weapon shape)
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: ranger.glowHex,
    emissiveIntensity: isSuper ? 0.85 : 0.45,
    metalness: 0.9,
    roughness: 0.1
  });

  const bladeLength = ranger.id === 'red' && isSuper ? 1.65 : 1.32;
  const bladeWidth = ranger.id === 'red' && isSuper ? 0.16 : 0.08;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(bladeWidth, bladeLength, 0.03),
    bladeMat
  );
  blade.position.y = 0.22 + bladeLength / 2;
  weaponGroup.add(blade);

  // Elemental Blade Glow Trail Anchor at sword tip
  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 0.22 + bladeLength, 0);
  weaponGroup.add(swordTip);

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(masculineBuild ? -0.20 : -0.18, -0.1, 0);
  hips.add(leftLegPivot);

  const thighGeo = redDesign
    ? new THREE.CapsuleGeometry(0.14, 0.28, 4, 12)
    : new THREE.BoxGeometry(masculineBuild ? 0.28 : 0.23, masculineBuild ? 0.50 : 0.46, masculineBuild ? 0.28 : 0.24);
  const leftThigh = new THREE.Mesh(thighGeo, blackMat);
  leftThigh.position.y = -0.22;
  leftLegPivot.add(leftThigh);

  const bootGeo = redDesign
    ? new THREE.CapsuleGeometry(0.14, 0.26, 4, 12)
    : new THREE.BoxGeometry(masculineBuild ? 0.28 : 0.24, masculineBuild ? 0.48 : 0.46, masculineBuild ? 0.32 : 0.28);
  const leftBoot = new THREE.Mesh(
    bootGeo,
    redDesign ? primaryMat : (isMorphed ? (ranger.id === 'gold' ? goldMat : whiteMat) : blackMat)
  );
  leftBoot.position.set(0, -0.64, 0.02);
  leftLegPivot.add(leftBoot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(masculineBuild ? 0.20 : 0.18, -0.1, 0);
  hips.add(rightLegPivot);

  const rightThigh = new THREE.Mesh(thighGeo, blackMat);
  rightThigh.position.y = -0.22;
  rightLegPivot.add(rightThigh);

  const rightBoot = new THREE.Mesh(
    bootGeo,
    redDesign ? primaryMat : (isMorphed ? (ranger.id === 'gold' ? goldMat : whiteMat) : blackMat)
  );
  rightBoot.position.set(0, -0.64, 0.02);
  rightLegPivot.add(rightBoot);

  root.userData.parts = {
    hips,
    torso,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    weaponGroup,
    powerDisk,
    blade,
    swordTip,
    samuraizer,
    auraRing
  };

  return root;
}

/** Build a standalone copy of the game's Spin Sword/Power Disk for a skinned hand bone. */
export function createRangerSwordProp(ranger) {
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x141722, roughness: 0.45, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf33,
    roughness: 0.22,
    metalness: 0.85,
    emissive: 0x332200
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: ranger.glowHex,
    emissive: ranger.glowHex,
    emissiveIntensity: 0.9,
    roughness: 0.2
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: ranger.glowHex,
    emissiveIntensity: 0.45,
    metalness: 0.9,
    roughness: 0.1
  });

  const sword = new THREE.Group();
  sword.name = 'rigged_red_spin_sword';
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 8), blackMat);
  hilt.name = 'rigged_red_sword_hilt';
  sword.add(hilt);

  const powerDisk = new THREE.Group();
  powerDisk.name = 'rigged_red_sword_power_disk';
  powerDisk.position.set(0, 0.18, 0);
  const diskCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), goldMat);
  diskCyl.rotation.z = Math.PI / 2;
  const diskInner = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.045, 12), glowMat);
  diskInner.rotation.z = Math.PI / 2;
  powerDisk.add(diskCyl, diskInner);
  sword.add(powerDisk);

  const bladeLength = 1.32;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, bladeLength, 0.03), bladeMat);
  blade.name = 'rigged_red_sword_blade';
  blade.position.y = 0.22 + bladeLength / 2;
  sword.add(blade);

  const swordTip = new THREE.Object3D();
  swordTip.name = 'rigged_red_sword_tip';
  swordTip.position.set(0, 0.22 + bladeLength, 0);
  sword.add(swordTip);
  return sword;
}

export function createMegazordRig() {
  const root = new THREE.Group();

  const redMat = new THREE.MeshStandardMaterial({ color: 0xd91424, metalness: 0.6, roughness: 0.25 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0b57d0, metalness: 0.6, roughness: 0.25 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x0f9d40, metalness: 0.6, roughness: 0.25 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xebb000, metalness: 0.6, roughness: 0.25 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xe61c79, metalness: 0.6, roughness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.85, roughness: 0.15, emissive: 0x443000 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1d26, metalness: 0.7, roughness: 0.3 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x00e5ff, emissiveIntensity: 0.9, metalness: 0.95 });

  const hips = new THREE.Group();
  hips.position.y = 2.4;
  root.add(hips);

  // Pelvis
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 0.9), darkMat);
  hips.add(pelvis);

  // Red Lion Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.85, 1.1), redMat);
  torso.position.y = 1.2;
  hips.add(torso);

  // Gold Samurai Emblem on Megazord Chest
  const chestShield = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 5), goldMat);
  chestShield.rotation.x = Math.PI / 2;
  chestShield.position.set(0, 0.15, 0.55);
  torso.add(chestShield);

  // Kabuto Horned Megazord Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.35, 0);
  torso.add(headGroup);

  const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), darkMat);
  headGroup.add(headBox);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.24, 0.98),
    new THREE.MeshBasicMaterial({ color: 0xffea00 })
  );
  visor.position.y = 0.08;
  headGroup.add(visor);

  // Giant Golden Samurai Fin Crest
  const leftHorn = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.3), goldMat);
  leftHorn.position.set(-0.48, 0.55, 0.1);
  leftHorn.rotation.z = 0.38;
  headGroup.add(leftHorn);

  const rightHorn = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.3), goldMat);
  rightHorn.position.set(0.48, 0.55, 0.1);
  rightHorn.rotation.z = -0.38;
  headGroup.add(rightHorn);

  // Left Arm (Yellow Ape Folding Zord)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-1.25, 0.65, 0);
  torso.add(leftArmPivot);
  const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.6, 0.62), yellowMat);
  leftArmMesh.position.y = -0.65;
  leftArmPivot.add(leftArmMesh);

  // Right Arm (Blue Dragon Folding Zord) + Giant Katana Saber
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(1.25, 0.65, 0);
  torso.add(rightArmPivot);
  const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.6, 0.62), blueMat);
  rightArmMesh.position.y = -0.65;
  rightArmPivot.add(rightArmMesh);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -1.4, 0.35);
  weaponGroup.rotation.x = Math.PI / 2.2;
  rightArmPivot.add(weaponGroup);

  const zordSwordHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 8), goldMat);
  const zordBlade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.08), bladeMat);
  zordBlade.position.y = 2.1;
  weaponGroup.add(zordSwordHilt, zordBlade);

  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 3.9, 0);
  weaponGroup.add(swordTip);

  // Left Leg (Pink Turtle Folding Zord)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.48, -0.2, 0);
  hips.add(leftLegPivot);
  const leftLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.1, 0.74), pinkMat);
  leftLegMesh.position.y = -1.05;
  leftLegPivot.add(leftLegMesh);

  // Right Leg (Green Bear Folding Zord)
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.48, -0.2, 0);
  hips.add(rightLegPivot);
  const rightLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.1, 0.74), greenMat);
  rightLegMesh.position.y = -1.05;
  rightLegPivot.add(rightLegMesh);

  // Golden Ground Circle
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 2.1, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd700, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.05;
  root.add(auraRing);

  root.userData.parts = {
    hips,
    torso,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    weaponGroup,
    swordTip,
    auraRing
  };

  return root;
}

export function createEnemyRig(type = 'mooger', bossData = null) {
  const root = new THREE.Group();
  const isBoss = type === 'boss' && bossData;
  const isSpitfang = type === 'spitfang';

  const scale = isBoss ? (bossData.scale || 1.35) : (isSpitfang ? 1.15 : 1.0);
  root.scale.setScalar(scale);

  const primaryColor = isBoss
    ? bossData.color
    : isSpitfang
    ? 0x2e7d32
    : 0x8e121e;

  const accentColor = isBoss
    ? bossData.accent
    : isSpitfang
    ? 0xff5252
    : 0x212128;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.45,
    metalness: 0.3
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.5,
    metalness: 0.25
  });
  const eyeMat = new THREE.MeshBasicMaterial({
    color: isBoss ? 0x00ffff : 0xffeb3b
  });

  const hips = new THREE.Group();
  hips.position.y = 0.98;
  root.add(hips);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.78, 0.42), bodyMat);
  torso.position.y = 0.45;
  torso.castShadow = true;
  hips.add(torso);

  // Spiked Nighlok Armor Shoulders
  const leftSpike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 5), darkMat);
  leftSpike.position.set(-0.44, 0.34, 0);
  leftSpike.rotation.z = 0.5;
  torso.add(leftSpike);

  const rightSpike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 5), darkMat);
  rightSpike.position.set(0.44, 0.34, 0);
  rightSpike.rotation.z = -0.5;
  torso.add(rightSpike);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torso.add(headGroup);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(isSpitfang ? 0.48 : 0.44, 0.46, isSpitfang ? 0.66 : 0.44),
    darkMat
  );
  headGroup.add(head);

  // Glowing Nighlok Eyes
  const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.46), eyeMat);
  eyes.position.set(0, 0.06, isSpitfang ? 0.12 : 0.02);
  headGroup.add(eyes);

  // Mooger / Boss Horns
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 5), bodyMat);
  hornL.position.set(-0.18, 0.34, 0.08);
  hornL.rotation.x = 0.3;
  const hornR = hornL.clone();
  hornR.position.x = 0.18;
  headGroup.add(hornL, hornR);

  // Arms & Nighlok Sword
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.42, 0.24, 0);
  torso.add(leftArmPivot);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), darkMat);
  leftArm.position.y = -0.26;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.42, 0.24, 0);
  torso.add(rightArmPivot);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), darkMat);
  rightArm.position.y = -0.26;
  rightArmPivot.add(rightArm);

  const enemyBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, isBoss ? 1.45 : 1.05, 0.04),
    new THREE.MeshStandardMaterial({
      color: isBoss ? 0xff1744 : 0x9fa8da,
      emissive: isBoss ? 0x880022 : 0x111122,
      metalness: 0.85
    })
  );
  enemyBlade.position.set(0, -0.58, 0.44);
  enemyBlade.rotation.x = Math.PI / 2;
  rightArmPivot.add(enemyBlade);

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.18, -0.05, 0);
  hips.add(leftLegPivot);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.24), darkMat);
  leftLeg.position.y = -0.4;
  leftLegPivot.add(leftLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.18, -0.05, 0);
  hips.add(rightLegPivot);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.82, 0.24), darkMat);
  rightLeg.position.y = -0.4;
  rightLegPivot.add(rightLeg);

  // Enemy Ground Shadow / Sanzu Ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: isBoss ? 0xd500f9 : 0xff1744,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.45
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.76, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  root.add(ring);

  root.userData.parts = {
    hips,
    torso,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    ring
  };

  return root;
}
