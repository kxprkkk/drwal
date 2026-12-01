// Syberyjski Drwal — Native iOS + Desktop Hi-Bit Pixel Art Three.js Siberian Lumberjack Game
(function () {
  const PIXEL_MODES = [
    { label: 'Drobny', baseShortEdge: 440, dither: 0.01 },
    { label: 'Hi-Bit', baseShortEdge: 320, dither: 0.016 },
    { label: 'Retro', baseShortEdge: 220, dither: 0.024 },
  ];

  // Default to "Drobny" pixel style!
  let pixelModeIdx = 0;
  let started = false;
  let shopOpen = false;
  let sleepFade = 0;
  let sleepCallback = null;

  const isCoarsePointer = () => window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  // --- THREE.JS CORE & HI-BIT PIXEL ART PIPELINE ---
  const container = document.getElementById('game-container');
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f6fb);
  scene.fog = new THREE.Fog(0xf1f6fb, 50, 96);

  let zoomLevel = 1.0;
  let targetZoom = 1.0;
  const CAM_OFFSET = new THREE.Vector3(0, 34, 24.5);
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 155);

  let renderTarget = null;
  let rtWidth = 1;
  let rtHeight = 1;

  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postUniforms = {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(440, 248) },
    uDitherStrength: { value: PIXEL_MODES[0].dither },
    uNightTint: { value: 0.0 },
  };

  const postMat = new THREE.ShaderMaterial({
    uniforms: postUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 uResolution;
      uniform float uDitherStrength;
      uniform float uNightTint;
      varying vec2 vUv;

      float bayer4(vec2 p) {
        vec2 c = floor(mod(p, 4.0));
        int idx = int(c.y) * 4 + int(c.x);
        float m = 0.0;
        if (idx == 0) m = 0.0;   else if (idx == 1) m = 8.0;  else if (idx == 2) m = 2.0;  else if (idx == 3) m = 10.0;
        else if (idx == 4) m = 12.0; else if (idx == 5) m = 4.0; else if (idx == 6) m = 14.0; else if (idx == 7) m = 6.0;
        else if (idx == 8) m = 3.0;  else if (idx == 9) m = 11.0; else if (idx == 10) m = 1.0; else if (idx == 11) m = 9.0;
        else if (idx == 12) m = 15.0; else if (idx == 13) m = 7.0; else if (idx == 14) m = 13.0; else m = 5.0;
        return (m / 16.0) - 0.5;
      }

      void main() {
        vec2 pixCoord = floor(vUv * uResolution);
        vec2 snappedUv = (pixCoord + 0.5) / uResolution;
        vec3 c = texture2D(tDiffuse, snappedUv).rgb;

        float d = bayer4(pixCoord) * uDitherStrength;
        c += vec3(d);
        float levels = 42.0;
        c = floor(c * levels + 0.5) / levels;

        float luma = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(luma), c, 1.09);

        vec2 vigUv = vUv - 0.5;
        float vig = 1.0 - dot(vigUv, vigUv) * (0.2 + uNightTint * 0.24);
        c *= vig;

        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

  // Orientation-aware crisp pixel buffer (keeps "Drobny" pixels uniform in BOTH portrait & landscape!)
  function rebuildRenderTarget() {
    const mode = PIXEL_MODES[pixelModeIdx];
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);

    const aspect = w / Math.max(1, h);
    if (aspect >= 1) {
      rtHeight = Math.max(180, Math.min(h, mode.baseShortEdge));
      rtWidth = Math.max(220, Math.round(rtHeight * aspect));
    } else {
      // Portrait mode: anchor pixel density to screen width so pixels stay crisp & fine!
      rtWidth = Math.max(200, Math.min(w, Math.round(mode.baseShortEdge * 0.78)));
      rtHeight = Math.max(260, Math.round(rtWidth / aspect));
    }

    if (renderTarget) renderTarget.dispose();
    renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
    });
    renderTarget.texture.generateMipmaps = false;
    postUniforms.tDiffuse.value = renderTarget.texture;
    postUniforms.uResolution.value.set(rtWidth, rtHeight);
    postUniforms.uDitherStrength.value = mode.dither;
  }
  rebuildRenderTarget();

  // --- DYNAMIC DAY/NIGHT LIGHTING ---
  const hemiLight = new THREE.HemisphereLight(0xa3c7ea, 0x86a8cd, 0.92);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff9ee, 1.15);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 96;
  const SHADOW_BOUND = 30;
  sunLight.shadow.camera.left = -SHADOW_BOUND;
  sunLight.shadow.camera.right = SHADOW_BOUND;
  sunLight.shadow.camera.top = SHADOW_BOUND;
  sunLight.shadow.camera.bottom = -SHADOW_BOUND;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // --- BUILD WORLD, CABIN, DEPOT, SLED, TRUCK, LUMBERJACK ---
  window.TaigaAssets.initShared();
  const seed = Math.floor(1000 + Math.random() * 8999);
  const world = window.TaigaWorld.createWorld(scene, seed);

  const cabin = window.TaigaAssets.createCabin(-4.8, 5.2);
  scene.add(cabin.group);

  const depot = window.TaigaAssets.createDepot(2.8, 7.2);
  scene.add(depot.group);

  const sledObj = window.TaigaAssets.createSled();
  scene.add(sledObj.group);
  scene.add(sledObj.ropeMesh);

  const truckObj = window.TaigaAssets.createTruck();
  scene.add(truckObj.group);

  const lumberjack = window.TaigaAssets.createLumberjack();
  scene.add(lumberjack.group);

  // --- SNOWFALL PARTICLES ---
  const FLAKE_COUNT = 260;
  const flakeGeo = new THREE.BufferGeometry();
  const flakePos = new Float32Array(FLAKE_COUNT * 3);
  const flakeData = [];
  for (let i = 0; i < FLAKE_COUNT; i++) {
    flakePos[i * 3] = (Math.random() - 0.5) * 40;
    flakePos[i * 3 + 1] = Math.random() * 18;
    flakePos[i * 3 + 2] = (Math.random() - 0.5) * 34;
    flakeData.push({ vy: 1.5 + Math.random() * 1.4, ph: Math.random() * 6.28 });
  }
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  const snowPoints = new THREE.Points(
    flakeGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.84, sizeAttenuation: false })
  );
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  // --- GAME STATE ---
  const game = {
    day: 1,
    hour: 7.5,
    daySpeed: 24 / 270,
    rubles: 20,
    warmth: 100,
    energy: 100,
    stoveFuel: 75,
    foodCount: 2,
    teaCount: 1,
    depotLogs: [],
    axeTier: 1,
    shovelTier: 1,
    sledTier: 1,
    hasLantern: false,
    hasCoat: false,
    hasRadio: false,
    tool: 'axe',
    totalSold: 0,
  };

  function getSledCap() {
    return game.sledTier === 1 ? 4 : game.sledTier === 2 ? 8 : 14;
  }

  function getAxePower() {
    return game.axeTier === 1 ? 1 : game.axeTier === 2 ? 2 : 4;
  }

  const player = {
    x: -4.2,
    z: 8.15,
    vx: 0,
    vz: 0,
    heading: 0.4,
    walkCycle: 0,
    stepAccum: 0,
    nextLeft: true,
    carryLogs: [],
    swingTimer: 0,
    actionCooldown: 0,
    insideCabin: false,
  };

  const sled = {
    x: -1.6,
    z: 7.9,
    heading: 0.15,
    hitched: false,
    logs: [],
    trackAccum: 0,
  };
  sledObj.group.position.set(sled.x, 0, sled.z);
  sledObj.group.rotation.y = sled.heading;

  const truck = {
    state: 'away',
    x: -36,
    z: 11.6,
    targetX: 2.8,
    hornPlayed: false,
    soldTodayCount: 0,
    visitedDay: 0,
  };
  truckObj.group.position.set(truck.x, 0, truck.z);
  truckObj.group.visible = false;

  const camTarget = new THREE.Vector3(player.x + 1.4, 0, player.z - 0.8);

  // --- SHOP CATALOG ---
  const SHOP_ITEMS = [
    {
      id: 'food',
      name: 'Konserwa turystyczna',
      desc: 'Przywraca +45% Energii',
      price: 18,
      owned: () => false,
      buy: () => { game.foodCount++; },
    },
    {
      id: 'tea',
      name: 'Termos z gorącą herbatą',
      desc: '+60% Ciepła i +15% Energii w lesie',
      price: 22,
      owned: () => false,
      buy: () => { game.teaCount++; },
    },
    {
      id: 'lantern',
      name: 'Latarnia naftowa',
      desc: 'Mocny, ciepły krąg światła w nocy',
      price: 45,
      owned: () => game.hasLantern,
      buy: () => { game.hasLantern = true; },
    },
    {
      id: 'shovel2',
      name: 'Stalowa szufla do śniegu',
      desc: 'Szersze i szybsze odśnieżanie ścieżek',
      price: 55,
      owned: () => game.shovelTier >= 2,
      buy: () => { game.shovelTier = 2; },
    },
    {
      id: 'axe2',
      name: 'Kuta siekiera drwala',
      desc: '2× szybsze ścinanie drzew tajgi',
      price: 65,
      owned: () => game.axeTier >= 2,
      buy: () => { game.axeTier = Math.max(game.axeTier, 2); },
    },
    {
      id: 'sled2',
      name: 'Szerokie sanie (8 kłód)',
      desc: 'Podwójna ładowność i lżejszy poślizg',
      price: 80,
      owned: () => game.sledTier >= 2,
      buy: () => { game.sledTier = Math.max(game.sledTier, 2); sledObj.setTier(game.sledTier); },
    },
    {
      id: 'radio',
      name: 'Radio CB do chaty',
      desc: 'Wzywaj ciężarówkę ze stołu w chacie!',
      price: 90,
      owned: () => game.hasRadio,
      buy: () => { game.hasRadio = true; },
    },
    {
      id: 'coat',
      name: 'Syberyjski kożuch',
      desc: 'O 50% wolniejsze marznięcie w tajdze',
      price: 110,
      owned: () => game.hasCoat,
      buy: () => { game.hasCoat = true; },
    },
    {
      id: 'axe3',
      name: 'Piła spalinowa „Tajga”',
      desc: '4× szybsza ścinka gigantów!',
      price: 180,
      owned: () => game.axeTier >= 3,
      buy: () => { game.axeTier = 3; },
    },
    {
      id: 'sled3',
      name: 'Ciężkie sanie z uprzężą (14 kłód)',
      desc: 'Profesjonalny transport wyrębu',
      price: 190,
      owned: () => game.sledTier >= 3,
      buy: () => { game.sledTier = 3; sledObj.setTier(game.sledTier); },
    },
  ];

  // --- UI DOM REFERENCES ---
  const elMetaTheme = document.getElementById('meta-theme-color');
  const elTitle = document.getElementById('title-overlay');
  const elBtnStart = document.getElementById('btn-start');
  const elDayClock = document.getElementById('day-clock');
  const elTruckBadge = document.getElementById('truck-badge');
  const elRubles = document.getElementById('stat-rubles');
  const elDepot = document.getElementById('stat-depot');
  const elSled = document.getElementById('stat-sled');
  const elWarmthFill = document.getElementById('bar-warmth');
  const elEnergyFill = document.getElementById('bar-energy');
  const elStoveLabel = document.getElementById('stat-stove');
  const elCntFood = document.getElementById('cnt-food');
  const elCntTea = document.getElementById('cnt-tea');
  const elIcoAudio = document.getElementById('ico-audio');
  const elPrompt = document.getElementById('context-prompt');
  const elChopBar = document.getElementById('chop-indicator');
  const elChopLabel = document.getElementById('chop-label');
  const elChopFill = document.getElementById('chop-fill');
  const elToast = document.getElementById('toast');
  const elToastTitle = document.getElementById('toast-title');
  const elToastDesc = document.getElementById('toast-desc');
  const elSleepOverlay = document.getElementById('sleep-overlay');
  const elSleepMsg = document.getElementById('sleep-msg');
  const elShopModal = document.getElementById('shop-modal');
  const elShopBackdrop = document.getElementById('shop-backdrop');
  const elShopSheet = document.getElementById('shop-sheet');
  const elSheetGrab = document.getElementById('sheet-grab-area');
  const elShopList = document.getElementById('shop-list');
  const elShopDepotInfo = document.getElementById('shop-depot-info');
  const elShopRubles = document.getElementById('shop-rubles');
  const btnSellWood = document.getElementById('btn-sell-wood');
  const btnTruckLeave = document.getElementById('btn-truck-leave');
  const btnShopClose = document.getElementById('btn-shop-close');
  const btnPixel = document.getElementById('btn-pixel');
  const btnAudio = document.getElementById('btn-audio');
  const btnEat = document.getElementById('btn-eat');
  const btnTea = document.getElementById('btn-tea');
  const elSegThumb = document.getElementById('segmented-thumb');
  const toolBtns = [
    document.getElementById('tool-1'),
    document.getElementById('tool-2'),
    document.getElementById('tool-3'),
  ];
  const elJoystickRing = document.getElementById('joystick-ring');
  const elJoystickKnob = document.getElementById('joystick-knob');
  const btnTouchPrimary = document.getElementById('btn-touch-primary');
  const elActIco = document.getElementById('act-ico');
  const elActLabel = document.getElementById('act-label');
  const btnTouchSecondary = document.getElementById('btn-touch-secondary');
  const elSecLabel = document.getElementById('sec-action-label');

  let toastTimer = 0;
  let chopUiTimer = 0;

  function haptic(ms = 8) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  function showToast(title, desc, duration = 3.8) {
    elToastTitle.textContent = title;
    elToastDesc.textContent = desc || '';
    elToast.classList.add('visible');
    toastTimer = duration;
  }

  function triggerSleepTransition(msg, onMidpoint) {
    if (sleepCallback) return;
    elSleepMsg.textContent = msg;
    elSleepOverlay.classList.add('active');
    sleepFade = 1;
    sleepCallback = onMidpoint;
  }

  function formatClock(h) {
    const hh = Math.floor(h) % 24;
    const mm = Math.floor((h - Math.floor(h)) * 60);
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }

  function selectTool(t) {
    game.tool = t;
    const idx = t === 'axe' ? 0 : t === 'shovel' ? 1 : 2;
    elSegThumb.style.transform = `translateX(${idx * 100}%)`;
    toolBtns[0].classList.toggle('active', idx === 0);
    toolBtns[1].classList.toggle('active', idx === 1);
    toolBtns[2].classList.toggle('active', idx === 2);
    haptic(6);
  }

  function updateHud() {
    elDayClock.textContent = 'D' + game.day + ' • ' + formatClock(game.hour);
    elRubles.textContent = game.rubles + ' ₽';
    elDepot.textContent = String(game.depotLogs.length);
    elSled.textContent = sled.logs.length + '/' + getSledCap();
    elWarmthFill.style.width = Math.max(0, Math.min(100, game.warmth)) + '%';
    elEnergyFill.style.width = Math.max(0, Math.min(100, game.energy)) + '%';
    elWarmthFill.classList.toggle('low', game.warmth < 28);
    elEnergyFill.classList.toggle('low', game.energy < 25);
    elStoveLabel.textContent = game.stoveFuel > 5 ? '🔥' + Math.round(game.stoveFuel) + '%' : '❄️0%';

    elCntFood.textContent = String(game.foodCount);
    elCntTea.textContent = String(game.teaCount);

    const axeNames = ['Siekiera', 'Kuta', 'Piła'];
    const shNames = ['Łopata', 'Szufla'];
    toolBtns[0].querySelector('.t-name').textContent = axeNames[game.axeTier - 1];
    toolBtns[1].querySelector('.t-name').textContent = shNames[game.shovelTier - 1];
    toolBtns[2].querySelector('.t-name').textContent = game.hasLantern ? 'Latarnia' : 'Lampka';

    if (truck.state === 'parked') {
      elTruckBadge.textContent = 'TIR: Na polanie!';
      elTruckBadge.classList.add('highlight');
    } else if (truck.state === 'arriving') {
      elTruckBadge.textContent = 'TIR: Nadjeżdża...';
      elTruckBadge.classList.add('highlight');
    } else {
      const nextDay = game.day % 2 === 0 ? game.day + 2 : game.day + 1;
      elTruckBadge.textContent = 'TIR: Dzień ' + nextDay + (game.hasRadio ? ' / CB' : '');
      elTruckBadge.classList.remove('highlight');
    }
  }

  function summonTruck() {
    if (truck.state !== 'away') return false;
    truck.state = 'arriving';
    truck.x = -34;
    truck.hornPlayed = false;
    truck.soldTodayCount = 0;
    truck.visitedDay = game.day;
    truckObj.setCargoLogs(0);
    truckObj.group.visible = true;
    showToast('Słychać silnik diesla!', 'Ciężarówka wjeżdża na polanę przy składzie.', 4.4);
    return true;
  }

  function openShop() {
    shopOpen = true;
    holdActionActive = false;
    joystick.active = false;
    elJoystickRing.classList.remove('active');
    elShopSheet.style.transform = '';
    renderShop();
    elShopModal.classList.add('visible');
  }

  function closeShop() {
    shopOpen = false;
    elShopSheet.style.transition = '';
    elShopSheet.style.transform = '';
    elShopModal.classList.remove('visible');
  }

  function getDepotTotalValue() {
    let sum = 0;
    for (let i = 0; i < game.depotLogs.length; i++) sum += game.depotLogs[i];
    return sum;
  }

  function renderShop() {
    const count = game.depotLogs.length;
    const totalVal = getDepotTotalValue();
    elShopRubles.textContent = game.rubles + ' ₽';
    elShopDepotInfo.textContent =
      count > 0 ? 'W składzie: ' + count + ' kłód (' + totalVal + ' ₽)' : 'Skład pusty — zwieź drewno saniami';
    btnSellWood.disabled = count === 0;
    btnSellWood.textContent = count > 0 ? 'Sprzedaj (+' + totalVal + ' ₽)' : 'Brak drewna';

    elShopList.innerHTML = '';
    SHOP_ITEMS.forEach((item) => {
      const owned = item.owned();
      const canBuy = !owned && game.rubles >= item.price;
      const row = document.createElement('div');
      row.className = 'shop-row' + (owned ? ' owned' : '');
      row.innerHTML = `
        <div class="shop-info">
          <div class="shop-name">${item.name}</div>
          <div class="shop-desc">${item.desc}</div>
        </div>
        <button class="shop-buy-btn" ${canBuy ? '' : 'disabled'}>
          ${owned ? 'Masz' : item.price + ' ₽'}
        </button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        if (item.owned() || game.rubles < item.price) return;
        game.rubles -= item.price;
        item.buy();
        window.TaigaAudio.playCoins();
        haptic(12);
        showToast('Kupiono: ' + item.name, item.desc, 2.8);
        renderShop();
        updateHud();
      });
      elShopList.appendChild(row);
    });
  }

  btnSellWood.addEventListener('click', () => {
    const count = game.depotLogs.length;
    if (count === 0) return;
    const val = getDepotTotalValue();
    game.rubles += val;
    game.totalSold += count;
    truck.soldTodayCount += count;
    game.depotLogs = [];
    depot.setLogCount(0);
    truckObj.setCargoLogs(truck.soldTodayCount);
    window.TaigaAudio.playCoins();
    haptic(15);
    showToast('Sprzedano ' + count + ' kłód!', 'Zarobiono +' + val + ' ₽.', 3.2);
    renderShop();
    updateHud();
  });

  btnTruckLeave.addEventListener('click', () => {
    closeShop();
    if (truck.state === 'parked') {
      truck.state = 'leaving';
      window.TaigaAudio.playTruckHorn();
      showToast('Do zobaczenia!', 'Ciężarówka rusza w dalszą trasę.', 3.0);
    }
  });

  btnShopClose.addEventListener('click', closeShop);
  elShopBackdrop.addEventListener('click', closeShop);

  // --- SWIPE-DOWN TO DISMISS iOS BOTTOM SHEET (1:1 tracking + rubber-band) ---
  let sheetDragId = null;
  let sheetStartY = 0;
  let sheetCurrentDy = 0;
  elSheetGrab.addEventListener('pointerdown', (e) => {
    sheetDragId = e.pointerId;
    sheetStartY = e.clientY;
    sheetCurrentDy = 0;
    elSheetGrab.setPointerCapture(e.pointerId);
    elShopSheet.style.transition = 'none';
  });
  elSheetGrab.addEventListener('pointermove', (e) => {
    if (e.pointerId !== sheetDragId) return;
    const rawDy = e.clientY - sheetStartY;
    // Rubber-band resistance when pulling upward
    sheetCurrentDy = rawDy >= 0 ? rawDy : rawDy * 0.22;
    elShopSheet.style.transform = `translateY(${sheetCurrentDy}px)`;
  });
  function endSheetDrag(e) {
    if (e.pointerId !== sheetDragId) return;
    sheetDragId = null;
    elShopSheet.style.transition = '';
    if (sheetCurrentDy > 88) {
      closeShop();
    } else {
      elShopSheet.style.transform = '';
    }
  }
  elSheetGrab.addEventListener('pointerup', endSheetDrag);
  elSheetGrab.addEventListener('pointercancel', endSheetDrag);

  function eatFood() {
    window.TaigaAudio.init();
    if (game.foodCount <= 0) {
      showToast('Brak konserw', 'Kup zapasy u kierowcy ciężarówki.', 2.4);
      return;
    }
    game.foodCount--;
    game.energy = Math.min(100, game.energy + 45);
    haptic(8);
    showToast('Zjedzono konserwę', 'Energia +45%', 2.2);
    updateHud();
  }

  function drinkTea() {
    window.TaigaAudio.init();
    if (game.teaCount <= 0) {
      showToast('Pusty termos', 'Kup gorącą herbatę u kierowcy.', 2.4);
      return;
    }
    game.teaCount--;
    game.warmth = Math.min(100, game.warmth + 60);
    game.energy = Math.min(100, game.energy + 15);
    haptic(8);
    showToast('Gorąca herbata', 'Ciepło +60% • Energia +15%', 2.4);
    updateHud();
  }

  // Instant pointerdown feel on all HUD buttons!
  btnEat.addEventListener('pointerdown', (e) => { e.stopPropagation(); eatFood(); });
  btnTea.addEventListener('pointerdown', (e) => { e.stopPropagation(); drinkTea(); });
  toolBtns[0].addEventListener('pointerdown', (e) => { e.stopPropagation(); selectTool('axe'); });
  toolBtns[1].addEventListener('pointerdown', (e) => { e.stopPropagation(); selectTool('shovel'); });
  toolBtns[2].addEventListener('pointerdown', (e) => { e.stopPropagation(); selectTool('lantern'); });

  btnPixel.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    pixelModeIdx = (pixelModeIdx + 1) % PIXEL_MODES.length;
    btnPixel.textContent = PIXEL_MODES[pixelModeIdx].label;
    rebuildRenderTarget();
  });

  btnAudio.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    window.TaigaAudio.init();
    const m = window.TaigaAudio.setMuted(!window.TaigaAudio.isMuted());
    elIcoAudio.textContent = m ? '🔇' : '🔊';
  });

  elBtnStart.addEventListener('click', () => {
    started = true;
    elTitle.classList.add('hidden');
    window.TaigaAudio.init();
    haptic(10);
    showToast('Dzień 1 w tajdze', 'Przesuń palcem, aby iść • Ścinaj drzewa i ładuj sanie!', 4.5);
  });

  // --- CONTEXT INTERACTION HELPER ---
  function getInteractionContext() {
    if (player.insideCabin) {
      if (Math.hypot(player.x - cabin.bedPos.x, player.z - cabin.bedPos.z) < 1.95) {
        return { type: 'bed', ico: '🛏️', short: 'Śpij', label: '[E] Prześpij noc na pryczy (do 07:00)' };
      }
      if (Math.hypot(player.x - cabin.stovePos.x, player.z - cabin.stovePos.z) < 1.9) {
        return {
          type: 'stove',
          ico: '🔥',
          short: 'Piecyk',
          label: player.carryLogs.length > 0 ? '[E] Dorzuć kłodę do piecyka' : '[E] Dołóż szczap do piecyka',
        };
      }
      if (game.hasRadio && Math.hypot(player.x - cabin.radioPos.x, player.z - cabin.radioPos.z) < 1.85) {
        return {
          type: 'radio',
          ico: '📻',
          short: 'Radio',
          label: truck.state === 'away' ? '[E] Radio CB: Wezwij ciężarówkę!' : '[E] Ciężarówka już jedzie',
        };
      }
    }

    if (truck.state === 'parked' && Math.hypot(player.x - truck.x, player.z - (truck.z - 1.5)) < 4.5) {
      return { type: 'truck', ico: '🚚', short: 'Handel', label: '[E] Skup drewna i sklep (Ural)' };
    }

    const distDepot = Math.hypot(player.x - depot.x, player.z - depot.z);
    if (distDepot < 3.7 && (player.carryLogs.length > 0 || (sled.hitched && sled.logs.length > 0))) {
      const total = player.carryLogs.length + (sled.hitched ? sled.logs.length : 0);
      return { type: 'unload', ico: '🪵', short: 'Rozładuj', label: '[E] Rozładuj drewno do składu (+' + total + ')' };
    }

    const nearLogIdx = world.findNearestLog(player.x, player.z, 2.3);
    if (nearLogIdx >= 0) {
      const sledNear = Math.hypot(player.x - sled.x, player.z - sled.z) < 4.3;
      if (sledNear && sled.logs.length < getSledCap()) {
        return {
          type: 'load_log_sled',
          logIdx: nearLogIdx,
          ico: '🪵',
          short: 'Na sanie',
          label: '[E] Wrzuć kłodę na sanie (' + sled.logs.length + '/' + getSledCap() + ')',
        };
      }
      if (player.carryLogs.length < 2) {
        return {
          type: 'pickup_log',
          logIdx: nearLogIdx,
          ico: '🪵',
          short: 'Podnieś',
          label: '[E] Podnieś kłodę (' + player.carryLogs.length + '/2)',
        };
      }
    }

    const distSled = Math.hypot(player.x - sled.x, player.z - sled.z);
    if (distSled < 2.65) {
      if (player.carryLogs.length > 0 && sled.logs.length < getSledCap()) {
        return { type: 'drop_to_sled', ico: '🛷', short: 'Na sanie', label: '[E] Połóż drewno na sanie' };
      }
      if (!sled.hitched) {
        return {
          type: 'toggle_sled',
          ico: '🛷',
          short: 'Podepnij',
          label: '[E] Podepnij sanie (' + sled.logs.length + '/' + getSledCap() + ')',
        };
      }
    }

    if (sled.hitched) {
      return { type: 'toggle_sled', ico: '🛷', short: 'Odepnij', label: '[E] Odepnij sanie', isUnhitchOnly: true };
    }

    return null;
  }

  function performInteraction(forcedCtx) {
    if (!started || shopOpen || sleepCallback) return;
    const ctx = forcedCtx || getInteractionContext();
    if (!ctx) return;

    haptic(10);
    if (ctx.type === 'bed') {
      if (sled.hitched) sled.hitched = false;
      triggerSleepTransition('Noc w tajdze... Śpisz ciepło przy piecyku.', () => advanceToNextMorning(false));
    } else if (ctx.type === 'stove') {
      if (player.carryLogs.length > 0) {
        player.carryLogs.pop();
        game.stoveFuel = Math.min(100, game.stoveFuel + 65);
      } else if (game.depotLogs.length > 0) {
        game.depotLogs.pop();
        depot.setLogCount(game.depotLogs.length);
        game.stoveFuel = Math.min(100, game.stoveFuel + 55);
      } else {
        game.stoveFuel = Math.min(100, game.stoveFuel + 45);
      }
      window.TaigaAudio.playLogClack();
      showToast('Piecyk rozpalony', 'Ciepło rozchodzi się po chacie.', 2.4);
    } else if (ctx.type === 'radio') {
      if (truck.state === 'away') summonTruck();
      else showToast('Radio CB', 'Kierowca już jest w drodze / na polanie.', 2.2);
    } else if (ctx.type === 'truck') {
      openShop();
    } else if (ctx.type === 'unload') {
      let moved = 0;
      while (player.carryLogs.length > 0) {
        game.depotLogs.push(player.carryLogs.pop());
        moved++;
      }
      if (sled.hitched) {
        while (sled.logs.length > 0) {
          game.depotLogs.push(sled.logs.pop());
          moved++;
        }
        sledObj.setLogCount(0);
      }
      depot.setLogCount(game.depotLogs.length);
      window.TaigaAudio.playLogClack();
      showToast('Rozładowano +' + moved + ' kłód', 'W składzie: ' + game.depotLogs.length + ' kłód.', 2.4);
    } else if (ctx.type === 'load_log_sled') {
      const item = world.takeDroppedLog(ctx.logIdx);
      if (item) {
        sled.logs.push(item.value);
        sledObj.setLogCount(sled.logs.length);
        window.TaigaAudio.playLogClack();
      }
    } else if (ctx.type === 'pickup_log') {
      const item = world.takeDroppedLog(ctx.logIdx);
      if (item) {
        player.carryLogs.push(item.value);
        window.TaigaAudio.playLogClack();
      }
    } else if (ctx.type === 'drop_to_sled') {
      let placed = 0;
      while (player.carryLogs.length > 0 && sled.logs.length < getSledCap()) {
        sled.logs.push(player.carryLogs.pop());
        placed++;
      }
      if (placed > 0) {
        sledObj.setLogCount(sled.logs.length);
        window.TaigaAudio.playLogClack();
      }
    } else if (ctx.type === 'toggle_sled') {
      if (!sled.hitched && player.insideCabin) return;
      sled.hitched = !sled.hitched;
      window.TaigaAudio.playLogClack();
    }
    updateHud();
  }

  function advanceToNextMorning(collapsed) {
    game.day++;
    game.hour = 7.25;
    game.energy = collapsed ? 75 : 100;
    game.warmth = 100;
    game.stoveFuel = Math.max(35, game.stoveFuel - 28);
    world.overnightSnowfall();

    if (collapsed) {
      player.x = cabin.bedPos.x - 0.5;
      player.z = cabin.bedPos.z + 0.8;
      sled.hitched = false;
      if (game.foodCount > 0) game.foodCount--;
      else game.rubles = Math.max(0, game.rubles - 10);
    }

    if (truck.state !== 'away') {
      truck.state = 'away';
      truckObj.group.visible = false;
    }

    if (game.day % 2 === 0) {
      setTimeout(() => {
        if (truck.state === 'away') summonTruck();
      }, 1500);
    } else {
      showToast('Dzień ' + game.day + ' • Rześki poranek', 'W nocy lekko poprószyło — tajga czeka.', 3.4);
    }
    updateHud();
  }

  // --- TOOL ACTION (Axe / Chainsaw / Shovel) ---
  function useActiveTool() {
    if (!started || shopOpen || sleepCallback || player.actionCooldown > 0) return;
    if (player.carryLogs.length > 0) {
      showToast('Zajęte ręce', 'Odłóż kłody na sanie lub do składu.', 2.0);
      return;
    }
    if (player.insideCabin) return;

    if (game.tool === 'axe') {
      const target = world.findChoppableTree(player.x, player.z, player.heading);
      player.swingTimer = 1.0;
      player.actionCooldown = game.axeTier === 3 ? 0.26 : 0.4;
      window.TaigaAudio.playChop(game.axeTier === 3);
      haptic(8);

      if (target) {
        player.heading = Math.atan2(target.x - player.x, target.z - player.z);
        game.energy = Math.max(0, game.energy - (game.axeTier === 3 ? 0.7 : 1.35));
        const res = world.chopTree(target, getAxePower(), player.x, player.z);
        if (res.hit) {
          elChopLabel.textContent = target.label;
          elChopFill.style.width = Math.max(0, (target.hp / target.maxHp) * 100) + '%';
          elChopBar.classList.add('visible');
          chopUiTimer = 1.8;
        }
        if (res.felled) {
          elChopFill.style.width = '0%';
          haptic(18);
          showToast('Drzewo powalone!', 'Załaduj kłody na sanie.', 2.4);
        }
      }
    } else if (game.tool === 'shovel') {
      player.swingTimer = 1.0;
      player.actionCooldown = game.shovelTier >= 2 ? 0.28 : 0.38;
      const sx = player.x + Math.sin(player.heading) * 1.15;
      const sz = player.z + Math.cos(player.heading) * 1.15;
      const rad = game.shovelTier >= 2 ? 1.45 : 1.08;
      const cleared = world.clearSnowAt(sx, sz, rad);
      world.spawnBurst(sx, 0.25, sz, cleared ? 12 : 5, true, 1.8);
      window.TaigaAudio.playShovel();
      haptic(6);
      game.energy = Math.max(0, game.energy - (game.shovelTier >= 2 ? 0.55 : 0.9));
    }
  }

  // --- FLOATING MULTI-TOUCH THUMB JOYSTICK (Canvas Pointer Events) ---
  const joystick = {
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    movedEnough: false,
    maxRadius: 42,
  };

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!started || shopOpen) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (joystick.pointerId !== null) return;

    window.TaigaAudio.init();
    joystick.pointerId = e.pointerId;
    joystick.originX = e.clientX;
    joystick.originY = e.clientY;
    joystick.dx = 0;
    joystick.dy = 0;
    joystick.movedEnough = false;
    joystick.active = true;

    renderer.domElement.setPointerCapture(e.pointerId);

    // Show translucent iOS joystick ring right where finger landed (on touch immediately, on mouse once dragged)
    elJoystickRing.style.left = e.clientX + 'px';
    elJoystickRing.style.top = e.clientY + 'px';
    elJoystickKnob.style.transform = 'translate3d(0, 0, 0)';
    if (e.pointerType !== 'mouse') {
      elJoystickRing.classList.add('active');
    }
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joystick.pointerId || !joystick.active) return;
    const rawX = e.clientX - joystick.originX;
    const rawY = e.clientY - joystick.originY;
    const dist = Math.hypot(rawX, rawY);

    if (dist > 8) {
      joystick.movedEnough = true;
      elJoystickRing.classList.add('active');
    }

    const clamped = Math.min(joystick.maxRadius, dist);
    const angle = Math.atan2(rawY, rawX);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    joystick.dx = clamped > 6 ? kx / joystick.maxRadius : 0;
    joystick.dy = clamped > 6 ? ky / joystick.maxRadius : 0;
    elJoystickKnob.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
  });

  function endJoystick(e) {
    if (e.pointerId !== joystick.pointerId) return;
    const wasQuickMouseClick = e.pointerType === 'mouse' && !joystick.movedEnough;
    joystick.active = false;
    joystick.pointerId = null;
    joystick.dx = 0;
    joystick.dy = 0;
    elJoystickRing.classList.remove('active');
    elJoystickKnob.style.transform = 'translate3d(0, 0, 0)';

    // Preserve classic desktop mouse-click-to-chop!
    if (wasQuickMouseClick && started && !shopOpen) {
      useActiveTool();
    }
  }

  renderer.domElement.addEventListener('pointerup', endJoystick);
  renderer.domElement.addEventListener('pointercancel', endJoystick);

  // --- RIGHT-THUMB SMART ACTION BUTTON (Tap for Context, Hold for Continuous Chop/Shovel!) ---
  let holdActionActive = false;
  let primaryActionPointerId = null;
  let primaryModeIsContext = false;

  btnTouchPrimary.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    window.TaigaAudio.init();
    primaryActionPointerId = e.pointerId;
    btnTouchPrimary.setPointerCapture(e.pointerId);
    btnTouchPrimary.classList.add('pressed');

    if (primaryModeIsContext) {
      performInteraction();
    } else {
      holdActionActive = true;
      useActiveTool();
    }
  });

  function endPrimaryAction(e) {
    if (e.pointerId !== primaryActionPointerId) return;
    primaryActionPointerId = null;
    holdActionActive = false;
    btnTouchPrimary.classList.remove('pressed');
  }
  btnTouchPrimary.addEventListener('pointerup', endPrimaryAction);
  btnTouchPrimary.addEventListener('pointercancel', endPrimaryAction);

  btnTouchSecondary.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    window.TaigaAudio.init();
    if (sled.hitched) {
      sled.hitched = false;
      window.TaigaAudio.playLogClack();
      haptic(8);
      updateHud();
    }
  });

  // --- DESKTOP KEYBOARD & WHEEL INPUT ---
  const keys = {};
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Escape' && shopOpen) {
      closeShop();
      return;
    }
    if (!started && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      elBtnStart.click();
    }
    if (e.code === 'Digit1') selectTool('axe');
    else if (e.code === 'Digit2') selectTool('shovel');
    else if (e.code === 'Digit3') selectTool('lantern');
    else if (e.code === 'KeyE') performInteraction();
    else if (e.code === 'KeyF') eatFood();
    else if (e.code === 'KeyQ') drinkTea();
    else if (e.code === 'Space') {
      e.preventDefault();
      useActiveTool();
    } else if (e.code === 'KeyP') btnPixel.dispatchEvent(new PointerEvent('pointerdown'));
    else if (e.code === 'KeyM') btnAudio.dispatchEvent(new PointerEvent('pointerdown'));
    else if (e.code === 'Equal' || e.code === 'NumpadAdd') targetZoom = Math.max(0.72, targetZoom - 0.12);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') targetZoom = Math.min(1.65, targetZoom + 0.12);
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // Wheel zoom only on fine-pointer desktop (zoom stays cleanly locked on phones!)
  window.addEventListener(
    'wheel',
    (e) => {
      if (shopOpen || isCoarsePointer()) return;
      targetZoom = Math.max(0.72, Math.min(1.65, targetZoom + Math.sign(e.deltaY) * 0.09));
    },
    { passive: true }
  );

  window.addEventListener('resize', rebuildRenderTarget);
  window.addEventListener('orientationchange', () => setTimeout(rebuildRenderTarget, 120));

  // --- DAY / NIGHT LIGHTING + DYNAMIC iOS STATUS BAR THEME-COLOR ---
  const cDayBg = new THREE.Color(0xf1f6fb);
  const cSunsetBg = new THREE.Color(0xd9a88e);
  const cNightBg = new THREE.Color(0x16243d);
  const cSunDay = new THREE.Color(0xfff9ee);
  const cSunSunset = new THREE.Color(0xff9b52);
  const cMoon = new THREE.Color(0x7ca2d6);
  const cHemiDaySky = new THREE.Color(0xa3c7ea);
  const cHemiNightSky = new THREE.Color(0x28436e);
  const cHemiDayGnd = new THREE.Color(0x86a8cd);
  const cHemiNightGnd = new THREE.Color(0x16243b);
  const tmpColor = new THREE.Color();
  let lastThemeColorHex = '';

  function updateDayNightLighting(hour, snappedX, snappedZ) {
    let nightFactor = 0;
    if (hour >= 20 || hour < 5.2) nightFactor = 1;
    else if (hour >= 16.5 && hour < 20) nightFactor = (hour - 16.5) / 3.5;
    else if (hour >= 5.2 && hour < 8.2) nightFactor = 1 - (hour - 5.2) / 3.0;

    const duskGlow = Math.max(0, 1 - Math.abs(hour - 17.8) / 2.0);
    const dawnGlow = Math.max(0, 1 - Math.abs(hour - 6.6) / 1.8);
    const sunsetFactor = Math.max(duskGlow, dawnGlow);

    tmpColor.copy(cDayBg).lerp(cNightBg, nightFactor);
    tmpColor.lerp(cSunsetBg, sunsetFactor * 0.45);
    scene.background.copy(tmpColor);
    scene.fog.color.copy(tmpColor);
    postUniforms.uNightTint.value = nightFactor;

    // Keep iOS status bar color seamlessly matched to sky
    const hex = '#' + tmpColor.getHexString();
    if (hex !== lastThemeColorHex && elMetaTheme) {
      lastThemeColorHex = hex;
      elMetaTheme.setAttribute('content', hex);
    }

    hemiLight.color.copy(cHemiDaySky).lerp(cHemiNightSky, nightFactor);
    hemiLight.groundColor.copy(cHemiDayGnd).lerp(cHemiNightGnd, nightFactor);
    hemiLight.intensity = 0.92 - nightFactor * 0.48;

    sunLight.color.copy(cSunDay).lerp(cMoon, nightFactor);
    sunLight.color.lerp(cSunSunset, sunsetFactor * 0.65);
    sunLight.intensity = 1.15 - nightFactor * 0.78;

    const dayArc = Math.max(0, Math.min(1, (hour - 6) / 13));
    const sunX = -26 + dayArc * 10;
    const sunY = 17 + Math.sin(dayArc * Math.PI) * 8;
    const sunZ = -16 + dayArc * 4;

    const shadowTexel = (SHADOW_BOUND * 2) / 2048;
    const sx = Math.round(snappedX / shadowTexel) * shadowTexel;
    const sz = Math.round(snappedZ / shadowTexel) * shadowTexel;
    sunLight.target.position.set(sx, 0, sz);
    sunLight.position.set(sx + sunX, sunY, sz + sunZ);

    return nightFactor;
  }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // --- SMART ACTION BUTTON SYNC ---
  function syncActionButtons(ctx) {
    // Check if there is a rich context action (not just generic unhitch while holding a tool)
    const hasPriorityCtx = ctx && !ctx.isUnhitchOnly;
    if (hasPriorityCtx) {
      primaryModeIsContext = true;
      btnTouchPrimary.classList.add('is-context');
      elActIco.textContent = ctx.ico;
      elActLabel.textContent = ctx.short;
    } else {
      primaryModeIsContext = false;
      btnTouchPrimary.classList.remove('is-context');
      if (game.tool === 'axe') {
        elActIco.textContent = game.axeTier >= 3 ? '🪚' : '🪓';
        elActLabel.textContent = game.axeTier >= 3 ? 'Tnij' : 'Rąb';
      } else if (game.tool === 'shovel') {
        elActIco.textContent = '❄️';
        elActLabel.textContent = 'Odśnież';
      } else {
        elActIco.textContent = '🏮';
        elActLabel.textContent = 'Światło';
      }
    }

    // Secondary pill appears neatly whenever sled is hitched so player can unhitch anytime with 1 tap!
    if (sled.hitched && !player.insideCabin) {
      btnTouchSecondary.classList.add('visible');
      elSecLabel.textContent = 'Odepnij sanie';
    } else {
      btnTouchSecondary.classList.remove('visible');
    }
  }

  // --- MAIN LOOP ---
  let lastTime = performance.now();
  let elapsed = 0;
  let hudAccum = 0;

  updateHud();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    if (sleepFade > 0) {
      sleepFade -= dt * 0.9;
      if (sleepFade <= 0.45 && sleepCallback) {
        const cb = sleepCallback;
        sleepCallback = null;
        cb();
      }
      if (sleepFade <= 0) {
        sleepFade = 0;
        elSleepOverlay.classList.remove('active');
      }
    }

    const paused = !started || shopOpen || sleepFade > 0.3;

    // Continuous hold-to-chop / hold-to-shovel on touch!
    if (!paused && holdActionActive && !primaryModeIsContext && player.actionCooldown <= 0) {
      useActiveTool();
    }

    // 1. Day/Night Clock & Survival
    if (!paused) {
      game.hour += dt * game.daySpeed;
      if (game.hour >= 24) {
        game.hour -= 24;
        game.day++;
        world.overnightSnowfall();
      }

      if (game.day % 2 === 0 && game.hour >= 8.0 && game.hour < 17.0 && truck.visitedDay !== game.day && truck.state === 'away') {
        summonTruck();
      }
      if (truck.state === 'parked' && game.hour >= 19.2) {
        truck.state = 'leaving';
        window.TaigaAudio.playTruckHorn();
        showToast('Zapada zmrok', 'Kierowca odjeżdża przed nocą.', 3.2);
      }

      game.stoveFuel = Math.max(0, game.stoveFuel - dt * 0.24);
      const isNightNow = game.hour >= 19.5 || game.hour < 6.0;

      if (player.insideCabin && game.stoveFuel > 1) {
        game.warmth = Math.min(100, game.warmth + dt * 16.5);
      } else {
        const coatMult = game.hasCoat ? 0.48 : 1.0;
        const nightMult = isNightNow ? 2.15 : 1.0;
        const lanternBonus = game.tool === 'lantern' && game.hasLantern ? 0.72 : 1.0;
        game.warmth = Math.max(0, game.warmth - dt * 0.62 * coatMult * nightMult * lanternBonus);
      }

      game.energy = Math.max(0, game.energy - dt * 0.16);

      if (game.warmth <= 0.1 || game.energy <= 0.1) {
        const reason =
          game.warmth <= 0.1
            ? 'Przemarzłeś w tajdze... Dotarłeś do chaty i przespałeś do rana.'
            : 'Opadałeś z sił... Ocknąłeś się rano w ciepłej chacie.';
        triggerSleepTransition(reason, () => advanceToNextMorning(true));
      }
    }

    // 2. Unified Keyboard + Analog Floating Touch Joystick Movement
    let moveX = 0;
    let moveZ = 0;
    let analogMag = 1.0;
    if (!paused) {
      if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

      if (moveX === 0 && moveZ === 0 && joystick.active) {
        moveX = joystick.dx;
        moveZ = joystick.dy;
        analogMag = Math.min(1.0, Math.hypot(moveX, moveZ));
      }
    }

    const inputMag = Math.hypot(moveX, moveZ);
    const snowDepth = player.insideCabin ? 0 : world.getSnowDepth(player.x, player.z);
    const snowSpeedFactor = 1.0 - snowDepth * 0.32;
    const sledDragFactor = sled.hitched
      ? Math.max(0.55, 0.92 - (sled.logs.length / getSledCap()) * (snowDepth > 0.35 ? 0.34 : 0.14))
      : 1.0;
    const carryFactor = player.carryLogs.length > 0 ? 0.84 : 1.0;
    const runMult = keys['ShiftLeft'] || keys['ShiftRight'] || (joystick.active && analogMag > 0.88) ? 1.32 : 1.0;
    const maxSpeed = 3.55 * snowSpeedFactor * sledDragFactor * carryFactor * runMult;

    if (inputMag > 0.01) {
      moveX /= inputMag;
      moveZ /= inputMag;
      const desiredSpd = maxSpeed * (joystick.active ? Math.max(0.35, analogMag) : 1.0);
      player.vx += (moveX * desiredSpd - player.vx) * Math.min(1, dt * 12);
      player.vz += (moveZ * desiredSpd - player.vz) * Math.min(1, dt * 12);
      player.heading = lerpAngle(player.heading, Math.atan2(moveX, moveZ), Math.min(1, dt * 13));
    } else {
      player.vx *= Math.max(0, 1 - dt * 13);
      player.vz *= Math.max(0, 1 - dt * 13);
    }

    const boxes = cabin.wallBoxes.concat([depot.colliderBox]);
    if (truckObj.group.visible) {
      boxes.push({
        minX: truck.x - 3.3,
        maxX: truck.x + 3.6,
        minZ: truck.z - 1.35,
        maxZ: truck.z + 1.35,
      });
    }

    const prevX = player.x;
    const prevZ = player.z;
    const resPos = world.resolveCollisions(player.x + player.vx * dt, player.z + player.vz * dt, 0.34, boxes);
    player.x = resPos.x;
    player.z = resPos.z;

    const cb = cabin.bounds;
    player.insideCabin = player.x > cb.minX && player.x < cb.maxX && player.z > cb.minZ && player.z < cb.maxZ;
    if (player.insideCabin && sled.hitched) {
      sled.hitched = false;
      showToast('Sanie przed chatą', 'Zostawiłeś sanie przy wejściu.', 2.0);
    }

    const moved = Math.hypot(player.x - prevX, player.z - prevZ);
    const speedRatio = Math.min(1.2, moved / Math.max(0.0001, dt * 3.1));

    if (moved > 0.0005) {
      player.walkCycle += moved * 4.9;
      player.stepAccum += moved;
      if (player.stepAccum >= 0.46) {
        player.stepAccum -= 0.46;
        if (!player.insideCabin) {
          world.stampFootprint(player.x, player.z, player.heading, player.nextLeft);
          window.TaigaAudio.playStep(player.nextLeft, snowDepth < 0.25);
        }
        player.nextLeft = !player.nextLeft;
      }
      if (sled.hitched && !paused) {
        game.energy = Math.max(0, game.energy - moved * 0.08 * (1 + sled.logs.length * 0.06));
      }
    }

    // 3. Articulated Sled Physics
    if (sled.hitched) {
      const dx = player.x - sled.x;
      const dz = player.z - sled.z;
      const dist = Math.hypot(dx, dz);
      const towDist = 1.65;
      if (dist > towDist) {
        const pull = dist - towDist;
        const nx = sled.x + (dx / dist) * pull;
        const nz = sled.z + (dz / dist) * pull;
        const sRes = world.resolveCollisions(nx, nz, 0.5, boxes);
        const sMoved = Math.hypot(sRes.x - sled.x, sRes.z - sled.z);
        sled.x = sRes.x;
        sled.z = sRes.z;
        sled.heading = lerpAngle(sled.heading, Math.atan2(dx, dz), Math.min(1, dt * 10));
        sled.trackAccum += sMoved;
        if (sled.trackAccum >= 0.16) {
          sled.trackAccum -= 0.16;
          world.stampSledTrack(sled.x, sled.z, sled.heading);
        }
      }
    }
    sledObj.group.position.set(sled.x, 0, sled.z);
    sledObj.group.rotation.y = sled.heading;
    sledObj.updateRope(sled.hitched, player.x, player.z, sled.x, sled.z, sled.heading);

    // 4. Truck Movement
    let truckSpeed = 0;
    if (truck.state === 'arriving') {
      const distToStop = truck.targetX - truck.x;
      truckSpeed = Math.min(5.2, Math.max(0.8, distToStop * 0.7));
      truck.x += truckSpeed * dt;
      if (distToStop < 6 && !truck.hornPlayed) {
        truck.hornPlayed = true;
        window.TaigaAudio.playTruckHorn();
      }
      if (distToStop <= 0.12) {
        truck.x = truck.targetX;
        truck.state = 'parked';
        truckSpeed = 0;
        showToast('Ciężarówka zaparkowała!', 'Podejdź do niej, aby sprzedać drewno i zrobić zakupy.', 4.4);
      }
    } else if (truck.state === 'leaving') {
      truckSpeed = 5.4;
      truck.x += truckSpeed * dt;
      if (truck.x > 40) {
        truck.state = 'away';
        truckObj.group.visible = false;
      }
    }
    truckObj.group.position.set(truck.x, 0, truck.z);

    // 5. Lumberjack Visuals
    if (player.swingTimer > 0) player.swingTimer = Math.max(0, player.swingTimer - dt * 3.8);
    if (player.actionCooldown > 0) player.actionCooldown = Math.max(0, player.actionCooldown - dt);

    lumberjack.group.position.set(player.x, player.insideCabin ? 0.16 : 0, player.z);
    lumberjack.group.rotation.y = player.heading;
    lumberjack.updateVisuals(dt, elapsed, {
      speedRatio,
      walkCycle: player.walkCycle,
      tool: game.tool,
      axeTier: game.axeTier,
      shovelTier: game.shovelTier,
      hasCoat: game.hasCoat,
      hasLantern: game.hasLantern,
      carryCount: player.carryLogs.length,
      swingTimer: player.swingTimer,
      pullingSled: sled.hitched,
    });

    // 6. Orientation-Aware Orthographic Camera + Texel Snapping (Zero Shimmer!)
    const insideZoomAdj = player.insideCabin ? -0.22 : 0;
    const effectiveTargetZoom = isCoarsePointer() ? 1.0 + insideZoomAdj : targetZoom + insideZoomAdj;
    zoomLevel += (Math.max(0.66, effectiveTargetZoom) - zoomLevel) * Math.min(1, dt * 6);

    const lookX = player.insideCabin ? -4.8 : player.x + player.vx * 0.24;
    const lookZ = player.insideCabin ? 5.2 : player.z + player.vz * 0.24;
    camTarget.x += (lookX - camTarget.x) * Math.min(1, dt * 5.8);
    camTarget.z += (lookZ - camTarget.z) * Math.min(1, dt * 5.8);

    const aspect = rtWidth / Math.max(1, rtHeight);
    // In portrait mode, gently expand vertical frustum so horizontal visibility stays generous!
    const orientationFrustumH = aspect < 1 ? 18.0 / Math.max(0.54, Math.sqrt(aspect)) : 19.2;
    const frustumH = orientationFrustumH * zoomLevel;
    const frustumW = frustumH * aspect;

    camera.left = -frustumW / 2;
    camera.right = frustumW / 2;
    camera.top = frustumH / 2;
    camera.bottom = -frustumH / 2;
    camera.updateProjectionMatrix();

    const texelX = frustumW / rtWidth;
    const camPitchSin = CAM_OFFSET.y / Math.hypot(CAM_OFFSET.y, CAM_OFFSET.z);
    const texelZ = frustumH / (rtHeight * camPitchSin);
    const snappedX = Math.round(camTarget.x / texelX) * texelX;
    const snappedZ = Math.round(camTarget.z / texelZ) * texelZ;

    camera.position.set(snappedX + CAM_OFFSET.x, CAM_OFFSET.y, snappedZ + CAM_OFFSET.z);
    camera.lookAt(snappedX, 0, snappedZ);

    // 7. Day/Night Lighting, Cabin Cutaway, Truck, World & Audio
    const nightFactor = updateDayNightLighting(game.hour, snappedX, snappedZ);
    cabin.update(dt, elapsed, player.insideCabin, game.stoveFuel, nightFactor, game.hasRadio);
    truckObj.update(dt, truckSpeed, truck.state !== 'away', nightFactor);
    world.update(dt);

    const distToStove = Math.hypot(player.x - cabin.stovePos.x, player.z - cabin.stovePos.z);
    const distToTruck = Math.hypot(player.x - truck.x, player.z - truck.z);
    window.TaigaAudio.update(dt, distToStove, game.stoveFuel > 1, distToTruck, truck.state !== 'away', truckSpeed > 0.2, nightFactor > 0.5);

    // 8. Snowfall Particles
    const posArr = flakeGeo.attributes.position.array;
    for (let i = 0; i < FLAKE_COUNT; i++) {
      const fd = flakeData[i];
      let fx = posArr[i * 3] + (0.8 + Math.sin(elapsed + fd.ph) * 0.4) * dt;
      let fy = posArr[i * 3 + 1] - fd.vy * dt;
      let fz = posArr[i * 3 + 2] + 0.4 * dt;
      if (fy < 0.05) fy += 18;
      if (fx - snappedX > 20) fx -= 40;
      if (fx - snappedX < -20) fx += 40;
      if (fz - snappedZ > 17) fz -= 34;
      if (fz - snappedZ < -17) fz += 34;
      posArr[i * 3] = fx;
      posArr[i * 3 + 1] = fy;
      posArr[i * 3 + 2] = fz;
    }
    flakeGeo.attributes.position.needsUpdate = true;

    // 9. Context Prompt, Smart Action Button & HUD Sync
    if (started && !shopOpen) {
      const ctx = getInteractionContext();
      syncActionButtons(ctx);
      if (ctx) {
        elPrompt.textContent = ctx.label;
        elPrompt.classList.add('visible');
      } else {
        elPrompt.classList.remove('visible');
      }
    } else {
      elPrompt.classList.remove('visible');
    }

    if (chopUiTimer > 0) {
      chopUiTimer -= dt;
      if (chopUiTimer <= 0) elChopBar.classList.remove('visible');
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) elToast.classList.remove('visible');
    }

    hudAccum += dt;
    if (hudAccum >= 0.15) {
      hudAccum = 0;
      updateHud();
    }

    // 10. Two-Pass Hi-Bit Pixel Render
    renderer.setRenderTarget(renderTarget);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCamera);
  }

  requestAnimationFrame(animate);
})();
