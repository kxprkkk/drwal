// Siberian Taiga World: Dynamic Pixel Snow Clearing Canvas, Sled & Foot Tracks, Harvestable Trees, Falling Physics, Dropped Logs
window.TaigaWorld = (function () {
  const WORLD_SIZE = 112;
  const MIN_X = -56;
  const MAX_X = 56;
  const MIN_Z = -92;
  const MAX_Z = 20;
  const CANVAS_RES = 768; // ~6.85 crisp hi-bit pixels per world unit
  const GRID_RES = 112;   // 1 cell per world unit for snow depth queries

  const TREE_SPECS = {
    pine:   { label: 'Młoda sosna',      hp: 3, logs: 2, value: 9,  colR: 0.45, scaleMin: 0.85, scaleMax: 1.05 },
    spruce: { label: 'Świerk syberyjski', hp: 5, logs: 3, value: 11, colR: 0.58, scaleMin: 0.92, scaleMax: 1.15 },
    giant:  { label: 'Modrzew tajgi',    hp: 8, logs: 5, value: 15, colR: 0.72, scaleMin: 0.98, scaleMax: 1.22 },
  };

  function createWorld(scene, seedInput) {
    const noise = window.ForestNoise.createNoise(seedInput);
    const group = new THREE.Group();
    scene.add(group);

    // --- 1. DYNAMIC HI-BIT PIXEL SNOW CANVAS & SNOW DEPTH GRID ---
    const snowCanvas = document.createElement('canvas');
    snowCanvas.width = CANVAS_RES;
    snowCanvas.height = CANVAS_RES;
    const sctx = snowCanvas.getContext('2d');
    sctx.imageSmoothingEnabled = false;

    const snowGrid = new Float32Array(GRID_RES * GRID_RES);
    snowGrid.fill(1.0); // 1.0 = deep Siberian snow, 0.0 = shoveled packed trail

    function worldToCanvas(wx, wz) {
      const u = (wx - MIN_X) / WORLD_SIZE;
      const v = (wz - MIN_Z) / WORLD_SIZE;
      return [u * CANVAS_RES, v * CANVAS_RES];
    }

    function worldToGrid(wx, wz) {
      const gx = Math.floor(((wx - MIN_X) / WORLD_SIZE) * GRID_RES);
      const gz = Math.floor(((wz - MIN_Z) / WORLD_SIZE) * GRID_RES);
      return [Math.max(0, Math.min(GRID_RES - 1, gx)), Math.max(0, Math.min(GRID_RES - 1, gz))];
    }

    function paintBaseSnow() {
      sctx.fillStyle = '#f5f9fd';
      sctx.fillRect(0, 0, CANVAS_RES, CANVAS_RES);

      // Subtle snowdrift bands & hi-bit snow grain
      const rng = window.ForestNoise.mulberry32(noise.seed ^ 0x192837);
      for (let i = 0; i < 6500; i++) {
        const x = Math.floor(rng() * CANVAS_RES);
        const y = Math.floor(rng() * CANVAS_RES);
        const r = rng();
        sctx.fillStyle = r < 0.55 ? '#e9f1f9' : r < 0.85 ? '#dfe9f4' : '#ffffff';
        sctx.fillRect(x, y, r < 0.25 ? 2 : 1, 1);
      }

      // Paint the frozen southern logging truck track along z = +11.6
      const [, roadY] = worldToCanvas(0, 11.6);
      // Soft packed snow roadbed
      sctx.fillStyle = '#d8e4f0';
      sctx.fillRect(0, Math.round(roadY - 12), CANVAS_RES, 24);
      // Twin dark-blue-grey tire ruts from heavy Ural trucks
      sctx.fillStyle = '#b4c6d9';
      sctx.fillRect(0, Math.round(roadY - 7), CANVAS_RES, 4);
      sctx.fillRect(0, Math.round(roadY + 3), CANVAS_RES, 4);
      sctx.fillStyle = '#9db3c9';
      sctx.fillRect(0, Math.round(roadY - 6), CANVAS_RES, 2);
      sctx.fillRect(0, Math.round(roadY + 4), CANVAS_RES, 2);

      // Mark road as packed low snow in grid
      for (let gx = 0; gx < GRID_RES; gx++) {
        for (let gz = 0; gz < GRID_RES; gz++) {
          const wz = MIN_Z + (gz + 0.5);
          if (wz > 9.8 && wz < 13.6) {
            snowGrid[gz * GRID_RES + gx] = 0.15;
          }
        }
      }
    }

    paintBaseSnow();

    const snowTex = new THREE.CanvasTexture(snowCanvas);
    snowTex.magFilter = THREE.NearestFilter;
    snowTex.minFilter = THREE.NearestFilter;
    snowTex.generateMipmaps = false;

    const groundMat = new THREE.MeshLambertMaterial({ map: snowTex, color: 0xffffff });
    const groundGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.set((MIN_X + MAX_X) / 2, 0, (MIN_Z + MAX_Z) / 2);
    groundMesh.receiveShadow = true;
    group.add(groundMesh);

    // Seamless endless snow skirt underneath the interactive canvas so tall portrait screens never see a ground edge
    const skirtGeo = new THREE.PlaneGeometry(420, 420);
    skirtGeo.rotateX(-Math.PI / 2);
    const skirtMat = new THREE.MeshLambertMaterial({ color: 0xf5f9fd });
    const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    skirtMesh.position.set(0, -0.02, -30);
    skirtMesh.receiveShadow = true;
    group.add(skirtMesh);

    let texDirty = false;

    function getSnowDepth(wx, wz) {
      const [gx, gz] = worldToGrid(wx, wz);
      return snowGrid[gz * GRID_RES + gx];
    }

    // Shovel clearing: carves crisp packed path + white snow berms at edges!
    function clearSnowAt(wx, wz, radius) {
      const [cx, cy] = worldToCanvas(wx, wz);
      const pxRad = Math.round((radius / WORLD_SIZE) * CANVAS_RES);

      // Subtle bright white snow berm around outer rim
      sctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      sctx.beginPath();
      sctx.arc(cx, cy, pxRad + 2, 0, Math.PI * 2);
      sctx.fill();

      // Packed shoveled snow-ice path
      sctx.fillStyle = '#cddbe8';
      sctx.beginPath();
      sctx.arc(cx, cy, pxRad, 0, Math.PI * 2);
      sctx.fill();

      // Inner slightly textured packed trail core
      sctx.fillStyle = '#bfcddd';
      sctx.beginPath();
      sctx.arc(cx, cy, Math.max(2, pxRad - 2), 0, Math.PI * 2);
      sctx.fill();

      // Tiny pixel earth/pine needle flecks on cleared path
      for (let i = 0; i < 4; i++) {
        const ox = (Math.random() - 0.5) * pxRad * 1.4;
        const oz = (Math.random() - 0.5) * pxRad * 1.4;
        sctx.fillStyle = i === 0 ? '#a8b7c7' : '#d8e4ef';
        sctx.fillRect(Math.round(cx + ox), Math.round(cy + oz), 1, 1);
      }

      // Update depth grid
      const [gx0, gz0] = worldToGrid(wx - radius, wz - radius);
      const [gx1, gz1] = worldToGrid(wx + radius, wz + radius);
      let clearedAny = false;
      for (let gz = gz0; gz <= gz1; gz++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          const cellX = MIN_X + gx + 0.5;
          const cellZ = MIN_Z + gz + 0.5;
          if (Math.hypot(cellX - wx, cellZ - wz) <= radius + 0.35) {
            if (snowGrid[gz * GRID_RES + gx] > 0.2) clearedAny = true;
            snowGrid[gz * GRID_RES + gx] = 0.0;
          }
        }
      }
      texDirty = true;
      return clearedAny;
    }

    // Small initial cleared doorstep in front of cabin door (leaving the yard for the player to shovel!)
    clearSnowAt(-4.4, 7.9, 1.05);

    function stampFootprint(wx, wz, heading, isLeft) {
      const side = isLeft ? -1 : 1;
      const fx = wx + Math.cos(heading) * 0.14 * side;
      const fz = wz - Math.sin(heading) * 0.14 * side;
      const [cx, cy] = worldToCanvas(fx, fz);
      const depth = getSnowDepth(fx, fz);
      sctx.fillStyle = depth > 0.35 ? 'rgba(130, 162, 196, 0.85)' : 'rgba(148, 170, 194, 0.5)';
      sctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2);
      texDirty = true;
    }

    function stampSledTrack(wx, wz, heading) {
      // Two parallel runner grooves left behind sled
      [-0.42, 0.42].forEach((offset) => {
        const rx = wx + Math.cos(heading) * offset;
        const rz = wz - Math.sin(heading) * offset;
        const [cx, cy] = worldToCanvas(rx, rz);
        sctx.fillStyle = 'rgba(142, 172, 204, 0.72)';
        sctx.fillRect(Math.round(cx), Math.round(cy), 2, 2);
      });
      // Pulling a sled gently packs down snow slightly
      const [gx, gz] = worldToGrid(wx, wz);
      snowGrid[gz * GRID_RES + gx] = Math.max(0.25, snowGrid[gz * GRID_RES + gx] - 0.08);
      texDirty = true;
    }

    function stampWoodchips(wx, wz) {
      const [cx, cy] = worldToCanvas(wx, wz);
      for (let i = 0; i < 12; i++) {
        const ox = (Math.random() - 0.5) * 12;
        const oy = (Math.random() - 0.5) * 12;
        sctx.fillStyle = i % 2 === 0 ? '#c99f6b' : '#8a6442';
        sctx.fillRect(Math.round(cx + ox), Math.round(cy + oy), 2, 1);
      }
      texDirty = true;
    }

    // Overnight snowfall: gently dusts shoveled paths & softens old tracks
    function overnightSnowfall() {
      sctx.fillStyle = 'rgba(245, 249, 253, 0.36)';
      sctx.fillRect(0, 0, CANVAS_RES, CANVAS_RES);
      // Keep southern road ruts visible
      const [, roadY] = worldToCanvas(0, 11.6);
      sctx.fillStyle = 'rgba(180, 198, 217, 0.55)';
      sctx.fillRect(0, Math.round(roadY - 7), CANVAS_RES, 4);
      sctx.fillRect(0, Math.round(roadY + 3), CANVAS_RES, 4);

      for (let i = 0; i < snowGrid.length; i++) {
        snowGrid[i] = Math.min(1.0, snowGrid[i] + 0.32);
      }
      // Keep southern road passable
      for (let gx = 0; gx < GRID_RES; gx++) {
        for (let gz = 0; gz < GRID_RES; gz++) {
          const wz = MIN_Z + (gz + 0.5);
          if (wz > 9.8 && wz < 13.6) snowGrid[gz * GRID_RES + gx] = 0.2;
        }
      }
      texDirty = true;
    }

    // --- 2. SOUTHERN EDGE BORDER POSTS & DENSE BACKGROUND TAIGA WALL ---
    const mats = window.TaigaAssets.getMaterials();
    for (let px = -50; px <= 50; px += 8) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 5), mats.woodDark);
      post.position.set(px, 0.45, 14.3);
      post.castShadow = true;
      group.add(post);
      // Decorative impenetrable southern border trees beyond road
      if (Math.abs(px) % 16 !== 0 || Math.abs(px) > 12) {
        const bt = window.TaigaAssets.createTree('spruce', 1.05, px * 0.7);
        bt.position.set(px + 2, 0, 16.5 + (Math.abs(px) % 3));
        group.add(bt);
      }
    }

    // --- 3. HARVESTABLE SIBERIAN TAIGA TREES ---
    const trees = [];
    const stumps = [];
    const droppedLogs = [];

    function isHomesteadReserved(x, z) {
      // Keep cabin, depot, yard, and southern truck road clear of trees
      if (z > 2.2) return true;
      if (x > -10.5 && x < 9.5 && z > -2.5) return true;
      return false;
    }

    const rng = window.ForestNoise.mulberry32(noise.seed);
    let attempts = 0;
    while (trees.length < 210 && attempts < 2200) {
      attempts++;
      const wx = MIN_X + 4 + rng() * (WORLD_SIZE - 8);
      const wz = MIN_Z + 4 + rng() * (MAX_Z - MIN_Z - 14);
      if (isHomesteadReserved(wx, wz)) continue;

      const density = noise.fbm(wx * 0.04, wz * 0.04, 3);
      if (density < 0.34 && rng() < 0.72) continue;

      let tooClose = false;
      const minGap = density > 0.56 ? 2.55 : 3.4;
      for (let i = 0; i < trees.length; i++) {
        const dx = wx - trees[i].x;
        const dz = wz - trees[i].z;
        if (dx * dx + dz * dz < minGap * minGap) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      // Deeper north or far east/west -> more Siberian Spruces and Ancient Taiga Giants!
      const distNorth = Math.max(0, 2 - wz);
      const rTier = rng();
      let tier = 'pine';
      if (distNorth > 22 && rTier < 0.34) tier = 'giant';
      else if (distNorth > 8 && rTier < 0.68) tier = 'spruce';
      else if (rTier < 0.35) tier = 'spruce';

      const spec = TREE_SPECS[tier];
      const scale = spec.scaleMin + rng() * (spec.scaleMax - spec.scaleMin);
      const mesh = window.TaigaAssets.createTree(tier, scale, rng() * Math.PI * 2);
      mesh.position.set(wx, 0, wz);
      group.add(mesh);

      trees.push({
        id: trees.length,
        tier,
        label: spec.label,
        x: wx,
        z: wz,
        scale,
        hp: spec.hp,
        maxHp: spec.hp,
        logsCount: spec.logs,
        logValue: spec.value,
        colR: spec.colR * scale,
        mesh,
        state: 'standing', // 'standing' | 'falling' | 'felled'
        shakeTimer: 0,
        fallAngle: 0,
        fallVel: 0,
        fallDirX: 1,
        fallDirZ: 0,
      });
    }

    // --- 4. 3D PIXEL PARTICLE BURSTS (Woodchips & Snow splashes) ---
    const particles = [];
    const partGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const chipMat = new THREE.MeshBasicMaterial({ color: 0xd9ae76 });
    const snowPartMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    function spawnBurst(x, y, z, count, isSnow, spread = 1.6) {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(partGeo, isSnow ? snowPartMat : chipMat);
        m.position.set(x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.4);
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.5 + Math.random() * 1.4) * spread;
        m.userData = {
          vx: Math.cos(ang) * spd,
          vy: 1.6 + Math.random() * 2.2,
          vz: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
        };
        group.add(m);
        particles.push(m);
      }
    }

    function findChoppableTree(px, pz, heading) {
      const reachX = px + Math.sin(heading) * 1.15;
      const reachZ = pz + Math.cos(heading) * 1.15;
      let best = null;
      let bestD = 1.85;
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        if (t.state !== 'standing') continue;
        const d = Math.hypot(t.x - reachX, t.z - reachZ);
        if (d < bestD + t.colR * 0.5) {
          bestD = d;
          best = t;
        }
      }
      return best;
    }

    function chopTree(tree, power, fromX, fromZ) {
      if (!tree || tree.state !== 'standing') return { hit: false };
      tree.hp -= power;
      tree.shakeTimer = 0.24;
      spawnBurst(tree.x, 0.8, tree.z, 6, false, 1.3);
      spawnBurst(tree.x, 2.2, tree.z, 7, true, 1.8);

      if (tree.hp <= 0) {
        tree.state = 'falling';
        const dx = tree.x - fromX;
        const dz = tree.z - fromZ;
        const len = Math.hypot(dx, dz) || 1;
        tree.fallDirX = dx / len;
        tree.fallDirZ = dz / len;
        tree.fallVel = 0.65;
        window.TaigaAudio.playTreeFall();
        return { hit: true, felled: true, tree };
      }
      return { hit: true, felled: false, tree };
    }

    function spawnLogsFromTree(tree) {
      // Replace fallen tree with stump + woodchips + collectible logs along fall direction
      const stump = window.TaigaAssets.createStump(tree.scale, tree.tier === 'giant');
      stump.position.set(tree.x, 0, tree.z);
      group.add(stump);
      stumps.push({ x: tree.x, z: tree.z, r: tree.colR * 0.72 });
      stampWoodchips(tree.x, tree.z);

      const isGiant = tree.tier === 'giant';
      for (let i = 0; i < tree.logsCount; i++) {
        const dist = 1.25 + i * 0.85;
        const lx = tree.x + tree.fallDirX * dist + (Math.random() - 0.5) * 0.35;
        const lz = tree.z + tree.fallDirZ * dist + (Math.random() - 0.5) * 0.35;
        const lm = window.TaigaAssets.createLogMesh(isGiant);
        lm.position.set(lx, 0.14, lz);
        lm.rotation.y = Math.atan2(tree.fallDirX, tree.fallDirZ) + (Math.random() - 0.5) * 0.45;
        group.add(lm);
        droppedLogs.push({
          x: lx,
          z: lz,
          value: tree.logValue,
          isGiant,
          mesh: lm,
        });
      }
      spawnBurst(tree.x + tree.fallDirX * 2.5, 0.4, tree.z + tree.fallDirZ * 2.5, 18, true, 2.5);
    }

    function findNearestLog(px, pz, maxDist = 2.15) {
      let bestIdx = -1;
      let bestD = maxDist;
      for (let i = 0; i < droppedLogs.length; i++) {
        const d = Math.hypot(droppedLogs[i].x - px, droppedLogs[i].z - pz);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    function takeDroppedLog(idx) {
      if (idx < 0 || idx >= droppedLogs.length) return null;
      const item = droppedLogs.splice(idx, 1)[0];
      group.remove(item.mesh);
      return item;
    }

    function update(dt) {
      // Flush dynamic snow texture changes smoothly (max 1 GPU upload per frame if dirty)
      if (texDirty) {
        snowTex.needsUpdate = true;
        texDirty = false;
      }

      // Animate shaking & falling trees
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        if (t.state === 'standing' && t.shakeTimer > 0) {
          t.shakeTimer = Math.max(0, t.shakeTimer - dt);
          const s = Math.sin(t.shakeTimer * 48) * 0.085 * (t.shakeTimer / 0.24);
          t.mesh.rotation.z = s;
        } else if (t.state === 'falling') {
          t.fallVel += dt * 4.8;
          t.fallAngle += t.fallVel * dt;
          const axis = new THREE.Vector3(-t.fallDirZ, 0, t.fallDirX).normalize();
          t.mesh.quaternion.setFromAxisAngle(axis, Math.min(Math.PI / 2, t.fallAngle));
          if (t.fallAngle >= Math.PI / 2) {
            t.state = 'felled';
            group.remove(t.mesh);
            spawnLogsFromTree(t);
          }
        }
      }

      // Animate 3D pixel particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const u = p.userData;
        u.life += dt;
        if (u.life >= u.maxLife) {
          group.remove(p);
          particles.splice(i, 1);
        } else {
          p.position.x += u.vx * dt;
          p.position.y = Math.max(0.05, p.position.y + u.vy * dt);
          u.vy -= 7.2 * dt;
          p.position.z += u.vz * dt;
          p.scale.setScalar(1 - (u.life / u.maxLife) * 0.75);
        }
      }
    }

    // Resolve player collisions against standing trees, stumps, boxes (cabin walls, depot, truck), and world borders
    function resolveCollisions(x, z, radius, boxes) {
      let nx = Math.max(MIN_X + 2.5, Math.min(MAX_X - 2.5, x));
      let nz = Math.max(MIN_Z + 2.5, Math.min(13.8, z));

      // Standing trees
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        if (t.state !== 'standing') continue;
        const dx = nx - t.x;
        const dz = nz - t.z;
        const minD = radius + t.colR;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD) {
          const d = Math.sqrt(d2) || 0.001;
          nx += (dx / d) * (minD - d);
          nz += (dz / d) * (minD - d);
        }
      }

      // Cut stumps
      for (let i = 0; i < stumps.length; i++) {
        const s = stumps[i];
        const dx = nx - s.x;
        const dz = nz - s.z;
        const minD = radius + s.r;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD) {
          const d = Math.sqrt(d2) || 0.001;
          nx += (dx / d) * (minD - d);
          nz += (dz / d) * (minD - d);
        }
      }

      // AABB boxes (Cabin walls, interior furniture, Depot, Parked Truck)
      if (boxes) {
        for (let i = 0; i < boxes.length; i++) {
          const b = boxes[i];
          const closestX = Math.max(b.minX, Math.min(b.maxX, nx));
          const closestZ = Math.max(b.minZ, Math.min(b.maxZ, nz));
          const dx = nx - closestX;
          const dz = nz - closestZ;
          const d2 = dx * dx + dz * dz;
          if (d2 < radius * radius) {
            const d = Math.sqrt(d2);
            if (d > 0.0001) {
              nx += (dx / d) * (radius - d);
              nz += (dz / d) * (radius - d);
            } else {
              // Inside box fallback: push out smallest axis
              const dl = Math.abs(nx - b.minX);
              const dr = Math.abs(b.maxX - nx);
              const dt = Math.abs(nz - b.minZ);
              const db = Math.abs(b.maxZ - nz);
              const m = Math.min(dl, dr, dt, db);
              if (m === dl) nx = b.minX - radius;
              else if (m === dr) nx = b.maxX + radius;
              else if (m === dt) nz = b.minZ - radius;
              else nz = b.maxZ + radius;
            }
          }
        }
      }

      return { x: nx, z: nz };
    }

    return {
      getSnowDepth,
      clearSnowAt,
      stampFootprint,
      stampSledTrack,
      overnightSnowfall,
      findChoppableTree,
      chopTree,
      findNearestLog,
      takeDroppedLog,
      spawnBurst,
      resolveCollisions,
      update,
      getDroppedLogCount: () => droppedLogs.length,
    };
  }

  return { createWorld };
})();
