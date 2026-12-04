import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { App } from '@capacitor/app';
import { RANGERS, POWER_DISKS, WAVE_DEFINITIONS, STORE_SAFE_NAMES } from './data/rangers.js';
import { sound } from './audio/soundEngine.js';
import { createRangerRig, createRangerSwordProp, createMegazordRig, createEnemyRig } from './world/models3d.js';
import { buildStage, STAGE_BOUNDS } from './world/stages3d.js';
import { getDojoWalkHeight, moveOnStage } from './world/dojoTraversal.js';
import { createNinjaRunPose, applyNinjaRunPose } from './world/ninjaRunPose.js';
import { KanjiDrawer } from './ui/kanjiDrawer.js';

// Register Service Worker for PWA installability
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

const SAVE_KEY = 'pr_samurai_3d_save_v1';
const RIGGED_RED_RANGER_URL = '/red-ranger-rigged.glb';
const RIGGED_RED_RANGER_HEIGHT = 2.35;
const RIGGED_RED_RANGER_FACING_OFFSET = 0;
const RIGGED_ATTACK_ANIMATION_RATE = 1.35;
const RIGGED_RUN_INPUT_THRESHOLD = 0.86;
const DEFAULT_SETTINGS = {
  quality: 'high', volume: 0.8, cameraSensitivity: 0.0075,
  controlSensitivity: 1, language: 'en'
};

const STAGE_SEQUENCE = ['dojo', 'city', 'world'];
const STAGE_INFO = {
  dojo: {
    label: '🏯 Shiba Dojo', kanji: '侍', title: 'SHIBA HOUSE DOJO',
    subtitle: 'Expanded Samurai Training Grounds', background: 0x16121e, particleColor: 0xff9ec6
  },
  city: {
    label: '🌆 Panorama City', kanji: '川', title: 'PANORAMA CITY PLAZA',
    subtitle: 'Sanzu River Invasion Zone', background: 0x9ac9e9, particleColor: 0xffead8
  },
  world: {
    label: '🌸 Sakura Trail', kanji: '道', title: 'SAKURA TRAIL — CONNECTED WORLD',
    subtitle: 'Walk from Shiba Dojo to Panorama City', background: 0x9ac9e9, particleColor: 0xffa8cf
  }
};

function disposeStageGroup(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((object) => {
    if (object.userData.preserveSharedAssetResources) return;
    if (object.geometry && !geometries.has(object.geometry)) {
      geometries.add(object.geometry);
      object.geometry.dispose();
    }
    const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of objectMaterials) {
      if (!material || materials.has(material)) continue;
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture && !textures.has(value)) {
          textures.add(value);
          value.dispose();
        }
      }
      material.dispose();
    }
  });
}

const MENU_COPY = {
  en: {
    brandKicker: 'SHIBA CLAN · SAMURAI DIVISION', brandTitle: 'THE SIX ELEMENTS', ready: 'READY FOR BATTLE',
    eyebrow: 'THE NIGHLOK RETURN', titleLine1: 'POWER RANGERS', titleLine2: 'SAMURAI', subtitle: 'Protect the city. Defend the seal. Stand together.',
    play: 'PLAY', playHint: 'BEGIN A NEW JOURNEY', resume: 'RESUME', noSave: 'NO SAVED JOURNEY', continueHint: 'CONTINUE · WAVE {wave}',
    rangerSelect: 'RANGER SELECT', rangerHint: 'CHOOSE YOUR SAMURAI', options: 'OPTIONS', optionsHint: 'TUNE YOUR EXPERIENCE',
    language: 'LANGUAGE', quit: 'QUIT', quitHint: 'EXIT THE GAME', teamNote: 'ONE TEAM · SIX ELEMENTS · ONE OATH',
    settingsKicker: 'GAME SETTINGS', back: 'BACK', graphics: 'GRAPHICS', graphicsHint: 'QUALITY PRESET', low: 'LOW', high: 'HIGH',
    audio: 'AUDIO VOLUME', camera: 'CAMERA SENSITIVITY', controls: 'JOYSTICK SENSITIVITY', settingsNote: 'Changes are saved on this device.',
    languageNote: 'Choose the language for the main menu.', confirmKicker: 'CONFIRM YOUR CHOICE', newGameTitle: 'Begin a new journey?',
    newGameNote: 'This replaces the current Resume checkpoint. Your Honor, unlocked Rangers and disks stay safe.',
    startNew: 'START NEW GAME', cancel: 'CANCEL', quitTitle: 'Leave the battlefield?',
    quitNote: 'Your saved progress will be kept. Are you sure you want to quit?',
    menuFooter: 'SHIBA HOUSE DOJO · PANORAMA CITY', sound: 'SOUND', muteLabel: 'Toggle menu sound',
    quitBrowserFallback: 'The browser cannot close itself. Use your browser or Android Back button to exit.'
  },
  ja: {
    brandKicker: '志葉家 · 侍の部隊', brandTitle: '六つの元素', ready: '戦いの準備完了',
    eyebrow: 'ナイロックが戻ってきた', titleLine1: 'パワーレンジャー', titleLine2: 'サムライ', subtitle: '街を守れ。封印を守れ。心をひとつに。',
    play: 'プレイ', playHint: '新しい旅を始める', resume: '再開', noSave: 'セーブデータなし', continueHint: '続きから · 第{wave}波',
    rangerSelect: 'レンジャー選択', rangerHint: '侍を選ぶ', options: 'オプション', optionsHint: 'ゲーム設定',
    language: '言語', quit: '終了', quitHint: 'ゲームを終了する', teamNote: '一つのチーム · 六つの元素 · 一つの誓い',
    settingsKicker: 'ゲーム設定', back: '戻る', graphics: 'グラフィック', graphicsHint: '画質設定', low: '低', high: '高',
    audio: '音量', camera: 'カメラ感度', controls: 'ジョイスティック感度', settingsNote: '設定はこの端末に保存されます。',
    languageNote: 'メインメニューの言語を選んでください。', confirmKicker: '選択を確認', newGameTitle: '新しい旅を始めますか？',
    newGameNote: '現在の再開ポイントは置き換わります。誉、解放したレンジャーとディスクは保持されます。',
    startNew: '新しいゲームを始める', cancel: 'キャンセル', quitTitle: '戦場を離れますか？',
    quitNote: 'セーブデータは保持されます。ゲームを終了しますか？',
    menuFooter: '志葉家道場 · パノラマシティ', sound: '音声', muteLabel: 'メニュー音声を切り替える',
    quitBrowserFallback: 'ブラウザーは自動で閉じられません。ブラウザーまたはAndroidの戻るボタンで終了してください。'
  }
};

function safeNumber(value, fallback, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

const INTRO_CHAPTERS = [
  { at: 0.00, scene: '0', title: 'AN ANCIENT THREAT', caption: 'Long before the city lights, the Nighlok rose from the deep and threatened to drown the world in darkness.' },
  { at: 0.25, scene: '1', title: 'THE SYMBOL GUARDIANS', caption: 'Five samurai answered the call. With courage in their hearts and ancient Symbol Power at their command,' },
  { at: 0.48, scene: '2', title: 'THE GATE WAS SEALED', caption: 'they pushed the darkness back and sealed its gate. Generations passed.' },
  { at: 0.63, scene: '3', title: 'THE SEAL IS BREAKING', caption: 'Now the seal is breaking. The Nighlok have returned.' },
  { at: 0.77, scene: '4', title: 'A NEW TEAM RISES', caption: 'A new team must master its symbols, protect the city, and stand together.' },
  { at: 0.93, scene: '5', title: 'THE BATTLE BEGINS', caption: 'Samurai Rangers — the battle begins now.' }
];

class SamuraiSimulatorGame {
  constructor() {
    this.paused = true;
    this.introFinished = false;
    this.introChapterIndex = -1;
    this.gameplayActive = false;
    this.menuSceneActive = true;
    this.pendingNewGame = false;
    this.pendingNextWaveIndex = null;
    this.returnToMenuAfterModal = false;
    this.sessionSaveTimer = 0;
    this.enemyHud = new Map();
    this.container = document.getElementById('canvas-container');
    this.fxOverlay = document.getElementById('fx-overlay');

    // Load or initialize persistent state
    this.saveData = this._loadSave();
    this.settings = this.saveData.settings;
    this.sandboxMode = Boolean(this.saveData.sandboxMode);

    // Current player selections
    this.currentRanger =
      RANGERS.find((r) => r.id === this.saveData.currentRangerId) || RANGERS[0];
    this.currentDisk =
      POWER_DISKS.find((d) => d.id === this.saveData.currentDiskId) || POWER_DISKS[0];
    this.stageId = this.saveData.stageId || 'dojo';

    // Character states
    this.isMorphed = true;
    this.isSuperSamurai = false;
    this.isMegazord = false;
    this.megazordTimer = 0;
    this.storeSafeIpMode = false;

    // Live Code Studio Tuners
    this.customDmgMult = 1.0;
    this.customSpdMult = 1.0;
    this.customScaleMult = 1.0;

    // Combat stats
    this.maxHp = this.currentRanger.stats.hp;
    this.hp = this.maxHp;
    this.symbolPower = 100;
    this.zordGauge = 45;

    // Movement & physics
    this.playerPos = new THREE.Vector3(0, 0, 6);
    this.playerYaw = Math.PI; // Facing North (-Z)
    this.moveInput = { x: 0, y: 0 };
    this.keys = {};
    this.dashTimer = 0;
    this.dashDir = new THREE.Vector3();

    // Attack & animation states
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.attackAnimTimer = 0;
    this.diskSpinVelocity = 0;
    this.hitComboCount = 0;
    this.hitComboDecay = 0;

    // Camera orbit angles
    this.camYaw = 0;
    this.camPitch = 0.32;
    this.camDist = 6.4;
    this.cameraDesiredPosition = new THREE.Vector3();
    this.cameraManualTimer = 0;
    this.playerMoving = false;
    this.playerVisualYaw = this.playerYaw;
    this.isMobileRenderer = false;
    this.maxRenderPixelRatio = 1;
    this.currentRenderPixelRatio = 1;
    this.renderPerf = { elapsed: 0, frames: 0, slowSamples: 0, smoothSamples: 0 };

    // Wave & Enemies
    this.currentWaveIndex = 0;
    this.enemies = [];
    this.activeBoss = null;
    this.projectiles = [];
    this.vfxMeshes = [];
    this.ambientParticles = [];

    this.dojoModelTemplate = null;
    this.dojoModelScale = 1;
    this.dojoCollisionActive = false;
    this.dojoModelPromise = this._loadDojoModelAsset();
    this.sakuraTreeTemplate = null;
    this.sakuraTreePromise = null;
    this.sakuraTreeColliders = [];
    this.redRangerTemplate = null;
    this.redRangerAnimations = [];
    this.redRangerPromise = null;
    this.redRangerSwordTemplate = createRangerSwordProp(RANGERS.find((ranger) => ranger.id === 'red'));
    this.playerAnimationMixer = null;
    this.playerAnimationActions = Object.create(null);
    this.playerAnimationName = null;
    this.riggedAttackTimer = 0;
    this.riggedNinjaRunPose = null;

    this._initThree();
    this.redRangerPromise = this._loadRiggedRedRanger();
    this._loadStage(this.stageId);
    this._rebuildPlayerModel();
    this._initControls();
    this._initUI();
    this._createMainMenuScene();
    this._enterMainMenu({ initial: true });

    this.lastTime = performance.now();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const savedSettings = parsed.settings || {};
        const session = parsed.session?.active === true ? parsed.session : null;
        return {
          honor: parsed.honor ?? 200,
          unlockedRangers: Array.isArray(parsed.unlockedRangers) ? parsed.unlockedRangers : ['red'],
          unlockedDisks: Array.isArray(parsed.unlockedDisks) ? parsed.unlockedDisks : ['standard_disk'],
          currentRangerId: parsed.currentRangerId || 'red',
          currentDiskId: parsed.currentDiskId || 'standard_disk',
          stageId: parsed.stageId || 'dojo',
          sandboxMode: parsed.sandboxMode ?? false,
          settings: {
            quality: savedSettings.quality === 'low' ? 'low' : DEFAULT_SETTINGS.quality,
            volume: safeNumber(savedSettings.volume, DEFAULT_SETTINGS.volume, 0, 1),
            cameraSensitivity: safeNumber(savedSettings.cameraSensitivity, DEFAULT_SETTINGS.cameraSensitivity, 0.004, 0.015),
            controlSensitivity: safeNumber(savedSettings.controlSensitivity, DEFAULT_SETTINGS.controlSensitivity, 0.5, 1.5),
            language: savedSettings.language === 'ja' ? 'ja' : 'en'
          },
          session
        };
      }
    } catch (e) {
      // Corrupt or unavailable local storage must never prevent starting a new game.
    }
    return {
      honor: 200,
      unlockedRangers: ['red'],
      unlockedDisks: ['standard_disk'],
      currentRangerId: 'red',
      currentDiskId: 'standard_disk',
      stageId: 'dojo',
      sandboxMode: false,
      settings: { ...DEFAULT_SETTINGS },
      session: null
    };
  }

  _captureGameSession() {
    if (!this.gameplayActive) return this.saveData.session || null;
    const nextWave = Number.isInteger(this.pendingNextWaveIndex) ? this.pendingNextWaveIndex : null;
    return {
      active: true,
      currentWaveIndex: nextWave ?? this.currentWaveIndex,
      stageId: this.stageId,
      rangerId: this.currentRanger.id,
      diskId: this.currentDisk.id,
      hp: this.hp,
      symbolPower: this.symbolPower,
      zordGauge: this.zordGauge,
      isMorphed: this.isMorphed,
      isSuperSamurai: this.isSuperSamurai,
      isMegazord: this.isMegazord,
      megazordTimer: this.megazordTimer,
      playerPosition: this.playerPos.toArray(),
      playerYaw: this.playerYaw,
      enemyStates: nextWave === null ? this.enemies.map((enemy) => ({
        type: enemy.type,
        hp: enemy.hp,
        maxHp: enemy.maxHp,
        position: enemy.pos.toArray(),
        isGiant: enemy.isGiant,
        attackCooldown: enemy.attackCooldown,
        walkPhase: enemy.walkPhase
      })) : [],
      savedAt: Date.now()
    };
  }

  _hasSavedGame() {
    const session = this.saveData.session;
    return Boolean(session?.active && Number.isInteger(session.currentWaveIndex));
  }

  _persistSave() {
    try {
      const session = this.gameplayActive ? this._captureGameSession() : this.saveData.session || null;
      this.saveData.session = session;
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          honor: this.saveData.honor,
          unlockedRangers: this.saveData.unlockedRangers,
          unlockedDisks: this.saveData.unlockedDisks,
          currentRangerId: this.currentRanger.id,
          currentDiskId: this.currentDisk.id,
          stageId: this.stageId,
          sandboxMode: this.sandboxMode,
          settings: this.settings,
          session
        })
      );
      this._updateResumeButton?.();
    } catch (e) {
      // ignore storage errors
    }
  }

  isRangerUnlocked(rangerId) {
    return this.sandboxMode || this.saveData.unlockedRangers.includes(rangerId);
  }

  isDiskUnlocked(diskId) {
    return this.sandboxMode || this.saveData.unlockedDisks.includes(diskId);
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x121524);
    this.scene.fog = new THREE.FogExp2(0x121524, 0.015);

    this.camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      260
    );

    this.isMobileRenderer = Boolean(
      window.matchMedia?.('(pointer: coarse)').matches ||
      (navigator.maxTouchPoints || 0) > 0 ||
      window.innerWidth <= 820
    );
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobileRenderer,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const devicePixelRatio = window.devicePixelRatio || 1;
    this.maxRenderPixelRatio = Math.min(devicePixelRatio, this.isMobileRenderer ? 1.25 : 1.65);
    this.currentRenderPixelRatio = this.maxRenderPixelRatio;
    this.renderer.setPixelRatio(this.currentRenderPixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xffeedd, 0x222638, 1.15);
    this.hemiLight = hemiLight;
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff4e0, 1.45);
    dirLight.position.set(14, 26, 16);
    this.directionalLight = dirLight;
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 65;
    const d = 36;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.camera.updateProjectionMatrix();
    this.scene.add(dirLight, dirLight.target);

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (this.menuSceneActive && this.menuRangerGroup) this._layoutMainMenuScene();
      else {
        this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
        this.camera.updateProjectionMatrix();
      }
    });
  }

  _createMainMenuScene() {
    // A restrained painted twilight dome complements the existing Shiba Dojo stage.
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512; skyCanvas.height = 256;
    const ctx = skyCanvas.getContext('2d');
    const skyGradient = ctx.createLinearGradient(0, 0, 0, 256);
    skyGradient.addColorStop(0, '#10152b');
    skyGradient.addColorStop(0.40, '#302138');
    skyGradient.addColorStop(0.70, '#9e4552');
    skyGradient.addColorStop(1, '#e49a69');
    ctx.fillStyle = skyGradient; ctx.fillRect(0, 0, 512, 256);
    const sunGlow = ctx.createRadialGradient(370, 168, 4, 370, 168, 76);
    sunGlow.addColorStop(0, '#ffe4a8cc'); sunGlow.addColorStop(0.35, '#ef9b70aa'); sunGlow.addColorStop(1, '#ef9b7000');
    ctx.fillStyle = sunGlow; ctx.fillRect(270, 68, 200, 200);
    ctx.fillStyle = '#ffe4ae'; ctx.globalAlpha = 0.72; ctx.beginPath(); ctx.arc(370, 168, 28, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    let seed = 843;
    for (let i = 0; i < 65; i++) {
      seed = (seed * 16807) % 2147483647;
      const x = (seed % 512);
      seed = (seed * 16807) % 2147483647;
      const y = (seed % 135);
      ctx.fillStyle = '#fff0cf'; ctx.globalAlpha = 0.18 + (seed % 60) / 100;
      ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    const skyTexture = new THREE.CanvasTexture(skyCanvas);
    skyTexture.colorSpace = THREE.SRGBColorSpace;
    this.menuSky = new THREE.Mesh(
      new THREE.SphereGeometry(96, 32, 18),
      new THREE.MeshBasicMaterial({ map: skyTexture, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    this.menuSky.name = 'cinematic_menu_sky';
    this.scene.add(this.menuSky);

    this.menuLightGroup = new THREE.Group();
    const redRim = new THREE.PointLight(0xe32b40, 3.8, 28, 2);
    redRim.position.set(-3, 5, 5);
    const goldRim = new THREE.PointLight(0xffc65a, 3.1, 30, 2);
    goldRim.position.set(3, 7, -7);
    const blueRim = new THREE.PointLight(0x4598ff, 1.6, 22, 2);
    blueRim.position.set(8, 4, 1);
    this.menuLightGroup.add(redRim, goldRim, blueRim);
    this.scene.add(this.menuLightGroup);

    this.menuRangerGroup = new THREE.Group();
    this.menuRangerGroup.name = 'six_ranger_title_formation';
    this.scene.add(this.menuRangerGroup);
    const poseMap = {
      red:    { leftX: -0.16, leftZ: 0.25, rightX: -0.62, rightZ: -0.30, torsoY: 0.02, yaw: 0.02 },
      blue:   { leftX: -0.20, leftZ: -0.22, rightX: -0.95, rightZ: -0.38, torsoY: -0.05, yaw: 0.14 },
      green:  { leftX: -0.14, leftZ: 0.18, rightX: -0.78, rightZ: 0.42, torsoY: 0.04, yaw: -0.14 },
      yellow: { leftX: -0.30, leftZ: 0.20, rightX: -0.52, rightZ: -0.25, torsoY: 0.02, yaw: 0.12 },
      pink:   { leftX: -0.24, leftZ: -0.18, rightX: -0.72, rightZ: 0.32, torsoY: -0.02, yaw: -0.12 },
      gold:   { leftX: -0.08, leftZ: 0.25, rightX: -0.88, rightZ: -0.18, torsoY: 0.00, yaw: 0.00 }
    };
    this.menuRangers = RANGERS.map((ranger, index) => {
      // Reuse the game's actual model builder, element textures, helmet and suit materials.
      const rig = createRangerRig(ranger, { isMorphed: true, isSuper: false });
      const pose = poseMap[ranger.id];
      const parts = rig.userData.parts;
      parts.leftArmPivot.rotation.x = pose.leftX;
      parts.leftArmPivot.rotation.z = pose.leftZ;
      parts.rightArmPivot.rotation.x = pose.rightX;
      parts.rightArmPivot.rotation.z = pose.rightZ;
      parts.torso.rotation.y = pose.torsoY;
      rig.rotation.y = pose.yaw;
      this.menuRangerGroup.add(rig);
      return { ranger, rig, pose, phase: index * 1.13, basePosition: new THREE.Vector3(), baseScale: 1, weaponY: 0 };
    });

    // Small raised dais marks Gold's far, elevated position without altering the Ranger model.
    this.goldDais = new THREE.Group();
    const daisStone = new THREE.MeshStandardMaterial({ color: 0x29242b, roughness: 0.52, metalness: 0.35 });
    const daisGold = new THREE.MeshStandardMaterial({ color: 0xb78b3d, roughness: 0.24, metalness: 0.82, emissive: 0x35220a });
    const daisColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.88, 2.2, 8), daisStone);
    daisColumn.position.y = 1.08;
    daisColumn.castShadow = true; daisColumn.receiveShadow = true;
    const daisCap = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.94, 0.22, 8), daisGold);
    daisCap.position.y = 2.27; daisCap.castShadow = true;
    const daisRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    daisRing.rotation.x = Math.PI / 2; daisRing.position.y = 2.39;
    this.goldDais.add(daisColumn, daisCap, daisRing);
    this.menuRangerGroup.add(this.goldDais);
    this._layoutMainMenuScene();
  }

  _layoutMainMenuScene() {
    if (!this.menuRangerGroup) return;
    const portrait = window.innerHeight > window.innerWidth;
    const centerX = portrait ? 0 : 3.0;
    const formation = portrait ? {
      red: [0, 0, 1.10, 0.80], blue: [-0.82, 0, 0.28, 0.68], green: [0.82, 0, 0.28, 0.68],
      yellow: [-1.28, 0, -1.12, 0.60], pink: [1.28, 0, -1.12, 0.60], gold: [0, 2.34, -4.15, 0.69]
    } : {
      red: [centerX, 0, 1.10, 1.18], blue: [centerX - 1.92, 0, 0.05, 0.98], green: [centerX + 1.92, 0, 0.05, 0.98],
      yellow: [centerX - 2.75, 0, -1.92, 0.84], pink: [centerX + 2.75, 0, -1.92, 0.84], gold: [centerX, 2.48, -6.15, 0.86]
    };
    for (const entry of this.menuRangers) {
      const [x, y, z, scale] = formation[entry.ranger.id];
      entry.basePosition.set(x, y, z);
      entry.baseScale = scale;
      entry.rig.position.copy(entry.basePosition);
      entry.rig.scale.setScalar(scale);
    }
    const gold = formation.gold;
    this.goldDais.position.set(gold[0], gold[1] - 2.39, gold[2]);

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera.aspect = aspect;
    this.camera.fov = portrait ? 44 : 46;
    this.camera.updateProjectionMatrix();
    this.menuCameraBase = portrait
      ? { position: new THREE.Vector3(0, 2.65, 11.55), target: new THREE.Vector3(0, -0.35, -0.55) }
      : { position: new THREE.Vector3(centerX, 4.55, 11.1), target: new THREE.Vector3(centerX, 2.32, -0.85) };
    this.camera.position.copy(this.menuCameraBase.position);
    this.camera.lookAt(this.menuCameraBase.target);
  }

  _updateMainMenuScene(dt, elapsed) {
    for (const entry of this.menuRangers) {
      const { rig, pose, phase, basePosition } = entry;
      const sway = Math.sin(elapsed * 0.74 + phase);
      const breath = Math.sin(elapsed * 1.55 + phase) * 0.022;
      rig.position.set(basePosition.x, basePosition.y + breath, basePosition.z);
      const parts = rig.userData.parts;
      parts.torso.rotation.y = pose.torsoY + sway * 0.025;
      parts.torso.rotation.z = Math.sin(elapsed * 0.58 + phase) * 0.012;
      parts.headGroup.rotation.y = sway * 0.055;
      parts.leftArmPivot.rotation.x = pose.leftX + Math.sin(elapsed * 0.82 + phase) * 0.026;
      const weaponBeat = Math.pow(Math.max(0, Math.sin(elapsed * 0.31 + phase)), 14);
      parts.rightArmPivot.rotation.x = pose.rightX + Math.sin(elapsed * 0.62 + phase) * 0.035 - weaponBeat * 0.10;
      parts.rightArmPivot.rotation.z = pose.rightZ + Math.sin(elapsed * 0.54 + phase) * 0.022;
      parts.weaponGroup.rotation.y = Math.sin(elapsed * 0.72 + phase) * 0.065;
      parts.powerDisk.rotation.y += dt * (0.7 + weaponBeat * 1.1);
      parts.auraRing.rotation.z += dt * 0.22;
    }
    for (const petal of this.ambientParticles) {
      petal.mesh.position.x += petal.vx * dt;
      petal.mesh.position.y += petal.vy * dt;
      petal.mesh.position.z += petal.vz * dt;
      petal.mesh.rotation.x += dt * 1.5;
      petal.mesh.rotation.y += dt * 1.2;
      if (petal.mesh.position.y < 0.1) petal.mesh.position.y = 14;
    }
    if (this.menuCameraBase) {
      const drift = this.menuCameraBase.position;
      const target = this.menuCameraBase.target;
      this.camera.position.set(drift.x + Math.sin(elapsed * 0.11) * 0.11, drift.y + Math.sin(elapsed * 0.19) * 0.035, drift.z);
      this.camera.lookAt(target.x + Math.sin(elapsed * 0.08) * 0.05, target.y, target.z);
    }
  }

  _applySettings() {
    if (this.renderer) {
      const high = this.settings?.quality !== 'low';
      const pixelRatioCap = this.isMobileRenderer
        ? (high ? 1.25 : 0.9)
        : (high ? 1.65 : 1);
      this.maxRenderPixelRatio = Math.min(window.devicePixelRatio || 1, pixelRatioCap);
      this.currentRenderPixelRatio = this.maxRenderPixelRatio;
      this.renderer.setPixelRatio(this.currentRenderPixelRatio);
      // Mobile GPUs spend a disproportionate amount of time on soft-shadow maps.
      this.renderer.shadowMap.enabled = high && !this.isMobileRenderer;
      this.renderer.shadowMap.needsUpdate = true;
      this.renderPerf = { elapsed: 0, frames: 0, slowSamples: 0, smoothSamples: 0 };
    }
    sound.setVolume?.(this.settings?.volume ?? DEFAULT_SETTINGS.volume);
    if (this.introAudio) {
      this.introAudio.volume = this.settings?.volume ?? DEFAULT_SETTINGS.volume;
      this.introAudio.muted = sound.muted;
    }
  }

  _adaptRenderQuality(frameSeconds) {
    if (!this.renderer || !Number.isFinite(frameSeconds) || frameSeconds <= 0) return;
    const perf = this.renderPerf;
    perf.elapsed += Math.min(frameSeconds, 0.1);
    perf.frames += 1;
    if (perf.elapsed < 1.5) return;

    const averageFps = perf.frames / perf.elapsed;
    perf.elapsed = 0;
    perf.frames = 0;
    if (averageFps < 38) {
      perf.slowSamples += 1;
      perf.smoothSamples = 0;
      const nextRatio = Math.max(0.8, this.currentRenderPixelRatio - 0.1);
      if (nextRatio < this.currentRenderPixelRatio) {
        this.currentRenderPixelRatio = nextRatio;
        this.renderer.setPixelRatio(nextRatio);
      }
    } else if (averageFps > 50) {
      perf.smoothSamples += 1;
      perf.slowSamples = 0;
      if (perf.smoothSamples >= 3 && this.currentRenderPixelRatio < this.maxRenderPixelRatio) {
        this.currentRenderPixelRatio = Math.min(this.maxRenderPixelRatio, this.currentRenderPixelRatio + 0.05);
        this.renderer.setPixelRatio(this.currentRenderPixelRatio);
        perf.smoothSamples = 0;
      }
    } else {
      perf.slowSamples = 0;
      perf.smoothSamples = 0;
    }
  }

  _syncSettingsForm() {
    const volume = document.getElementById('setting-volume');
    const camera = document.getElementById('setting-camera');
    const controls = document.getElementById('setting-controls');
    if (!volume || !camera || !controls) return;
    volume.value = String(this.settings.volume);
    camera.value = String(this.settings.cameraSensitivity);
    controls.value = String(this.settings.controlSensitivity);
    document.getElementById('setting-volume-value').textContent = `${Math.round(this.settings.volume * 100)}%`;
    document.getElementById('setting-camera-value').textContent = `${Math.round(this.settings.cameraSensitivity / DEFAULT_SETTINGS.cameraSensitivity * 100)}%`;
    document.getElementById('setting-controls-value').textContent = `${Math.round(this.settings.controlSensitivity * 100)}%`;
    document.querySelectorAll('[data-quality]').forEach((button) => {
      const selected = button.dataset.quality === this.settings.quality;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  _applyMenuLanguage() {
    const language = this.settings?.language === 'ja' ? 'ja' : 'en';
    const strings = MENU_COPY[language];
    document.querySelectorAll('#main-menu [data-i18n]').forEach((node) => {
      const value = strings[node.dataset.i18n];
      if (value !== undefined) node.textContent = value;
    });
    const current = document.getElementById('menu-language-current');
    if (current) current.textContent = language === 'ja' ? '日本語' : 'ENGLISH';
    const menuAudio = document.getElementById('menu-audio-toggle');
    if (menuAudio) menuAudio.setAttribute('aria-label', strings.muteLabel);
    document.querySelectorAll('[data-language]').forEach((button) => {
      const selected = button.dataset.language === language;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    document.getElementById('setting-volume')?.setAttribute('aria-label', strings.audio);
    document.getElementById('setting-camera')?.setAttribute('aria-label', strings.camera);
    document.getElementById('setting-controls')?.setAttribute('aria-label', strings.controls);
    this._updateResumeButton();
  }

  _updateMenuAudioButton() {
    const muted = Boolean(sound.muted);
    const button = document.getElementById('menu-audio-toggle');
    if (button) {
      button.textContent = muted ? '♪' : '♫';
      button.setAttribute('aria-pressed', String(muted));
    }
    const state = document.getElementById('menu-sound-state');
    if (state) state.textContent = muted ? 'OFF' : 'ON';
  }

  _updateResumeButton() {
    const button = document.getElementById('menu-resume');
    const hint = document.getElementById('menu-resume-hint');
    if (!button || !hint || !this.saveData) return;
    const available = this._hasSavedGame();
    button.disabled = !available;
    button.setAttribute('aria-disabled', String(!available));
    const strings = MENU_COPY[this.settings?.language === 'ja' ? 'ja' : 'en'];
    hint.textContent = available
      ? strings.continueHint.replace('{wave}', String((this.saveData.session.currentWaveIndex || 0) + 1))
      : strings.noSave;
  }

  _showMenuPage(page) {
    if (!this.mainMenuElement) return;
    this.mainMenuElement.hidden = false;
    const id = page === 'home' ? 'menu-page-home' : `menu-page-${page}`;
    document.querySelectorAll('#main-menu .menu-page').forEach((section) => { section.hidden = section.id !== id; });
    if (page === 'options') this._syncSettingsForm();
    const focusTarget = document.querySelector(`#${id} button:not(:disabled)`);
    focusTarget?.focus({ preventScroll: true });
  }

  _requestNewGame() {
    if (this._hasSavedGame()) this._showMenuPage('newgame');
    else this._startNewGame();
  }

  _startNewGame() {
    // Keep the theme out of the narrated prologue; it resumes when gameplay begins.
    sound.stopBgm();
    this.saveData.session = null;
    this.currentWaveIndex = 0;
    this.pendingNextWaveIndex = null;
    this.hp = this.maxHp;
    this.symbolPower = 100;
    this.zordGauge = 45;
    this.playerPos.set(0, 0, 6);
    this.playerYaw = Math.PI;
    this.isMorphed = true;
    this.isSuperSamurai = false;
    this.isMegazord = false;
    this.megazordTimer = 0;
    this.dashTimer = 0;
    this.comboStep = 0;
    this.hitComboCount = 0;
    this._clearRunEntities();
    this.gameplayActive = false;
    this.menuSceneActive = false;
    this.sessionSaveTimer = 0;
    this.pendingNewGame = true;
    if (this.stageId === 'dojo' || this.stageId === 'world') this._ensureSakuraTreeAsset();
    this._setGameplayFog();
    this.paused = true;
    this.mainMenuElement.hidden = true;
    this.menuRangerGroup.visible = false;
    this.menuSky.visible = false;
    this.menuLightGroup.visible = false;
    this.container.inert = true;
    document.getElementById('hud').inert = true;
    document.getElementById('hud').classList.add('menu-hud-hidden');
    this._rebuildPlayerModel();
    this._resetGameplayCamera();
    this._persistSave();

    const intro = document.getElementById('opening-intro');
    intro.hidden = false;
    intro.setAttribute('aria-hidden', 'false');
    intro.classList.remove('intro-finished');
    intro.dataset.scene = '0';
    this.introFinished = false;
    this.introChapterIndex = -1;
    this.introAudio.pause();
    try { this.introAudio.currentTime = 0; } catch (e) { /* metadata may still be loading */ }
    document.getElementById('intro-progress').style.width = '0%';
    document.getElementById('intro-progress').parentElement.setAttribute('aria-valuenow', '0');
    document.getElementById('intro-chapter').textContent = INTRO_CHAPTERS[0].title;
    document.getElementById('intro-caption').textContent = INTRO_CHAPTERS[0].caption;
    document.getElementById('intro-audio-status').textContent = 'Tap to hear the narrated opening.';
    document.getElementById('btn-intro-play').innerHTML = '<span aria-hidden="true">▶</span> PLAY THE STORY';
  }

  _restoreSavedSession(session) {
    const ranger = RANGERS.find((item) => item.id === session.rangerId);
    const disk = POWER_DISKS.find((item) => item.id === session.diskId);
    if (ranger) this.currentRanger = ranger;
    if (disk) this.currentDisk = disk;
    this.currentWaveIndex = Math.max(0, Number(session.currentWaveIndex) || 0);
    this.pendingNextWaveIndex = null;
    this.isMorphed = session.isMorphed !== false;
    this.isSuperSamurai = Boolean(session.isSuperSamurai);
    this.isMegazord = Boolean(session.isMegazord);
    this.megazordTimer = safeNumber(session.megazordTimer, 0, 0, 22);
    this.maxHp = this.currentRanger.stats.hp;
    this.hp = safeNumber(session.hp, this.maxHp, 1, this.maxHp);
    this.symbolPower = safeNumber(session.symbolPower, 100, 0, 100);
    this.zordGauge = safeNumber(session.zordGauge, 45, 0, 100);
    if (Array.isArray(session.playerPosition) && session.playerPosition.length === 3) this.playerPos.fromArray(session.playerPosition);
    this.playerYaw = safeNumber(session.playerYaw, Math.PI, -Math.PI * 4, Math.PI * 4);
    if (session.stageId && session.stageId !== this.stageId) this._loadStage(session.stageId);
    this._rebuildPlayerModel();
  }

  _resumeSavedGame() {
    if (!this._hasSavedGame()) return;
    const session = this.saveData.session;
    this.gameplayActive = false;
    this.menuSceneActive = false;
    this.pendingNewGame = false;
    this.mainMenuElement.hidden = true;
    this.menuRangerGroup.visible = false;
    this.menuSky.visible = false;
    this.menuLightGroup.visible = false;
    this.container.inert = false;
    document.getElementById('hud').inert = false;
    document.getElementById('hud').classList.remove('menu-hud-hidden');
    this._restoreSavedSession(session);
    this.gameplayActive = true;
    this._mountPlayableDojoModel();
    this._mountPlayableSakuraTrees();
    this.sessionSaveTimer = 0;
    this._setGameplayFog();
    this.paused = false;
    if (this.playerRig) this.playerRig.visible = true;
    this._resetGameplayCamera();
    this._spawnWave(this.currentWaveIndex);
    this._restoreEnemyStates(session.enemyStates || []);
    this._updateHUD();
    this._persistSave();
    sound.init();
    sound.startBgm();
  }

  _restoreEnemyStates(states) {
    if (!Array.isArray(states)) return;
    states.forEach((state, index) => {
      const enemy = this.enemies[index];
      if (!enemy || enemy.type !== state.type) return;
      enemy.hp = safeNumber(state.hp, enemy.hp, 1, enemy.maxHp);
      if (Array.isArray(state.position) && state.position.length === 3) {
        enemy.pos.fromArray(state.position);
        enemy.rig.position.copy(enemy.pos);
      }
      enemy.attackCooldown = safeNumber(state.attackCooldown, 0.8, 0, 10);
      enemy.walkPhase = safeNumber(state.walkPhase, enemy.walkPhase, -10000, 10000);
      if (state.isGiant && enemy.type === 'boss') {
        enemy.isGiant = true;
        enemy.maxHp = safeNumber(state.maxHp, Math.round(enemy.maxHp * 1.6), 1, 1000000);
        enemy.hp = safeNumber(state.hp, enemy.maxHp, 1, enemy.maxHp);
        enemy.rig.scale.setScalar(enemy.baseScale * 2.55);
        this.zordGauge = Math.max(this.zordGauge, 100);
      }
    });
  }

  _resetGameplayCamera() {
    this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera.fov = 55;
    this.camera.updateProjectionMatrix();
    this.camYaw = this.playerYaw - Math.PI;
    this.camPitch = 0.32;
    this.camDist = window.innerHeight > window.innerWidth ? 6.8 : 6.2;
    this.cameraManualTimer = 0;
    this.playerMoving = false;
    this._updateCamera(0);
  }

  _clearRunEntities() {
    for (const enemy of this.enemies || []) this.scene.remove(enemy.rig);
    this.enemies = [];
    this.activeBoss = null;
    for (const projectile of this.projectiles || []) this.scene.remove(projectile.mesh);
    this.projectiles = [];
    for (const visual of this.vfxMeshes || []) this.scene.remove(visual.mesh);
    this.vfxMeshes = [];
    this.enemyHud?.forEach((element) => element.remove());
    this.enemyHud?.clear();
    if (this.fxOverlay) this.fxOverlay.replaceChildren();
    if (this._pendingWaveTimeout) {
      clearTimeout(this._pendingWaveTimeout);
      this._pendingWaveTimeout = null;
    }
  }

  async _confirmQuit() {
    this._persistSave();
    if (window.Capacitor?.isNativePlatform?.()) {
      try { await App.exitApp(); return; } catch (error) { /* show platform fallback */ }
    }
    document.getElementById('menu-quit-status').textContent = MENU_COPY[this.settings.language].quitBrowserFallback;
  }

  _enterMainMenu({ initial = false } = {}) {
    if (!initial && this.gameplayActive) this._persistSave();
    this.gameplayActive = false;
    this.menuSceneActive = true;
    this.pendingNewGame = false;
    this.paused = true;
    this.container.inert = true;
    document.getElementById('hud').inert = true;
    document.getElementById('hud').classList.add('menu-hud-hidden');
    document.getElementById('pause-menu').hidden = true;
    document.getElementById('modal-armory').classList.add('hidden');
    this.returnToMenuAfterModal = false;
    this._clearRunEntities();
    const dojoAnchor = this.stageGroup?.getObjectByName('dojo_building_anchor');
    const hasPlayableDojoModel = Boolean(dojoAnchor?.userData.playableDojoReplacement);
    if (this.stageId !== 'dojo' || hasPlayableDojoModel) this._loadStage('dojo');
    this.scene.fog.density = 0.007;
    this.menuRangerGroup.visible = true;
    this.menuSky.visible = true;
    this.menuLightGroup.visible = true;
    if (this.playerRig) this.playerRig.visible = false;
    this._layoutMainMenuScene();
    document.getElementById('opening-intro').hidden = true;
    document.getElementById('opening-intro').classList.remove('intro-finished');
    this.mainMenuElement.hidden = false;
    this._showMenuPage('home');
    this._updateResumeButton();
    this._updateMenuAudioButton();
    this._persistSave();
  }

  _setGameplayFog() {
    if (!this.scene?.fog) return;
    this.scene.fog.density = this.stageId === 'dojo' ? 0.015 : 0.006;
  }

  _loadStage(stageId) {
    this.dojoCollisionActive = false;
    this.sakuraTreeColliders = [];
    this.playerPos.y = 0;
    this.stageId = STAGE_INFO[stageId] ? stageId : 'dojo';
    const stageInfo = STAGE_INFO[this.stageId];
    if (this.stageGroup) {
      this.scene.remove(this.stageGroup);
      disposeStageGroup(this.stageGroup);
    }
    this.stageGroup = buildStage(this.stageId);
    this.scene.add(this.stageGroup);
    this._refreshSakuraTreeColliders();
    if (this.gameplayActive) {
      this._mountPlayableDojoModel();
      this._mountPlayableSakuraTrees();
    }
    this.scene.background.setHex(stageInfo.background);
    this.scene.fog.color.setHex(stageInfo.background);
    const daylightStage = this.stageId !== 'dojo';
    if (this.hemiLight) {
      this.hemiLight.color.setHex(daylightStage ? 0xe5f3ff : 0xffeedd);
      this.hemiLight.groundColor.setHex(daylightStage ? 0x697361 : 0x222638);
      this.hemiLight.intensity = daylightStage ? 1.35 : 1.15;
    }
    if (this.directionalLight) {
      this.directionalLight.color.setHex(daylightStage ? 0xfff5e5 : 0xfff4e0);
      this.directionalLight.intensity = daylightStage ? 1.85 : 1.45;
    }
    this._setGameplayFog();

    // Rebuild ambient sakura petals or Sanzu embers; spread them across larger maps.
    if (this.ambientParticles.length) {
      this.ambientParticles[0].mesh.geometry.dispose();
      this.ambientParticles[0].mesh.material.dispose();
    }
    this.ambientParticles.forEach((p) => this.scene.remove(p.mesh));
    this.ambientParticles = [];

    const stageBounds = STAGE_BOUNDS[this.stageId] || STAGE_BOUNDS.dojo;
    const particleBounds = stageBounds.type === 'rectangle'
      ? stageBounds
      : { minX: -stageBounds.radius, maxX: stageBounds.radius, minZ: -stageBounds.radius, maxZ: stageBounds.radius };
    const pGeo = new THREE.PlaneGeometry(0.22, 0.22);
    const pMat = new THREE.MeshBasicMaterial({
      color: stageInfo.particleColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: this.stageId === 'city' ? 0.24 : 0.75
    });

    const particleCount = this.stageId === 'city'
      ? (this.isMobileRenderer ? 10 : 16)
      : (this.isMobileRenderer ? 24 : 45);
    for (let i = 0; i < particleCount; i++) {
      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.position.set(
        particleBounds.minX + Math.random() * (particleBounds.maxX - particleBounds.minX),
        1 + Math.random() * 14,
        particleBounds.minZ + Math.random() * (particleBounds.maxZ - particleBounds.minZ)
      );
      this.scene.add(mesh);
      this.ambientParticles.push({
        mesh,
        bounds: particleBounds,
        vy: -0.8 - Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.8,
        vz: (Math.random() - 0.5) * 0.8
      });
    }

    this._clampArenaPosition(this.playerPos);
    for (const enemy of this.enemies || []) {
      this._clampArenaPosition(enemy.pos);
      enemy.rig.position.copy(enemy.pos);
    }
    if (this.playerRig) this.playerRig.position.copy(this.playerPos);

    const stageLabel = document.getElementById('stage-btn-label');
    if (stageLabel) stageLabel.textContent = stageInfo.label;
    this._persistSave();
  }

  _loadDojoModelAsset() {
    return new GLTFLoader().loadAsync('/stylized-dojo.glb')
      .then(({ scene }) => {
        this.dojoModelTemplate = scene;
        const bounds = new THREE.Box3().setFromObject(scene);
        const size = bounds.getSize(new THREE.Vector3());
        if (!Number.isFinite(size.y) || size.y <= 0) throw new Error('The uploaded dojo model has invalid bounds.');
        this.dojoModelScale = 13.5 / size.y;
        if (this.gameplayActive) this._mountPlayableDojoModel();
        return scene;
      })
      .catch((error) => {
        console.warn('[Samurai 3D] Could not load the uploaded dojo model; keeping the built-in fallback.', error);
        return null;
      });
  }

  _createPlayableDojoModel() {
    const model = this.dojoModelTemplate.clone(true);
    model.name = 'stylized_dojo_model';
    model.scale.setScalar(this.dojoModelScale);
    // The model's entrance faces local -X; rotate it toward the south side of the courtyard (+Z).
    model.rotation.y = Math.PI / 2;
    model.position.set(0, 0, 0);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.set(-center.x, -bounds.min.y, -center.z);

    // Open the entrance on the gameplay copy so the player can pass through the doorway.
    for (const doorName of ['Door', 'Door001']) {
      const door = model.getObjectByName(doorName);
      if (door) door.visible = false;
    }

    // Give the stage its own disposable geometry/materials while retaining the tiny source template.
    model.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry = object.geometry.clone();
      object.material = Array.isArray(object.material)
        ? object.material.map((material) => material.clone())
        : object.material.clone();
      object.castShadow = true;
      object.receiveShadow = true;
    });
    return model;
  }

  _mountPlayableDojoModel() {
    if (!this.gameplayActive || !this.stageGroup || !this.dojoModelTemplate) return;
    const anchors = [];
    this.stageGroup.traverse((object) => {
      if (object.name === 'dojo_building_anchor') anchors.push(object);
    });
    for (const anchor of anchors) {
      if (anchor.userData.playableDojoReplacement) continue;
      for (const child of [...anchor.children]) {
        anchor.remove(child);
        disposeStageGroup(child);
      }
      anchor.add(this._createPlayableDojoModel());
      anchor.userData.playableDojoReplacement = true;
    }
    this.dojoCollisionActive = anchors.length > 0;
    if (this.dojoCollisionActive) {
      this.playerPos.y = getDojoWalkHeight(this.playerPos.x, this.playerPos.z);
      if (this.playerRig) this.playerRig.position.copy(this.playerPos);
    }
  }

  _ensureSakuraTreeAsset() {
    if (this.sakuraTreeTemplate) return Promise.resolve(this.sakuraTreeTemplate);
    if (this.sakuraTreePromise) return this.sakuraTreePromise;
    this.sakuraTreePromise = new GLTFLoader().loadAsync('/cherry-blossom-trees.glb')
      .then(({ scene }) => {
        const variantRoot = scene.getObjectByName('GLTF_SceneRootNode');
        if (!variantRoot || variantRoot.children.length < 6) {
          throw new Error('The uploaded tree asset does not contain all three expected tree variants.');
        }
        this.sakuraTreeTemplate = scene;
        if (this.gameplayActive) this._mountPlayableSakuraTrees();
        return scene;
      })
      .catch((error) => {
        console.warn('[Samurai 3D] Could not load the cherry blossom tree model; keeping the built-in trees.', error);
        return null;
      });
    return this.sakuraTreePromise;
  }

  _createPlayableSakuraTree(variantIndex, yaw = 0) {
    const variant = Math.max(0, Math.min(2, Math.floor(variantIndex)));
    const tree = this.sakuraTreeTemplate.clone(true);
    const variantRoot = tree.getObjectByName('GLTF_SceneRootNode');
    if (!variantRoot || variantRoot.children.length < (variant + 1) * 2) {
      throw new Error(`Cherry blossom variant ${variant} is missing from the GLB.`);
    }
    const keep = new Set(variantRoot.children.slice(variant * 2, variant * 2 + 2));
    for (const child of [...variantRoot.children]) {
      if (!keep.has(child)) variantRoot.remove(child);
    }

    const sourceBounds = new THREE.Box3().setFromObject(tree);
    const sourceSize = sourceBounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(sourceSize.y) || sourceSize.y <= 0) throw new Error('Cherry blossom tree has invalid bounds.');
    const targetHeights = [8.1, 12.2, 8.1];
    const model = new THREE.Group();
    model.name = `sakura_tree_variant_${variant}`;
    model.add(tree);
    model.scale.setScalar(targetHeights[variant] / sourceSize.y);
    model.rotation.y = yaw;
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.set(-center.x, -bounds.min.y, -center.z);

    // Tree copies share the template's textures and geometry so repeated placements stay mobile-friendly.
    model.traverse((object) => {
      if (!object.isMesh) return;
      object.userData.preserveSharedAssetResources = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      object.castShadow = !materials.some((material) => material?.transparent);
      object.receiveShadow = true;
    });
    return model;
  }

  _refreshSakuraTreeColliders() {
    this.sakuraTreeColliders = [];
    if (!this.stageGroup) return;
    this.stageGroup.updateMatrixWorld(true);
    this.stageGroup.traverse((object) => {
      if (!object.userData.sakuraTreeAnchor) return;
      const position = object.getWorldPosition(new THREE.Vector3());
      this.sakuraTreeColliders.push({
        x: position.x,
        z: position.z,
        radius: Number(object.userData.trunkRadius) || 0.46,
        height: Number(object.userData.trunkHeight) || 5.5
      });
    });
  }

  _mountPlayableSakuraTrees() {
    if (!this.gameplayActive || !this.stageGroup) return;
    const anchors = [];
    this.stageGroup.traverse((object) => {
      if (object.userData.sakuraTreeAnchor) anchors.push(object);
    });
    if (!anchors.length) {
      this.sakuraTreeColliders = [];
      return;
    }
    if (!this.sakuraTreeTemplate) {
      this._refreshSakuraTreeColliders();
      this._ensureSakuraTreeAsset();
      return;
    }

    for (const anchor of anchors) {
      if (anchor.userData.playableSakuraReplacement) continue;
      const variant = Number(anchor.userData.sakuraVariant) || 0;
      const yaw = Number(anchor.userData.sakuraYaw) || 0;
      const model = this._createPlayableSakuraTree(variant, yaw);
      const fallback = anchor.getObjectByName('sakura_tree_fallback');
      if (fallback) fallback.visible = false;
      anchor.add(model);
      anchor.userData.playableSakuraReplacement = true;
      anchor.userData.trunkRadius = variant === 1 ? 0.62 : 0.46;
      anchor.userData.trunkHeight = variant === 1 ? 7.2 : 5.5;
    }
    this._refreshSakuraTreeColliders();
  }

  _movePlayerBy(dx, dz) {
    if (this.dojoCollisionActive || this.sakuraTreeColliders.length) {
      const next = moveOnStage(this.playerPos.x, this.playerPos.z, dx, dz, {
        dojoActive: this.dojoCollisionActive,
        treeColliders: this.sakuraTreeColliders
      });
      this.playerPos.set(next.x, next.y, next.z);
      this._clampArenaPosition(this.playerPos);
      this.playerPos.y = this.dojoCollisionActive
        ? getDojoWalkHeight(this.playerPos.x, this.playerPos.z)
        : 0;
      return;
    }
    this.playerPos.x += dx;
    this.playerPos.z += dz;
    this._clampArenaPosition(this.playerPos);
  }

  _loadRiggedRedRanger() {
    return new GLTFLoader().loadAsync(RIGGED_RED_RANGER_URL)
      .then(({ scene, animations }) => {
        let hasSkinnedMesh = false;
        scene.traverse((object) => { if (object.isSkinnedMesh) hasSkinnedMesh = true; });
        if (!hasSkinnedMesh || !animations.some((clip) => clip.name === 'Idle')) {
          throw new Error('The Red Ranger GLB needs a skinned mesh and an Idle animation.');
        }
        this.redRangerTemplate = scene;
        this.redRangerAnimations = animations;
        if (this.currentRanger?.id === 'red') this._rebuildPlayerModel();
        return scene;
      })
      .catch((error) => {
        console.warn('[Samurai 3D] Could not load the rigged Red Ranger; using the built-in Red Ranger model.', error);
        return null;
      });
  }

  _createRiggedRedRanger() {
    const model = cloneSkeleton(this.redRangerTemplate);
    model.name = 'rigged_red_ranger';
    const sourceBounds = new THREE.Box3().setFromObject(model);
    const sourceSize = sourceBounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(sourceSize.y) || sourceSize.y <= 0) {
      throw new Error('The rigged Red Ranger has invalid bounds.');
    }
    const scale = RIGGED_RED_RANGER_HEIGHT / sourceSize.y;
    const center = sourceBounds.getCenter(new THREE.Vector3());
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -sourceBounds.min.y * scale, -center.z * scale);
    model.userData.rangerId = 'red';
    model.userData.riggedRanger = true;
    model.userData.baseScale = scale;
    model.userData.facingYawOffset = RIGGED_RED_RANGER_FACING_OFFSET;
    model.updateMatrixWorld(true);
    const rightHand = model.getObjectByName('DEF-handR') || model.getObjectByName('DEF-hand.R');
    if (rightHand && this.redRangerSwordTemplate) {
      const sword = this.redRangerSwordTemplate.clone(true);
      const handWorldRotation = rightHand.getWorldQuaternion(new THREE.Quaternion());
      const modelWorldRotation = model.getWorldQuaternion(new THREE.Quaternion());
      const swordForwardRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      const targetSwordWorldRotation = modelWorldRotation.clone().multiply(swordForwardRotation);
      sword.quaternion.copy(handWorldRotation.invert().multiply(targetSwordWorldRotation));
      sword.scale.setScalar(1 / scale);
      rightHand.add(sword);
      model.userData.riggedWeapon = {
        root: sword,
        powerDisk: sword.getObjectByName('rigged_red_sword_power_disk')
      };
    } else {
      console.warn('[Samurai 3D] Red Ranger right-hand bone was not found; sword prop was not attached.');
    }
    model.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      if (object.isSkinnedMesh) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (!material?.isMeshStandardMaterial) continue;
          // A soft satin highlight closer to the supplied suit reference, without
          // adding a costly extra physical-material layer on mobile.
          material.roughness = 0.48;
          material.metalness = 0.05;
          material.needsUpdate = true;
        }
      }
    });

    this.playerAnimationMixer = new THREE.AnimationMixer(model);
    this.playerAnimationActions = Object.create(null);
    for (const clip of this.redRangerAnimations) {
      const action = this.playerAnimationMixer.clipAction(clip);
      const repeats = ['Idle', 'Walk', 'Run'].includes(clip.name);
      action.setLoop(repeats ? THREE.LoopRepeat : THREE.LoopOnce, repeats ? Infinity : 1);
      action.clampWhenFinished = !repeats;
      this.playerAnimationActions[clip.name] = action;
    }

    // Keep both arms swept behind the torso in a ninja-style sprint while the legs
    // continue the GLB's original Run cycle.
    this.riggedNinjaRunPose = createNinjaRunPose(
      this.redRangerAnimations.find((clip) => clip.name === 'Run')
    );

    this.playerAnimationName = null;
    this.riggedAttackTimer = 0;
    this._setPlayerAnimation('Idle', true);
    return model;
  }

  _setPlayerAnimation(name, restart = false) {
    const next = this.playerAnimationActions?.[name];
    if (!next) return false;
    if (this.playerAnimationName === name && !restart) return true;

    const current = this.playerAnimationActions[this.playerAnimationName];
    next.reset();
    next.enabled = true;
    next.setEffectiveTimeScale(name === 'Attack' ? RIGGED_ATTACK_ANIMATION_RATE : 1);
    next.setEffectiveWeight(1);
    next.play();
    if (current && current !== next) current.crossFadeTo(next, name === 'Attack' ? 0.12 : 0.18, false);
    this.playerAnimationName = name;
    return true;
  }

  _triggerRiggedRedAttack() {
    if (!this.playerRig?.userData.riggedRanger) return false;
    const attack = this.playerAnimationActions.Attack;
    if (!attack) return false;
    this.riggedAttackTimer = attack.getClip().duration / RIGGED_ATTACK_ANIMATION_RATE;
    this._setPlayerAnimation('Attack', true);
    return true;
  }

  _applyPlayerRigYaw(dt = 0) {
    if (!this.playerRig) return;
    const targetYaw = this.playerYaw + (this.playerRig.userData.facingYawOffset || 0);
    if (!Number.isFinite(this.playerVisualYaw) || dt <= 0) {
      this.playerVisualYaw = targetYaw;
    } else {
      const difference = Math.atan2(
        Math.sin(targetYaw - this.playerVisualYaw),
        Math.cos(targetYaw - this.playerVisualYaw)
      );
      this.playerVisualYaw += difference * (1 - Math.exp(-10 * dt));
    }
    this.playerRig.rotation.y = this.playerVisualYaw;
  }

  _updateRiggedRedAnimation(dt, inputMag) {
    if (!this.playerAnimationMixer) return;
    if (this.riggedAttackTimer > 0) this.riggedAttackTimer = Math.max(0, this.riggedAttackTimer - dt);
    const animation = this.riggedAttackTimer > 0
      ? 'Attack'
      : this.dashTimer > 0
        ? 'Run'
        : inputMag > 0.1
          ? (inputMag >= RIGGED_RUN_INPUT_THRESHOLD ? 'Run' : 'Walk')
          : 'Idle';
    this._setPlayerAnimation(animation);
    this.playerAnimationMixer.update(dt);
    this._applyRiggedNinjaRunPose();
  }

  _applyRiggedNinjaRunPose() {
    const runAction = this.playerAnimationActions?.Run;
    if (!this.playerRig?.userData.riggedRanger || !runAction || !this.riggedNinjaRunPose) return;
    applyNinjaRunPose(
      this.playerRig,
      this.riggedNinjaRunPose,
      runAction.getEffectiveWeight()
    );
  }

  _rebuildPlayerModel() {
    if (this.playerAnimationMixer && this.playerRig) {
      this.playerAnimationMixer.stopAllAction();
      this.playerAnimationMixer.uncacheRoot(this.playerRig);
    }
    this.playerAnimationMixer = null;
    this.playerAnimationActions = Object.create(null);
    this.playerAnimationName = null;
    this.riggedAttackTimer = 0;
    this.riggedNinjaRunPose = null;

    if (this.playerRig) this.scene.remove(this.playerRig);
    if (this.isMegazord) {
      this.playerRig = createMegazordRig();
    } else if (
      this.currentRanger.id === 'red' &&
      this.isMorphed &&
      !this.isSuperSamurai &&
      this.redRangerTemplate
    ) {
      try {
        this.playerRig = this._createRiggedRedRanger();
      } catch (error) {
        console.warn('[Samurai 3D] Could not instantiate the rigged Red Ranger; using the built-in model.', error);
        this.playerRig = createRangerRig(this.currentRanger, { isMorphed: this.isMorphed, isSuper: this.isSuperSamurai });
      }
    } else {
      this.playerRig = createRangerRig(this.currentRanger, {
        isMorphed: this.isMorphed,
        isSuper: this.isSuperSamurai
      });
    }
    if (!this.playerRig.userData.baseScale) this.playerRig.userData.baseScale = 1;
    this.playerRig.position.copy(this.playerPos);
    this._applyPlayerRigYaw();
    const scaleMultiplier = this.isMegazord ? 1 : this.customScaleMult;
    this.playerRig.scale.setScalar(this.playerRig.userData.baseScale * scaleMultiplier);
    this.scene.add(this.playerRig);
    this.playerRig.visible = Boolean(this.gameplayActive);
    this._updateHUD();
  }

  _initControls() {
    // 1. Virtual Thumbstick
    const zone = document.getElementById('joystick-zone');
    const stick = document.getElementById('joystick-stick');
    let joyPointerId = null;
    let joyOrigin = { x: 0, y: 0 };
    const maxRadius = 38;

    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      sound.init();
      sound.startBgm();
      joyPointerId = e.pointerId;
      const rect = zone.getBoundingClientRect();
      joyOrigin = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      };
      updateStick(e.clientX, e.clientY);
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId === joyPointerId) {
        updateStick(e.clientX, e.clientY);
      }
    });

    const resetStick = (e) => {
      if (e.pointerId === joyPointerId) {
        joyPointerId = null;
        this.moveInput.x = 0;
        this.moveInput.y = 0;
        stick.style.transform = `translate(0px, 0px)`;
      }
    };
    window.addEventListener('pointerup', resetStick);
    window.addEventListener('pointercancel', resetStick);

    const updateStick = (clientX, clientY) => {
      let dx = clientX - joyOrigin.x;
      let dy = clientY - joyOrigin.y;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      stick.style.transform = `translate(${dx}px, ${dy}px)`;
      this.moveInput.x = (dx / maxRadius) * (this.settings?.controlSensitivity ?? 1);
      this.moveInput.y = (dy / maxRadius) * (this.settings?.controlSensitivity ?? 1);
    };

    // 2. Camera Orbit Drag on 3D Canvas
    let camPointerId = null;
    let lastCamPos = { x: 0, y: 0 };
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      sound.init();
      sound.startBgm();
      camPointerId = e.pointerId;
      lastCamPos = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId === camPointerId) {
        const dx = e.clientX - lastCamPos.x;
        const dy = e.clientY - lastCamPos.y;
        lastCamPos = { x: e.clientX, y: e.clientY };
        const sensitivity = this.settings?.cameraSensitivity ?? DEFAULT_SETTINGS.cameraSensitivity;
        this.camYaw -= dx * sensitivity;
        this.camPitch = Math.max(0.18, Math.min(1.05, this.camPitch + dy * sensitivity * 0.73));
        if (Math.abs(dx) + Math.abs(dy) > 1) this.cameraManualTimer = 4;
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (e.pointerId === camPointerId) {
        camPointerId = null;
      }
    });

    // 3. Keyboard Fallback (WASD / Arrows / Space / J / K / L)
    window.addEventListener('keydown', (e) => {
      if (this.paused) return;
      this.keys[e.code] = true;
      if (e.code === 'KeyJ' || e.code === 'Space') this.performAttack();
      if (e.code === 'KeyK') this.performSpecialDiskAttack();
      if (e.code === 'KeyL' || e.code === 'ShiftLeft') this.performDash();
      if (e.code === 'KeyM') this.openKanjiMorpher();
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // 4. Touch Combat Buttons
    const bindTouchBtn = (id, fn) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        sound.init();
        sound.startBgm();
        fn();
      });
    };

    bindTouchBtn('btn-attack', () => this.performAttack());
    bindTouchBtn('btn-special', () => this.performSpecialDiskAttack());
    bindTouchBtn('btn-dash', () => this.performDash());
    bindTouchBtn('btn-kanji-morph', () => this.openKanjiMorpher());
    bindTouchBtn('btn-megazord', () => this.toggleMegazordMode());
  }

  _initUI() {
    // Narrated, skippable opening. The browser requires a tap before it can play audio.
    const intro = document.getElementById('opening-intro');
    const introAudio = document.getElementById('intro-narration');
    const introPlay = document.getElementById('btn-intro-play');
    const introStatus = document.getElementById('intro-audio-status');
    this.introAudio = introAudio;
    document.getElementById('hud').inert = true;
    this.container.inert = true;
    introAudio.addEventListener('loadedmetadata', () => {
      introStatus.textContent = 'Narrated opening ready • tap to begin.';
    });
    introAudio.addEventListener('timeupdate', () => this._updateIntroProgress());
    introAudio.addEventListener('play', () => {
      introPlay.innerHTML = '<span aria-hidden="true">Ⅱ</span> PAUSE STORY';
      introStatus.textContent = 'Narration playing…';
    });
    introAudio.addEventListener('pause', () => {
      if (!this.introFinished && introAudio.currentTime > 0 && !introAudio.ended) {
        introPlay.innerHTML = '<span aria-hidden="true">▶</span> RESUME STORY';
        introStatus.textContent = 'Story paused • tap to continue.';
      }
    });
    introAudio.addEventListener('ended', () => {
      this._updateIntroProgress(true);
      this._finishIntro();
    });
    introAudio.addEventListener('error', () => {
      if (!this.introFinished) introStatus.textContent = 'Narration could not load. You can still skip into the game.';
    });
    introPlay.addEventListener('click', async () => {
      if (!introAudio.paused && !introAudio.ended) {
        introAudio.pause();
        return;
      }
      try {
        if (introAudio.ended) introAudio.currentTime = 0;
        await introAudio.play();
      } catch (error) {
        introStatus.textContent = 'Audio is unavailable right now. Try again or skip the intro.';
      }
    });
    document.getElementById('btn-intro-skip').addEventListener('click', () => this._finishIntro());

    // Main menu navigation and settings.
    this.mainMenuElement = document.getElementById('main-menu');
    document.getElementById('menu-play').addEventListener('click', () => this._requestNewGame());
    document.getElementById('menu-resume').addEventListener('click', () => this._resumeSavedGame());
    document.getElementById('menu-ranger-select').addEventListener('click', () => {
      this.returnToMenuAfterModal = true;
      this.mainMenuElement.hidden = true;
      this.openArmoryModal();
    });
    document.getElementById('menu-options').addEventListener('click', () => this._showMenuPage('options'));
    document.getElementById('menu-language').addEventListener('click', () => this._showMenuPage('language'));
    document.getElementById('menu-quit').addEventListener('click', () => {
      document.getElementById('menu-quit-status').textContent = '';
      this._showMenuPage('quit');
    });
    document.getElementById('menu-back-options').addEventListener('click', () => this._showMenuPage('home'));
    document.getElementById('menu-back-language').addEventListener('click', () => this._showMenuPage('home'));
    document.getElementById('menu-cancel-newgame').addEventListener('click', () => this._showMenuPage('home'));
    document.getElementById('menu-cancel-quit').addEventListener('click', () => this._showMenuPage('home'));
    document.getElementById('menu-confirm-newgame').addEventListener('click', () => this._startNewGame());
    document.getElementById('menu-confirm-quit').addEventListener('click', () => this._confirmQuit());
    document.querySelectorAll('[data-quality]').forEach((button) => {
      button.addEventListener('click', () => {
        this.settings.quality = button.dataset.quality === 'low' ? 'low' : 'high';
        this._applySettings(); this._syncSettingsForm(); this._persistSave();
      });
    });
    document.getElementById('setting-volume').addEventListener('input', (event) => {
      this.settings.volume = safeNumber(event.target.value, DEFAULT_SETTINGS.volume, 0, 1);
      this._applySettings(); this._syncSettingsForm(); this._persistSave();
    });
    document.getElementById('setting-camera').addEventListener('input', (event) => {
      this.settings.cameraSensitivity = safeNumber(event.target.value, DEFAULT_SETTINGS.cameraSensitivity, 0.004, 0.015);
      this._syncSettingsForm(); this._persistSave();
    });
    document.getElementById('setting-controls').addEventListener('input', (event) => {
      this.settings.controlSensitivity = safeNumber(event.target.value, DEFAULT_SETTINGS.controlSensitivity, 0.5, 1.5);
      this._syncSettingsForm(); this._persistSave();
    });
    document.querySelectorAll('[data-language]').forEach((button) => {
      button.addEventListener('click', () => {
        this.settings.language = button.dataset.language === 'ja' ? 'ja' : 'en';
        this._applyMenuLanguage(); this._persistSave();
      });
    });
    document.getElementById('menu-audio-toggle').addEventListener('click', () => {
      const muted = sound.toggleMute();
      introAudio.muted = muted;
      this._updateMenuAudioButton();
    });
    window.addEventListener('beforeunload', () => this._persistSave());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this._persistSave();
    });
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && this.menuSceneActive) {
        const current = !this.mainMenuElement.hidden ? document.querySelector('#main-menu .menu-page:not([hidden])')?.id : null;
        if (current && current !== 'menu-page-home') this._showMenuPage('home');
      }
    });
    this._applyMenuLanguage();
    this._applySettings();
    this._syncSettingsForm();
    this._updateMenuAudioButton();
    this._updateResumeButton();

    // Kanji Drawer instance
    const kanjiCanvas = document.getElementById('kanji-canvas');
    this.kanjiDrawer = new KanjiDrawer(kanjiCanvas, (ranger, accuracy) => {
      this._onKanjiMorphCompleted(ranger, accuracy);
    });

    // Keep existing game controls and expose them through a real pause menu.
    const menu = document.getElementById('pause-menu');
    const setPaused = (paused) => {
      this.paused = paused;
      menu.hidden = !paused;
      document.getElementById('btn-pause').setAttribute('aria-label', paused ? 'Resume game' : 'Pause game');
      this.moveInput.x = 0; this.moveInput.y = 0;
      this.keys = {};
      document.getElementById('joystick-stick').style.transform = '';
      if (paused && this.gameplayActive) this._persistSave();
    };
    document.getElementById('btn-pause').addEventListener('click', () => setPaused(!this.paused));
    document.getElementById('btn-resume').addEventListener('click', () => setPaused(false));
    document.getElementById('btn-main-menu').addEventListener('click', () => {
      if (window.confirm('Return to the main menu? Your current game will be saved.')) this._enterMainMenu();
    });
    // Closing the menu for an action keeps the original button handlers intact.
    menu.addEventListener('click', (e) => {
      if (e.target.closest('button') && !['btn-audio-toggle', 'btn-main-menu'].includes(e.target.closest('button').id)) setPaused(false);
    });
    const elementToggle = document.getElementById('element-toggle');
    elementToggle.addEventListener('click', () => {
      const bar = document.getElementById('ranger-quick-bar');
      const opening = bar.classList.contains('hidden');
      bar.classList.toggle('hidden', !opening);
      elementToggle.setAttribute('aria-expanded', String(opening));
    });
    this._renderRangerQuickBar();

    // Top HUD Crest opens Kanji Morpher
    document.getElementById('hud-kanji-crest').addEventListener('click', () => {
      this.openKanjiMorpher();
    });

    // Stage Toggle
    document.getElementById('btn-toggle-stage').addEventListener('click', () => {
      const currentIndex = STAGE_SEQUENCE.indexOf(this.stageId);
      const next = STAGE_SEQUENCE[(currentIndex + 1 + STAGE_SEQUENCE.length) % STAGE_SEQUENCE.length];
      this._loadStage(next);
      const stageInfo = STAGE_INFO[next];
      this.showBanner(stageInfo.kanji, stageInfo.title, stageInfo.subtitle);
    });

    // Sandbox Toggle
    document.getElementById('btn-sandbox-toggle').addEventListener('click', () => {
      this.sandboxMode = !this.sandboxMode;
      if (this.sandboxMode) {
        this.zordGauge = 100;
        this.symbolPower = 100;
      }
      this._persistSave();
      this._renderRangerQuickBar();
      this._updateHUD();
      this.showBanner(
        '超',
        this.sandboxMode ? 'SANDBOX MODE ENABLED!' : 'PROGRESSION MODE ACTIVE',
        this.sandboxMode
          ? 'All 6 Rangers, Black Box & Megazord Unlocked!'
          : 'Earn Samurai Honor to unlock Rangers & Disks'
      );
    });

    // Audio Toggle
    const audioBtn = document.getElementById('btn-audio-toggle');
    audioBtn.addEventListener('click', () => {
      const muted = sound.toggleMute();
      audioBtn.textContent = muted ? '🔇' : '🔊';
    });

    // Center Mini Actions
    document.getElementById('btn-unmorph-toggle').addEventListener('click', () => {
      if (this.isMegazord) {
        this.isMegazord = false;
      } else {
        this.isMorphed = !this.isMorphed;
      }
      this._rebuildPlayerModel();
      if (this.isMorphed) {
        sound.playMorphFanfare();
        this.showBanner(
          this.currentRanger.kanji,
          'SAMURAIZER! GO GO SAMURAI!',
          `${this.currentRanger.name} (${this.currentRanger.civilianName})`
        );
      } else {
        this.showBanner(
          '道',
          'CIVILIAN DOJO TRAINING MODE',
          `${this.currentRanger.civilianName} — Tap Samuraizer to Morph!`
        );
      }
    });

    document.getElementById('btn-super-toggle').addEventListener('click', () => {
      this.isMorphed = true;
      this.isMegazord = false;
      this.isSuperSamurai = !this.isSuperSamurai;
      this._rebuildPlayerModel();
      sound.playMorphFanfare();
      this._spawn3DKanjiBurst(this.currentRanger.kanji, 0xffd700);
      this.showBanner(
        '超',
        this.isSuperSamurai ? 'SUPER SAMURAI MODE!' : 'STANDARD SAMURAI MODE',
        this.isSuperSamurai
          ? 'Black Box Equipped — Attack Power +50%!'
          : 'Black Box Deactivated'
      );
    });

    document.getElementById('btn-next-wave').addEventListener('click', () => {
      this.currentWaveIndex = (this.currentWaveIndex + 1) % WAVE_DEFINITIONS.length;
      this._spawnWave(this.currentWaveIndex);
    });

    // Kanji Modal Buttons
    document.getElementById('btn-close-kanji').addEventListener('click', () => {
      this.closeKanjiMorpher();
    });
    document.getElementById('btn-kanji-clear').addEventListener('click', () => {
      this.kanjiDrawer.clear();
    });
    document.getElementById('btn-kanji-autotrace').addEventListener('click', () => {
      this.kanjiDrawer.autoTrace();
    });
    document.getElementById('btn-kanji-confirm').addEventListener('click', () => {
      const pct = Math.max(75, this.kanjiDrawer.getProgressPercent());
      this.kanjiDrawer.triggerSuccess(pct);
    });

    // Armory Modal
    document.getElementById('btn-open-armory').addEventListener('click', () => {
      this.openArmoryModal();
    });
    document.getElementById('btn-close-armory').addEventListener('click', () => {
      document.getElementById('modal-armory').classList.add('hidden');
      if (this.returnToMenuAfterModal) {
        this.returnToMenuAfterModal = false;
        this.mainMenuElement.hidden = false;
        this._showMenuPage('home');
        this._updateResumeButton();
      }
    });
    document.getElementById('btn-unlock-all-now').addEventListener('click', () => {
      this.sandboxMode = true;
      this.saveData.unlockedRangers = RANGERS.map((r) => r.id);
      this.saveData.unlockedDisks = POWER_DISKS.map((d) => d.id);
      this.zordGauge = 100;
      this._persistSave();
      this._renderArmoryContents();
      this._renderRangerQuickBar();
      this._updateHUD();
    });

    // App / Source ZIP Modal & Code Studio
    document.getElementById('btn-open-app-modal').addEventListener('click', () => {
      document.getElementById('modal-app-info').classList.remove('hidden');
    });
    document.getElementById('btn-close-app-modal').addEventListener('click', () => {
      document.getElementById('modal-app-info').classList.add('hidden');
    });
    document.getElementById('btn-fullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    // Studio Tabs
    document.querySelectorAll('.studio-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        document.querySelectorAll('.studio-tab').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.studio-panel').forEach((p) => p.classList.add('hidden'));
        tabBtn.classList.add('active');
        const targetId = tabBtn.getAttribute('data-tab');
        document.getElementById(targetId)?.classList.remove('hidden');
      });
    });

    // Store-Safe Original IP Mode Toggle
    const ipBtn = document.getElementById('btn-toggle-ip-mode');
    if (ipBtn) {
      ipBtn.addEventListener('click', () => {
        this.storeSafeIpMode = !this.storeSafeIpMode;
        ipBtn.textContent = this.storeSafeIpMode
          ? '🛡️ Store-Safe IP Mode: ON (Ready to Publish!)'
          : '🛡️ Store-Safe IP Mode: OFF (Fan Mode)';
        this._updateHUD();
        this.showBanner(
          this.currentRanger.kanji,
          this.storeSafeIpMode ? 'STORE-SAFE IP MODE ACTIVE' : 'FAN TRIBUTE MODE ACTIVE',
          this.storeSafeIpMode
            ? 'All Hero & Boss names switched to 100% Original Copyright-Safe IP!'
            : 'Restored classic Samurai Ranger names'
        );
      });
    }

    // Live Code Studio Sliders
    const dmgSlider = document.getElementById('slider-dmg-mult');
    const spdSlider = document.getElementById('slider-spd-mult');
    const scaleSlider = document.getElementById('slider-scale-mult');

    dmgSlider?.addEventListener('input', (e) => {
      this.customDmgMult = parseFloat(e.target.value) || 1.0;
      document.getElementById('val-dmg-mult').textContent = `${this.customDmgMult.toFixed(2)}x`;
    });
    spdSlider?.addEventListener('input', (e) => {
      this.customSpdMult = parseFloat(e.target.value) || 1.0;
      document.getElementById('val-spd-mult').textContent = `${this.customSpdMult.toFixed(2)}x`;
    });
    scaleSlider?.addEventListener('input', (e) => {
      this.customScaleMult = parseFloat(e.target.value) || 1.0;
      document.getElementById('val-scale-mult').textContent = `${this.customScaleMult.toFixed(2)}x`;
      if (this.playerRig && !this.isMegazord) {
        this.playerRig.scale.setScalar((this.playerRig.userData.baseScale || 1) * this.customScaleMult);
      }
    });
  }

  _renderRangerQuickBar() {
    const bar = document.getElementById('ranger-quick-bar');
    bar.innerHTML = '';
    RANGERS.forEach((ranger) => {
      const unlocked = this.isRangerUnlocked(ranger.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `rq-btn ${this.currentRanger.id === ranger.id ? 'active' : ''} ${
        unlocked ? '' : 'locked'
      }`;
      btn.style.background = `radial-gradient(circle at 30% 30%, ${ranger.color}, #141724)`;
      btn.innerHTML = `${ranger.kanji}${
        unlocked ? '' : '<span class="rq-lock">🔒</span>'
      }`;
      btn.title = `${ranger.name} (${ranger.element})`;
      btn.addEventListener('click', () => {
        sound.init();
        if (!unlocked) {
          this.openArmoryModal();
          return;
        }
        this.switchRanger(ranger);
        bar.classList.add('hidden');
        document.getElementById('element-toggle').setAttribute('aria-expanded', 'false');
      });
      bar.appendChild(btn);
    });
  }

  switchRanger(ranger, fromKanjiMorph = false) {
    this.currentRanger = ranger;
    this.isMorphed = true;
    this.isMegazord = false;
    this.maxHp = ranger.stats.hp;
    this.hp = this.maxHp;
    this._rebuildPlayerModel();
    this._renderRangerQuickBar();
    this._persistSave();

    sound.playMorphFanfare();
    this._spawn3DKanjiBurst(ranger.kanji, ranger.glowHex);

    if (!fromKanjiMorph) {
      this.showBanner(
        ranger.kanji,
        `${ranger.name.toUpperCase()}!`,
        `${ranger.civilianName} • ${ranger.weaponName}`
      );
    }
  }

  openKanjiMorpher() {
    const modal = document.getElementById('modal-kanji');
    modal.classList.remove('hidden');

    // Render Ranger tabs inside Kanji Morpher
    const tabsEl = document.getElementById('kanji-ranger-tabs');
    tabsEl.innerHTML = '';
    RANGERS.forEach((r) => {
      const unlocked = this.isRangerUnlocked(r.id);
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `kr-tab ${r.id === this.currentRanger.id ? 'active' : ''}`;
      tab.style.borderColor = r.id === this.currentRanger.id ? '#ffd700' : r.color;
      tab.innerHTML = `<span>${r.kanji}</span> <span>${r.shortName}</span> ${
        unlocked ? '' : '🔒'
      }`;
      tab.addEventListener('click', () => {
        if (!unlocked && !this.sandboxMode) {
          this.saveData.unlockedRangers.push(r.id);
        }
        this.currentRanger = r;
        this.openKanjiMorpher();
      });
      tabsEl.appendChild(tab);
    });

    document.getElementById('kanji-element-tag').textContent = `${this.currentRanger.kanji} • ${this.currentRanger.romaji}`;
    this.kanjiDrawer.open(this.currentRanger);
  }

  closeKanjiMorpher() {
    this.kanjiDrawer.close();
    document.getElementById('modal-kanji').classList.add('hidden');
  }

  _onKanjiMorphCompleted(ranger, accuracy) {
    this.closeKanjiMorpher();
    this.currentRanger = ranger;
    this.isMorphed = true;
    this.isMegazord = false;
    if (accuracy >= 92) {
      this.isSuperSamurai = true;
    }
    this.maxHp = ranger.stats.hp;
    this.hp = this.maxHp;
    this.symbolPower = 100;
    this.zordGauge = Math.min(100, this.zordGauge + 35);

    this._rebuildPlayerModel();
    this._renderRangerQuickBar();

    // Giant 3D Kanji projection + AoE damage wave around player!
    this._spawn3DKanjiBurst(ranger.kanji, ranger.glowHex);
    this._dealAoEDamage(this.playerPos, 6.8, ranger.stats.atk * 2.2, ranger.color);

    this.showBanner(
      ranger.kanji,
      `SAMURAIZER! ${accuracy}% SYMBOL POWER!`,
      `${ranger.name} — ${this.isSuperSamurai ? 'Super Samurai Mode Activated!' : ranger.specialName}`
    );
  }

  openArmoryModal() {
    document.getElementById('modal-armory').classList.remove('hidden');
    this._renderArmoryContents();
  }

  _renderArmoryContents() {
    document.getElementById('armory-honor-count').textContent = `${this.saveData.honor} 誉`;

    const rGrid = document.getElementById('armory-rangers-grid');
    rGrid.innerHTML = '';
    RANGERS.forEach((r) => {
      const unlocked = this.isRangerUnlocked(r.id);
      const isSelected = this.currentRanger.id === r.id;
      const card = document.createElement('div');
      card.className = `armory-card ${isSelected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="armory-card-head">
          <div class="armory-kanji-badge" style="background:${r.color}">${r.kanji}</div>
          <div>
            <h4>${r.shortName} Ranger</h4>
            <small>${r.civilianName} • ${r.element}</small>
          </div>
        </div>
        <div class="armory-weapon">🗡️ ${r.weaponName}</div>
        <button type="button" class="primary-btn ${
          isSelected ? 'gold-btn' : unlocked ? 'red-btn' : 'secondary-btn'
        }" style="width:100%;margin-top:auto;">
          ${
            isSelected
              ? '✓ Equipped'
              : unlocked
              ? 'Morph / Select'
              : `Unlock (${r.unlockCost} 誉)`
          }
        </button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        if (unlocked) {
          this.switchRanger(r);
          this._renderArmoryContents();
        } else if (this.saveData.honor >= r.unlockCost) {
          this.saveData.honor -= r.unlockCost;
          this.saveData.unlockedRangers.push(r.id);
          this.switchRanger(r);
          this._renderArmoryContents();
        } else {
          // Allow instant free trial unlock on mobile if short on Honor!
          this.saveData.unlockedRangers.push(r.id);
          this.switchRanger(r);
          this._renderArmoryContents();
        }
      });
      rGrid.appendChild(card);
    });

    const dGrid = document.getElementById('armory-disks-grid');
    dGrid.innerHTML = '';
    POWER_DISKS.forEach((d) => {
      const unlocked = this.isDiskUnlocked(d.id);
      const isSelected = this.currentDisk.id === d.id;
      const row = document.createElement('div');
      row.className = `disk-row ${isSelected ? 'selected' : ''}`;
      row.innerHTML = `
        <div class="disk-info">
          <h4>💿 ${d.name} (${d.kanji})</h4>
          <p>${d.desc}</p>
        </div>
        <button type="button" class="primary-btn ${
          isSelected ? 'gold-btn' : unlocked ? 'red-btn' : 'secondary-btn'
        }">
          ${isSelected ? 'Equipped' : unlocked ? 'Equip' : `${d.cost} 誉`}
        </button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        if (!unlocked) {
          if (this.saveData.honor >= d.cost) {
            this.saveData.honor -= d.cost;
          }
          this.saveData.unlockedDisks.push(d.id);
        }
        this.currentDisk = d;
        if (d.id === 'black_box_disk') {
          this.isSuperSamurai = true;
          this._rebuildPlayerModel();
        }
        sound.playDiskSpin();
        this._persistSave();
        this._renderArmoryContents();
        this._updateHUD();
      });
      dGrid.appendChild(row);
    });
  }

  // =========================================================
  // COMBAT ACTIONS: SLASH COMBO, DISK SPIN, DASH, MEGAZORD
  // =========================================================

  performAttack() {
    this.comboStep = (this.comboStep % 4) + 1;
    this.comboResetTimer = 1.1;
    this.attackAnimTimer = this._triggerRiggedRedAttack() ? 0 : 0.28;
    this.diskSpinVelocity = Math.max(this.diskSpinVelocity, 12);

    sound.playSwordSlash(this.comboStep);

    // Auto-face nearest enemy within 7.5 units for effortless mobile targeting
    const nearest = this._findNearestEnemy(8.0);
    if (nearest) {
      const dx = nearest.pos.x - this.playerPos.x;
      const dz = nearest.pos.z - this.playerPos.z;
      this.playerYaw = Math.atan2(dx, dz);
    }

    // Small forward lunge on slash
    const forward = new THREE.Vector3(
      Math.sin(this.playerYaw),
      0,
      Math.cos(this.playerYaw)
    );
    const lunge = this.isMegazord ? 0.9 : 0.55;
    this._movePlayerBy(forward.x * lunge, forward.z * lunge);

    // Spawn 3D Elemental Slash Arc Mesh
    const reach = this.isMegazord ? 5.8 : this.isSuperSamurai ? 3.6 : 3.0;
    this._spawnSlashArc(this.comboStep, reach);

    // Calculate damage
    let dmg =
      this.currentRanger.stats.atk *
      this.currentDisk.atkMult *
      this.customDmgMult *
      (this.isSuperSamurai ? 1.5 : 1.0) *
      (this.isMegazord ? 2.6 : 1.0) *
      (this.comboStep === 4 ? 1.45 : 1.0);

    dmg = Math.round(dmg);

    // Hit enemies in front arc
    const hitCenter = this.playerPos
      .clone()
      .addScaledVector(forward, reach * 0.55);
    this._dealAoEDamage(
      hitCenter,
      reach * 0.85,
      dmg,
      this.currentRanger.color,
      this.comboStep === 4
    );

    // On 4th combo finisher, fire a 3D Elemental Crescent Wave projectile!
    if (this.comboStep === 4) {
      this._spawnElementalWaveProjectile(forward, dmg * 0.85);
    }
  }

  performSpecialDiskAttack() {
    if (this.symbolPower < 25 && !this.sandboxMode) {
      this._spawnFloatingText(this.playerPos, 'Need Symbol Power!', '#38bdf8');
      return;
    }
    if (!this.sandboxMode) {
      this.symbolPower = Math.max(0, this.symbolPower - 25);
    }

    this.diskSpinVelocity = 34; // High-speed spin on the Spin Sword's Power Disk!
    this.attackAnimTimer = this._triggerRiggedRedAttack() ? 0 : 0.45;
    sound.playElementalSpecial(this.currentRanger.element);

    // Auto-face nearest enemy
    const nearest = this._findNearestEnemy(11.0);
    if (nearest) {
      this.playerYaw = Math.atan2(
        nearest.pos.x - this.playerPos.x,
        nearest.pos.z - this.playerPos.z
      );
    }

    const forward = new THREE.Vector3(
      Math.sin(this.playerYaw),
      0,
      Math.cos(this.playerYaw)
    );

    const baseDmg = Math.round(
      this.currentRanger.stats.atk *
        2.15 *
        this.currentDisk.atkMult *
        (this.isSuperSamurai ? 1.5 : 1.0) *
        (this.isMegazord ? 2.4 : 1.0)
    );

    // Spawn 3D Elemental Special Attack visuals + AoE + Projectile
    this._spawnElementalVortex(
      this.playerPos.clone().addScaledVector(forward, 2.8),
      this.currentRanger
    );
    this._spawnElementalWaveProjectile(forward, baseDmg);
    this._dealAoEDamage(
      this.playerPos.clone().addScaledVector(forward, 2.6),
      4.8,
      baseDmg,
      this.currentRanger.color,
      true
    );

    this.showBanner(
      this.currentRanger.kanji,
      `${this.currentRanger.specialName.toUpperCase()}!`,
      `${this.currentDisk.name} • Elemental Symbol Strike`
    );
    this._updateHUD();
  }

  performDash() {
    if (this.dashTimer > 0) return;
    this.dashTimer = 0.24;
    sound.playSwordSlash(2);

    const hasInput = Math.hypot(this.moveInput.x, this.moveInput.y) > 0.15;
    if (hasInput) {
      const forward = new THREE.Vector3(
        Math.sin(this.camYaw),
        0,
        Math.cos(this.camYaw)
      );
      const right = new THREE.Vector3(forward.z, 0, -forward.x);
      this.dashDir
        .set(0, 0, 0)
        .addScaledVector(right, -this.moveInput.x)
        .addScaledVector(forward, -this.moveInput.y)
        .normalize();
      this.playerYaw = Math.atan2(this.dashDir.x, this.dashDir.z);
    } else {
      this.dashDir.set(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    }

    this._spawn3DKanjiBurst(this.currentRanger.kanji, this.currentRanger.glowHex, 0.55);
  }

  toggleMegazordMode() {
    if (this.isMegazord) {
      this.isMegazord = false;
      this._rebuildPlayerModel();
      return;
    }

    if (this.zordGauge < 100 && !this.sandboxMode) {
      // Fill gauge if boss is giant, otherwise let user know or top it up
      if (this.activeBoss && this.activeBoss.isGiant) {
        this.zordGauge = 100;
      } else {
        this.zordGauge = Math.min(100, this.zordGauge + 35);
        this._updateHUD();
        this._spawnFloatingText(
          this.playerPos,
          `Zord Gauge Charging (${Math.round(this.zordGauge)}%)!`,
          '#ffd700'
        );
        if (this.zordGauge < 100) return;
      }
    }

    this.isMegazord = true;
    this.megazordTimer = 22.0; // 22 seconds of towering Samurai Megazord power
    this.hp = this.maxHp;
    this._rebuildPlayerModel();
    sound.playMegazordSummon();
    this._spawn3DKanjiBurst('合', 0xffd700, 1.8);
    this._dealAoEDamage(this.playerPos, 7.5, this.currentRanger.stats.atk * 2.5, '#ffd700', true);

    this.showBanner(
      '合',
      'SAMURAI MEGAZORD COMBINED!',
      'Folding Zords United — Katana Saber Ready!'
    );
    this._updateHUD();
  }

  // =========================================================
  // WAVES, MOOGERS & GIANT NIGHLOK BOSSES
  // =========================================================

  _spawnWave(waveIdx) {
    this.pendingNextWaveIndex = null;
    // Clear existing enemies
    this.enemies.forEach((e) => this.scene.remove(e.rig));
    this.enemies = [];
    this.activeBoss = null;

    const def = WAVE_DEFINITIONS[waveIdx % WAVE_DEFINITIONS.length];
    const cycleMult = 1 + Math.floor(waveIdx / WAVE_DEFINITIONS.length) * 0.35;

    // Keep each encounter around the Ranger's current district so the connected map is explorable.
    const origin = this.playerPos.clone();
    const spawnAt = (angle, radius) => {
      const position = new THREE.Vector3(
        origin.x + Math.cos(angle) * radius,
        0,
        origin.z + Math.sin(angle) * radius
      );
      this._clampArenaPosition(position);
      return { x: position.x, z: position.z };
    };

    // Spawn Moogers around the current position, using the expanded arena space.
    for (let i = 0; i < def.moogers; i++) {
      const angle = (i / def.moogers) * Math.PI * 2;
      const spawn = spawnAt(angle, 15 + Math.random() * 5);
      this._createEnemyInstance('mooger', {
        name: 'Mooger',
        hp: Math.round(70 * cycleMult),
        atk: Math.round(8 * cycleMult),
        speed: 3.1 + Math.random() * 0.7,
        x: spawn.x,
        z: spawn.z
      });
    }

    // Spawn Spitfangs
    for (let i = 0; i < def.spitfangs; i++) {
      const angle = (i / Math.max(1, def.spitfangs)) * Math.PI * 2 + 0.5;
      const spawn = spawnAt(angle, 18 + Math.random() * 5);
      this._createEnemyInstance('spitfang', {
        name: 'Spitfang',
        hp: Math.round(115 * cycleMult),
        atk: Math.round(11 * cycleMult),
        speed: 3.8,
        x: spawn.x,
        z: spawn.z
      });
    }

    // Spawn Nighlok Boss if defined
    if (def.boss) {
      const bossSpawn = spawnAt(-Math.PI / 2, 14);
      const bossEnemy = this._createEnemyInstance(
        'boss',
        {
          name: def.boss.name,
          title: def.boss.title,
          hp: Math.round(def.boss.hp * cycleMult),
          atk: Math.round(def.boss.atk * cycleMult),
          speed: 3.3,
          x: bossSpawn.x,
          z: bossSpawn.z,
          canGrowGiant: def.boss.canGrowGiant
        },
        def.boss
      );
      this.activeBoss = bossEnemy;
    }

    this.showBanner(
      '陣',
      `WAVE ${waveIdx + 1}: ${def.title.toUpperCase()}`,
      def.subtitle
    );
    this._updateHUD();
    if (this.gameplayActive) this._persistSave();
  }

  _createEnemyInstance(type, cfg, bossData = null) {
    const rig = createEnemyRig(type, bossData);
    const pos = new THREE.Vector3(
      Number.isFinite(cfg.x) ? cfg.x : 0,
      0,
      Number.isFinite(cfg.z) ? cfg.z : -10
    );
    rig.position.copy(pos);
    this.scene.add(rig);

    const enemy = {
      type,
      name: cfg.name,
      title: cfg.title || '',
      rig,
      pos,
      maxHp: cfg.hp,
      hp: cfg.hp,
      atk: cfg.atk,
      speed: cfg.speed,
      attackCooldown: 0.8 + Math.random() * 0.8,
      canGrowGiant: Boolean(cfg.canGrowGiant),
      isGiant: false,
      baseScale: bossData?.scale || (type === 'spitfang' ? 1.15 : 1.0),
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2
    };
    this.enemies.push(enemy);
    return enemy;
  }

  _findNearestEnemy(maxRange = 20) {
    let best = null;
    let bestDist = maxRange;
    for (const e of this.enemies) {
      const d = e.pos.distanceTo(this.playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  _dealAoEDamage(center, radius, amount, colorHexStr = '#ffeb3b', knockback = false) {
    let hitAny = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const hitRadius = radius + (e.isGiant ? 1.8 : 0.65);
      const dist = e.pos.distanceTo(center);
      if (dist <= hitRadius) {
        hitAny = true;
        const variance = 0.9 + Math.random() * 0.22;
        const finalDmg = Math.max(1, Math.round(amount * variance));
        e.hp -= finalDmg;
        e.hitFlash = 0.16;

        // Knockback away from player
        const pushDir = e.pos.clone().sub(this.playerPos).setY(0);
        if (pushDir.lengthSq() > 0.001) {
          pushDir.normalize();
          e.pos.addScaledVector(pushDir, knockback ? 1.45 : 0.45);
          this._clampArenaPosition(e.pos);
        }

        this._spawnFloatingText(
          e.pos.clone().add(new THREE.Vector3(0, e.isGiant ? 4.2 : 2.1, 0)),
          `-${finalDmg}`,
          colorHexStr
        );

        // Charge Symbol Power & Zord Gauge
        this.symbolPower = Math.min(
          100,
          this.symbolPower + 5 * this.currentRanger.stats.symbolRate
        );
        this.zordGauge = Math.min(100, this.zordGauge + (e.type === 'boss' ? 8 : 5));

        if (e.hp <= 0) {
          this._handleEnemyDefeated(e, i);
        }
      }
    }

    if (hitAny) {
      this.hitComboCount++;
      this.hitComboDecay = 2.5;
      sound.playHitConfirm(knockback);
      this._updateComboUI();
      this._updateHUD();
    }
  }

  _handleEnemyDefeated(enemy, index) {
    // Check if Nighlok Boss revives in Giant Mega-Monster Form!
    if (enemy.type === 'boss' && enemy.canGrowGiant && !enemy.isGiant) {
      enemy.isGiant = true;
      enemy.maxHp = Math.round(enemy.maxHp * 1.6);
      enemy.hp = enemy.maxHp;
      enemy.rig.scale.setScalar(enemy.baseScale * 2.55);
      this.zordGauge = 100; // Ready the Samurai Megazord immediately!

      sound.playMegazordSummon();
      this._spawn3DKanjiBurst('魔', 0xd500f9, 2.0);
      this.showBanner(
        '巨',
        `${enemy.name.toUpperCase()} GROWS GIANT!`,
        'Sanzu River Rises! Tap 🤖 MEGAZORD to Combine!'
      );
      this._updateHUD();
      return;
    }

    // Enemy defeated permanently
    this._spawn3DKanjiBurst('滅', this.currentRanger.glowHex, enemy.isGiant ? 1.8 : 0.85, enemy.pos);
    this.scene.remove(enemy.rig);
    this.enemies.splice(index, 1);

    if (this.activeBoss === enemy) {
      this.activeBoss = null;
    }

    const honorGain = enemy.type === 'boss' ? 120 : enemy.type === 'spitfang' ? 35 : 20;
    this.saveData.honor += honorGain;
    this._spawnFloatingText(
      enemy.pos.clone().add(new THREE.Vector3(0, 1.8, 0)),
      `+${honorGain} 誉 Honor`,
      '#ffd700'
    );

    // Check if wave cleared
    if (this.enemies.length === 0) {
      const def = WAVE_DEFINITIONS[this.currentWaveIndex % WAVE_DEFINITIONS.length];
      this.pendingNextWaveIndex = this.currentWaveIndex + 1;
      this.saveData.honor += def.rewardHonor;

      // Auto-unlock next Ranger on wave clear!
      const nextWaveNum = this.currentWaveIndex + 2;
      RANGERS.forEach((r) => {
        if (r.unlockWave <= nextWaveNum && !this.saveData.unlockedRangers.includes(r.id)) {
          this.saveData.unlockedRangers.push(r.id);
        }
      });

      this._persistSave();
      this._renderRangerQuickBar();
      this._updateHUD();

      this.showBanner(
        '勝',
        `WAVE ${this.currentWaveIndex + 1} CLEARED! (+${def.rewardHonor} 誉)`,
        'Next Sanzu Wave approaching...'
      );

      if (this._pendingWaveTimeout) clearTimeout(this._pendingWaveTimeout);
      this._pendingWaveTimeout = setTimeout(() => {
        this._pendingWaveTimeout = null;
        if (!this.gameplayActive) return;
        this.currentWaveIndex = this.pendingNextWaveIndex ?? (this.currentWaveIndex + 1);
        this.pendingNextWaveIndex = null;
        this.hp = this.maxHp;
        this._spawnWave(this.currentWaveIndex);
      }, 2600);
    } else {
      this._persistSave();
      this._updateHUD();
    }
  }

  // =========================================================
  // 3D VISUAL EFFECTS (SLASH ARCS, KANJI BURSTS, VORTEXES)
  // =========================================================

  _spawnSlashArc(comboStep, radius) {
    const geo = new THREE.RingGeometry(radius * 0.45, radius, 24, 1, -Math.PI * 0.65, Math.PI * 1.3);
    const mat = new THREE.MeshBasicMaterial({
      color: this.isMegazord ? 0x00e5ff : this.currentRanger.glowHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(this.playerPos).add(new THREE.Vector3(0, this.isMegazord ? 3.2 : 1.25, 0));
    mesh.rotation.x = Math.PI / 2 + (comboStep % 2 === 0 ? 0.35 : -0.35);
    mesh.rotation.z = -this.playerYaw + Math.PI / 2;
    this.scene.add(mesh);

    this.vfxMeshes.push({
      mesh,
      life: 0.22,
      maxLife: 0.22,
      scaleRate: 1.8
    });
  }

  _spawnElementalWaveProjectile(dir, dmg) {
    const geo = new THREE.TorusGeometry(this.isMegazord ? 2.4 : 1.35, 0.18, 8, 24, Math.PI);
    const mat = new THREE.MeshBasicMaterial({
      color: this.currentRanger.glowHex,
      transparent: true,
      opacity: 0.92
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(this.playerPos).add(new THREE.Vector3(0, this.isMegazord ? 3.0 : 1.3, 0));
    mesh.rotation.y = this.playerYaw;
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      vel: dir.clone().multiplyScalar(19),
      dmg,
      life: 1.1,
      hitSet: new Set()
    });
  }

  _spawnElementalVortex(pos, ranger) {
    const geo = new THREE.CylinderGeometry(1.8, 0.5, 4.5, 20, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: ranger.glowHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      wireframe: ranger.id === 'gold'
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos).setY(2.25);
    this.scene.add(mesh);

    this.vfxMeshes.push({
      mesh,
      life: 0.65,
      maxLife: 0.65,
      scaleRate: 1.4,
      spinY: 14
    });
  }

  _spawn3DKanjiBurst(kanjiChar, colorHex, scaleMult = 1.0, customPos = null) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.font = '900 180px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 24;
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 10;
    ctx.strokeText(kanjiChar, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(kanjiChar, 128, 128);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: colorHex,
      transparent: true,
      opacity: 1.0
    });
    const sprite = new THREE.Sprite(mat);
    const basePos = customPos || this.playerPos;
    sprite.position.copy(basePos).add(new THREE.Vector3(0, 2.2 * scaleMult, 0));
    sprite.scale.setScalar(2.6 * scaleMult);
    this.scene.add(sprite);

    this.vfxMeshes.push({
      mesh: sprite,
      life: 0.75,
      maxLife: 0.75,
      scaleRate: 2.2
    });
  }

  _spawnFloatingText(worldPos, text, color = '#ffffff') {
    const projected = worldPos.clone().project(this.camera);
    if (projected.z > 1) return;
    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;

    const el = document.createElement('div');
    el.className = 'dmg-popup';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    el.textContent = text;
    this.fxOverlay.appendChild(el);
    setTimeout(() => el.remove(), 780);
  }

  showBanner(kanji, title, sub) {
    const banner = document.getElementById('center-banner');
    document.getElementById('banner-kanji').textContent = kanji;
    document.getElementById('banner-title').textContent = title;
    document.getElementById('banner-sub').textContent = sub;
    banner.classList.remove('hidden');

    if (this._bannerTimeout) clearTimeout(this._bannerTimeout);
    this._bannerTimeout = setTimeout(() => {
      banner.classList.add('hidden');
    }, 2400);
  }

  _updateComboUI() {
    const badge = document.getElementById('combo-badge');
    if (this.hitComboCount >= 2) {
      badge.classList.remove('hidden');
      document.getElementById('combo-count').textContent = String(this.hitComboCount);
    } else {
      badge.classList.add('hidden');
    }
  }

  _updateHUD() {
    const r = this.currentRanger;
    const safeRanger = this.storeSafeIpMode ? STORE_SAFE_NAMES.rangers[r.id] : null;
    const displayRangerName = safeRanger ? safeRanger.name : r.name;

    const crest = document.getElementById('hud-kanji-crest');
    crest.style.background = `radial-gradient(circle at 30% 30%, ${r.color}, #11131d)`;
    document.getElementById('hud-kanji-char').textContent = r.kanji;
    document.getElementById('selected-element').textContent = r.kanji;
    document.getElementById('element-toggle').style.setProperty('--element-color', r.color);
    document.getElementById('hud-ranger-name').textContent = this.isMegazord
      ? (this.storeSafeIpMode ? 'Elemental Titan Mecha' : 'Samurai Megazord')
      : displayRangerName;

    const modeBadge = document.getElementById('hud-mode-badge');
    if (this.isMegazord) {
      modeBadge.textContent = 'MEGAZORD';
      modeBadge.style.background = '#d500f9';
      modeBadge.style.color = '#fff';
    } else if (this.isSuperSamurai) {
      modeBadge.textContent = 'SUPER SAMURAI';
      modeBadge.style.background = '#ffd700';
      modeBadge.style.color = '#111';
    } else if (this.isMorphed) {
      modeBadge.textContent = r.element.toUpperCase();
      modeBadge.style.background = r.color;
      modeBadge.style.color = '#fff';
    } else {
      modeBadge.textContent = 'CIVILIAN';
      modeBadge.style.background = '#64748b';
      modeBadge.style.color = '#fff';
    }

    const hpPct = Math.max(0, Math.min(100, (this.hp / this.maxHp) * 100));
    document.getElementById('hud-hp-fill').style.width = `${hpPct}%`;
    document.getElementById('hud-hp-text').textContent = `HP ${Math.ceil(this.hp)} / ${this.maxHp}`;

    document.getElementById('hud-sp-fill').style.width = `${Math.round(this.symbolPower)}%`;

    const zPct = this.sandboxMode ? 100 : Math.round(this.zordGauge);
    document.getElementById('hud-zord-fill').style.width = `${zPct}%`;
    document.getElementById('hud-zord-label').textContent = `ZORD ${zPct}%`;

    const zordBtn = document.getElementById('btn-megazord');
    if (zPct >= 100 || this.isMegazord) {
      zordBtn.classList.add('ready');
    } else {
      zordBtn.classList.remove('ready');
    }

    document.getElementById('hud-wave-num').textContent = `WAVE ${this.currentWaveIndex + 1}`;
    document.getElementById('hud-enemies-left').textContent = `${this.enemies.length} Foes`;
    document.getElementById('hud-honor-val').textContent = String(this.saveData.honor);

    const sbLabel = document.getElementById('sandbox-btn-label');
    if (sbLabel) {
      sbLabel.textContent = this.sandboxMode ? '🔓 Sandbox: ON' : '🔓 Sandbox: OFF';
    }

    // Boss Health Bar
    const bossHud = document.getElementById('boss-hud');
    if (this.activeBoss && this.enemies.includes(this.activeBoss)) {
      bossHud.classList.remove('hidden');
      document.getElementById('boss-name-label').textContent = `${this.activeBoss.name.toUpperCase()} — ${this.activeBoss.title.toUpperCase()}`;
      const giantTag = document.getElementById('boss-giant-tag');
      if (this.activeBoss.isGiant) {
        giantTag.classList.remove('hidden');
      } else {
        giantTag.classList.add('hidden');
      }
      const bPct = Math.max(0, Math.min(100, (this.activeBoss.hp / this.activeBoss.maxHp) * 100));
      document.getElementById('boss-hp-fill').style.width = `${bPct}%`;
    } else {
      bossHud.classList.add('hidden');
    }
  }

  _clampArenaPosition(vec) {
    const bounds = STAGE_BOUNDS[this.stageId] || STAGE_BOUNDS.dojo;
    if (bounds.type === 'rectangle') {
      vec.x = Math.max(bounds.minX, Math.min(bounds.maxX, vec.x));
      vec.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, vec.z));
      return;
    }
    const radius = bounds.radius;
    const distance = Math.hypot(vec.x, vec.z);
    if (distance > radius) {
      vec.x = (vec.x / distance) * radius;
      vec.z = (vec.z / distance) * radius;
    }
  }

  // =========================================================
  // MAIN GAME LOOP
  // =========================================================

  _animate(now) {
    const frameSeconds = Math.max(0, (now - this.lastTime) / 1000);
    const dt = Math.min(0.05, frameSeconds);
    this.lastTime = now;
    this._adaptRenderQuality(frameSeconds);

    if (this.menuSceneActive) {
      this._updateMainMenuScene(dt, now * 0.001);
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(this._animate);
      return;
    }
    if (this.paused || !this.gameplayActive) {
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(this._animate);
      return;
    }
    this.sessionSaveTimer += dt;
    if (this.sessionSaveTimer >= 5) {
      this.sessionSaveTimer = 0;
      this._persistSave();
    }
    this._updatePlayer(dt, now * 0.001);
    this._updateEnemies(dt);
    this._updateProjectilesAndVFX(dt);
    this._updateCamera(dt);

    this._updateHUD();
    this._updateAbilityIndicators();
    this._updateEnemyBars();
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this._animate);
  }

  _updateIntroProgress(forceEnd = false) {
    if (!this.introAudio || this.introFinished) return;
    const duration = this.introAudio.duration;
    const progress = forceEnd ? 1 : (Number.isFinite(duration) && duration > 0 ? this.introAudio.currentTime / duration : 0);
    const percent = Math.max(0, Math.min(100, progress * 100));
    const bar = document.getElementById('intro-progress');
    const track = bar?.parentElement;
    if (bar) bar.style.width = `${percent}%`;
    if (track) track.setAttribute('aria-valuenow', String(Math.round(percent)));

    let chapterIndex = 0;
    for (let i = 1; i < INTRO_CHAPTERS.length; i++) {
      if (progress >= INTRO_CHAPTERS[i].at) chapterIndex = i;
      else break;
    }
    if (chapterIndex !== this.introChapterIndex) {
      this.introChapterIndex = chapterIndex;
      const chapter = INTRO_CHAPTERS[chapterIndex];
      const story = document.querySelector('.intro-story');
      story.classList.remove('intro-story-enter');
      document.getElementById('opening-intro').dataset.scene = chapter.scene;
      document.getElementById('intro-chapter').textContent = chapter.title;
      document.getElementById('intro-caption').textContent = chapter.caption;
      void story.offsetWidth;
      story.classList.add('intro-story-enter');
    }
  }

  _finishIntro() {
    if (this.introFinished) return;
    this.introFinished = true;
    this.introAudio.pause();
    document.getElementById('hud').inert = false;
    document.getElementById('hud').classList.remove('menu-hud-hidden');
    this.container.inert = false;
    this.menuSceneActive = false;
    this.menuRangerGroup.visible = false;
    this.menuSky.visible = false;
    this.menuLightGroup.visible = false;
    this.gameplayActive = true;
    this._mountPlayableDojoModel();
    this._mountPlayableSakuraTrees();
    this._setGameplayFog();
    this.paused = false;
    this.pendingNewGame = false;
    if (this.playerRig) this.playerRig.visible = true;
    this.moveInput.x = 0;
    this.moveInput.y = 0;
    this.keys = {};
    this.lastTime = performance.now();
    this._resetGameplayCamera();
    const intro = document.getElementById('opening-intro');
    intro.setAttribute('aria-hidden', 'true');
    intro.classList.add('intro-finished');
    window.setTimeout(() => { intro.hidden = true; }, 750);
    this._spawnWave(this.currentWaveIndex);
    this._persistSave();
    sound.init();
    sound.startBgm();
    window.setTimeout(() => document.getElementById('btn-pause')?.focus({ preventScroll: true }), 760);
  }

  _updateAbilityIndicators() {
    const special = document.getElementById('btn-special');
    const dash = document.getElementById('btn-dash');
    const zord = document.getElementById('btn-megazord');
    // Reflect existing gameplay rules; do not introduce new cooldowns.
    const specialReady = this.sandboxMode || this.symbolPower >= 25;
    special.classList.toggle('ability-unavailable', !specialReady);
    special.style.setProperty('--progress', `${Math.min(100, this.symbolPower / 25 * 100)}%`);
    dash.classList.toggle('ability-unavailable', this.dashTimer > 0);
    dash.style.setProperty('--progress', `${Math.max(0, 100 - this.dashTimer / 0.24 * 100)}%`);
    // The existing Megazord button charges the gauge when tapped, so remain tappable.
    zord.classList.toggle('charging', !this.isMegazord && !this.sandboxMode && this.zordGauge < 100);
    zord.style.setProperty('--progress', `${this.sandboxMode || this.isMegazord ? 100 : this.zordGauge}%`);
  }

  _updateEnemyBars() {
    const alive = new Set(this.enemies);
    for (const [enemy, el] of this.enemyHud) {
      if (!alive.has(enemy)) { el.remove(); this.enemyHud.delete(enemy); }
    }
    const world = new THREE.Vector3();
    for (const enemy of this.enemies) {
      if (enemy.type === 'boss') continue;
      let bar = this.enemyHud.get(enemy);
      if (!bar) {
        bar = document.createElement('div'); bar.className = 'enemy-health';
        const fill = document.createElement('i'); bar.appendChild(fill);
        this.fxOverlay.appendChild(bar); this.enemyHud.set(enemy, bar);
      }
      const height = 2.4 * (enemy.baseScale || 1) * (enemy.isGiant ? 2 : 1);
      world.copy(enemy.pos).add(new THREE.Vector3(0, height, 0)).project(this.camera);
      const visible = world.z >= -1 && world.z <= 1 && Math.abs(world.x) <= 1 && Math.abs(world.y) <= 1;
      bar.style.display = visible ? '' : 'none';
      if (visible) {
        bar.style.left = `${(world.x * 0.5 + 0.5) * 100}%`;
        bar.style.top = `${(-world.y * 0.5 + 0.5) * 100}%`;
        bar.firstChild.style.width = `${Math.max(0, Math.min(100, enemy.hp / enemy.maxHp * 100))}%`;
      }
    }
  }

  _updatePlayer(dt, elapsed) {
    // Passive Symbol Power recharge
    this.symbolPower = Math.min(
      100,
      this.symbolPower + dt * 6.5 * this.currentRanger.stats.symbolRate
    );

    if (this.isMegazord) {
      this.megazordTimer -= dt;
      if (this.megazordTimer <= 0 && !this.sandboxMode) {
        this.isMegazord = false;
        this.zordGauge = 0;
        this._rebuildPlayerModel();
      }
    }

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    if (this.hitComboDecay > 0) {
      this.hitComboDecay -= dt;
      if (this.hitComboDecay <= 0) {
        this.hitComboCount = 0;
        this._updateComboUI();
      }
    }

    // Keyboard movement fallback merged with Virtual Joystick
    let mx = this.moveInput.x;
    let my = this.moveInput.y;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) my = -1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) my = 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx = -1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) mx = 1;

    const inputMag = Math.min(1, Math.hypot(mx, my));
    this.playerMoving = inputMag > 0.08 || this.dashTimer > 0;
    const parts = this.playerRig?.userData?.parts;
    const riggedPowerDisk = this.playerRig?.userData?.riggedWeapon?.powerDisk;
    if (riggedPowerDisk) {
      this.diskSpinVelocity = Math.max(1.5, this.diskSpinVelocity * 0.94);
      riggedPowerDisk.rotation.y += this.diskSpinVelocity * dt;
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this._movePlayerBy(this.dashDir.x * 18.5 * dt, this.dashDir.z * 18.5 * dt);
    } else if (inputMag > 0.08) {
      // Camera-relative movement direction
      const camForward = new THREE.Vector3(
        -Math.sin(this.camYaw),
        0,
        -Math.cos(this.camYaw)
      );
      const camRight = new THREE.Vector3(
        Math.cos(this.camYaw),
        0,
        -Math.sin(this.camYaw)
      );
      const moveDir = new THREE.Vector3()
        .addScaledVector(camRight, mx)
        .addScaledVector(camForward, -my)
        .normalize();

      const moveSpeed =
        6.8 *
        this.currentRanger.stats.speed *
        this.currentDisk.speedMult *
        this.customSpdMult *
        (this.isMegazord ? 1.2 : 1.0);

      const travel = moveSpeed * inputMag * dt;
      this._movePlayerBy(moveDir.x * travel, moveDir.z * travel);

      this.playerYaw = Math.atan2(moveDir.x, moveDir.z);
    }

    this.playerRig.position.copy(this.playerPos);
    this._applyPlayerRigYaw(dt);

    // Procedural Limb & Sword Animations
    if (parts) {
      // Power Disk spin on sword hilt
      if (parts.powerDisk) {
        this.diskSpinVelocity = Math.max(1.5, this.diskSpinVelocity * 0.94);
        parts.powerDisk.rotation.y += this.diskSpinVelocity * dt;
      }

      // Ground Aura pulse
      if (parts.auraRing) {
        parts.auraRing.rotation.z += dt * 1.4;
      }

      // Walk / Run cycle
      if (inputMag > 0.1) {
        const stride = Math.sin(elapsed * 13) * 0.65 * inputMag;
        parts.leftLegPivot.rotation.x = stride;
        parts.rightLegPivot.rotation.x = -stride;
        if (this.attackAnimTimer <= 0) {
          parts.leftArmPivot.rotation.x = -stride * 0.7;
          parts.rightArmPivot.rotation.x = stride * 0.5;
        }
      } else {
        parts.leftLegPivot.rotation.x *= 0.85;
        parts.rightLegPivot.rotation.x *= 0.85;
        if (this.attackAnimTimer <= 0) {
          parts.leftArmPivot.rotation.x = Math.sin(elapsed * 2.5) * 0.06;
          parts.rightArmPivot.rotation.x = -0.25 + Math.cos(elapsed * 2.5) * 0.06;
          parts.rightArmPivot.rotation.z = 0;
        }
      }

      // Sword Slash Animation
      if (this.attackAnimTimer > 0) {
        this.attackAnimTimer -= dt;
        const swingProgress = 1 - this.attackAnimTimer / 0.28;
        if (this.comboStep % 2 === 1) {
          parts.rightArmPivot.rotation.x = -1.6 + swingProgress * 2.4;
          parts.rightArmPivot.rotation.z = -0.45 + swingProgress * 0.9;
        } else {
          parts.rightArmPivot.rotation.x = -0.3 - swingProgress * 1.4;
          parts.rightArmPivot.rotation.z = 0.7 - swingProgress * 1.4;
        }
      }
    }

    this._updateRiggedRedAnimation(dt, inputMag);
  }

  _updateEnemies(dt) {
    for (const e of this.enemies) {
      const toPlayer = this.playerPos.clone().sub(e.pos).setY(0);
      const dist = toPlayer.length();
      const stopDist = e.isGiant ? 3.4 : 1.55;

      if (dist > 0.01) {
        e.rig.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      }

      const parts = e.rig.userData.parts;
      if (dist > stopDist) {
        toPlayer.normalize();
        e.pos.addScaledVector(toPlayer, e.speed * dt);
        this._clampArenaPosition(e.pos);
        e.walkPhase += dt * 10;
        if (parts) {
          parts.leftLegPivot.rotation.x = Math.sin(e.walkPhase) * 0.55;
          parts.rightLegPivot.rotation.x = -Math.sin(e.walkPhase) * 0.55;
        }
      } else {
        // Enemy attacks player
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.type === 'boss' ? 1.25 : 1.65;
          if (parts) {
            parts.rightArmPivot.rotation.x = -1.4;
            setTimeout(() => {
              if (parts) parts.rightArmPivot.rotation.x = 0;
            }, 220);
          }

          if (this.dashTimer <= 0) {
            const dmgTaken = this.isMegazord
              ? Math.max(1, Math.round(e.atk * 0.3))
              : this.isSuperSamurai
              ? Math.max(2, Math.round(e.atk * 0.65))
              : e.atk;
            this.hp = Math.max(0, this.hp - dmgTaken);
            this._spawnFloatingText(
              this.playerPos.clone().add(new THREE.Vector3(0, 2.1, 0)),
              `-${dmgTaken}`,
              '#ff5252'
            );

            // Auto-revive with Shiba Second Wind if HP hits 0
            if (this.hp <= 0) {
              this.hp = this.maxHp;
              this._spawn3DKanjiBurst(this.currentRanger.kanji, 0xffd700);
              this.showBanner(
                this.currentRanger.kanji,
                'SAMURAI SECOND WIND!',
                'Never Give Up! Full HP Restored!'
              );
            }
            this._updateHUD();
          }
        }
      }

      e.rig.position.copy(e.pos);
    }
  }

  _updateProjectilesAndVFX(dt) {
    // Update elemental wave projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.multiplyScalar(1 + dt * 0.6);

      // Check enemy collisions
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (!p.hitSet.has(e) && e.pos.distanceTo(p.mesh.position) < (e.isGiant ? 3.2 : 2.0)) {
          p.hitSet.add(e);
          this._dealAoEDamage(e.pos, 2.2, p.dmg, this.currentRanger.color, true);
        }
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update transient 3D VFX meshes
    for (let i = this.vfxMeshes.length - 1; i >= 0; i--) {
      const v = this.vfxMeshes[i];
      v.life -= dt;
      if (v.life <= 0) {
        this.scene.remove(v.mesh);
        this.vfxMeshes.splice(i, 1);
        continue;
      }
      const ratio = v.life / v.maxLife;
      if (v.mesh.material) {
        v.mesh.material.opacity = ratio;
      }
      if (v.scaleRate) {
        v.mesh.scale.multiplyScalar(1 + dt * v.scaleRate);
      }
      if (v.spinY) {
        v.mesh.rotation.y += dt * v.spinY;
      }
    }

    // Update ambient falling sakura petals / Sanzu embers
    for (const p of this.ambientParticles) {
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 1.5;
      p.mesh.rotation.y += dt * 1.2;
      if (p.mesh.position.y < 0.1) {
        p.mesh.position.y = 14;
        p.mesh.position.x = p.bounds.minX + Math.random() * (p.bounds.maxX - p.bounds.minX);
        p.mesh.position.z = p.bounds.minZ + Math.random() * (p.bounds.maxZ - p.bounds.minZ);
      }
    }
  }

  _updateCamera(dt = 0) {
    const delta = Math.max(0, dt);
    const targetDist = this.isMegazord ? 14.5 : this.camDist;
    const lookHeight = this.isMegazord ? 3.8 : 1.35;

    if (this.cameraManualTimer > 0) {
      this.cameraManualTimer = Math.max(0, this.cameraManualTimer - delta);
    }
    // Keep a third-person chase view behind the Ranger when movement stops. During
    // movement we hold the orbit steady so camera-relative joystick input won't spiral.
    if (!this.playerMoving && this.cameraManualTimer <= 0) {
      const visibleYaw = this.playerRig?.rotation.y ?? this.playerYaw;
      const targetYaw = visibleYaw - Math.PI;
      const difference = Math.atan2(Math.sin(targetYaw - this.camYaw), Math.cos(targetYaw - this.camYaw));
      this.camYaw += difference * (delta > 0 ? 1 - Math.exp(-3.6 * delta) : 1);
    }

    const offsetX = Math.sin(this.camYaw) * Math.cos(this.camPitch) * targetDist;
    const offsetY = Math.sin(this.camPitch) * targetDist;
    const offsetZ = Math.cos(this.camYaw) * Math.cos(this.camPitch) * targetDist;
    const desiredPos = this.cameraDesiredPosition.set(
      this.playerPos.x + offsetX,
      this.playerPos.y + lookHeight + offsetY,
      this.playerPos.z + offsetZ
    );

    // Keep the local shadow frustum centered on the Ranger as they explore the long map.
    if (this.directionalLight) {
      this.directionalLight.position.set(this.playerPos.x + 14, 26, this.playerPos.z + 16);
      this.directionalLight.target.position.set(this.playerPos.x, 0, this.playerPos.z);
    }

    if (delta > 0) {
      this.camera.position.lerp(desiredPos, 1 - Math.exp(-12 * delta));
    } else {
      this.camera.position.copy(desiredPos);
    }
    this.camera.lookAt(
      this.playerPos.x,
      this.playerPos.y + lookHeight,
      this.playerPos.z
    );
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SamuraiSimulatorGame();
});
