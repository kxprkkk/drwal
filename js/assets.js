// Handcrafted Hi-Bit 3D Pixel-Art Assets for Syberyjski Drwal (Taiga Cabin w/ Cutaway Roof, Sled, Ural Truck, Lumberjack, Trees)
window.TaigaAssets = (function () {
  const SHARED = {};

  function createPixelTexture(size, drawFn) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function initShared() {
    if (SHARED.ready) return;
    SHARED.ready = true;

    const logWallTex = createPixelTexture(64, (ctx, s) => {
      ctx.fillStyle = '#5c4130';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 8) {
        ctx.fillStyle = '#6c4d39';
        ctx.fillRect(0, y + 1, s, 3);
        ctx.fillStyle = '#473123';
        ctx.fillRect(0, y + 6, s, 2);
        // Subtle bark grain pixels
        for (let x = 0; x < s; x += 6) {
          ctx.fillStyle = (x + y) % 12 === 0 ? '#503829' : '#74543f';
          ctx.fillRect(x, y + 3, 2, 2);
        }
      }
    });

    const floorTex = createPixelTexture(64, (ctx, s) => {
      ctx.fillStyle = '#876346';
      ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 8) {
        ctx.fillStyle = '#6d4e36';
        ctx.fillRect(x, 0, 1, s);
        ctx.fillStyle = x % 16 === 0 ? '#916b4d' : '#7f5c41';
        ctx.fillRect(x + 1, 0, 7, s);
      }
    });

    const logBarkTex = createPixelTexture(32, (ctx, s) => {
      ctx.fillStyle = '#5a4030';
      ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 2) {
        ctx.fillStyle = x % 4 === 0 ? '#453023' : '#6c4e3b';
        ctx.fillRect(x, 0, 1, s);
      }
    });

    SHARED.mats = {
      snowCap: new THREE.MeshLambertMaterial({ color: 0xf7fafe, flatShading: true }),
      snowSoft: new THREE.MeshLambertMaterial({ color: 0xeef4fb, flatShading: true }),
      pineDark: new THREE.MeshLambertMaterial({ color: 0x16332c, flatShading: true }),
      pineMid: new THREE.MeshLambertMaterial({ color: 0x1e4439, flatShading: true }),
      larchDark: new THREE.MeshLambertMaterial({ color: 0x263f32, flatShading: true }),
      larchTint: new THREE.MeshLambertMaterial({ color: 0x3b4e38, flatShading: true }),
      bark: new THREE.MeshLambertMaterial({ map: logBarkTex, color: 0x82624e, flatShading: true }),
      larchBark: new THREE.MeshLambertMaterial({ map: logBarkTex, color: 0x9b6844, flatShading: true }),
      cutWood: new THREE.MeshLambertMaterial({ color: 0xe3be8a, flatShading: true }),
      logWall: new THREE.MeshLambertMaterial({ map: logWallTex, color: 0xffffff, flatShading: true }),
      cabinFloor: new THREE.MeshLambertMaterial({ map: floorTex, color: 0xffffff }),
      woodDark: new THREE.MeshLambertMaterial({ color: 0x3b2a20, flatShading: true }),
      woodPlank: new THREE.MeshLambertMaterial({ color: 0x7a5940, flatShading: true }),
      woodSled: new THREE.MeshLambertMaterial({ color: 0x94643c, flatShading: true }),
      ironDark: new THREE.MeshLambertMaterial({ color: 0x2c333b, flatShading: true }),
      steel: new THREE.MeshLambertMaterial({ color: 0xbac7d4, flatShading: true }),
      stone: new THREE.MeshLambertMaterial({ color: 0x5c6875, flatShading: true }),
      windowGlow: new THREE.MeshBasicMaterial({ color: 0xffb957 }),
      windowDark: new THREE.MeshLambertMaterial({ color: 0x2c4257 }),
      stoveFire: new THREE.MeshBasicMaterial({ color: 0xff6b1a }),
      blanketRed: new THREE.MeshLambertMaterial({ color: 0xb33b2e, flatShading: true }),
      pillow: new THREE.MeshLambertMaterial({ color: 0xe8e2d5, flatShading: true }),
      parkaOrange: new THREE.MeshLambertMaterial({ color: 0xdf571e, flatShading: true }),
      parkaTrim: new THREE.MeshLambertMaterial({ color: 0xb33b14, flatShading: true }),
      furCoat: new THREE.MeshLambertMaterial({ color: 0xd9c39e, flatShading: true }),
      beanie: new THREE.MeshLambertMaterial({ color: 0x1e2835, flatShading: true }),
      pants: new THREE.MeshLambertMaterial({ color: 0x25303f, flatShading: true }),
      boots: new THREE.MeshLambertMaterial({ color: 0x151a22, flatShading: true }),
      skin: new THREE.MeshLambertMaterial({ color: 0xe4b292, flatShading: true }),
      chainsawOrange: new THREE.MeshLambertMaterial({ color: 0xf26419, flatShading: true }),
      lanternGlow: new THREE.MeshBasicMaterial({ color: 0xffcc5c }),
      rope: new THREE.MeshBasicMaterial({ color: 0x8f7352 }),
      truckGreen: new THREE.MeshLambertMaterial({ color: 0x435b43, flatShading: true }),
      truckCabDark: new THREE.MeshLambertMaterial({ color: 0x314532, flatShading: true }),
      truckGlass: new THREE.MeshLambertMaterial({ color: 0x8eb3cc, flatShading: true }),
      truckTire: new THREE.MeshLambertMaterial({ color: 0x1c2026, flatShading: true }),
      truckHeadlight: new THREE.MeshBasicMaterial({ color: 0xfff1a8 }),
      truckTail: new THREE.MeshBasicMaterial({ color: 0xe63524 }),
      radioLed: new THREE.MeshBasicMaterial({ color: 0x3ef075 }),
      tarpBlue: new THREE.MeshLambertMaterial({ color: 0x3b668c, flatShading: true }),
    };

    // Build 3 tree tier prototypes (Young Pine, Siberian Spruce, Ancient Taiga Giant)
    SHARED.treeProtos = {
      pine: buildTreePrototype(11, 0.78, 5, 1.35, SHARED.mats.pineMid, SHARED.mats.bark),
      spruce: buildTreePrototype(22, 1.05, 7, 1.82, SHARED.mats.pineDark, SHARED.mats.bark),
      giant: buildTreePrototype(33, 1.34, 8, 2.25, SHARED.mats.larchDark, SHARED.mats.larchBark),
    };
  }

  function createScallopedTier(rBot, rTop, height, lobes, droop, seedOffset, snowMode) {
    const geo = new THREE.ConeGeometry(rBot, height, lobes * 2, 2, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.001) {
        const angle = Math.atan2(z, x);
        const tip = Math.cos(angle * lobes + seedOffset);
        const jit = Math.sin(angle * (lobes + 3) + seedOffset * 1.6) * 0.08;
        const th = (y + height * 0.5) / height;
        const scallop = snowMode ? 0.86 + tip * 0.18 + jit : 0.8 + tip * 0.29 + jit;
        const sr = (1 - th * (1 - rTop / Math.max(0.05, rBot))) * scallop;
        const nr = rBot * (r / rBot) * (0.36 + 0.64 * sr);
        x = Math.cos(angle) * nr;
        z = Math.sin(angle) * nr;
        if (th < 0.6) y -= (1 - th) * droop * (0.6 + 0.4 * Math.max(0, tip));
        pos.setXYZ(i, x, y, z);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  function buildTreePrototype(seed, hScale, tiers, baseRad, needleMat, barkMat) {
    const group = new THREE.Group();
    const rng = window.ForestNoise.mulberry32(seed);
    const totalH = 5.2 * hScale;

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13 * hScale, 0.28 * hScale, totalH * 0.45, 6),
      barkMat
    );
    trunk.position.y = totalH * 0.225;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    for (let t = 0; t < tiers; t++) {
      const p = t / (tiers - 1);
      const y = totalH * (0.24 + p * 0.72);
      const rad = baseRad * (1 - p * 0.78) * (0.93 + rng() * 0.14);
      const th = (1.32 - p * 0.44) * hScale;
      const lobes = Math.max(5, Math.round(9 - p * 3.5));
      const rot = rng() * Math.PI * 2;
      const droop = 0.21 * (1 - p * 0.5);

      const nMesh = new THREE.Mesh(createScallopedTier(rad, 0.04, th, lobes, droop, seed + t * 2.9, false), needleMat);
      nMesh.position.y = y;
      nMesh.rotation.y = rot;
      nMesh.castShadow = true;
      nMesh.receiveShadow = true;
      group.add(nMesh);

      const sMesh = new THREE.Mesh(
        createScallopedTier(rad * 0.87, 0.02, th * 0.75, lobes, droop * 0.7, seed + t * 2.9 + 0.14, true),
        t === tiers - 1 ? SHARED.mats.snowCap : SHARED.mats.snowSoft
      );
      sMesh.position.set(-0.04 * (1 - p), y + th * 0.18, -0.04 * (1 - p));
      sMesh.rotation.y = rot + 0.08;
      sMesh.castShadow = true;
      sMesh.receiveShadow = true;
      group.add(sMesh);
    }

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18 * hScale, 0.62 * hScale, 5), SHARED.mats.snowCap);
    spire.position.y = totalH * 0.99;
    spire.castShadow = true;
    group.add(spire);
    return group;
  }

  function createTree(tier, scale, rotY) {
    initShared();
    const pivot = new THREE.Group();
    const clone = SHARED.treeProtos[tier].clone();
    clone.scale.setScalar(scale);
    clone.rotation.y = rotY;
    pivot.add(clone);
    return pivot;
  }

  function createStump(scale, isGiant) {
    initShared();
    const g = new THREE.Group();
    const r = (isGiant ? 0.36 : 0.25) * scale;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.9, r * 1.15, 0.36, 7),
      isGiant ? SHARED.mats.larchBark : SHARED.mats.bark
    );
    body.position.y = 0.18;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.04, 7), SHARED.mats.cutWood);
    top.position.y = 0.36;
    g.add(top);
    return g;
  }

  function createLogMesh(isGiant) {
    initShared();
    const g = new THREE.Group();
    const len = isGiant ? 1.12 : 0.92;
    const rad = isGiant ? 0.155 : 0.125;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad * 1.04, len, 6),
      isGiant ? SHARED.mats.larchBark : SHARED.mats.bark
    );
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const capGeo = new THREE.CylinderGeometry(rad * 0.88, rad * 0.88, len + 0.02, 6);
    const cap = new THREE.Mesh(capGeo, SHARED.mats.cutWood);
    cap.rotation.z = Math.PI / 2;
    g.add(cap);
    return g;
  }

  // --- SIBERIAN LUMBERJACK CABIN WITH CUTAWAY ROOF ---
  function createCabin(cx, cz) {
    initShared();
    const root = new THREE.Group();
    root.position.set(cx, 0, cz);

    const W = 5.0; // X width (-2.5..+2.5)
    const D = 4.2; // Z depth (-2.1..+2.1)
    const H = 2.05;
    const T = 0.34; // log wall thickness

    // Warm wooden floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.16, D - 0.1), SHARED.mats.cabinFloor);
    floor.position.y = 0.08;
    floor.receiveShadow = true;
    root.add(floor);

    // Front wooden porch step (South side, doorway centered at x = 0.4)
    const porch = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.9), SHARED.mats.woodPlank);
    porch.position.set(0.4, 0.07, D / 2 + 0.42);
    porch.castShadow = true;
    porch.receiveShadow = true;
    root.add(porch);

    // Back wall (North)
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(W + 0.35, H, T), SHARED.mats.logWall);
    wallN.position.set(0, H / 2, -D / 2);
    wallN.castShadow = true;
    wallN.receiveShadow = true;
    root.add(wallN);

    // West wall
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(T, H, D + 0.35), SHARED.mats.logWall);
    wallW.position.set(-W / 2, H / 2, 0);
    wallW.castShadow = true;
    wallW.receiveShadow = true;
    root.add(wallW);

    // East wall + glowing cabin window facing the wood depot
    const wallE = new THREE.Mesh(new THREE.BoxGeometry(T, H, D + 0.35), SHARED.mats.logWall);
    wallE.position.set(W / 2, H / 2, 0);
    wallE.castShadow = true;
    wallE.receiveShadow = true;
    root.add(wallE);

    const winFrameE = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 1.02), SHARED.mats.woodDark);
    winFrameE.position.set(W / 2 + 0.02, 1.15, 0.0);
    root.add(winFrameE);
    const winGlassE = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.84), SHARED.mats.windowGlow);
    winGlassE.position.set(W / 2 + 0.02, 1.15, 0.0);
    root.add(winGlassE);

    // South wall split around open doorway (door opening: x from -0.25 to +1.05)
    const wallSL = new THREE.Mesh(new THREE.BoxGeometry(2.45, H, T), SHARED.mats.logWall);
    wallSL.position.set(-1.45, H / 2, D / 2);
    wallSL.castShadow = true;
    wallSL.receiveShadow = true;
    root.add(wallSL);

    const wallSR = new THREE.Mesh(new THREE.BoxGeometry(1.62, H, T), SHARED.mats.logWall);
    wallSR.position.set(1.86, H / 2, D / 2);
    wallSR.castShadow = true;
    wallSR.receiveShadow = true;
    root.add(wallSR);

    // South window
    const winFrameS = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.76, 0.42), SHARED.mats.woodDark);
    winFrameS.position.set(-1.35, 1.15, D / 2 + 0.02);
    root.add(winFrameS);
    const winGlassS = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.6, 0.45), SHARED.mats.windowGlow);
    winGlassS.position.set(-1.35, 1.15, D / 2 + 0.02);
    root.add(winGlassS);

    // Door frame lintel (part of cutaway or low beam)
    const doorPostL = new THREE.Mesh(new THREE.BoxGeometry(0.14, H, 0.4), SHARED.mats.woodDark);
    doorPostL.position.set(-0.22, H / 2, D / 2);
    root.add(doorPostL);
    const doorPostR = new THREE.Mesh(new THREE.BoxGeometry(0.14, H, 0.4), SHARED.mats.woodDark);
    doorPostR.position.set(1.04, H / 2, D / 2);
    root.add(doorPostR);

    // === INTERIOR FURNISHINGS (Revealed when Cutaway Roof hides!) ===
    // 1. Cast-Iron Stove ("Koza") in NW corner (-1.55, -1.15)
    const stoveGroup = new THREE.Group();
    stoveGroup.position.set(-1.55, 0.16, -1.15);
    const stoveBody = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.92, 0.72), SHARED.mats.ironDark);
    stoveBody.position.y = 0.46;
    stoveBody.castShadow = true;
    stoveGroup.add(stoveBody);

    const stovePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.85, 6), SHARED.mats.ironDark);
    stovePipe.position.set(0, 1.75, -0.1);
    stoveGroup.add(stovePipe);

    const stoveFireGlow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.06), SHARED.mats.stoveFire);
    stoveFireGlow.position.set(0, 0.44, 0.36);
    stoveGroup.add(stoveFireGlow);

    const stoveLight = new THREE.PointLight(0xff7f2a, 1.8, 10, 1.5);
    stoveLight.position.set(0.25, 1.15, 0.55);
    stoveGroup.add(stoveLight);
    root.add(stoveGroup);

    // 2. Cozy Wooden Bunk ("Prycza") in NE corner (+1.35, -1.18)
    const bedGroup = new THREE.Group();
    bedGroup.position.set(1.32, 0.16, -1.18);
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 1.05), SHARED.mats.woodDark);
    bedFrame.position.y = 0.21;
    bedGroup.add(bedFrame);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 0.95), SHARED.mats.blanketRed);
    blanket.position.set(-0.15, 0.48, 0);
    bedGroup.add(blanket);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.68), SHARED.mats.pillow);
    pillow.position.set(0.62, 0.5, 0);
    bedGroup.add(pillow);
    root.add(bedGroup);

    // 3. Wooden Table + CB Radio spot in SW corner (-1.5, +0.88)
    const tableGroup = new THREE.Group();
    tableGroup.position.set(-1.45, 0.16, 0.82);
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.82), SHARED.mats.woodPlank);
    tableTop.position.y = 0.66;
    tableGroup.add(tableTop);
    [[-0.52, -0.32], [0.52, -0.32], [-0.52, 0.32], [0.52, 0.32]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.66, 0.1), SHARED.mats.woodDark);
      leg.position.set(lx, 0.33, lz);
      tableGroup.add(leg);
    });

    // CB Radio (hidden until purchased!)
    const radioMesh = new THREE.Group();
    radioMesh.position.set(0.15, 0.82, -0.05);
    const radioBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.28), SHARED.mats.ironDark);
    radioMesh.add(radioBox);
    const radioLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), SHARED.mats.radioLed);
    radioLed.position.set(0.11, 0.03, 0.14);
    radioMesh.add(radioLed);
    const radioAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.55, 4), SHARED.mats.steel);
    radioAnt.position.set(-0.15, 0.35, -0.06);
    radioMesh.add(radioAnt);
    radioMesh.visible = false;
    tableGroup.add(radioMesh);
    root.add(tableGroup);

    // Exterior window warm light spill
    const exteriorWindowLight = new THREE.PointLight(0xffa642, 1.1, 10, 1.7);
    exteriorWindowLight.position.set(W / 2 + 1.2, 1.4, 0.2);
    root.add(exteriorWindowLight);

    // === CUTAWAY ROOF GROUP (Snow-laden pitched Siberian timber roof + stone chimney) ===
    const roofGroup = new THREE.Group();
    // Left & Right sloped roof planes with heavy white snow blankets
    const slopeGeo = new THREE.BoxGeometry(W + 0.95, 0.22, 2.95);
    const snowRoofGeo = new THREE.BoxGeometry(W + 0.9, 0.3, 2.88);

    const roofN = new THREE.Mesh(slopeGeo, SHARED.mats.woodDark);
    roofN.position.set(0, H + 0.68, -1.16);
    roofN.rotation.x = -0.46;
    roofN.castShadow = true;
    roofN.receiveShadow = true;
    roofGroup.add(roofN);

    const snowN = new THREE.Mesh(snowRoofGeo, SHARED.mats.snowCap);
    snowN.position.set(0, H + 0.88, -1.2);
    snowN.rotation.x = -0.46;
    snowN.castShadow = true;
    snowN.receiveShadow = true;
    roofGroup.add(snowN);

    const roofS = new THREE.Mesh(slopeGeo, SHARED.mats.woodDark);
    roofS.position.set(0, H + 0.68, 1.16);
    roofS.rotation.x = 0.46;
    roofS.castShadow = true;
    roofS.receiveShadow = true;
    roofGroup.add(roofS);

    const snowS = new THREE.Mesh(snowRoofGeo, SHARED.mats.snowCap);
    snowS.position.set(0, H + 0.88, 1.2);
    snowS.rotation.x = 0.46;
    snowS.castShadow = true;
    snowS.receiveShadow = true;
    roofGroup.add(snowS);

    // Gable triangles (West & East)
    const gableGeo = new THREE.ConeGeometry(2.35, 1.28, 3);
    const gW = new THREE.Mesh(gableGeo, SHARED.mats.logWall);
    gW.position.set(-W / 2 + 0.05, H + 0.6, 0);
    gW.rotation.y = Math.PI / 2;
    gW.scale.set(1.05, 1, 0.16);
    roofGroup.add(gW);
    const gE = gW.clone();
    gE.position.x = W / 2 - 0.05;
    roofGroup.add(gE);

    // Stone chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.55, 0.68), SHARED.mats.stone);
    chimney.position.set(-1.55, H + 1.4, -1.15);
    chimney.castShadow = true;
    roofGroup.add(chimney);

    root.add(roofGroup);

    // Chimney smoke puffs (always above cabin when stove is lit)
    const smokes = [];
    const smokeGeo = new THREE.DodecahedronGeometry(0.24, 0);
    for (let i = 0; i < 10; i++) {
      const sm = new THREE.Mesh(
        smokeGeo,
        new THREE.MeshLambertMaterial({ color: 0xe6eff8, transparent: true, opacity: 0.32, flatShading: true })
      );
      sm.userData = { life: i / 10, dx: 0.22 + Math.random() * 0.12 };
      root.add(sm);
      smokes.push(sm);
    }

    // Wall box colliders (leaving the South door opening [cx - 0.25 .. cx + 1.05] completely walkable!)
    const wallBoxes = [
      { minX: cx - 2.7, maxX: cx + 2.7, minZ: cz - 2.35, maxZ: cz - 1.85 }, // North wall
      { minX: cx - 2.75, maxX: cx - 2.25, minZ: cz - 2.3, maxZ: cz + 2.3 }, // West wall
      { minX: cx + 2.25, maxX: cx + 2.75, minZ: cz - 2.3, maxZ: cz + 2.3 }, // East wall
      { minX: cx - 2.7, maxX: cx - 0.26, minZ: cz + 1.85, maxZ: cz + 2.35 }, // South-Left wall
      { minX: cx + 1.06, maxX: cx + 2.7, minZ: cz + 1.85, maxZ: cz + 2.35 }, // South-Right wall
      // Interior furniture subtle colliders
      { minX: cx - 2.1, maxX: cx - 1.05, minZ: cz - 1.65, maxZ: cz - 0.68 }, // Stove
      { minX: cx + 0.42, maxX: cx + 2.2, minZ: cz - 1.75, maxZ: cz - 0.62 }, // Bed
      { minX: cx - 2.15, maxX: cx - 0.75, minZ: cz + 0.35, maxZ: cz + 1.28 }, // Table
    ];

    let roofLift = 0;
    function update(dt, time, playerInside, stoveFuel, nightFactor, hasRadio) {
      radioMesh.visible = hasRadio;

      // Smooth cutaway roof lift & vanish when player steps inside!
      const targetLift = playerInside ? 1 : 0;
      roofLift += (targetLift - roofLift) * Math.min(1, dt * 11);
      roofGroup.position.y = roofLift * 2.4;
      roofGroup.visible = roofLift < 0.72;

      const lit = stoveFuel > 0.01;
      stoveFireGlow.visible = lit;
      const flick = Math.sin(time * 12) * 0.25 + Math.cos(time * 17) * 0.15;
      stoveLight.intensity = lit ? 1.85 + flick : 0;

      // Warm window glow increases at twilight/night if stove lit
      const glowOn = lit && (nightFactor > 0.18 || playerInside);
      winGlassE.material = glowOn ? SHARED.mats.windowGlow : SHARED.mats.windowDark;
      winGlassS.material = glowOn ? SHARED.mats.windowGlow : SHARED.mats.windowDark;
      exteriorWindowLight.intensity = lit ? 0.45 + nightFactor * 1.45 + flick * 0.12 : 0;

      // Chimney smoke
      smokes.forEach((s) => {
        s.visible = lit && !playerInside;
        if (!s.visible) return;
        const u = s.userData;
        u.life += dt * 0.2;
        if (u.life > 1) u.life -= 1;
        s.position.set(
          -1.55 + u.life * 2.1 * u.dx * 3 + Math.sin(time + u.life * 4) * 0.16,
          H + 2.25 + u.life * 4.5,
          -1.15 + u.life * 1.1
        );
        s.scale.setScalar(0.55 + u.life * 1.8);
        s.material.opacity = Math.sin(u.life * Math.PI) * 0.36;
      });
    }

    return {
      group: root,
      wallBoxes,
      bounds: { minX: cx - 2.35, maxX: cx + 2.35, minZ: cz - 1.95, maxZ: cz + 1.95 },
      stovePos: { x: cx - 1.4, z: cz - 0.55 },
      bedPos: { x: cx + 1.1, z: cz - 0.45 },
      radioPos: { x: cx - 1.2, z: cz + 0.7 },
      doorPos: { x: cx + 0.4, z: cz + 2.4 },
      update,
    };
  }

  // --- WOOD DEPOT (Storage Shelter where stacked logs visibly accumulate!) ---
  function createDepot(dx, dz) {
    initShared();
    const group = new THREE.Group();
    group.position.set(dx, 0, dz);

    // Timber base skids
    [-1.4, 0, 1.4].forEach((px) => {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 2.2), SHARED.mats.woodDark);
      skid.position.set(px, 0.06, 0);
      skid.receiveShadow = true;
      group.add(skid);
    });

    // 4 Corner Posts + Snowy Lean-to Roof
    [[-1.8, -1.0], [1.8, -1.0], [-1.8, 1.0], [1.8, 1.0]].forEach(([px, pz]) => {
      const h = pz < 0 ? 1.85 : 2.15;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.16), SHARED.mats.woodDark);
      post.position.set(px, h / 2, pz);
      post.castShadow = true;
      group.add(post);
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.14, 2.6), SHARED.mats.woodPlank);
    roof.position.set(0, 2.08, 0);
    roof.rotation.x = -0.15;
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.22, 2.5), SHARED.mats.snowCap);
    roofSnow.position.set(0, 2.24, 0);
    roofSnow.rotation.x = -0.15;
    roofSnow.castShadow = true;
    group.add(roofSnow);

    // Pre-created visual stack of up to 42 logs
    const visualLogs = [];
    for (let i = 0; i < 42; i++) {
      const layer = Math.floor(i / 14);
      const inLayer = i % 14;
      const col = inLayer % 7;
      const row = Math.floor(inLayer / 7);
      const lm = createLogMesh(i % 5 === 0);
      lm.rotation.y = Math.PI / 2;
      lm.position.set(-1.32 + col * 0.44, 0.24 + layer * 0.24, -0.48 + row * 0.96);
      lm.visible = false;
      group.add(lm);
      visualLogs.push(lm);
    }

    function setLogCount(count) {
      const show = Math.min(visualLogs.length, Math.max(0, count));
      for (let i = 0; i < visualLogs.length; i++) {
        visualLogs[i].visible = i < show;
      }
    }

    return {
      group,
      x: dx,
      z: dz,
      colliderBox: { minX: dx - 2.0, maxX: dx + 2.0, minZ: dz - 1.15, maxZ: dz + 1.15 },
      setLogCount,
    };
  }

  // --- WOODEN SLED (Sanie) with dynamic log capacity & tow rope ---
  function createSled() {
    initShared();
    const root = new THREE.Group();

    const sledVisual = new THREE.Group();
    root.add(sledVisual);

    // Curved wooden runners
    [-0.42, 0.42].forEach((rx) => {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 1.85), SHARED.mats.woodSled);
      runner.position.set(rx, 0.08, 0);
      runner.castShadow = true;
      sledVisual.add(runner);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.42), SHARED.mats.woodSled);
      tip.position.set(rx, 0.18, 0.98);
      tip.rotation.x = -0.58;
      sledVisual.add(tip);
    });

    // Timber slats & side stakes
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 1.65), SHARED.mats.woodPlank);
    deck.position.set(0, 0.22, -0.05);
    deck.castShadow = true;
    deck.receiveShadow = true;
    sledVisual.add(deck);

    [[-0.44, -0.65], [0.44, -0.65], [-0.44, 0.55], [0.44, 0.55]].forEach(([sx, sz]) => {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.55, 5), SHARED.mats.woodDark);
      stake.position.set(sx, 0.46, sz);
      stake.castShadow = true;
      sledVisual.add(stake);
    });

    // Stacked logs on sled (up to 14 visual logs!)
    const sledLogs = [];
    for (let i = 0; i < 14; i++) {
      const layer = Math.floor(i / 4);
      const col = i % 4;
      const lm = createLogMesh(false);
      lm.rotation.y = Math.PI / 2;
      lm.scale.set(1.25, 0.88, 0.88);
      lm.position.set(-0.3 + col * 0.2, 0.36 + layer * 0.19, -0.05);
      lm.visible = false;
      sledVisual.add(lm);
      sledLogs.push(lm);
    }

    // Tow rope mesh (lives in world space, updated dynamically when hitched)
    const ropeGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 4);
    const ropeMesh = new THREE.Mesh(ropeGeo, SHARED.mats.rope);
    ropeMesh.visible = false;

    function setTier(tier) {
      const scaleW = tier === 1 ? 1.0 : tier === 2 ? 1.18 : 1.35;
      const scaleL = tier === 1 ? 1.0 : tier === 2 ? 1.12 : 1.24;
      sledVisual.scale.set(scaleW, 1, scaleL);
    }

    function setLogCount(count) {
      for (let i = 0; i < sledLogs.length; i++) {
        sledLogs[i].visible = i < count;
      }
    }

    function updateRope(hitched, px, pz, sx, sz, sHeading) {
      ropeMesh.visible = hitched;
      if (!hitched) return;
      const frontX = sx + Math.sin(sHeading) * 0.95;
      const frontZ = sz + Math.cos(sHeading) * 0.95;
      const a = new THREE.Vector3(frontX, 0.28, frontZ);
      const b = new THREE.Vector3(px, 0.62, pz);
      const dist = a.distanceTo(b);
      ropeMesh.position.copy(a).lerp(b, 0.5);
      ropeMesh.scale.set(1, Math.max(0.05, dist), 1);
      ropeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    }

    return { group: root, ropeMesh, setTier, setLogCount, updateRope };
  }

  // --- SIBERIAN URAL / KAMAZ LOGGING TRUCK ---
  function createTruck() {
    initShared();
    const root = new THREE.Group();

    // Chassis frame
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 2.2), SHARED.mats.ironDark);
    chassis.position.set(0, 0.72, 0);
    chassis.castShadow = true;
    root.add(chassis);

    // Cab (front faces +X)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 2.15), SHARED.mats.truckGreen);
    cab.position.set(1.65, 1.75, 0);
    cab.castShadow = true;
    cab.receiveShadow = true;
    root.add(cab);

    // Long Ural engine hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.08, 1.75), SHARED.mats.truckCabDark);
    hood.position.set(2.95, 1.4, 0);
    hood.castShadow = true;
    root.add(hood);

    // Snow cap on cab & hood
    const cabSnow = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 2.05), SHARED.mats.snowCap);
    cabSnow.position.set(1.65, 2.68, 0);
    root.add(cabSnow);

    // Windshield
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 1.85), SHARED.mats.truckGlass);
    glass.position.set(2.52, 2.05, 0);
    root.add(glass);

    // Headlights + warm light cones
    [-0.65, 0.65].forEach((hz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.28), SHARED.mats.truckHeadlight);
      hl.position.set(3.62, 1.25, hz);
      root.add(hl);
    });
    const headLight = new THREE.PointLight(0xffe799, 2.2, 16, 1.5);
    headLight.position.set(5.4, 1.4, 0);
    root.add(headLight);

    // Tail lights
    [-0.85, 0.85].forEach((tz) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.25), SHARED.mats.truckTail);
      tl.position.set(-3.2, 1.0, tz);
      root.add(tl);
    });

    // Timber Flatbed & Steel Stakes
    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.22, 2.3), SHARED.mats.woodDark);
    bed.position.set(-1.25, 1.08, 0);
    bed.castShadow = true;
    root.add(bed);

    [-2.7, -1.25, 0.2].forEach((sx) => {
      [-1.08, 1.08].forEach((sz) => {
        const stake = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.12), SHARED.mats.ironDark);
        stake.position.set(sx, 1.75, sz);
        stake.castShadow = true;
        root.add(stake);
      });
    });

    // Truck cargo logs (filled when player sells timber!)
    const bedLogs = [];
    for (let i = 0; i < 16; i++) {
      const layer = Math.floor(i / 4);
      const col = i % 4;
      const lm = createLogMesh(i % 3 === 0);
      lm.scale.set(3.4, 1.25, 1.25);
      lm.position.set(-1.25, 1.34 + layer * 0.34, -0.68 + col * 0.45);
      lm.visible = false;
      root.add(lm);
      bedLogs.push(lm);
    }

    // 6 Big Chunky Wheels (3 axles!)
    const wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.42, 8);
    wheelGeo.rotateX(Math.PI / 2);
    [-2.25, -0.95, 2.45].forEach((wx) => {
      [-1.15, 1.15].forEach((wz) => {
        const w = new THREE.Mesh(wheelGeo, SHARED.mats.truckTire);
        w.position.set(wx, 0.56, wz);
        w.castShadow = true;
        root.add(w);
        wheels.push(w);
      });
    });

    // Exhaust stack + diesel puffs
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 5), SHARED.mats.ironDark);
    exhaust.position.set(0.7, 2.2, -1.05);
    root.add(exhaust);

    const fumes = [];
    const fumeGeo = new THREE.DodecahedronGeometry(0.18, 0);
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Mesh(
        fumeGeo,
        new THREE.MeshLambertMaterial({ color: 0xc8d2dc, transparent: true, opacity: 0.3, flatShading: true })
      );
      f.userData = { life: i / 8 };
      root.add(f);
      fumes.push(f);
    }

    function setCargoLogs(n) {
      const show = Math.min(bedLogs.length, Math.max(0, Math.ceil(n / 2)));
      for (let i = 0; i < bedLogs.length; i++) {
        bedLogs[i].visible = i < show;
      }
    }

    function update(dt, speed, engineOn, nightFactor) {
      wheels.forEach((w) => {
        w.rotation.z -= speed * dt * 1.4;
      });
      headLight.intensity = engineOn ? 0.9 + nightFactor * 2.8 : 0;
      fumes.forEach((f) => {
        f.visible = engineOn;
        if (!engineOn) return;
        f.userData.life += dt * (speed > 0.2 ? 0.95 : 0.45);
        if (f.userData.life > 1) f.userData.life -= 1;
        const l = f.userData.life;
        f.position.set(0.7 - l * 1.1, 3.1 + l * 1.6, -1.05 - l * 0.4);
        f.scale.setScalar(0.5 + l * 1.5);
        f.material.opacity = Math.sin(l * Math.PI) * 0.32;
      });
    }

    return { group: root, setCargoLogs, update };
  }

  // --- LUMBERJACK CHARACTER WITH TOOLS, LANTERN, CARRIED LOGS & COAT UPGRADE ---
  function createLumberjack() {
    initShared();
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    function makeLeg(xOff) {
      const hip = new THREE.Group();
      hip.position.set(xOff, 0.44, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.42, 0.16), SHARED.mats.pants);
      leg.position.y = -0.19;
      leg.castShadow = true;
      hip.add(leg);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.22), SHARED.mats.boots);
      boot.position.set(0, -0.38, 0.03);
      boot.castShadow = true;
      hip.add(boot);
      return hip;
    }

    const leftLeg = makeLeg(-0.11);
    const rightLeg = makeLeg(0.11);
    bodyPivot.add(leftLeg, rightLeg);

    const torso = new THREE.Group();
    torso.position.y = 0.44;
    bodyPivot.add(torso);

    const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.3), SHARED.mats.parkaOrange);
    jacket.position.y = 0.26;
    jacket.castShadow = true;
    jacket.receiveShadow = true;
    torso.add(jacket);

    // Fur collar (visible when Siberian Coat is bought!)
    const furCollar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.34), SHARED.mats.furCoat);
    furCollar.position.y = 0.51;
    furCollar.visible = false;
    torso.add(furCollar);

    function makeArm(xOff) {
      const shoulder = new THREE.Group();
      shoulder.position.set(xOff, 0.44, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.15), SHARED.mats.parkaOrange);
      sleeve.position.y = -0.17;
      sleeve.castShadow = true;
      shoulder.add(sleeve);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.11), SHARED.mats.boots);
      hand.position.y = -0.36;
      shoulder.add(hand);
      return shoulder;
    }

    const leftArm = makeArm(-0.29);
    const rightArm = makeArm(0.29);
    torso.add(leftArm, rightArm);

    // Tool anchor attached to right hand
    const toolAnchor = new THREE.Group();
    toolAnchor.position.set(0, -0.36, 0.08);
    rightArm.add(toolAnchor);

    // 1a. Axe (basic & forged)
    const axeGroup = new THREE.Group();
    const axeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.82, 5), SHARED.mats.woodSled);
    axeHandle.rotation.x = Math.PI / 2;
    axeHandle.position.z = 0.34;
    axeGroup.add(axeHandle);
    const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.22), SHARED.mats.steel);
    axeHead.position.set(0, 0.08, 0.68);
    axeGroup.add(axeHead);
    toolAnchor.add(axeGroup);

    // 1b. Chainsaw
    const sawGroup = new THREE.Group();
    const sawBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.34), SHARED.mats.chainsawOrange);
    sawBody.position.z = 0.24;
    sawGroup.add(sawBody);
    const sawBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.62), SHARED.mats.steel);
    sawBlade.position.z = 0.68;
    sawGroup.add(sawBlade);
    sawGroup.visible = false;
    toolAnchor.add(sawGroup);

    // 2. Snow Shovel
    const shovelGroup = new THREE.Group();
    const shHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.96, 5), SHARED.mats.woodSled);
    shHandle.rotation.x = Math.PI / 2;
    shHandle.position.z = 0.38;
    shovelGroup.add(shHandle);
    const shBlade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.34), SHARED.mats.steel);
    shBlade.position.set(0, -0.02, 0.88);
    shovelGroup.add(shBlade);
    shovelGroup.visible = false;
    toolAnchor.add(shovelGroup);

    // 3. Oil Lantern + Warm Point Light
    const lanternGroup = new THREE.Group();
    const lCage = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.18), SHARED.mats.lanternGlow);
    lCage.position.set(0, -0.14, 0.24);
    lanternGroup.add(lCage);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 4), SHARED.mats.ironDark);
    lCap.position.set(0, 0.02, 0.24);
    lCap.rotation.y = Math.PI / 4;
    lanternGroup.add(lCap);
    lanternGroup.visible = false;
    toolAnchor.add(lanternGroup);

    const lanternLight = new THREE.PointLight(0xffb44c, 0, 14, 1.45);
    lanternLight.position.set(0.25, 0.95, 0.45);
    torso.add(lanternLight);

    // Carried logs in arms (up to 2)
    const carryGroup = new THREE.Group();
    carryGroup.position.set(0, 0.25, 0.32);
    const carryLog1 = createLogMesh(false);
    carryLog1.scale.set(0.75, 0.85, 0.85);
    carryLog1.visible = false;
    const carryLog2 = createLogMesh(false);
    carryLog2.scale.set(0.75, 0.85, 0.85);
    carryLog2.position.y = 0.2;
    carryLog2.visible = false;
    carryGroup.add(carryLog1, carryLog2);
    torso.add(carryGroup);

    // Head + Siberian Ushanka Hat
    const head = new THREE.Group();
    head.position.set(0, 0.58, 0);
    torso.add(head);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.23, 0.24), SHARED.mats.skin);
    face.position.y = 0.11;
    face.castShadow = true;
    head.add(face);
    const hat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.19, 0.28), SHARED.mats.beanie);
    hat.position.set(0, 0.23, -0.01);
    hat.castShadow = true;
    head.add(hat);
    // Ear flaps
    [-0.15, 0.15].forEach((ex) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.12), SHARED.mats.beanie);
      flap.position.set(ex, 0.14, -0.02);
      head.add(flap);
    });

    function updateVisuals(dt, time, state) {
      const { speedRatio, walkCycle, tool, axeTier, shovelTier, hasCoat, hasLantern, carryCount, swingTimer, pullingSled } = state;

      furCollar.visible = hasCoat;
      carryLog1.visible = carryCount >= 1;
      carryLog2.visible = carryCount >= 2;

      const showingTool = carryCount === 0;
      axeGroup.visible = showingTool && tool === 'axe' && axeTier < 3;
      sawGroup.visible = showingTool && tool === 'axe' && axeTier >= 3;
      shovelGroup.visible = showingTool && tool === 'shovel';
      shBlade.scale.x = shovelTier >= 2 ? 1.35 : 1.0;
      lanternGroup.visible = showingTool && tool === 'lantern';

      // Lantern light active when holding lantern (stronger with oil lantern upgrade!)
      const lanternOn = tool === 'lantern' && carryCount === 0;
      const targetIntensity = lanternOn ? (hasLantern ? 2.45 : 1.05) + Math.sin(time * 10) * 0.12 : 0;
      lanternLight.distance = hasLantern ? 17 : 8.5;
      lanternLight.intensity += (targetIntensity - lanternLight.intensity) * Math.min(1, dt * 12);

      const swing = Math.sin(walkCycle) * 0.58 * speedRatio;
      const bob = Math.abs(Math.cos(walkCycle)) * 0.06 * speedRatio;
      bodyPivot.position.y += (bob - bodyPivot.position.y) * Math.min(1, dt * 14);
      torso.rotation.x = (pullingSled ? 0.22 : 0.08) * speedRatio;

      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;

      if (carryCount > 0) {
        leftArm.rotation.x = -0.85;
        rightArm.rotation.x = -0.85;
      } else if (swingTimer > 0) {
        const p = Math.sin(swingTimer * Math.PI);
        if (tool === 'shovel') {
          rightArm.rotation.x = -0.6 - p * 0.85;
          leftArm.rotation.x = -0.5 - p * 0.5;
        } else {
          rightArm.rotation.x = -1.35 + p * 1.95;
          leftArm.rotation.x = -0.4 + p * 0.5;
        }
      } else if (tool === 'lantern') {
        rightArm.rotation.x = -1.05;
        leftArm.rotation.x = swing * 0.7;
      } else if (pullingSled) {
        leftArm.rotation.x = 0.45;
        rightArm.rotation.x = 0.45;
      } else {
        leftArm.rotation.x = -swing * 0.75;
        rightArm.rotation.x = swing * 0.75;
      }
    }

    return { group: root, updateVisuals };
  }

  return {
    initShared,
    getMaterials: () => {
      initShared();
      return SHARED.mats;
    },
    createTree,
    createStump,
    createLogMesh,
    createCabin,
    createDepot,
    createSled,
    createTruck,
    createLumberjack,
  };
})();
