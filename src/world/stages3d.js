import * as THREE from 'three';

export const STAGE_BOUNDS = {
  dojo: { type: 'circle', radius: 32 },
  city: { type: 'circle', radius: 32 },
  world: { type: 'rectangle', minX: -40, maxX: 40, minZ: -40, maxZ: 166 }
};

function createDojoFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Warm courtyard stone & wood tone
  ctx.fillStyle = '#2a241e';
  ctx.fillRect(0, 0, 512, 512);

  // Tile grid lines
  ctx.strokeStyle = 'rgba(255, 215, 140, 0.14)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Outer combat ring
  ctx.strokeStyle = 'rgba(230, 25, 46, 0.65)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 200, 0, Math.PI * 2);
  ctx.stroke();

  // Inner gold Shiba pentagon ring
  ctx.strokeStyle = 'rgba(255, 210, 60, 0.75)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 110, 0, Math.PI * 2);
  ctx.stroke();

  // Shiba Fire Kanji in center
  ctx.fillStyle = 'rgba(255, 200, 50, 0.28)';
  ctx.font = '900 130px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('侍', 256, 262);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCityFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181b24';
  ctx.fillRect(0, 0, 512, 512);

  // Plaza road markings
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 64) {
    ctx.strokeRect(i, 0, 64, 512);
  }

  // Crosswalk stripes
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 140; i <= 360; i += 32) {
    ctx.fillRect(i, 30, 18, 70);
    ctx.fillRect(i, 412, 18, 70);
  }

  // Sanzu River glowing cracks in the center plaza
  ctx.strokeStyle = 'rgba(213, 0, 249, 0.55)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 175, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildSingleStage(stageId = 'dojo') {
  const group = new THREE.Group();
  group.name = `stage_${stageId}`;

  if (stageId === 'dojo') {
    // Shiba House Courtyard Floor
    const floorTex = createDojoFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(40, 64),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    // Outer grass/earth border
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(39.8, 68, 64),
      new THREE.MeshStandardMaterial({ color: 0x1d2618, roughness: 0.9 })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = -0.02;
    group.add(outerRing);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4e301d, roughness: 0.65 });
    const darkRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e222d, roughness: 0.5 });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xc61826, roughness: 0.4 });
    const shojiMat = new THREE.MeshBasicMaterial({ color: 0xfff3d1 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcf33, metalness: 0.8, roughness: 0.2 });

    // Building anchor: gameplay replaces this fallback with the uploaded Stylized Dojo GLB.
    // The main-menu backdrop keeps this lightweight procedural version.
    const dojoHall = new THREE.Group();
    dojoHall.name = 'dojo_building_anchor';
    dojoHall.position.set(0, 0, -22);
    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(20, 6.5, 6), woodMat);
    hallBody.position.y = 3.25;
    dojoHall.add(hallBody);

    // Shoji glowing panels
    for (let x = -7; x <= 7; x += 3.5) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.8, 0.15), shojiMat);
      panel.position.set(x, 2.8, 3.02);
      dojoHall.add(panel);
    }

    // Tiled Japanese Roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(15.5, 4.2, 4), darkRoofMat);
    roof.position.set(0, 8.2, 0);
    roof.rotation.y = Math.PI / 4;
    dojoHall.add(roof);

    // Golden Shiba Roof Crest
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.95), goldMat);
    crest.position.set(0, 10.5, 0);
    dojoHall.add(crest);
    group.add(dojoHall);

    // Grand Crimson Torii Gate at South Entrance (Z = +22)
    const torii = new THREE.Group();
    torii.position.set(0, 0, 22);
    const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 8.5, 12), crimsonMat);
    pillarL.position.set(-4.8, 4.25, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 4.8;
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.85, 1.1), crimsonMat);
    topBeam.position.set(0, 8.2, 0);
    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.55, 0.8), crimsonMat);
    subBeam.position.set(0, 6.6, 0);
    torii.add(pillarL, pillarR, topBeam, subBeam);
    group.add(torii);

    // Courtyard Wooden Walls on East & West
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.6, 56), woodMat);
      wall.position.set(side * 34, 1.8, 0);
      group.add(wall);
    }

    // 4 Cherry Blossom (Sakura) Trees in Corners
    const sakuraMat = new THREE.MeshStandardMaterial({
      color: 0xff9ec6,
      emissive: 0x33081a,
      roughness: 0.6
    });
    const treeCoords = [
      [-24, -22],
      [24, -22],
      [-24, 22],
      [24, 22]
    ];
    treeCoords.forEach(([tx, tz], index) => {
      const anchor = new THREE.Group();
      anchor.name = 'sakura_tree_anchor';
      anchor.position.set(tx, 0, tz);
      anchor.userData.sakuraTreeAnchor = true;
      anchor.userData.treeIndex = index;
      anchor.userData.sakuraVariant = index % 2 === 0 ? 0 : 2;
      anchor.userData.trunkRadius = 0.46;
      anchor.userData.trunkHeight = 5.5;
      anchor.userData.sakuraYaw = index * 1.31;

      const tree = new THREE.Group();
      tree.name = 'sakura_tree_fallback';
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 4.8, 8), woodMat);
      trunk.position.y = 2.4;
      tree.add(trunk);

      const canopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), sakuraMat);
      canopy1.position.set(0, 5.4, 0);
      const canopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), sakuraMat);
      canopy2.position.set(1.5, 4.6, 0.8);
      const canopy3 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0, 1), sakuraMat);
      canopy3.position.set(-1.4, 4.8, -0.8);
      tree.add(canopy1, canopy2, canopy3);
      anchor.add(tree);
      group.add(anchor);
    });

    // Stone Lanterns with Warm Glow
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x777c85, roughness: 0.8 });
    const lanternGlow = new THREE.MeshBasicMaterial({ color: 0xffb74d });
    const lanternCoords = [
      [-12, -23],
      [12, -23],
      [-12, 23],
      [12, 23]
    ];
    lanternCoords.forEach(([lx, lz]) => {
      const lantern = new THREE.Group();
      lantern.position.set(lx, 0, lz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.8, 6), stoneMat);
      base.position.y = 0.9;
      const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.65, 0.6), lanternGlow);
      lightBox.position.y = 2.1;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.6, 6), stoneMat);
      cap.position.y = 2.7;
      lantern.add(base, lightBox, cap);
      group.add(lantern);
    });
  } else {
    // Stage 2: Panorama City Plaza (Sanzu Invasion)
    const floorTex = createCityFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(40, 64),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0.2 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const outerAsphalt = new THREE.Mesh(
      new THREE.RingGeometry(39.8, 70, 64),
      new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.85 })
    );
    outerAsphalt.rotation.x = -Math.PI / 2;
    outerAsphalt.position.y = -0.02;
    group.add(outerAsphalt);

    // Surrounding Panorama City Skyscrapers
    const bldgMat = new THREE.MeshStandardMaterial({
      color: 0x1c2536,
      metalness: 0.65,
      roughness: 0.3
    });
    const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const neonMagentaMat = new THREE.MeshBasicMaterial({ color: 0xff2a8d });

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const dist = 39 + (i % 2) * 4;
      const h = 14 + (i % 4) * 6;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(7.5, h, 7.5), bldgMat);
      bldg.position.set(Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist);
      bldg.lookAt(0, h / 2, 0);

      const neonStrip = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 0.45, 0.2),
        i % 2 === 0 ? neonCyanMat : neonMagentaMat
      );
      neonStrip.position.set(0, h * 0.35, 3.8);
      bldg.add(neonStrip);
      group.add(bldg);
    }

    // Overhead Sanzu River Dimensional Rift Portal
    const riftRing = new THREE.Mesh(
      new THREE.RingGeometry(7, 13, 32),
      new THREE.MeshBasicMaterial({
        color: 0xd500f9,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45
      })
    );
    riftRing.rotation.x = Math.PI / 2;
    riftRing.position.y = 22;
    group.add(riftRing);
  }

  return group;
}

function buildConnectedWorld() {
  const world = new THREE.Group();
  world.name = 'stage_world';

  // A low, continuous ground plane keeps the walk from the dojo gate to the city visible.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(86, 218),
    new THREE.MeshStandardMaterial({ color: 0x1b241d, roughness: 0.98 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.16, 63);
  ground.receiveShadow = true;
  world.add(ground);

  // Reuse the expanded standalone arenas as two districts in the continuous map.
  const dojo = buildSingleStage('dojo');
  const city = buildSingleStage('city');
  city.position.z = 124;
  world.add(dojo, city);

  // Sakura Trail runs through the south gate, across the grove, and into the city plaza.
  const trail = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 82),
    new THREE.MeshStandardMaterial({ color: 0x383238, roughness: 0.92 })
  );
  trail.rotation.x = -Math.PI / 2;
  trail.position.set(0, 0.015, 58);
  trail.receiveShadow = true;
  world.add(trail);

  const curbMaterial = new THREE.MeshStandardMaterial({ color: 0x756754, roughness: 0.85 });
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 82), curbMaterial);
    curb.position.set(side * 8.9, 0.06, 58);
    world.add(curb);
  }

  const pavingMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x62594d, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x4d4947, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x716452, roughness: 0.92 })
  ];
  const pavingGeometry = new THREE.BoxGeometry(6.8, 0.14, 2.5);
  for (let i = 0; i < 19; i++) {
    const stone = new THREE.Mesh(pavingGeometry, pavingMaterials[i % pavingMaterials.length]);
    stone.position.set(i % 2 === 0 ? -0.55 : 0.55, 0.055, 25 + i * 3.5);
    stone.receiveShadow = true;
    world.add(stone);
  }

  // Procedural sakura placeholders; gameplay swaps these anchors to the supplied tree GLB.
  const trailTrunk = new THREE.CylinderGeometry(0.4, 0.62, 4.8, 8);
  const trailCanopy = new THREE.DodecahedronGeometry(2.6, 0);
  const trailTrunkMaterial = new THREE.MeshStandardMaterial({ color: 0x503420, roughness: 0.9 });
  const trailCanopyMaterial = new THREE.MeshStandardMaterial({
    color: 0xf18db6,
    emissive: 0x280817,
    roughness: 0.75
  });
  const treeSites = [
    [-18, 39], [-27, 50], [-19, 62], [-28, 74], [-19, 86], [-27, 94],
    [18, 43], [27, 54], [19, 66], [28, 78], [19, 89], [27, 96]
  ];
  treeSites.forEach(([x, z], index) => {
    const anchor = new THREE.Group();
    anchor.name = 'sakura_tree_anchor';
    anchor.position.set(x, 0, z);
    anchor.userData.sakuraTreeAnchor = true;
    anchor.userData.treeIndex = index + 4;
    anchor.userData.sakuraVariant = index === 2 || index === 8 ? 1 : (index % 2 === 0 ? 0 : 2);
    anchor.userData.trunkRadius = anchor.userData.sakuraVariant === 1 ? 0.62 : 0.46;
    anchor.userData.trunkHeight = anchor.userData.sakuraVariant === 1 ? 7.2 : 5.5;
    anchor.userData.sakuraYaw = (index + 4) * 1.17;

    const tree = new THREE.Group();
    tree.name = 'sakura_tree_fallback';
    const trunk = new THREE.Mesh(trailTrunk, trailTrunkMaterial);
    trunk.position.y = 2.4;
    const canopyA = new THREE.Mesh(trailCanopy, trailCanopyMaterial);
    canopyA.position.set(0, 5.4, 0);
    const canopyB = new THREE.Mesh(trailCanopy, trailCanopyMaterial);
    canopyB.scale.setScalar(0.72);
    canopyB.position.set(x < 0 ? 1.35 : -1.35, 4.9, 0.75);
    tree.add(trunk, canopyA, canopyB);
    anchor.add(tree);
    world.add(anchor);
  });

  // Warm lanterns mark the route without adding extra dynamic lights on mobile.
  const lanternStone = new THREE.MeshStandardMaterial({ color: 0x777c85, roughness: 0.86 });
  const lanternGlass = new THREE.MeshBasicMaterial({ color: 0xffbd59 });
  for (const z of [38, 56, 74, 92]) {
    for (const x of [-11.5, 11.5]) {
      const lantern = new THREE.Group();
      lantern.position.set(x, 0, z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.5, 6), lanternStone);
      base.position.y = 0.75;
      const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 0.55), lanternGlass);
      lightBox.position.y = 1.8;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.5, 6), lanternStone);
      cap.position.y = 2.35;
      lantern.add(base, lightBox, cap);
      world.add(lantern);
    }
  }

  // A second, smaller torii marks the trail's arrival at Panorama City.
  const trailGate = new THREE.Group();
  trailGate.position.set(0, 0, 101);
  const gateRed = new THREE.MeshStandardMaterial({ color: 0xb71928, roughness: 0.45 });
  const gatePillar = new THREE.CylinderGeometry(0.42, 0.52, 7.2, 10);
  const gateLeft = new THREE.Mesh(gatePillar, gateRed);
  gateLeft.position.set(-5, 3.6, 0);
  const gateRight = gateLeft.clone();
  gateRight.position.x = 5;
  const gateTop = new THREE.Mesh(new THREE.BoxGeometry(14, 0.72, 0.95), gateRed);
  gateTop.position.y = 7.2;
  const gateLower = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.45, 0.75), gateRed);
  gateLower.position.y = 5.8;
  trailGate.add(gateLeft, gateRight, gateTop, gateLower);
  world.add(trailGate);

  return world;
}

export function buildStage(stageId = 'dojo') {
  if (stageId === 'world') return buildConnectedWorld();
  return buildSingleStage(stageId === 'city' ? 'city' : 'dojo');
}
