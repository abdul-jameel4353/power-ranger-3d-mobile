import * as THREE from 'three';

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

export function buildStage(stageId = 'dojo') {
  const group = new THREE.Group();
  group.name = `stage_${stageId}`;

  if (stageId === 'dojo') {
    // Shiba House Courtyard Floor
    const floorTex = createDojoFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(28, 48),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    // Outer grass/earth border
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(27.8, 55, 48),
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

    // Main Shiba House Dojo Building at North (Z = -22)
    const dojoHall = new THREE.Group();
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
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.6, 38), woodMat);
      wall.position.set(side * 24, 1.8, 0);
      group.add(wall);
    }

    // 4 Cherry Blossom (Sakura) Trees in Corners
    const sakuraMat = new THREE.MeshStandardMaterial({
      color: 0xff9ec6,
      emissive: 0x33081a,
      roughness: 0.6
    });
    const treeCoords = [
      [-15, -14],
      [15, -14],
      [-15, 14],
      [15, 14]
    ];
    treeCoords.forEach(([tx, tz]) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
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
      group.add(tree);
    });

    // Stone Lanterns with Warm Glow
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x777c85, roughness: 0.8 });
    const lanternGlow = new THREE.MeshBasicMaterial({ color: 0xffb74d });
    const lanternCoords = [
      [-8, -16],
      [8, -16],
      [-8, 16],
      [8, 16]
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
      new THREE.CircleGeometry(28, 48),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0.2 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const outerAsphalt = new THREE.Mesh(
      new THREE.RingGeometry(27.8, 60, 48),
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
      const dist = 31 + (i % 2) * 4;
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
