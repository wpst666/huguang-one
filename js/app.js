import { updateVillaLighting } from './world/unifiedVillaInterior.js';
import { updateOutdoorAssets } from './world/outdoorAssets.js';
import { LeisureRealm } from './world/leisureRealm.js';
import { configureColorCompression, textureCompressionState } from './core/colorCompression.js';
import { GpuFrameTimer } from './core/gpuFrameTimer.js';
import { CommunityBenchBatch } from './core/communityBenchBatch.js';
import { WALK_ROUTES } from './world/physicsSurfaces.js';
import { geometryCleanup } from './core/kit.js';
import { finalizeFacilityColliders, facilityJobs, publicFacilityAudit, repairFacilityPlacements, FACILITY_RELOCATIONS, publicFacilitySpots } from './world/publicFacilities.js';
import { facilityActivities } from './world/facilityActivities.js';
import { WalkMinimap } from './ui/walkMinimap.js';
import { buildOuterContext } from './world/outerContext.js';
import { MinimalNavigation } from './ui/navigation.js';
import { FloorIsolation } from './interaction/floorIsolation.js';
import { villaAssetState, villaFurnitureReady, preloadVillaFurniture } from './world/villaFurnitureAssets.js';
import { villaSchema } from './data/villaInteriorSchema.js';
import { AnimalLife } from './people/animalLife.js';
import { IndoorLife } from './people/indoorLife.js';
import { CommunityPeople } from './people/communityPeople.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BUILDINGS, CLUB_POOL, CLUBHOUSE, SUN_DIRECTION, TYPE_META } from './data/community.js';
import { SITE_FACILITIES, validateSiteLayout, SITE_FOOTPRINTS, PLANT_RECORDS, LANDSCAPE_RECORDS } from './config/siteLayout.js';
import { shopProfile, mountShopServices } from './ui/shopServices.js';
import { productsForShop, shopStatus } from './data/shopCommerce.js';
import { buildShopInterior } from './shop/ShopInterior.js';
import { ShopWalk } from './shop/ShopWalk.js';
import { ShopSession } from './shop/ShopSession.js';
import { walkAudit, WALK_PATHS } from './config/pedestrian.js';
import { entranceAudit } from './world/entrance.js';
import { createEnvironment } from './core/env.js';
import { createWorldMaterials } from './core/materials.js';
import { CameraRig } from './core/cameraRig.js';
import { SPATIAL } from './config/spatial.js';
import { beginPlanning, planningReport, registerRetainedLandscape } from './config/planningRegistry.js';
import { SPACE_OWNERS } from './config/spaceOwnership.js';
import { buildOutdoorAssets, resetOutdoorAssets } from './world/outdoorAssets.js';
import { buildV7Garden } from './world/v7Garden.js';
import { estateLandscapeReport } from './world/estateLandscape.js';
import { createOverviewBatch } from './core/overviewBatch.js';
import { commerce } from './shop/CommerceStore.js';
import { productCacheState } from './shop/ShopProducts.js';
import { buildTerrain } from './world/terrain.js';
import { buildRoads } from './world/roads.js';
import { buildSiteUpgrade } from './world/siteUpgrade.js';
import { buildGarden } from './world/garden.js';
import { buildEntrance } from './world/entrance.js';
import { buildCommunityEnvironment } from './world/communityEnvironment.js';
import { buildUrbanDistrict } from './world/plannedDistrict.js';
import { buildLakesidePark } from './world/lakesidePark.js';
import { buildLakesideZones } from './world/lakesideZones.js';
import { buildV6Landscape } from './world/v6Landscape.js';
import { buildCommunity, setVillaDimmed } from './world/community.js';
import { createExteriorOverview, exteriorPlan, updateVillaExteriors, ensureExteriorDetail, exteriorGeometryAudit, exteriorAudit, exteriorCollisionBoxes } from './world/villaExteriors.js';
import { buildProps } from './world/props.js';
import { createSite } from './world/site.js';
import { Picker } from './interaction/picker.js';
import { SandboxModel } from './interaction/selection.js';
import { FloorExploder } from './interaction/floors.js';
import { WalkController } from './interaction/walk.js';
import { InteriorWalker } from './interaction/interiorWalker.js';
import { buildInteriorWalk } from './world/interiorWalk.js';
import { InteriorOverlay } from './world/interior.js';
import { floorPlanFor } from './data/interiors.js';
import { styleIndexOf, styleNameOf } from './data/styles.js';
import { store } from './data/store.js';
import { DecisionPanels } from './ui/decisionPanels.js';
import { AnalysisPanel } from './ui/analysisPanel.js';
import { buildingLabelTexture } from './core/textures.js';
import { EnvironmentPanel } from './ui/environmentPanel.js';
import { WeatherPanel } from './ui/weatherPanel.js';
import { StatsPanel } from './ui/statsPanel.js';
import { fetchWeather } from './features/weather.js';
import { RealtimeClient } from './features/realtime.js';
import { DayNightController } from './features/daynight.js';
import { SnowSystem } from './world/snow.js';
import { lakeVisibility } from './features/analysis/views.js';
import { pathDistances, routeToFacility } from './features/analysis/distances.js';
import { zonePolygons } from './features/analysis/zones.js';
import { dateToDayOfYear, effectiveSunHours, seasonForDate, seasonOf, shadowCoverage, solarPosition, setProjectGeo, PROJECT_GEO, sunriseSunset, } from './features/analysis/solar.js';
import { TOUR_STOPS } from './data/tour.js';
import { buildPlots } from './world/plots.js';
import { buildClubhouse } from './world/clubhouse.js';
import { buildAmenities } from './world/amenities.js';
import { buildLuxury } from './world/luxury.js';
import { mergeStaticDeep, mergeStaticTree } from './core/mergeStatic.js';
import { getColliders } from './world/colliders.js';
import { Hud } from './ui/hud.js';
import { mountMasterplan } from './ui/masterplan.js';
import { clamp } from './core/utils.js';
const OVERVIEW_POS = new THREE.Vector3(75, 770, 190);
const OVERVIEW_TARGET = new THREE.Vector3(-28, 4, -8);
/** 统一从东南方向看，夕照落在南立面，湖面退到建筑之后 */
const VIEW_DIR = new THREE.Vector3(0.66, 0.82, 0.58).normalize();
function frame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}
export class SandboxApp {
    canvas;
    renderer;
    interiorShadowWasEnabled = null;
    interiorPixelRatio = null;
    interiorPropsVisible = null;
    interiorVisibility = [];
    interiorEnvironment = null;
    interiorFog = null;
    minimap;
    scene = new THREE.Scene();
    camera;
    controls;
    rig;
    model = new SandboxModel();
    hud;
    decision;
    envPanel;
    weatherPanel;
    statsPanel;
    navigation;
    quality = 'high';
    lastRenderedAt = 0;
    weatherMode = 'real';
    weatherData = null;
    realtime = null;
    labelState = new Map();
    shadowTimer = 0;
    autoWeatherCursor = 0;
    lastAutoWeatherHour = -1;
    loadStarted = performance.now();
    loadMs = 0;
    lastPerf = { fps: 0, calls: 0, triangles: 0 };
    frameStats = { updateMs: 0, renderMs: 0, totalMs: 0, samples: 0, maxUpdateMs: 0, maxRenderMs: 0 };
    apiBase = '/api';
    dayNight = null;
    snow = null;
    propsGroup = null;
    envTimer = 0;
    compareGroup = new THREE.Group();
    routeGroup = new THREE.Group();
    zoneGroup = new THREE.Group();
    picker;
    floors = new FloorExploder();
    lastTime = performance.now();
    raycasterPointer = new THREE.Vector2();
    community;
    exteriorOverview = null;
    gpuTimer = null;
    benchBatch = null;
    overviewBatch = null;
    communityEnv;
    urbanDistrict;
    lakesidePark;
    lakesideZones;
    villas = new Map();
    lake = [];
    leisure;
    walk;
    people;
    indoorLife;
    animals;
    interiorWalker;
    interiorBuild = null;
    interiorRoom = null;
    stairState = '';
    playSpots = [];
    extraNoGo = [];
    interiorEntry = { x: 0, z: 0 };
    env;
    outerContext;
    interiorEnvRotation = new THREE.Euler();
    shopEnvRotation = new THREE.Euler();
    sunHour = 12;
    labelsOn = true;
    sunSeason = 'summer';
    sunDate = '2026-06-21';
    sunMarker = null;
    sunPath = null;
    sunPathKey = null;
    touring = false;
    tourIndex = 0;
    tourPlaying = false;
    tourTimer = 0;
    overlay = new InteriorOverlay();
    floorIsolation;
    savedView = null;
    interior = { buildingId: null, floor: null, unit: null, room: null, hidden: [], lifted: null, liftedY: 0 };
    selectionRing;
    facilityOutline = null;
    facilityCard = null;
    shopActive = false;
    shopWalk;
    shopSession = null;
    shopInterior = null;
    shopVisibility = [];
    shopSavedView = null;
    shopEnvironment = null;
    shopBackground = null;
    shopExposure = 1;
    shopFog = null;
    waterOffsets = [];
    waterMaterials = [];
    pointerDirty = false;
    pointerClient = { x: 0, y: 0 };
    pointerInside = false;
    downAt = null;
    statsTimer = 0;
    statsFrames = 0;
    elapsed = 0;
    ready = false;
    consoleErrors = [];
    constructor(canvas) {
        this.canvas = canvas;
        this.renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: false,
            powerPreference: 'high-performance',
            alpha: false,
        });
        // 先按低画质分配缓冲，避免普通笔记本在首次加载时就申请高清显存。
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(window.innerWidth, window.innerHeight, false);
        this.renderer.shadowMap.enabled = false;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.info.autoReset = false;
        this.renderer.shadowMap.autoUpdate = false;
        this.camera = new THREE.PerspectiveCamera(37, window.innerWidth / window.innerHeight, 0.6, 2600);
        this.camera.position.copy(OVERVIEW_POS);
        this.controls = new OrbitControls(this.camera, canvas);
        this.controls.target.copy(OVERVIEW_TARGET);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.055;
        this.controls.rotateSpeed = 0.5;
        this.controls.zoomSpeed = 0.9;
        this.controls.panSpeed = 0.6;
        this.controls.screenSpacePanning = false;
        this.controls.minDistance = 26;
        this.controls.maxDistance = 940;
        this.controls.minPolarAngle = 0.1;
        this.controls.maxPolarAngle = 1.28;
        this.controls.update();
        this.rig = new CameraRig(this.camera, this.controls);
        this.hud = new Hud({
            onFilter: (filter) => this.setFilter(filter),
            onClearFilter: () => this.clearFilter(),
            onOverview: () => this.resetView(),
            onExplode: () => this.toggleExplode(),
            onInspect: () => void this.runInspection(),
            onFloor: (floor) => this.enterFloor(floor),
            onUnit: (unitId) => this.selectUnit(unitId),
            onRoom: (name) => this.highlightRoom(name),
            onPlanBack: () => this.exitInterior(),
            onWalk: () => this.toggleWalk(),
            onWalkMode: (mode) => this.walk.setMode(mode),
            onInterior: () => this.enterInterior(this.interior.room),
            onInteriorView: (mode) => this.setInteriorView(mode),
            onLeaveHouse: () => this.leaveHouseToWalk(),
            onSalesUnit: () => undefined,
            onLoanChange: () => this.updateLoan(),
            onSalesClose: () => undefined,
            onSunTime: (hour) => this.setSunHour(hour),
            onSunSeason: (season) => this.setSunSeason(season),
            onSunDate: (date) => this.setSunDate(date),
            onSunShadow: () => this.computeShadow(),
            onSunQuick: (hour) => this.setSunHour(hour),
            onLabels: () => this.toggleLabels(),
            onSunClose: () => this.hud.hideSun(),
            onTourPrev: () => this.tourStep(-1),
            onTourNext: () => this.tourStep(1),
            onTourPlay: () => this.toggleTour(),
            onTourExit: () => this.stopTour(),
            onShare: () => this.shareView(),
        });
        this.decision = new DecisionPanels({
            onLocate: (id) => this.selectBuilding(id, true),
            onCompareChange: (ids) => this.highlightCompare(ids),
            onToast: (message) => this.hud.toast(message),
        });
        new AnalysisPanel({
            onView: (id) => {
                const record = store.building(id);
                if (!record)
                    throw new Error(`unknown building ${id}`);
                return lakeVisibility(record);
            },
            onFacilityList: (id) => {
                const record = store.building(id);
                return record ? pathDistances(record) : [];
            },
            onRoute: (id, facilityId) => this.drawRoute(id, facilityId),
            onClearRoute: () => this.clearRoute(),
            onZones: (visible) => this.setZonesVisible(visible),
            onShadow: (id) => this.shadowTextFor(id),
            onSelectedId: () => this.model.selectedId,
            onToast: (message) => this.hud.toast(message),
        });
        this.floorIsolation = new FloorIsolation(this.scene, this.renderer);
        this.buildWorld();
        mountMasterplan((id) => this.selectBuilding(id, true));
        this.dayNight = new DayNightController({
            camera: this.camera,
            scene: this.scene,
            renderer: this.renderer,
            env: this.env,
            villas: [...this.villas.values()],
            waterMaterials: this.waterMaterials,
            lampHeadMaterial: this.propsGroup?.userData.lampHeadMaterial,
            lamps: this.propsGroup?.userData.lamps,
            extraSpots: [...this.communityEnv.lightSpots, ...this.urbanDistrict.lightSpots, ...this.lakesidePark.lightSpots, ...this.lakesideZones.lightSpots],
        });
        const now = new Date();
        const beijing = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
        const part = (key) => beijing.find(p => p.type === key).value;
        this.sunDate = part('year') + '-' + part('month') + '-' + part('day');
        this.sunHour = Number(part('hour')) + Number(part('minute')) / 60;
        this.dayNight.setDate(this.sunDate);
        this.dayNight.setHour(this.sunHour);
        this.dayNight.setAuto(true);
        this.hud.setSunDate(this.sunDate);
        this.hud.setSunHour(this.sunHour);
        this.snow = new SnowSystem(this.scene, [...this.villas.values()], this.propsGroup ?? undefined);
        this.snow.setToast((message) => this.hud.toast(message));
        this.envPanel = new EnvironmentPanel({
            onBack: () => {
                this.envPanel.close();
                this.weatherPanel.open();
            },
            onHour: (hour) => this.setEnvHour(hour),
            onWeather: (weather) => this.setEnvWeather(weather),
            onAuto: (auto) => this.setEnvAuto(auto),
            onLights: (enabled) => this.setEnvLights(enabled),
        });
        this.envPanel.setState(this.dayNight.state());
        document.getElementById('btnSnowReset')?.addEventListener('click', () => this.clearSnowmen());
        this.apiBase = window.location.port === '5173' ? 'http://127.0.0.1:5174/api' : '/api';
        this.weatherPanel = new WeatherPanel({
            onRefresh: (force) => void this.loadWeather(force),
            onReal: () => {
                this.weatherMode = 'real';
                this.weatherPanel.setMode('real');
                this.envPanel.close();
                void this.loadWeather(false);
            },
            onSimulate: () => {
                this.weatherMode = 'sim';
                this.weatherPanel.setMode('sim');
                this.weatherPanel.close();
                this.envPanel.open();
                this.hud.toast('已进入模拟天气，可在环境面板切换');
            },
            onPreview: (kind, date, hour) => this.previewWeather(kind, date, hour),
        });
        this.statsPanel = new StatsPanel(this.apiBase);
        this.weatherPanel.setMode('real');
        void this.loadWeather(false);
        window.setInterval(() => void this.loadWeather(false), 3_600_000);
        if ('BroadcastChannel' in window) {
            this.weatherChannel = new BroadcastChannel('huguang-weather');
            this.weatherChannel.onmessage = () => void this.syncWeatherLocation();
        }
        void this.syncWeatherLocation();
        window.setInterval(() => void this.syncWeatherLocation(), 15000);
        window.addEventListener('focus', () => void this.syncWeatherLocation());
        window.setInterval(() => { if (this.weatherMode === 'real' && !this.dayNight?.state().auto)
            this.syncLocalClock(); }, 60000);
        store.subscribe(() => this.onStoreChanged());
        /* Static Pages uses the published building catalog. */
        
        const wsBase = window.location.port === '5173'
            ? 'ws://127.0.0.1:5174/ws'
            : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;
        this.realtime = new RealtimeClient(wsBase, {
            onSnapshot: (buildings, version) => store.applySnapshot(buildings, version),
            onPatch: (patch) => store.applyRealtimePatch(patch),
            onState: (state) => this.hud.setSyncState(state),
        });
        
        this.picker = new Picker(this.camera, this.community.pickMeshes);
        this.bindEvents();
        finalizeFacilityColliders();
        this.walk = new WalkController({
            scene: this.scene,
            camera: this.camera,
            dom: this.canvas,
            lake: this.lake,
            colliders: this.buildColliders(),
            noGoRects: [
                {
                    x: CLUB_POOL.x,
                    z: CLUB_POOL.z,
                    hw: CLUB_POOL.w / 2 + 0.5,
                    hd: CLUB_POOL.d / 2 + 0.5,
                },
                { x: 160, z: -173, hw: 6.2, hd: 15.2 },
                ...this.extraNoGo,
            ],
            spots: [
                ...facilityActivities(this.lakesideZones, this.lake), ...this.leisure.spots,
                ...this.makeDoorSpots(),
                ...this.playSpots.map((s) => ({
                    kind: s.kind,
                    x: s.x,
                    z: s.z,
                    dx: s.dx,
                    dz: s.dz,
                    length: s.length,
                    label: s.label,
                })),
            ],
            onSpot: (spot) => this.onWalkSpot(spot),
            onNearSpot: (spot) => this.hud.setWalkPrompt(spot ? (this.walk?.busy ? spot.label : `<b>F</b> ${spot.label.replace(/\s*·\s*F\s*/g, ' · ')}`) : null),
            onExit: () => this.onWalkExit(),
            onMode: (mode) => this.hud.setWalkMode(mode),
        });
        this.scene.add(this.walk.group);
        this.people = new CommunityPeople({ lake: this.lake, colliders: this.buildColliders(), extraNoGo: [...this.extraNoGo, { x: CLUB_POOL.x, z: CLUB_POOL.z, hw: CLUB_POOL.w / 2, hd: CLUB_POOL.d / 2 }], playSpots: publicFacilitySpots().filter(s => s.kind === 'swing' || s.kind === 'slide').map(s => ({ ...s, height: s.kind === 'slide' ? s.path?.[0].y : .72, curve: s.path?.map(p => [p.x, p.y, p.z]) })), parkPath: this.lakesidePark.categories.path, benches: [...this.lakesidePark.objects, ...this.lakesideZones.objects] });
        this.scene.add(this.people.group);
        this.animals = new AnimalLife(this.lake, this.people.nav);
        this.scene.add(this.animals.group);
        this.indoorLife = new IndoorLife([...this.villas.values()]);
        this.indoorLife.registerShops(SITE_FACILITIES);
        this.people.onVisit = (id, shop, model, enter) => this.indoorLife.visit(id, shop, model, enter);
        let observeIndex = 0;
        this.people.onObserve = () => { const focus = this.indoorLife.observe(observeIndex++); if (focus) {
            if (this.shopActive)
                this.shopWalk.setPose(focus.x, focus.z, focus.yaw);
            else if (this.interiorWalker.active)
                this.interiorWalker.teleport(focus.x, focus.z, focus.yaw + (this.model.selected?.rotation ?? 0));
            else if (this.floorIsolation.active && this.overlay.activeBuild) {
                const g = this.overlay.activeBuild.group;
                this.rig.snap(g.localToWorld(new THREE.Vector3(focus.x, 3.5, focus.z + 3)), g.localToWorld(new THREE.Vector3(focus.target[0], 1.0, focus.target[1])));
            }
        }
        else if (this.shopActive || this.interiorWalker.active || this.floorIsolation.active)
            this.hud.toast('当前空间暂无合适观察位置，可沿通道靠近人物');
        else
            this.people.onRegion?.('plaza'); };
        this.people.onDay = () => { this.setEnvAuto(false); this.setEnvHour(10); this.setEnvWeather('clear'); };
        this.people.onRegion = (region) => { const locations = { plaza: [5, 88], lake: [-106, 113], children: [150, -92], senior: [150, 0], sports: [150, -48], gate: [35, -193], commercial: [-247, -219] }; const p = locations[region]; if (p) {
            if (this.shopActive)
                this.exitShop();
            if (this.interiorWalker.active)
                this.exitInteriorWalk();
            this.rig.snap(new THREE.Vector3(p[0] + 18, 14, p[1] + 20), new THREE.Vector3(p[0], 1, p[1]));
        } };
        this.people.groundAt = (x, z, y) => this.walk.groundAt(x, z, y);
        this.interiorWalker = new InteriorWalker(this.camera, this.canvas);
        this.minimap = new WalkMinimap(this.walk, this.interiorWalker, this.lake, () => this.interiorBuild);
        this.interiorWalker.npcBlocked = (x, z) => this.indoorLife.blocksPlayer(x, z);
        this.walk.npcBlocked = (x, z) => this.people.blocksPlayer(x, z);
        this.shopWalk = new ShopWalk(this.canvas, this.camera, (product, placement) => this.shopSession?.selectProduct(product, placement), () => this.exitShop());
        this.shopWalk.npcBlocked = (x, z) => this.indoorLife.blocksPlayer(x, z);
        this.renderer.shadowMap.needsUpdate = true;
        this.setupMobileControls();
        this.navigation = new MinimalNavigation({ quality: q => this.setQuality(q), walk: mode => { if (this.shopActive) {
                if (this.shopWalk.mode !== mode)
                    this.shopWalk.toggleView();
            }
            else if (this.interiorWalker.active)
                this.setInteriorView(mode);
            else if (this.walk.active)
                this.walk.setMode(mode);
            else
                this.enterWalk(mode); }, enabled: on => { this.people.enabled = on; this.indoorLife.setEnabled(on); }, day: () => this.people.onDay?.(), observe: () => this.people.onObserve?.(), region: id => this.people.onRegion?.(id), compare: () => this.decision.openCompare(), overview: () => { if (this.shopActive)
                this.exitShop(); if (this.walk.active)
                this.walk.exit(); this.resetView(); } });
        this.setQuality(window.matchMedia('(pointer: coarse)').matches ? 'low' : 'medium', false);
        this.people.onDay?.();
    }
    setupMobileControls() {
        const joystick = document.getElementById('joystick');
        const knob = document.getElementById('joystickKnob');
        if (!joystick || !knob)
            return;
        let active = false;
        const update = (event) => {
            if (!active || !this.walk)
                return;
            const rect = joystick.getBoundingClientRect();
            const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
            const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
            const length = Math.hypot(dx, dy);
            const nx = length > 1 ? dx / length : dx;
            const ny = length > 1 ? dy / length : dy;
            knob.style.transform = `translate(${nx * 30}px, ${ny * 30}px)`;
            if (this.walk?.active)
                this.walk.setVirtualDirection(nx, ny);
            else if (this.interiorWalker?.active)
                this.interiorWalker.setVirtualDirection(nx, ny);
        };
        joystick.addEventListener('pointerdown', (event) => {
            active = true;
            joystick.setPointerCapture(event.pointerId);
            update(event);
        });
        joystick.addEventListener('pointermove', (event) => update(event));
        const stop = () => {
            active = false;
            knob.style.transform = 'translate(0, 0)';
            this.walk?.setVirtualDirection(0, 0);
            this.interiorWalker?.setVirtualDirection(0, 0);
        };
        joystick.addEventListener('pointerup', stop);
        joystick.addEventListener('pointercancel', stop);
        document.querySelectorAll('#touchActions [data-touch]').forEach((button) => {
            button.addEventListener('click', () => {
                const type = button.dataset.touch;
                const code = type === 'view' ? 'KeyV' : type === 'action' ? 'KeyF' : 'Escape';
                window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code === 'Escape' ? 'Escape' : '' }));
            });
        });
    }
    setQuality(mode, notify = true) {
        this.quality = mode;
        this.people?.setQuality(mode);
        this.navigation?.setQuality(mode);
        const pixelBudget = mode === 'medium' ? 1_600_000 : 900_000;
        const ratio = mode === 'high'
            ? Math.min(window.devicePixelRatio || 1, 2)
            : Math.max(0.55, Math.min(window.devicePixelRatio || 1, mode === 'medium' ? 1.1 : 1, Math.sqrt(pixelBudget / Math.max(1, window.innerWidth * window.innerHeight))));
        const indoors = !!this.interiorWalker?.active;
        if (this.interiorPixelRatio !== null)
            this.interiorPixelRatio = ratio;
        if (this.interiorShadowWasEnabled !== null)
            this.interiorShadowWasEnabled = mode !== 'low';
        this.floorIsolation?.setShadowOnRestore(mode !== 'low');
        this.renderer.setPixelRatio(indoors ? Math.min(ratio, .75) : ratio);
        this.renderer.shadowMap.enabled = (indoors || !this.floorIsolation?.active) && mode !== 'low';
        this.env.sun.shadow.mapSize.set(mode === 'high' ? 2048 : 1024, mode === 'high' ? 2048 : 1024);
        this.renderer.shadowMap.needsUpdate = true;
        document.body.dataset.quality = mode;
        const labels = { high: '高清', medium: '均衡', low: '流畅' };
        this.onResize();
        if (notify) {
            this.hud.toast(`画质：${labels[mode]}`, 1600);
        }
    }
    makeDoorSpots() {
        const out = [];
        for (const b of BUILDINGS) {
            const c = Math.cos(b.rotation), s = Math.sin(b.rotation);
            for (const e of exteriorPlan(b.id).entries) {
                const lx = e.x + e.nx * 1.8, lz = e.z + e.nz * 1.8;
                out.push({ kind: 'door', x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c, dx: e.nx * c + e.nz * s, dz: -e.nx * s + e.nz * c, length: 0, label: '进入 ' + b.id + ' ' + e.unit, buildingId: b.id, unitId: e.unit });
            }
        }
        return out;
    }
    buildColliders() {
        const footprint = {
            A: [18, 14],
            B: [15, 12],
            C: [13, 11],
        };
        const list = [...getColliders(), ...BUILDINGS.map((b) => ({
                x: b.x,
                z: b.z,
                hw: footprint[b.type][0] / 2 + 0.3,
                hd: footprint[b.type][1] / 2 + 0.3,
                rot: b.rotation,
            }))];
        list.push({
            x: CLUBHOUSE.x,
            z: CLUBHOUSE.z,
            hw: CLUBHOUSE.w / 2 + 0.3,
            hd: CLUBHOUSE.d / 2 + 0.3,
            rot: 0,
        });
        for (const building of BUILDINGS)
            list.push(...exteriorCollisionBoxes(building));
        for (const building of SITE_FACILITIES) {
            list.push({ x: building.x, z: building.z, hw: building.w / 2 + 0.25, hd: building.d / 2 + 0.25, rot: 0 });
        }
        return list;
    }
    // ------------------------------------------------------------------ 构建
    buildWorld() {
        beginPlanning();
        resetOutdoorAssets();
        this.hud.setLoading(0.08, '生成地形与湖面…');
        this.env = createEnvironment(this.scene, this.renderer, new THREE.Vector3(...SUN_DIRECTION));
        this.sunMarker = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe2a8, fog: false }));
        this.sunMarker.frustumCulled = false;
        this.scene.add(this.sunMarker);
        this.sunPath = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.32, fog: false }));
        this.sunPath.frustumCulled = false;
        this.scene.add(this.sunPath);
        const materials = createWorldMaterials();
        this.hud.setLoading(0.22, '塑造湖岸与滨水步道…');
        const terrain = buildTerrain(materials);
        this.lake = terrain.lake;
        this.scene.add(terrain.group);
        this.outerContext = buildOuterContext();
        this.scene.add(this.outerContext.group);
        this.waterMaterials.push(terrain.waterMaterial);
        this.waterOffsets.push(terrain.waterNormalMap);
        this.hud.setLoading(0.34, '铺设道路与入户车道…');
        const roads = buildRoads(materials);
        this.scene.add(roads);
        this.hud.setLoading(0.44, '构建中央园林…');
        const garden = buildGarden(materials);
        this.scene.add(garden.group);
        this.waterMaterials.push(...garden.waterMaterials);
        for (const mat of garden.waterMaterials) {
            if (mat.normalMap)
                this.waterOffsets.push(mat.normalMap);
        }
        this.hud.setLoading(0.54, '搭建社区入口…');
        const entrance = buildEntrance(materials);
        this.scene.add(entrance.group);
        this.hud.setLoading(0.60, '建设商业中心与生活配套…');
        this.communityEnv = buildCommunityEnvironment(materials);
        this.scene.add(this.communityEnv.group);
        this.hud.setLoading(0.63, '建设环湖公园、商业街与公共服务…');
        this.urbanDistrict = buildUrbanDistrict(materials);
        this.scene.add(this.urbanDistrict.group);
        this.hud.setLoading(0.65, '重建环湖公园与滨水步道…');
        this.lakesidePark = buildLakesidePark(materials);
        this.scene.add(this.lakesidePark.group);
        this.hud.setLoading(0.64, '建造四岸儿童/健身/娱乐/游船…');
        this.lakesideZones = buildLakesideZones(materials);
        this.scene.add(this.lakesideZones.group);
        const v6Landscape = buildV6Landscape(materials);
        this.scene.add(v6Landscape.group);
        this.lakesideZones.categories.labels.add(v6Landscape.labels);
        this.lakesideZones.places.push(...v6Landscape.places);
        this.lakesideZones.pickTargets.push(...v6Landscape.pickTargets);
        this.lakesideZones.lightSpots.push(...v6Landscape.lightSpots);
        this.hud.setLoading(0.66, '完善外围道路、绿廊和湖面景观…');
        const siteUpgrade = buildSiteUpgrade(materials, terrain.lake);
        this.scene.add(siteUpgrade);
        this.hud.setLoading(0.66, '建造 16 栋别墅…');
        this.community = buildCommunity();
        this.scene.add(this.community.group);
        for (const villa of this.community.villas)
            this.villas.set(villa.data.id, villa);
        this.hud.setLoading(0.73, '校核16栋独立外立面与楼层基准…');
        this.hud.setLoading(0.76, '围合私家花园…');
        const plots = buildPlots(materials);
        this.scene.add(plots);
        this.hud.setLoading(0.8, '建造社区会所与泳池…');
        const clubhouse = buildClubhouse(materials);
        this.scene.add(clubhouse);
        this.hud.setLoading(0.84, '布置活动场与社区小件…');
        const amenities = buildAmenities(materials);
        this.scene.add(amenities.group);
        this.playSpots = amenities.spots;
        this.hud.setLoading(0.88, '布置私家泳池与网球场…');
        const luxury = buildLuxury(materials);
        this.scene.add(luxury.group);
        this.extraNoGo.push(...luxury.noGo);
        this.hud.setLoading(0.9, '营造完整庭园、林荫步道与商业景观…');
        registerRetainedLandscape([...this.lakesidePark.objects, ...this.lakesideZones.objects]);
        this.leisure = new LeisureRealm();
        this.scene.add(this.leisure.group);
        const estateLandscape = buildV7Garden(materials);
        this.urbanDistrict.categories.park.add(estateLandscape.group);
        this.urbanDistrict.places.push(...estateLandscape.places);
        this.urbanDistrict.pickTargets.push(...estateLandscape.places.map(p => p.pick));
        this.urbanDistrict.lightSpots.push(...estateLandscape.lightSpots);
        this.hud.setLoading(0.82, '栽种树木与布置环境…');
        const site = createSite(terrain.lake);
        const propsGroup = buildProps(materials, site, entrance.parkingSpots);
        this.propsGroup = propsGroup;
        this.scene.add(propsGroup);
        repairFacilityPlacements(this.lake, [...this.lakesidePark.objects, ...this.lakesideZones.objects]);
        this.scene.add(buildOutdoorAssets(materials));
        // 静态合并：在保持分类组、楼层组、点击对象和动态对象不变的前提下，
        // 把同组同材质静态 Mesh 合并，优先压低 Draw Call。
        const protectedMeshes = new Set([
            ...this.lakesidePark.pickTargets,
            ...this.urbanDistrict.shopPicks.map((item) => item.pick),
            ...this.urbanDistrict.pickTargets,
            ...this.lakesideZones.pickTargets,
            ...v6Landscape.pickTargets,
        ]);
        for (const group of [
            garden.group,
            entrance.group,
            this.communityEnv.group,
            this.urbanDistrict.group,
            this.lakesidePark.group,
            v6Landscape.group,
            siteUpgrade,
            plots,
            clubhouse,
            amenities.group,
            luxury.group,
            propsGroup,
            roads,
        ]) {
            mergeStaticTree(group, protectedMeshes);
        }
        // 活动区只合并静态类别；游船/喷泉/转盘/健身转盘保持独立。
        for (const category of ['bridge', 'flowers', 'seating', 'lighting']) {
            mergeStaticTree(this.lakesideZones.categories[category], protectedMeshes);
        }
        // 深度合并：庭院、道路、商业/公服分类组、湖滨分类组。
        for (const group of [plots, luxury.group, roads, siteUpgrade, garden.group, entrance.group, clubhouse, amenities.group, propsGroup]) {
            mergeStaticDeep(group, protectedMeshes);
        }
        for (const group of [this.communityEnv.group, this.urbanDistrict.group, this.lakesidePark.group]) {
            for (const child of [...group.children]) {
                if (child instanceof THREE.Group)
                    mergeStaticDeep(child, protectedMeshes);
            }
        }
        mergeStaticDeep(v6Landscape.group, protectedMeshes);
        this.exteriorOverview = createExteriorOverview(this.community.group);
        this.overviewBatch = createOverviewBatch(this.community.villas.map(v => v.root), this.community.group);
        if (new URLSearchParams(location.search).get('benchBatch') !== 'off')
            this.benchBatch = new CommunityBenchBatch(this.scene);
        this.gpuTimer = new GpuFrameTimer(this.renderer);
        configureColorCompression(this.renderer);
        this.hud.setLoading(0.92, '校准镜头与光照…');
        this.createSelectionRing();
        this.applySun();
        this.scene.add(this.compareGroup);
        this.scene.add(this.routeGroup);
        this.scene.add(this.zoneGroup);
        this.hud.setLoading(1, '载入完成');
    }
    createSelectionRing() {
        const geo = new THREE.RingGeometry(13.2, 14.4, 96);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
            color: 0x7fd8e8,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            fog: false,
        });
        this.selectionRing = new THREE.Mesh(geo, mat);
        this.selectionRing.visible = false;
        this.selectionRing.renderOrder = 6;
        this.scene.add(this.selectionRing);
    }
    // ------------------------------------------------------------------ 事件
    bindEvents() {
        window.addEventListener('resize', () => this.onResize());
        const communityPanel = document.getElementById('communityPanel');
        const toggleCommunityPanel = () => {
            communityPanel?.classList.toggle('is-open');
            const open = communityPanel?.classList.contains('is-open') ?? false;
            communityPanel?.setAttribute('aria-hidden', open ? 'false' : 'true');
        };
        document.getElementById('btnCommunity')?.addEventListener('click', toggleCommunityPanel);
        document.getElementById('btnCommunityClose')?.addEventListener('click', () => {
            communityPanel?.classList.remove('is-open');
            communityPanel?.setAttribute('aria-hidden', 'true');
        });
        const parkPanel = document.getElementById('parkPanel');
        const toggleParkPanel = () => {
            parkPanel?.classList.toggle('is-open');
            const open = parkPanel?.classList.contains('is-open') ?? false;
            parkPanel?.setAttribute('aria-hidden', open ? 'false' : 'true');
        };
        document.getElementById('btnPark')?.addEventListener('click', toggleParkPanel);
        document.getElementById('btnParkClose')?.addEventListener('click', () => {
            parkPanel?.classList.remove('is-open');
            parkPanel?.setAttribute('aria-hidden', 'true');
        });
        document.querySelectorAll('[data-park-action]').forEach((button) => {
            button.addEventListener('click', () => {
                const action = button.dataset.parkAction;
                if (action)
                    this.toggleParkAction(action);
            });
        });
        document.querySelectorAll('[data-community]').forEach((input) => {
            input.addEventListener('change', () => {
                const key = input.dataset.community;
                const on = input.checked;
                if (key === 'commercial') {
                    this.communityEnv.setCategoryVisible('commercial', on);
                    this.communityEnv.setCategoryVisible('retail', on);
                    this.urbanDistrict.setCategoryVisible('commercial', on);
                }
                else if (key === 'park') {
                    this.urbanDistrict.setCategoryVisible('park', on);
                    this.communityEnv.setCategoryVisible('plaza', on);
                    this.lakesidePark.setCategoryVisible('path', on);
                    this.lakesidePark.setCategoryVisible('decks', on);
                    this.lakesidePark.setCategoryVisible('pavilion', on);
                    this.lakesidePark.setCategoryVisible('plaza', on);
                    this.lakesidePark.setCategoryVisible('ecology', on);
                    this.lakesidePark.setCategoryVisible('lighting', on);
                    this.lakesidePark.setCategoryVisible('labels', on);
                    for (const key of ['children', 'fitness', 'entertainment', 'water', 'bridge', 'flowers', 'seating', 'lighting', 'labels']) {
                        this.lakesideZones.setCategoryVisible(key, on);
                    }
                }
                else if (key === 'public') {
                    this.communityEnv.setCategoryVisible('service', on);
                    this.urbanDistrict.setCategoryVisible('public', on);
                }
                else if (key === 'sports') {
                    this.urbanDistrict.setCategoryVisible('sports', on);
                }
                else if (key === 'pet') {
                    this.urbanDistrict.setCategoryVisible('pet', on);
                }
                else if (key === 'roads') {
                    this.communityEnv.setCategoryVisible('roads', on);
                    this.communityEnv.setCategoryVisible('landscape', on);
                    this.communityEnv.setCategoryVisible('lighting', on);
                    this.urbanDistrict.setCategoryVisible('roads', on);
                    this.urbanDistrict.setCategoryVisible('landscape', on);
                    this.urbanDistrict.setCategoryVisible('lighting', on);
                }
            });
        });
        this.canvas.addEventListener('pointermove', (event) => {
            this.picker.setFromEvent(event, this.canvas);
            this.pointerClient.x = event.clientX;
            this.pointerClient.y = event.clientY;
            this.pointerInside = true;
            this.pointerDirty = true;
            this.raycasterPointer.set(this.picker.pointer.x, this.picker.pointer.y);
        });
        this.canvas.addEventListener('pointerleave', () => {
            this.pointerInside = false;
            this.pointerDirty = true;
        });
        this.canvas.addEventListener('pointerdown', (event) => {
            this.downAt = { x: event.clientX, y: event.clientY, t: performance.now() };
        });
        this.canvas.addEventListener('pointerup', (event) => {
            if (this.shopActive)
                return;
            const down = this.downAt;
            this.downAt = null;
            if (!down)
                return;
            const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
            if (moved > 7 || performance.now() - down.t > 700)
                return;
            if (this.walk?.active || this.interiorWalker?.active || this.touring)
                return;
            const parkAction = this.pickZoneAction(event);
            if (parkAction) {
                this.toggleParkAction(parkAction);
                const linked = this.lakesideZones.places.find(p => p.id === ({ carousel: 'park-children', fitness: 'park-fitness', fountain: 'park-fountain', boats: 'park-dock' }[parkAction]));
                if (linked)
                    this.focusZonePlace(linked);
                return;
            }
            // Resolve nearest visible facility using the existing pickers and focus handlers.
            const candidates = [];
            const zone = this.pickZonePlace(event);
            if (zone)
                candidates.push({ pick: zone.pick, run: () => this.focusZonePlace(zone) });
            const park = this.pickParkPlace(event);
            if (park)
                candidates.push({ pick: park.pick, run: () => this.focusParkPlace(park) });
            const shop = this.pickUrbanShop(event);
            if (shop)
                candidates.push({ pick: shop.pick, run: () => this.focusUrbanShop(shop) });
            const urban = this.pickUrbanPlace(event);
            if (urban)
                candidates.push({ pick: urban.pick, run: () => this.focusUrbanPlace(urban) });
            const place = this.pickCommunityPlace(event);
            if (place)
                candidates.push({ pick: place.pick, run: () => this.focusCommunityPlace(place) });
            const ray = new THREE.Raycaster();
            ray.setFromCamera(this.raycasterPointer, this.camera);
            const visible = (object) => { for (let p = object; p; p = p.parent)
                if (!p.visible)
                    return false; return true; };
            candidates.sort((a, b) => (ray.intersectObject(a.pick)[0]?.distance ?? Infinity) - (ray.intersectObject(b.pick)[0]?.distance ?? Infinity));
            const nearest = candidates.find(c => visible(c.pick));
            const villaDistance = ray.intersectObjects(this.community.pickMeshes, false)[0]?.distance ?? Infinity;
            if (nearest && (ray.intersectObject(nearest.pick)[0]?.distance ?? Infinity) < villaDistance) {
                nearest.run();
                return;
            }
            this.picker.setFromEvent(event, this.canvas);
            const id = this.picker.pick();
            if (id)
                this.selectBuilding(id);
            else if (this.model.selectedId)
                this.deselect();
        });
        window.addEventListener('keydown', (event) => {
            const target = event.target;
            if (event.key !== 'Escape' && target instanceof HTMLElement && (target.matches('input,textarea,select') || target.isContentEditable))
                return;
            if (this.shopActive) {
                if (event.key === 'Escape')
                    this.exitShop();
                return;
            }
            if (this.touring && event.key === 'Escape') {
                this.stopTour();
                return;
            }
            if (this.walk?.active) {
                if (event.code === 'KeyB') {
                    event.preventDefault();
                    this.buildSnowman();
                }
                else if (event.code === 'KeyG') {
                    event.preventDefault();
                    this.throwSnowball();
                }
                else if (event.code === 'KeyR') {
                    event.preventDefault();
                    this.clearSnowmen();
                }
                return;
            }
            if (this.interiorWalker?.active) {
                if (event.repeat && ['KeyF', 'KeyG', 'KeyV'].includes(event.code))
                    return;
                const target = event.target;
                if (target?.matches('input,textarea,select') || target?.isContentEditable)
                    return;
                if (event.key === 'Escape') {
                    event.preventDefault();
                    this.exitInteriorWalk();
                }
                else if (event.code === 'KeyF') {
                    if (this.nearHouseExit()) {
                        this.leaveHouseToWalk();
                    }
                    else if (this.interiorWalker.nearDoor) {
                        const state = this.interiorWalker.toggleNearestDoor();
                        this.hud.toast(state === 'open' ? '门已打开' : '门已关闭', 1200);
                    }
                    else if (this.interiorWalker.nearStair) {
                        this.changeInteriorFloor(1);
                    }
                }
                else if (event.code === 'KeyG') {
                    if (this.interiorWalker.nearStair)
                        this.changeInteriorFloor(-1);
                }
                else if (event.code === 'KeyV') {
                    this.setInteriorView(this.interiorWalker.mode === 'first' ? 'third' : 'first');
                }
                return;
            }
            if (event.key === 'Escape') {
                this.resetView();
            }
            else if (event.key >= '1' && event.key <= '3') {
                const type = ['A', 'B', 'C'][Number(event.key) - 1];
                this.setFilter(type);
            }
            else if (event.key === '0') {
                this.clearFilter();
            }
        });
        window.addEventListener('error', (event) => {
            this.consoleErrors.push(String(event.message));
        });
    }
    onResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height, false);
    }
    // ------------------------------------------------------------------ 选房
    selectBuilding(id, animate = true) {
        this.clearFacilityFocus();
        if (this.interiorWalker?.active)
            this.teardownInteriorWalk();
        if (this.interior.buildingId) {
            this.restoreInterior();
            this.hud.hidePlan();
        }
        const villa = this.villas.get(id);
        if (!villa)
            return;
        const building = villa.data;
        if (this.floors.current && this.floors.current !== villa) {
            this.floors.resetImmediate();
            this.hud.setExplodeState(false);
        }
        if (this.model.filter !== 'ALL' && building.type !== this.model.filter) {
            this.model.setFilter('ALL');
            this.hud.setFilterActive('ALL');
            this.hud.setFilterNote(`当前显示全部 ${BUILDINGS.length} 栋`);
        }
        this.model.select(id);
        this.model.hover(null);
        this.hud.hideTooltip();
        this.applySelectionVisuals();
        this.hud.showBuilding(building, this.floors.exploded);
        this.decision.onSelection(store.building(building.id) ?? null);
        this.updateLoan();
        this.applySun();
        const view = this.focusView(building);
        if (animate)
            this.rig.flyTo(view.position, view.target, 1.5);
        else
            this.rig.snap(view.position, view.target);
    }
    deselect() {
        this.decision.onSelection(null);
        if (this.interiorWalker?.active)
            this.teardownInteriorWalk();
        if (this.interior.buildingId) {
            this.restoreInterior();
            this.hud.hidePlan();
        }
        this.model.select(null);
        this.floors.resetImmediate();
        this.hud.hideBuilding();
        this.hud.hideSales();
        this.hud.setExplodeState(false);
        this.applySelectionVisuals();
    }
    focusView(b) {
        const dist = b.type === 'A' ? 38 : b.type === 'B' ? 33 : 30;
        const position = new THREE.Vector3(b.x, 0, b.z).addScaledVector(new THREE.Vector3(VIEW_DIR.x, 0, VIEW_DIR.z).normalize(), dist);
        position.y = b.type === 'A' ? 19 : b.type === 'B' ? 16.5 : 15;
        return { position, target: new THREE.Vector3(b.x, b.type === 'A' ? 6.4 : 5.0, b.z) };
    }
    applySelectionVisuals() {
        this.overviewBatch?.setActive(false);
        this.exteriorOverview?.setActive(false);
        for (const villa of this.community.villas) {
            setVillaDimmed(villa, this.model.isDimmed(villa.data));
            villa.beacon.visible = this.model.filter !== 'ALL' && villa.data.type === this.model.filter;
            villa.beacon.material.opacity = 0.85;
        }
        if (this.interior.buildingId || this.walk?.active || this.interiorWalker?.active) {
            this.selectionRing.visible = false;
            return;
        }
        const selected = this.model.selected;
        if (selected) {
            this.selectionRing.visible = true;
            this.selectionRing.position.set(selected.x, 0.09, selected.z);
            this.selectionRing.material.color.setHex(TYPE_META[selected.type].color);
        }
        else {
            this.selectionRing.visible = false;
        }
    }
    setFilter(filter) {
        if (this.interiorWalker?.active)
            this.teardownInteriorWalk();
        if (this.interior.buildingId) {
            this.restoreInterior();
            this.hud.hidePlan();
        }
        if (this.model.filter === filter) {
            if (filter !== 'ALL')
                this.clearFilter();
            return;
        }
        this.model.setFilter(filter);
        this.hud.setFilterActive(filter);
        if (filter === 'ALL') {
            this.hud.setFilterNote(`当前显示全部 ${BUILDINGS.length} 栋`);
        }
        else {
            const count = this.model.matches.length;
            this.hud.setFilterNote(`已筛选 ${filter} 型 ${count} 栋，其余 ${BUILDINGS.length - count} 栋弱化`);
            this.hud.toast(`${TYPE_META[filter].name} · ${count} 栋同类建筑`);
        }
        const selected = this.model.selected;
        if (selected && filter !== 'ALL' && selected.type !== filter) {
            this.floors.resetImmediate();
            this.hud.hideBuilding();
            this.hud.setExplodeState(false);
            this.model.select(null);
        }
        this.applySelectionVisuals();
        if (!selected || selected.type !== filter) {
            this.rig.flyTo(OVERVIEW_POS, OVERVIEW_TARGET, 1.35);
        }
    }
    clearFilter() {
        if (this.model.filter === 'ALL') {
            this.hud.toast('当前没有筛选条件');
            return;
        }
        this.model.setFilter('ALL');
        this.hud.setFilterActive('ALL');
        this.hud.setFilterNote(`当前显示全部 ${BUILDINGS.length} 栋`);
        this.applySelectionVisuals();
    }
    resetView() {
        this.clearFacilityFocus();
        if (this.interiorWalker?.active)
            this.teardownInteriorWalk();
        if (this.walk?.active)
            this.walk.exit();
        if (this.interior.buildingId) {
            this.restoreInterior();
            this.hud.hidePlan();
        }
        this.model.reset();
        this.floors.resetImmediate();
        this.hud.hideBuilding();
        this.hud.setExplodeState(false);
        this.hud.setFilterActive('ALL');
        this.hud.setFilterNote(`当前显示全部 ${BUILDINGS.length} 栋`);
        this.applySelectionVisuals();
        this.rig.flyTo(OVERVIEW_POS, OVERVIEW_TARGET, 1.45);
    }
    async prepareVilla(id, ready) {
        const building = BUILDINGS.find(b => b.id === id);
        if (!building)
            return;
        this.hud.toast('正在加载 ' + id + ' 的室内装修…', 6000);
        try {
            await preloadVillaFurniture(styleIndexOf(building));
            if (this.model.selectedId !== id)
                return;
            this.hud.clearToast();
            await ready();
        }
        catch (error) {
            this.hud.toast('室内加载失败，请重试');
            console.error(error);
            throw error;
        }
    }
    toggleExplode() {
        const pending = this.model.selected;
        if (pending && !villaFurnitureReady(styleIndexOf(pending)))
            return this.prepareVilla(pending.id, () => this.toggleExplode());
        if (this.interiorWalker?.active)
            this.teardownInteriorWalk();
        if (this.interior.buildingId) {
            this.restoreInterior();
            this.hud.hidePlan();
        }
        const selected = this.model.selected;
        if (!selected) {
            this.hud.toast('请先选择一栋楼');
            return;
        }
        const villa = this.villas.get(selected.id);
        const exploded = this.floors.toggle(villa);
        this.hud.setExplodeState(exploded);
        if (exploded) {
            this.hud.toast(`${selected.id} · 楼层分解`);
            const dist = selected.type === 'A' ? 62 : selected.type === 'B' ? 56 : 50;
            const dir = new THREE.Vector3()
                .subVectors(this.focusView(selected).position, new THREE.Vector3(selected.x, 0, selected.z))
                .setY(0)
                .normalize();
            const position = new THREE.Vector3(selected.x, 0, selected.z).addScaledVector(dir, dist);
            position.y = selected.type === 'A' ? 34 : 30;
            this.rig.flyTo(position, new THREE.Vector3(selected.x, selected.type === 'A' ? 13 : 11, selected.z), 1.2);
        }
        else {
            const view = this.focusView(selected);
            this.rig.flyTo(view.position, view.target, 0.9);
        }
        this.applySelectionVisuals();
    }
    // ------------------------------------------------------------------ 户型下钻
    enterFloor(floorKey, animate = true) {
        const pending = this.model.selected;
        if (pending && !villaFurnitureReady(styleIndexOf(pending)))
            return this.prepareVilla(pending.id, () => this.enterFloor(floorKey, animate));
        const selected = this.model.selected;
        if (!selected || this.walk?.active)
            return;
        const villa = this.villas.get(selected.id), plan = floorPlanFor(selected, floorKey);
        if (!villa || !plan)
            return;
        if (this.interiorWalker?.active)
            this.teardownInteriorWalk();
        this.floors.resetImmediate();
        this.hud.setExplodeState(false);
        this.restoreInterior();
        const target = villa.model.floors.find(f => f.key === floorKey);
        if (!target)
            return;
        this.interior.buildingId = selected.id;
        this.interior.floor = floorKey;
        this.interior.unit = plan.units.length > 1 ? 'all' : plan.units[0].id;
        this.interior.room = null;
        this.overlay.build(target.group, plan.units, this.interior.unit, { width: villa.model.width, depth: villa.model.depth }, styleIndexOf(selected), plan);
        target.group.updateWorldMatrix(true, true);
        this.scene.attach(this.overlay.group);
        this.overlay.group.position.y = Math.max(0, plan.baseY);
        this.overlay.group.visible = true;
        this.floorIsolation.begin(this.overlay.group);
        const unit = this.interior.unit === 'all' ? { id: 'all', name: '整层', rooms: plan.units.flatMap(u => u.rooms) } : plan.units[0];
        this.hud.showPlan(selected, plan, unit, null);
        this.hud.setFloorActive(floorKey);
        if (this.overlay.activeBuild)
            this.indoorLife.home(selected.id, this.overlay.activeBuild);
        this.selectionRing.visible = false;
        this.flyToPlan(selected, Math.max(0, plan.baseY), animate);
    }
    flyToPlan(b, baseY, animate) {
        const bounds = this.overlay.bounds(), cx = (bounds.minX + bounds.maxX) / 2, cz = (bounds.minZ + bounds.maxZ) / 2, c = Math.cos(b.rotation), s = Math.sin(b.rotation), target = new THREE.Vector3(b.x + cx * c + cz * s, baseY + .5, b.z - cx * s + cz * c), span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ), position = target.clone().add(new THREE.Vector3(span * .40, span * 1.65, span * .55));
        if (animate)
            this.rig.flyTo(position, target, .65);
        else
            this.rig.snap(position, target);
    }
    selectUnit(unitId) {
        const selected = this.model.selected;
        if (!selected || !this.interior.floor)
            return;
        const plan = floorPlanFor(selected, this.interior.floor);
        if (!plan)
            return;
        const unit = unitId === 'all' ? { id: 'all', name: '整层', rooms: plan.units.flatMap(u => u.rooms) } : plan.units.find(u => u.id === unitId);
        if (!unit)
            return;
        this.indoorLife.leave();
        this.interior.unit = unitId;
        this.interior.room = null;
        this.overlay.setUnit(unitId);
        this.overlay.setHighlight(null);
        if (this.overlay.activeBuild)
            this.indoorLife.home(selected.id, this.overlay.activeBuild);
        this.hud.showPlan(selected, plan, unit, null);
        this.hud.setFloorActive(plan.floor);
        this.flyToPlan(selected, Math.max(0, plan.baseY), false);
    }
    highlightRoom(name) {
        if (!this.interior.floor)
            return;
        const next = this.interior.room === name ? null : name;
        this.interior.room = next;
        this.overlay.setHighlight(next);
        this.hud.setPlanRoom(next);
    }
    exitInterior(flyBack = true) {
        if (!this.interior.buildingId)
            return;
        const selected = this.model.selected;
        this.restoreInterior();
        this.hud.hidePlan();
        if (selected) {
            this.hud.showBuilding(selected, false);
            if (flyBack) {
                const view = this.focusView(selected);
                this.rig.flyTo(view.position, view.target, 1.1);
            }
        }
        this.applySelectionVisuals();
    }
    restoreInterior() {
        if (!this.interior.buildingId)
            return;
        this.indoorLife?.leave();
        this.floorIsolation?.end();
        this.overlay.clear();
        for (const item of this.interior.hidden)
            item.obj.visible = item.visible;
        this.interior.hidden = [];
        if (this.interior.lifted) {
            this.interior.lifted.position.y = this.interior.liftedY;
            this.interior.lifted = null;
        }
        this.interior.buildingId = null;
        this.interior.floor = null;
        this.interior.unit = null;
        this.interior.room = null;
        document.body.classList.remove('is-planning');
    }
    // ------------------------------------------------------------------ 室内漫游
    // ------------------------------------------------------------------ 室外 ↔ 室内
    onWalkSpot(spot) {
        if (spot.kind === 'door' && spot.buildingId)
            this.enterHouseFromWalk(spot.buildingId, spot.unitId);
    }
    /** 漫游中走到别墅门口按 F：直接进屋参观 */
    async enterHouseFromWalk(id, unitId) {
        const building = BUILDINGS.find((b) => b.id === id);
        if (!building)
            return;
        if (!villaFurnitureReady(styleIndexOf(building))) {
            this.hud.toast('正在准备室内装修…', 6000);
            await preloadVillaFurniture(styleIndexOf(building));
            if (!this.walk.active)
                return;
        }
        this.walk.exit();
        this.hud.setWalkPrompt(null);
        this.selectBuilding(id, false);
        this.enterFloor('1F', false);
        if (unitId)
            this.selectUnit(unitId);
        this.enterInterior();
        this.hud.toast(`进入 ${id}，走到门口按 F 开门`, 2400);
    }
    /** 从室内回到室外门口 */
    leaveHouseToWalk() {
        const selected = this.model.selected;
        if (!selected)
            return;
        const spot = this.makeDoorSpots().find((s) => s.buildingId === selected.id && (!s.unitId || s.unitId === this.interior.unit));
        this.teardownInteriorWalk();
        this.exitInterior();
        if (!spot)
            return;
        this.walk.enter('first', new THREE.Vector3(spot.x, 0, spot.z), Math.atan2(-spot.dx, -spot.dz));
        this.hud.setWalkPrompt(null);
        this.hud.showWalk('first');
        this.controls.enabled = false;
    }
    nearHouseExit() {
        if (!this.interiorWalker.active || this.interior.floor !== '1F' || this.interiorWalker.nearStair)
            return false;
        const p = this.interiorWalker.localPosition;
        return Math.hypot(p.x - this.interiorEntry.x, p.z - this.interiorEntry.z) < 2.4;
    }
    hideForInterior() {
        if (this.interiorVisibility.length > 0)
            return;
        const selected = this.model.selected;
        if (!selected)
            return;
        this.interiorEnvRotation.copy(this.scene.environmentRotation);
        this.scene.environmentRotation.set(0, 0, 0);
        this.interiorEnvironment = this.scene.environment;
        this.interiorFog = this.scene.fog;
        this.scene.environment = null;
        this.scene.fog = null;
        const hide = (obj) => {
            if (!obj)
                return;
            this.interiorVisibility.push({ obj, visible: obj.visible });
            obj.visible = false;
        };
        // The active walk build is attached to the scene with its world transform.
        // Hide every other root by identity so new outdoor batches cannot leak indoors.
        for (const obj of this.scene.children) {
            if (obj === this.interiorBuild?.group || obj === this.interiorWalker.avatarGroup || obj instanceof THREE.Camera)
                continue;
            hide(obj);
        }
    }
    restoreInteriorVisibility() {
        for (const item of this.interiorVisibility)
            item.obj.visible = item.visible;
        this.interiorVisibility = [];
        this.scene.environment = this.interiorEnvironment;
        this.scene.fog = this.interiorFog;
        this.scene.environmentRotation.copy(this.interiorEnvRotation);
        this.interiorEnvironment = null;
        this.interiorFog = null;
    }
    enterInterior(roomName) {
        const pending = this.model.selected;
        if (pending && !villaFurnitureReady(styleIndexOf(pending)))
            return this.prepareVilla(pending.id, () => this.enterInterior(roomName));
        const selected = this.model.selected;
        if (!selected || !this.interior.floor) {
            this.hud.toast('请先进入某一层户型');
            return;
        }
        const plan = floorPlanFor(selected, this.interior.floor);
        const unit = plan?.units.find((u) => u.id === this.interior.unit) ?? plan?.units[0];
        if (unit && this.interior.unit === 'all')
            this.interior.unit = unit.id;
        if (!plan || !unit)
            return;
        this.floorIsolation.end();
        if (this.interiorShadowWasEnabled === null) {
            this.interiorShadowWasEnabled = this.renderer.shadowMap.enabled;
            this.renderer.shadowMap.enabled = this.quality !== 'low';
        }
        if (this.interiorPixelRatio === null) {
            this.interiorPixelRatio = this.renderer.getPixelRatio();
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.75));
        }
        // 室内不需要园区树木/路灯/汽车等外部 props，避免窗外大量对象拖慢漫游
        if (this.propsGroup && this.interiorPropsVisible === null) {
            this.interiorPropsVisible = this.propsGroup.visible;
            this.propsGroup.visible = false;
        }
        this.indoorLife.leave();
        this.floorIsolation.end();
        if (plan.fixed && this.interior.lifted) {
            this.interior.lifted.position.y = this.interior.liftedY;
            this.interior.lifted = null;
        }
        this.mountInteriorBuild(this.interior.floor, roomName ?? undefined, false);
        this.hideForInterior();
        if (!this.interiorWalker.avatarGroup.parent)
            this.scene.add(this.interiorWalker.avatarGroup);
        this.hud.showInterior(`${selected.id} · ${this.interior.floor}`, this.interiorRoom ?? unit.name);
        this.controls.enabled = false;
    }
    mountInteriorBuild(floorKey, roomName, fromStair = false) {
        const selected = this.model.selected;
        if (!selected)
            return;
        if (this.interiorWalker?.active)
            this.restoreInteriorVisibility();
        const plan = floorPlanFor(selected, floorKey);
        const unit = plan?.units.find((u) => u.id === this.interior.unit) ?? plan?.units[0];
        const villa = this.villas.get(selected.id);
        if (!plan || !unit || !villa)
            return;
        const floor = villa.model.floors.find((f) => f.key === floorKey);
        if (!floor)
            return;
        this.disposeInteriorBuild();
        const build = buildInteriorWalk(plan, unit, {
            width: villa.model.width,
            depth: villa.model.depth,
        }, styleIndexOf(selected), false);
        build.finalizeNavigation();
        floor.group.add(build.group);
        this.scene.attach(build.group);
        this.interiorBuild = build;
        this.indoorLife.home(selected.id, build);
        this.overlay.group.visible = false;
        const baseY = build.group.position.y;
        const transform = { x: selected.x, z: selected.z, rot: selected.rotation, baseY };
        let spawn;
        let roomLabel = unit.name;
        if (fromStair && build.stairs) {
            const cos = Math.cos(selected.rotation);
            const sin = Math.sin(selected.rotation);
            const wx = 0 * cos + -1 * sin;
            const wz = -0 * sin + -1 * cos;
            spawn = {
                x: build.stairs.x,
                z: unit.fixed ? unit.fixed.stair.front + .34 : build.stairs.z + 0.9,
                yaw: Math.atan2(-wx, -wz),
            };
            const stairRoom = unit.rooms.find((r) => r.kind === 'stair');
            roomLabel = stairRoom?.name ?? '楼梯';
        }
        else if (unit.fixed && !roomName) {
            const entryRoom = unit.rooms
                .filter((r) => r.kind === 'living' || r.kind === 'family')
                .sort((a, b) => b.w * b.d - a.w * a.d)[0] ?? unit.rooms[0];
            const view = this.fixedRoomViewSpawn(selected, entryRoom);
            spawn = { x: floorKey === '1F' ? unit.fixed.entry.x : unit.fixed.stair.x, z: floorKey === '1F' ? unit.fixed.entry.spawnZ : unit.fixed.stair.front + .34, yaw: floorKey === '1F' ? view.yaw : selected.rotation };
            roomLabel = floorKey === '1F' ? '门厅' : '走廊';
        }
        else if (roomName) {
            const room = unit.rooms.find((r) => r.name === roomName);
            if (room) {
                spawn = unit.fixed ? this.fixedRoomViewSpawn(selected, room) : this.roomViewSpawn(selected, room);
                roomLabel = room.name;
            }
            else {
                spawn = { x: build.spawn.x, z: build.spawn.z, yaw: selected.rotation + Math.PI };
            }
        }
        else {
            // 从大门进入：站在入户客厅靠门一侧，面朝屋内
            const entryRoom = unit.rooms
                .filter((r) => r.kind === 'living' || r.kind === 'family')
                .sort((a, b) => b.w * b.d - a.w * a.d)[0] ?? unit.rooms[0];
            const sx = entryRoom.x + Math.min(entryRoom.w * 0.18, 1.6);
            const sz = entryRoom.z + Math.max(0, entryRoom.d / 2 - 1.8);
            spawn = {
                x: sx,
                z: sz,
                yaw: this.yawTowards(selected, sx, sz, entryRoom.x, entryRoom.z - entryRoom.d / 2 + 0.6),
            };
            roomLabel = entryRoom.name;
            this.interiorEntry = { x: spawn.x, z: spawn.z };
        }
        this.interiorRoom = roomLabel;
        this.interior.floor = floorKey;
        if (this.interiorWalker.active)
            this.interiorWalker.setBuild(build, spawn, transform);
        else
            this.interiorWalker.enter(build, transform, spawn);
        if (!fromStair)
            this.interiorWalker.setView(spawn.yaw, -0.07);
        if (!fromStair && !roomName && floorKey === '1F')
            this.interiorEntry = { ...this.interiorWalker.localPosition };
        this.hud.setInteriorRoom(roomLabel);
        this.hud.showInterior(`${selected.id} · ${floorKey}`, roomLabel);
        this.stairState = '';
        this.hideForInterior();
    }
    /** 从房间内某点看向另一点的世界朝向 */
    yawTowards(building, fromX, fromZ, toX, toZ) {
        let lx = toX - fromX;
        let lz = toZ - fromZ;
        const len = Math.hypot(lx, lz) || 1;
        lx /= len;
        lz /= len;
        const cos = Math.cos(building.rotation);
        const sin = Math.sin(building.rotation);
        const wx = lx * cos + lz * sin;
        const wz = -lx * sin + lz * cos;
        return Math.atan2(-wx, -wz);
    }
    /** 房间看景机位：站在房间靠内一侧，面向最近的外墙 / 窗 */
    roomViewSpawn(building, room) {
        const ox = Math.sign(room.x) || 1;
        const oz = Math.sign(room.z) || 1;
        const halfW = building.type === 'A' ? 8.4 : building.type === 'B' ? 7.0 : 6.0;
        const halfD = building.type === 'A' ? 6.4 : building.type === 'B' ? 5.4 : 4.8;
        const x = Math.max(-halfW, Math.min(halfW, room.x));
        const z = Math.max(-halfD, Math.min(halfD, room.z));
        const tx = room.x - ox * Math.max(0, room.w / 2 - 1.1);
        const tz = room.z - oz * Math.max(0, room.d / 2 - 1.1);
        let lx = tx - x;
        let lz = tz - z;
        const len = Math.hypot(lx, lz) || 1;
        lx /= len;
        lz /= len;
        const cos = Math.cos(building.rotation);
        const sin = Math.sin(building.rotation);
        const wx = lx * cos + lz * sin;
        const wz = -lx * sin + lz * cos;
        return { x, z, yaw: Math.atan2(-wx, -wz) };
    }
    fixedRoomViewSpawn(building, room) {
        const x = room.x;
        const z = room.z + Math.max(.5, room.d / 2 - .65);
        const lx = 0;
        const lz = -1;
        const cos = Math.cos(building.rotation);
        const sin = Math.sin(building.rotation);
        const wx = lx * cos + lz * sin;
        const wz = -lx * sin + lz * cos;
        return { x, z, yaw: Math.atan2(-wx, -wz) };
    }
    changeInteriorFloor(delta) {
        const selected = this.model.selected;
        if (!selected)
            return;
        const keys = this.villas.get(selected.id).model.floors.map((f) => f.key);
        const index = keys.indexOf(this.interior.floor ?? '1F');
        const next = keys[index + delta];
        if (!next) {
            this.hud.toast(delta > 0 ? '已经是顶层' : '已经是最底层');
            return;
        }
        this.mountInteriorBuild(next, undefined, true);
        this.hud.toast(delta > 0 ? `上到 ${next}` : `下到 ${next}`, 1600);
    }
    exitInteriorWalk() {
        if (!this.interiorWalker.active)
            return;
        this.teardownInteriorWalk();
        const floor = this.interior.floor ?? '1F';
        this.enterFloor(floor, false);
    }
    teardownInteriorWalk() {
        this.restoreInteriorVisibility();
        this.disposeInteriorBuild();
        if (this.interiorWalker.active)
            this.interiorWalker.exit();
        if (this.interiorShadowWasEnabled !== null) {
            this.renderer.shadowMap.enabled = this.interiorShadowWasEnabled;
            this.interiorShadowWasEnabled = null;
        }
        if (this.interiorPixelRatio !== null) {
            this.renderer.setPixelRatio(this.interiorPixelRatio);
            this.interiorPixelRatio = null;
        }
        if (this.propsGroup && this.interiorPropsVisible !== null) {
            this.propsGroup.visible = this.interiorPropsVisible;
            this.interiorPropsVisible = null;
        }
        this.hud.hideInterior();
        this.controls.enabled = true;
        this.stairState = '';
    }
    disposeInteriorBuild() {
        if (this.interiorBuild) {
            this.indoorLife?.leave();
            this.interiorBuild.dispose();
            this.interiorBuild = null;
        }
    }
    // ------------------------------------------------------------------ 漫游
    toggleWalk() {
        if (this.walk.active) {
            this.walk.exit();
            return;
        }
        this.enterWalk('first');
    }
    enterWalk(mode) {
        if (this.walk.active)
            return;
        if (this.interiorWalker?.active)
            this.teardownInteriorWalk();
        this.exitInterior(false);
        this.hud.hideTooltip();
        this.savedView = { pos: this.camera.position.clone(), target: this.controls.target.clone() };
        const selected = this.model.selected;
        let spawn = new THREE.Vector3(5, 0, 136);
        let yaw = 0;
        if (selected) {
            const front = new THREE.Vector3(Math.sin(selected.rotation), 0, Math.cos(selected.rotation));
            spawn = new THREE.Vector3(selected.x, 0, selected.z).addScaledVector(front, 16);
            yaw = selected.rotation + Math.PI;
        }
        this.walk.enter(mode, spawn, yaw);
        this.controls.enabled = false;
        this.hud.showWalk(mode);
        this.selectionRing.visible = false;
        if (!window.matchMedia('(pointer: coarse)').matches) {
            this.hud.toast('WASD 移动 · 空格跳跃 · Shift 加速 · V 切换视角 · Esc 退出漫游', 3600);
        }
    }
    onWalkExit() {
        this.hud.hideWalk();
        this.controls.enabled = true;
        if (this.savedView) {
            this.rig.snap(this.savedView.pos, this.savedView.target);
            this.savedView = null;
        }
        this.applySelectionVisuals();
    }
    // ------------------------------------------------------------------ 循环
    start() {
        this.renderer.setAnimationLoop(() => {
            const now = performance.now();
            if (document.hidden || document.getElementById('masterplanPanel')?.hidden === false) {
                this.lastTime = now;
                this.lastRenderedAt = now;
                return;
            }
            const minFrameMs = this.quality === 'low' ? 1000 / 30 : this.quality === 'medium' ? 1000 / 45 : 0;
            if (now - this.lastRenderedAt < minFrameMs)
                return;
            const frameMs = this.lastRenderedAt > 0 ? now - this.lastRenderedAt : 16.7;
            this.lastRenderedAt = now;
            this.renderer.info.reset();
            const rawDt = Math.max(0, (now - this.lastTime) / 1000);
            const dt = Math.min(0.05, rawDt);
            this.lastTime = now;
            this.elapsed += dt;
            const updateStart = performance.now();
            this.update(dt, Math.min(0.5, rawDt));
            const renderStart = performance.now();
            const nearPlane = (this.shopActive || this.interiorWalker?.active || this.walk?.active) ? .035 : this.camera.position.y > 210 ? 12 : .6;
            if (this.camera.near !== nearPlane) {
                this.camera.near = nearPlane;
                this.camera.updateProjectionMatrix();
            }
            this.overviewBatch?.setActive(this.camera.position.y > 210 && !this.model.selectedId && !this.floors.exploded && !this.interior.buildingId && !this.shopActive && !this.walk?.active && this.community.villas.every(v => v.root.visible && !v.dimmed));
            this.exteriorOverview?.setActive(this.overviewBatch?.state().active ?? false);
            this.gpuTimer?.begin();
            this.renderer.render(this.scene, this.camera);
            this.gpuTimer?.end();
            const renderEnd = performance.now();
            this.recordFrameTiming(renderStart - updateStart, renderEnd - renderStart);
            this.updateStats(frameMs);
            if (!this.ready) {
                this.ready = true;
                this.loadMs = Math.round(performance.now() - this.loadStarted);
                window.setTimeout(() => this.hud.finishLoading(), 260);
                window.setTimeout(() => this.applyDeepLink(), 700);
                document.body.dataset.ready = '1';
            }
        });
    }
    update(dt, cameraDt) {
        updateVillaLighting(this.scene);
        updateOutdoorAssets(this.camera, dt);
        this.leisure?.update(dt, this.camera);
        this.benchBatch?.update(this.camera, dt, this.quality);
        this.minimap?.update();
        this.dayNight?.update(dt);
        if (updateVillaExteriors(dt, this.camera))
            this.renderer.shadowMap.needsUpdate = true;
        this.people?.setPaused(this.shopActive || !!this.interiorWalker?.active || this.floorIsolation.active);
        this.animals?.update(dt, this.camera, this.people?.animalOwners() ?? [], this.shopActive || !!this.interiorWalker?.active || this.floorIsolation.active);
        this.indoorLife?.update(dt, this.camera, this.interiorWalker?.active ? this.interiorWalker.localPosition : this.shopActive ? this.shopWalk.state() : undefined);
        if (this.people && this.indoorLife) {
            const state = this.indoorLife.state();
            this.people.setIndoorStats(state.logical, state.current?.npcs.length ?? 0, state.current?.npcs.filter(n => n.visible).length ?? 0);
        }
        if (this.floors.exploded && this.floors.current && !this.interiorWalker?.active)
            this.indoorLife?.cutaway(this.floors.current.data.id, '1F');
        else
            this.indoorLife?.clearCutaway();
        if (!this.shopActive && !this.interiorWalker?.active && !this.floorIsolation.active)
            this.people?.update(dt, this.camera, cameraDt, this.walk?.active ? this.walk.position : undefined);
        if (this.shopActive) {
            this.shopWalk.update(dt);
            return;
        }
        if (this.interiorWalker?.active) {
            this.interiorWalker.update(dt);
            const sunlight = this.interiorBuild?.group.getObjectByName('interior-solar-light');
            if (sunlight && this.interiorBuild) {
                const root = this.interiorBuild.group;
                root.updateWorldMatrix(true, false);
                const inverse = root.getWorldQuaternion(new THREE.Quaternion()).invert(), dir = this.env.sun.position.clone().normalize().applyQuaternion(inverse);
                sunlight.position.copy(sunlight.target.position).addScaledVector(dir, 35);
                sunlight.color.copy(this.env.sun.color);
                sunlight.intensity = this.env.sun.intensity;
                this.shadowTimer += dt;
                if (this.shadowTimer > .25) {
                    this.shadowTimer = 0;
                    this.renderer.shadowMap.needsUpdate = true;
                }
            }
            this.syncInteriorPrompt();
            const room = this.interiorWalker.currentRoomName();
            if (room && room !== this.interiorRoom) {
                this.interiorRoom = room;
                this.hud.setInteriorRoom(room);
            }
            return;
        }
        this.shadowTimer += dt;
        if (this.shadowTimer > (this.quality === 'medium' ? 5 : 3)) {
            this.shadowTimer = 0;
            if (this.dayNight?.state().auto || this.walk?.active || this.interiorWalker?.active) {
                this.renderer.shadowMap.needsUpdate = true;
            }
        }
        this.lakesideZones?.update(dt);
        this.outerContext?.update(dt, this.camera, this.quality, this.dayNight?.state().lights ?? 0);
        const analysisOpen = !this.floorIsolation.active && document.getElementById('sunPanel')?.getAttribute('aria-hidden') === 'false';
        if (this.sunMarker)
            this.sunMarker.visible = analysisOpen;
        if (this.sunPath)
            this.sunPath.visible = analysisOpen;
        this.snow?.update(dt);
        this.syncSnowHud();
        this.envTimer += dt;
        if (this.dayNight && this.envTimer > 0.4) {
            this.envTimer = 0;
            const state = this.dayNight.state();
            if (state.auto) {
                this.sunDate = state.date;
                this.sunHour = state.hour;
                this.hud.setSunDate(state.date);
                this.hud.setSunHour(state.hour);
                this.applyAutoWeather(state.hour);
            }
            this.envPanel.setState(state);
        }
        for (const tex of this.waterOffsets) {
            tex.offset.x = (tex.offset.x + dt * 0.004) % 1;
            tex.offset.y = (tex.offset.y + dt * 0.0075) % 1;
        }
        this.overlay.update(dt);
        this.syncLabels();
        if (this.walk?.active) {
            this.walk.update(dt);
            return;
        }
        this.rig.update(cameraDt);
        this.floors.update(dt);
        if (this.touring && this.tourPlaying) {
            this.tourTimer -= dt;
            if (this.tourTimer <= 0) {
                if (this.tourIndex >= TOUR_STOPS.length - 1) {
                    this.tourPlaying = false;
                    this.hud.setTourPlaying(false);
                }
                else {
                    this.tourIndex += 1;
                    this.playTourStop();
                }
            }
        }
        if (this.selectionRing.visible) {
            const pulse = 1 + Math.sin(this.elapsed * 2.4) * 0.02;
            this.selectionRing.scale.set(pulse, 1, pulse);
            const mat = this.selectionRing.material;
            mat.opacity = 0.62 + Math.sin(this.elapsed * 2.4) * 0.18;
        }
        if (this.interior.buildingId) {
            this.pointerDirty = false;
            return;
        }
        if (this.pointerDirty && this.pointerInside && !this.rig.flying) {
            this.pointerDirty = false;
            const picked = this.picker.pick();
            const id = picked === this.model.selectedId ? null : picked;
            if (this.model.hover(id)) {
                if (id) {
                    const building = this.model.buildings.find((b) => b.id === id);
                    this.hud.showTooltip(building, this.pointerClient.x, this.pointerClient.y);
                    this.canvas.style.cursor = 'pointer';
                }
                else {
                    this.hud.hideTooltip();
                    this.canvas.style.cursor = 'grab';
                }
                this.applySelectionVisuals();
            }
            else if (id) {
                this.hud.showTooltip(this.model.buildings.find((b) => b.id === id), this.pointerClient.x, this.pointerClient.y);
            }
        }
    }
    setInteriorView(mode) {
        if (!this.interiorWalker.active)
            return;
        this.interiorWalker.setMode(mode);
        this.hud.setInteriorMode(mode);
    }
    syncInteriorPrompt() {
        const selected = this.model.selected;
        if (!selected)
            return;
        const keys = this.villas.get(selected.id)?.model.floors.map((f) => f.key) ?? [];
        const index = keys.indexOf(this.interior.floor ?? '1F');
        const door = this.interiorWalker.nearDoor;
        let html = null;
        if (door) {
            html = door.open ? '按 <b>F</b> 关门' : '按 <b>F</b> 开门';
        }
        else if (this.interiorWalker.nearStair) {
            const up = index >= 0 && index < keys.length - 1;
            const down = index > 0;
            html =
                up && down
                    ? '按 <b>F</b> 上楼 / <b>G</b> 下楼'
                    : up
                        ? '按 <b>F</b> 上楼'
                        : down
                            ? '按 <b>G</b> 下楼'
                            : null;
        }
        if ((html ?? '') !== this.stairState) {
            this.stairState = html ?? '';
            this.hud.setInteriorPrompt(html);
        }
    }
    recordFrameTiming(updateMs, renderMs) {
        const s = this.frameStats;
        s.updateMs = s.updateMs * 0.9 + updateMs * 0.1;
        s.renderMs = s.renderMs * 0.9 + renderMs * 0.1;
        s.totalMs = s.updateMs + s.renderMs;
        s.maxUpdateMs = Math.max(s.maxUpdateMs, updateMs);
        s.maxRenderMs = Math.max(s.maxRenderMs, renderMs);
        s.samples += 1;
    }
    updateStats(frameMs) {
        this.statsTimer += frameMs;
        this.statsFrames += 1;
        if (this.statsTimer < 350)
            return;
        const fps = (this.statsFrames * 1000) / this.statsTimer;
        this.statsTimer = 0;
        this.statsFrames = 0;
        const info = this.renderer.info.render;
        this.lastPerf = { fps: Math.round(clamp(fps, 0, 240)), calls: info.calls, triangles: info.triangles };
        this.hud.setStats(clamp(fps, 0, 240), info.calls, info.triangles);
    }
    // ------------------------------------------------------------------ 自检
    // ------------------------------------------------------------------ 销控 / 日照 / 讲解
    updateLoan() {
        const total = this.model.selected?.price ?? 0;
        const { down, years } = this.hud.loanInput;
        const downAmount = total * (down / 100);
        const loanAmount = total - downAmount;
        const principal = loanAmount * 10000;
        const monthlyRate = 0.031 / 12;
        const months = years * 12;
        const monthly = principal > 0
            ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
                (Math.pow(1 + monthlyRate, months) - 1)
            : 0;
        const interest = monthly > 0 ? (monthly * months - principal) / 10000 : 0;
        this.hud.setLoan({ total, downAmount, loanAmount, monthly, interest, down, years });
    }
    setSunHour(hour) {
        this.sunHour = clamp(hour, 0, 24);
        this.hud.showSun();
        this.hud.setSunHour(this.sunHour);
        this.dayNight?.setHour(this.sunHour);
        this.applySun();
        if (this.dayNight)
            this.envPanel.setState(this.dayNight.state());
    }
    setEnvHour(hour) {
        this.dayNight?.setAuto(false);
        this.sunHour = clamp(hour, 0, 24);
        this.hud.setSunHour(this.sunHour);
        this.dayNight?.setHour(this.sunHour);
        this.applySun();
        if (this.dayNight)
            this.envPanel.setState(this.dayNight.state());
    }
    setEnvWeather(weather) {
        this.weatherMode = 'sim';
        this.weatherPanel.setMode('sim');
        this.dayNight?.setWeather(weather);
        this.snow?.setWeather(weather);
        if (this.dayNight)
            this.envPanel.setState(this.dayNight.state());
        const labels = {
            clear: '晴天',
            partlyCloudy: '多云',
            cloudy: '多云',
            overcast: '阴天',
            fog: '雾天',
            drizzle: '毛毛雨',
            rain: '雨天',
            heavyRain: '大雨',
            snow: '雪天',
            thunder: '雷暴',
        };
        this.hud.toast(`模拟天气：${labels[weather] ?? weather}`);
    }
    setEnvAuto(auto) {
        this.dayNight?.setAuto(auto);
        this.hud.toast(auto ? '自动昼夜已开启' : '自动昼夜已暂停');
    }
    setEnvLights(enabled) {
        this.dayNight?.setLights(enabled);
        if (this.dayNight)
            this.envPanel.setState(this.dayNight.state());
    }
    sunDirection(hour) {
        const doy = dateToDayOfYear(this.sunDate);
        const position = solarPosition(doy, hour);
        const altitude = position.altitude;
        const azimuth = position.azimuth;
        const el = (altitude * Math.PI) / 180;
        const az = (azimuth * Math.PI) / 180;
        const dir = new THREE.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
        return { dir, altitude, azimuth };
    }
    applySun() {
        if (!this.env)
            return;
        const { dir, altitude, azimuth } = this.sunDirection(this.sunHour);
        const sunColor = new THREE.Color(0xffb070).lerp(new THREE.Color(0xfff4e2), clamp(altitude / 70, 0, 1));
        if (this.sunMarker)
            this.sunMarker.position.copy(dir).multiplyScalar(820);
        const doy = dateToDayOfYear(this.sunDate);
        const times = sunriseSunset(doy);
        if (this.sunPath && this.sunPathKey !== this.sunDate) {
            const points = [];
            for (let h = Math.max(0, times.sunrise); h <= times.sunset; h += 0.25) {
                points.push(this.sunDirection(h).dir.clone().multiplyScalar(820));
            }
            this.sunPath.geometry.dispose();
            this.sunPath.geometry = new THREE.BufferGeometry().setFromPoints(points);
            this.sunPathKey = this.sunDate;
        }
        this.hud.setSunTimes(times.sunrise, times.sunset, times.dayLength);
        if (this.sunMarker) {
            const markerMat = this.sunMarker.material;
            markerMat.color.copy(sunColor);
        }
        this.hud.setSunInfo(this.sunHour, altitude, (180 + azimuth + 360) % 360, this.sunAnalysis());
        this.renderer.shadowMap.needsUpdate = true;
    }
    setSunSeason(season) {
        this.sunSeason = season;
        const info = seasonOf(season);
        this.sunDate = `2026-${String(info.month).padStart(2, '0')}-${String(info.day).padStart(2, '0')}`;
        this.hud.setSunSeason(season);
        this.hud.setSunDate(this.sunDate);
        this.dayNight?.setDate(this.sunDate);
        this.applySun();
    }
    setSunDate(date) {
        this.dayNight?.setAuto(false);
        this.sunDate = date;
        this.hud.setSunDate(date);
        this.dayNight?.setDate(date);
        this.sunSeason = seasonForDate(date);
        this.hud.setSunSeason(this.sunSeason);
        this.applySun();
    }
    computeShadow() {
        const building = this.model.selected;
        if (!building) {
            this.hud.toast('先选择一栋楼，再计算阴影覆盖');
            return;
        }
        const doy = dateToDayOfYear(this.sunDate);
        const result = shadowCoverage(building, doy, 0.5, 5);
        this.hud.setSunShadow(`${Math.round(result.ratio * 100)}%`);
        this.hud.toast(`${building.id} 阴影覆盖 ${Math.round(result.ratio * 100)}%（白昼 ${result.hours}h）`);
    }
    sunAnalysis() {
        const building = this.model.selected;
        if (!building)
            return '选择一栋楼，查看主朝向有效日照。';
        const doy = dateToDayOfYear(this.sunDate);
        const hours = effectiveSunHours(building.orientation, doy);
        const times = sunriseSunset(doy);
        const fmt = (value) => {
            const h = Math.floor(value);
            const m = Math.round((value - h) * 60);
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        };
        return ('主朝向（' +
            building.orientation +
            '）有效日照约 ' +
            hours.toFixed(1) +
            ' 小时/日（' +
            this.sunDate +
            '，日出 ' +
            fmt(times.sunrise) +
            '–日落 ' +
            fmt(times.sunset) +
            '，未计相邻楼栋遮挡）。');
    }
    toggleTour() {
        if (!this.touring) {
            this.startTour();
            return;
        }
        this.tourPlaying = !this.tourPlaying;
        this.hud.setTourPlaying(this.tourPlaying);
    }
    startTour() {
        if (this.walk.active)
            this.walk.exit();
        if (this.interiorWalker.active)
            this.teardownInteriorWalk();
        this.hud.hidePlan();
        this.hud.hideInterior();
        this.hud.hideWalk();
        this.hud.hideSales();
        this.hud.hideTooltip();
        this.touring = true;
        this.tourIndex = 0;
        this.tourPlaying = true;
        this.hud.showTour();
        this.hud.setTourPlaying(true);
        this.playTourStop();
    }
    playTourStop() {
        const stop = TOUR_STOPS[this.tourIndex];
        this.rig.flyTo(new THREE.Vector3(stop.pos[0], stop.pos[1], stop.pos[2]), new THREE.Vector3(stop.target[0], stop.target[1], stop.target[2]), 3.2);
        this.hud.setTourStop(this.tourIndex, TOUR_STOPS.length, stop.title, stop.text);
        this.applyTourAction(stop.action);
        this.tourTimer = stop.dwell;
    }
    applyTourAction(action) {
        if (action !== 'plan') {
            this.hud.hidePlan();
            document.body.classList.remove('is-planning');
        }
        if (action === 'plan') {
            const record = store.building('A-01');
            if (!record)
                return;
            const plan = floorPlanFor(record, '1F');
            const unit = plan?.units[0];
            if (plan && unit) {
                this.hud.showPlan(record, plan, unit, null);
                document.body.classList.add('is-planning');
            }
            return;
        }
        if (action === 'sun') {
            this.setSunDate('2026-12-21');
            this.setEnvHour(9);
            this.hud.toast('讲解 · 冬至 09:00 日照', 1800);
            return;
        }
        if (action === 'weather') {
            const kind = this.weatherData?.current.kind ?? 'clear';
            this.applyWeatherKind(kind, 'real');
            this.hud.toast('讲解 · 实时天气场景', 1800);
        }
    }
    tourStep(delta) {
        if (!this.touring)
            return;
        this.tourIndex = clamp(this.tourIndex + delta, 0, TOUR_STOPS.length - 1);
        this.playTourStop();
    }
    stopTour() {
        if (!this.touring)
            return;
        this.touring = false;
        this.tourPlaying = false;
        this.hud.hidePlan();
        document.body.classList.remove('is-planning');
        this.hud.hideTour();
        this.rig.cancel();
    }
    shareView() {
        const b = this.model.selected;
        const params = new URLSearchParams();
        if (b)
            params.set('b', b.id);
        if (this.interior.floor)
            params.set('f', this.interior.floor);
        if (this.interior.room)
            params.set('r', this.interior.room);
        const query = params.toString();
        const url = location.origin + location.pathname + (query ? '?' + query : '');
        const done = () => this.hud.toast('分享链接已复制', 1800);
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(url).then(done).catch(() => this.hud.toast(url, 3600));
        }
        else {
            this.hud.toast(url, 3600);
        }
    }
    applyDeepLink() {
        const params = new URLSearchParams(location.search);
        const id = params.get('b');
        if (!id || !BUILDINGS.some((b) => b.id === id))
            return;
        this.selectBuilding(id, false);
        const floor = params.get('f');
        if (floor)
            this.enterFloor(floor, false);
        const room = params.get('r');
        if (room)
            this.highlightRoom(room);
    }
    /** 空间分析：绘制到配套的步行路线 */
    drawRoute(id, facilityId) {
        const building = store.building(id);
        if (!building)
            return;
        const route = routeToFacility(building, facilityId);
        this.clearRoute();
        const points = route.points.map(([x, z]) => new THREE.Vector3(x, 0.6, z));
        const curve = new THREE.CatmullRomCurve3(points);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, points.length * 3), 0.32, 6, false), new THREE.MeshBasicMaterial({ color: 0x7fd8e8, transparent: true, opacity: 0.92, depthWrite: false }));
        tube.name = 'route-line';
        this.routeGroup.add(tube);
        const last = points[points.length - 1];
        if (last) {
            const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fd8e8, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
            ring.position.set(last.x, 0.6, last.z);
            ring.renderOrder = 6;
            this.routeGroup.add(ring);
        }
        this.hud.toast(`${route.facilityName}：步行约 ${route.distance} m`);
    }
    clearRoute() {
        for (const child of this.routeGroup.children) {
            const mesh = child;
            mesh.geometry?.dispose();
            const material = mesh.material;
            if (Array.isArray(material))
                material.forEach((item) => item.dispose());
            else
                material?.dispose();
        }
        this.routeGroup.clear();
    }
    /** 空间分区：按 6 类分区生成半透明地面多边形 */
    buildZones() {
        if (this.zoneGroup.children.length > 0)
            return;
        for (const zone of zonePolygons()) {
            const shape = new THREE.Shape();
            zone.points.forEach(([x, z], index) => {
                if (index === 0)
                    shape.moveTo(x, -z);
                else
                    shape.lineTo(x, -z);
            });
            shape.closePath();
            const geometry = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
            const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
                color: zone.color,
                transparent: true,
                opacity: zone.opacity,
                depthWrite: false,
                side: THREE.DoubleSide,
            }));
            mesh.name = zone.id;
            mesh.position.y = 0.08;
            mesh.renderOrder = 2;
            this.zoneGroup.add(mesh);
        }
        this.zoneGroup.visible = false;
    }
    setZonesVisible(visible) {
        this.buildZones();
        this.zoneGroup.visible = visible;
    }
    shadowTextFor(id) {
        const building = store.building(id);
        if (!building)
            return '未找到楼栋';
        const result = shadowCoverage(building, dateToDayOfYear(this.sunDate), 0.5, 5);
        const percent = Math.round(result.ratio * 100);
        this.hud.setSunShadow(`${percent}%`);
        return `${building.id} 阴影覆盖率 ${percent}%（${result.hours}h 白昼，${result.samples} 个采样点）。数值越大表示庭院被遮挡越多。`;
    }
    /** 对比楼栋三维高亮：地面光环 + 淡光柱 */
    highlightCompare(ids) {
        for (const child of this.compareGroup.children) {
            const mesh = child;
            mesh.geometry?.dispose();
            const material = mesh.material;
            if (Array.isArray(material))
                material.forEach((item) => item.dispose());
            else
                material?.dispose();
        }
        this.compareGroup.clear();
        for (const id of ids) {
            const villa = this.villas.get(id);
            if (!villa)
                continue;
            const ring = new THREE.Mesh(new THREE.RingGeometry(6.4, 7.2, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
                color: 0x7fd8e8,
                transparent: true,
                opacity: 0.85,
                depthWrite: false,
                side: THREE.DoubleSide,
                fog: false,
            }));
            ring.position.set(villa.data.x, 0.14, villa.data.z);
            ring.renderOrder = 6;
            this.compareGroup.add(ring);
            const beam = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.4, 14, 24, 1, true).translate(0, 7, 0), new THREE.MeshBasicMaterial({
                color: 0x7fd8e8,
                transparent: true,
                opacity: 0.07,
                depthWrite: false,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending,
                fog: false,
            }));
            beam.position.set(villa.data.x, 0, villa.data.z);
            beam.renderOrder = 5;
            this.compareGroup.add(beam);
        }
    }
    forwardVector() {
        const direction = new THREE.Vector3();
        this.camera.getWorldDirection(direction);
        direction.y = 0;
        if (direction.lengthSq() < 0.001)
            direction.set(0, 0, -1);
        return direction.normalize();
    }
    buildSnowman() {
        if (!this.walk?.active || !this.snow) {
            this.hud.toast('进入漫游后才能在雪地里堆雪人');
            return;
        }
        this.snow.buildSnowman(this.walk.position.clone(), this.forwardVector());
        this.syncSnowHud();
    }
    throwSnowball() {
        if (!this.walk?.active || !this.snow) {
            this.hud.toast('进入漫游后才能扔雪球');
            return;
        }
        const direction = new THREE.Vector3();
        this.camera.getWorldDirection(direction);
        const origin = this.camera.position.clone().addScaledVector(direction, 0.5);
        this.snow.throwSnowball(origin, direction);
        this.syncSnowHud();
    }
    clearSnowmen() {
        if (!this.snow)
            return;
        const count = this.snow.clearSnowmen();
        this.syncSnowHud();
        this.hud.toast(count > 0 ? `已复原，移除 ${count} 个雪人` : '还没有堆雪人', 1600);
    }
    syncSnowHud() {
        if (!this.snow)
            return;
        const state = this.snow.state();
        const visible = state.centimeters >= 1 && !this.interiorWalker?.active;
        this.hud.setSnowState(state, visible);
    }
    weatherLocationKey = '';
    weatherTimezone = 'Asia/Shanghai';
    weatherChannel;
    syncLocalClock() {
        const parts = new Intl.DateTimeFormat('en-CA', { timeZone: this.weatherTimezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
        const part = (key) => parts.find(p => p.type === key)?.value ?? '0';
        const date = `${part('year')}-${part('month')}-${part('day')}`;
        const hour = Number(part('hour')) + Number(part('minute')) / 60;
        const utc = Date.UTC(+part('year'), +part('month') - 1, +part('day'), +part('hour'), +part('minute'), +part('second'));
        setProjectGeo(PROJECT_GEO.name, PROJECT_GEO.latitude, PROJECT_GEO.longitude, Math.round((utc - Date.now()) / 60000) / 60);
        this.sunDate = date;
        this.sunPathKey = '';
        this.hud.setSunDate(date);
        this.dayNight?.setDate(date);
        this.setEnvHour(hour);
    }
    async syncWeatherLocation() {
        try {
            const r = await fetch(`${this.apiBase}/weather/location`, { cache: 'no-store' });
            if (!r.ok)
                return;
            const c = await r.json();
            if (!c)
                return;
            const key = JSON.stringify(c);
            if (key === this.weatherLocationKey)
                return;
            new Intl.DateTimeFormat('en', { timeZone: c.timezone }).format();
            this.weatherLocationKey = key;
            this.weatherTimezone = c.timezone;
            setProjectGeo(c.city, c.latitude, c.longitude, 8);
            this.weatherData = null;
            this.dayNight?.setAuto(false);
            this.weatherMode = 'real';
            this.syncLocalClock();
            this.dayNight?.snap();
            await this.loadWeather(false);
        }
        catch { /* Weather panel reports provider errors; keep the last validated location. */ }
    }
    /** 拉取真实天气；失败时保留上一次数据由面板提示 */
    async loadWeather(force) {
        this.weatherPanel.setLoading();
        try {
            const response = await fetchWeather(this.apiBase, force);
            if (response.data && (Math.abs(response.data.location.latitude - PROJECT_GEO.latitude) > .001 || Math.abs(response.data.location.longitude - PROJECT_GEO.longitude) > .001))
                return;
            this.weatherPanel.setData(response);
            if (response.data) {
                this.weatherData = response.data;
                const currentTime = response.data.current.time;
                const index = response.data.hourly.findIndex((item) => item.time.slice(0, 13) === currentTime.slice(0, 13));
                if (index >= 0)
                    this.autoWeatherCursor = index;
                this.lastAutoWeatherHour = -1;
                if (this.weatherMode === 'real')
                    this.applyCurrentWeather(response.data);
            }
            else if (response.error) {
                this.weatherPanel.setError(response.error);
            }
        }
        catch (error) {
            this.weatherPanel.setError(`天气服务不可用：${error instanceof Error ? error.message : String(error)}`);
        }
    }
    applyCurrentWeather(data) {
        const current = data.current;
        this.applyWeatherKind(current.kind, 'real');
        if (this.dayNight?.state().auto)
            return;
        this.syncLocalClock();
    }
    applyWeatherKind(kind, mode) {
        this.dayNight?.setWeather(kind);
        this.snow?.setWeather(kind);
        this.weatherMode = mode;
        this.weatherPanel.setMode(mode);
    }
    previewWeather(kind, date, hour) {
        this.applyWeatherKind(kind, 'forecast');
        this.dayNight?.setDate(date);
        this.sunDate = date;
        this.hud.setSunDate(date);
        this.setEnvHour(hour);
        this.hud.toast(`预报预览：${date} ${String(hour).padStart(2, '0')}:00`);
    }
    applyAutoWeather(hour) {
        if (this.weatherMode !== 'real' || !this.weatherData || !this.dayNight?.state().auto)
            return;
        const index = Math.floor(hour);
        if (index === this.lastAutoWeatherHour)
            return;
        this.lastAutoWeatherHour = index;
        const hourly = this.weatherData.hourly;
        if (hourly.length === 0)
            return;
        this.autoWeatherCursor = (this.autoWeatherCursor + 1) % hourly.length;
        const kind = hourly[this.autoWeatherCursor]?.kind;
        if (kind)
            this.applyWeatherKind(kind, 'real');
    }
    /** 后台数据同步：更新三维标签、楼栋面板、筛选统计、推荐/对比 */
    onStoreChanged() {
        for (const villa of this.community.villas) {
            const record = store.building(villa.data.id);
            if (!record)
                continue;
            const signature = `${record.totalPrice}|${record.status}`;
            if (this.labelState.get(record.id) === signature)
                continue;
            this.labelState.set(record.id, signature);
            Object.assign(villa.data, {
                area: record.area,
                price: record.totalPrice,
                status: record.status,
                garden: record.garden,
                parking: record.parking,
                style: record.style,
            });
            const material = villa.label.material;
            material.map?.dispose();
            material.map = buildingLabelTexture(record.id, record.type, record.totalPrice, record.status);
            material.needsUpdate = true;
        }
        this.hud.refreshData();
        this.decision.refresh();
        void this.statsPanel.refresh();
    }
    toggleLabels() {
        this.labelsOn = !this.labelsOn;
        this.hud.setLabelsActive(this.labelsOn);
        this.syncLabels();
        this.hud.toast(this.labelsOn ? '已显示楼栋标识' : '已隐藏楼栋标识', 1500);
    }
    toggleParkAction(action) {
        let active = false;
        let label = '';
        if (action === 'fountain') {
            active = this.lakesideZones.actions.toggleFountain();
            label = '中央喷泉';
        }
        else if (action === 'boats') {
            active = this.lakesideZones.actions.toggleBoats();
            label = '游船巡游';
        }
        else if (action === 'carousel') {
            active = this.lakesideZones.actions.toggleCarousel();
            label = '儿童转马';
        }
        else {
            active = this.lakesideZones.actions.toggleFitness();
            label = '健身器材';
        }
        document.querySelectorAll(`[data-park-action="${action}"]`).forEach((button) => button.classList.toggle('is-active', active));
        this.hud.toast(`${label} · ${active ? '开启' : '暂停'}`, 1600);
    }
    pickZoneAction(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.raycasterPointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(this.raycasterPointer, this.camera);
        const hits = raycaster.intersectObjects(this.lakesideZones.interactives.map((item) => item.pick), false);
        const occluder = raycaster.intersectObjects([...this.community.pickMeshes, ...this.urbanDistrict.shopPicks.map(p => p.pick)], false)[0];
        if (occluder && hits[0] && occluder.distance < hits[0].distance - .01)
            return null;
        return hits[0]?.object.userData.parkAction ?? null;
    }
    pickZonePlace(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.raycasterPointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(this.raycasterPointer, this.camera);
        const hits = raycaster.intersectObjects(this.lakesideZones.pickTargets, false);
        const id = hits[0]?.object.userData.parkPlace;
        return this.lakesideZones.places.find((place) => place.id === id) ?? null;
    }
    focusZonePlace(place) {
        const functions = {
            'park-children': '组合滑梯、攀爬、秋千、沙坑、遮阳与家长休息',
            'park-fitness': '太极场地、适老器材、座椅与林荫廊架',
            'park-bridge': '跨岸观景与步行连接',
            'park-dock': '游船停靠与亲水观景',
        };
        place.pick.userData.functions = functions[place.id] ?? place.name;
        this.focusFacility(place.name, place.subtitle, `湖岸公共活动空间 · ${place.name}`, place.x, place.z, place.pick);
    }
    pickParkPlace(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.raycasterPointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(this.raycasterPointer, this.camera);
        const hits = raycaster.intersectObjects(this.lakesidePark.pickTargets, false);
        const id = hits[0]?.object.userData.parkPlace;
        return this.lakesidePark.places.find((place) => place.id === id) ?? null;
    }
    focusParkPlace(place) {
        place.pick.userData.functions = place.id === 'lake-path' ? '连续环湖步行与观景' :
            place.id === 'lake-pavilion' ? '湖畔会客与遮荫休憩' :
                place.id === 'lake-plaza' ? '湖畔集会、座椅与休息' : '亲水观景与停留';
        this.focusFacility(place.name, place.subtitle, `环湖园林节点 · ${place.name}`, place.x, place.z, place.pick);
    }
    clearFacilityFocus() {
        if (this.facilityOutline) {
            this.scene.remove(this.facilityOutline);
            this.facilityOutline.geometry.dispose();
            this.facilityOutline.material.dispose();
            this.facilityOutline = null;
        }
        this.facilityCard?.remove();
        this.facilityCard = null;
    }
    focusFacility(name, subtitle, description, x, z, pick) {
        this.clearFacilityFocus();
        const box = pick.geometry;
        const w = box.parameters.width;
        const d = box.parameters.depth;
        const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 1, box.parameters.height + .6, d + 1)), new THREE.LineBasicMaterial({ color: 0xffd585, depthTest: false, toneMapped: false }));
        outline.position.set(x, (box.parameters.height + .6) / 2, z);
        outline.renderOrder = 50;
        this.scene.add(outline);
        this.facilityOutline = outline;
        const card = document.createElement('aside');
        card.className = 'facility-card';
        card.setAttribute('role', 'status');
        const title = document.createElement('strong');
        title.textContent = name;
        const sub = document.createElement('span');
        sub.textContent = subtitle;
        const detail = document.createElement('p');
        detail.textContent = `介绍：${description}`;
        const functions = document.createElement('p');
        functions.textContent = `功能：${String(pick.userData.functions ?? description)}`;
        const back = document.createElement('button');
        back.type = 'button';
        back.textContent = '返回社区总览';
        back.addEventListener('click', () => this.resetView());
        const region = document.createElement('p');
        region.className = 'facility-region';
        region.textContent = '所属区域：' + String(pick.userData.region ?? (x < -25 && x > -195 ? '环湖公园' : Math.hypot(x - 5, z - 88) < 36 ? '中央环形景观广场' : x > 120 ? '东侧公共活动带' : z > 205 ? '北侧文化休闲街' : z < -205 ? '南侧生活商业街' : x < -280 ? '西侧便民服务组团' : '社区公共园林'));
        const usage = document.createElement('p');
        usage.className = 'facility-usage';
        usage.textContent = '使用说明：' + String(pick.userData.usage ?? (name.includes('儿童') ? '由监护人陪同，从步行入口进入，使用软质活动场地。' : name.includes('运动') || name.includes('网球') ? '从场地入口进入，注意围网边界与运动间距。' : name.includes('宠物') ? '牵引进出，使用饮水、便袋与清洁设施。' : '沿人行步道进入，保持通行空间，爱护公共设施。'));
        card.append(title, sub, detail, functions, region, usage, back);
        document.body.appendChild(card);
        this.facilityCard = card;
        const facing = pick.userData.front;
        const distance = Math.max(24, Math.max(w, d) * 1.5);
        const cameraX = facing === 'west' ? x - distance : facing === 'east' ? x + distance : x + distance * .35;
        const cameraZ = facing === 'south' ? z - distance : facing === 'north' ? z + distance :
            z + distance * .32;
        this.rig.flyTo(new THREE.Vector3(cameraX, 13, cameraZ), new THREE.Vector3(x, 3, z), 1.3);
    }
    enterShop(f) {
        if (this.shopActive)
            this.exitShop();
        const products = productsForShop(f);
        let interior;
        try {
            interior = buildShopInterior(f, products, this.renderer);
        }
        catch (error) {
            console.error('商铺加载失败', f.id, error);
            this.hud.toast('商铺加载失败，已保留室外场景', 3000);
            return;
        }
        if (this.interiorWalker?.active)
            this.teardownInteriorWalk();
        this.facilityCard?.remove();
        this.facilityCard = null;
        this.shopSavedView = { pos: this.camera.position.clone(), target: this.controls.target.clone() };
        this.shopVisibility = [];
        this.shopEnvRotation.copy(this.scene.environmentRotation);
        this.scene.environmentRotation.set(0, 0, 0);
        this.shopEnvironment = this.scene.environment;
        this.shopBackground = this.scene.background;
        this.shopExposure = this.renderer.toneMappingExposure;
        this.shopFog = this.scene.fog;
        this.scene.environment = null;
        this.scene.fog = null;
        for (const obj of [...this.scene.children]) {
            if (obj instanceof THREE.Camera)
                continue;
            this.shopVisibility.push({ obj, visible: obj.visible });
            obj.visible = false;
        }
        this.shopInterior = interior;
        this.scene.environment = this.shopInterior.environment;
        this.scene.background = new THREE.Color(0xdfe5d9);
        this.renderer.toneMappingExposure = 1.08;
        this.scene.add(this.shopInterior.group);
        this.shopSession = new ShopSession(f, products, shopStatus(f), () => this.exitShop(), () => this.shopWalk.toggleView(), (next) => this.shopInterior?.syncStock(next), { select: (id, placement) => this.shopInterior?.selectProduct(id, placement), preview: p => this.shopInterior?.preview(p) ?? '', inspect: id => { const a = this.shopInterior?.productGroups.get(id); if (a)
                this.shopWalk.focusOn(a.position.clone(), a.userData.rotation ?? 0); }, deselect: () => { this.shopInterior?.selectProduct(''); this.shopWalk.clearFocus(); } });
        this.indoorLife.shop(f, this.shopInterior);
        this.shopWalk.enter(this.shopInterior);
        this.shopActive = true;
        this.controls.enabled = false;
        this.hud.toast(`进入 ${f.name} · 点击商品浏览`, 2200);
    }
    exitShop() {
        if (!this.shopActive)
            return;
        this.shopActive = false;
        this.shopWalk.exit();
        this.shopSession?.dispose();
        this.shopSession = null;
        this.indoorLife?.leave();
        this.shopInterior?.dispose();
        this.shopInterior = null;
        for (const item of this.shopVisibility)
            item.obj.visible = item.visible;
        this.shopVisibility = [];
        this.scene.environment = this.shopEnvironment;
        this.scene.environmentRotation.copy(this.shopEnvRotation);
        this.scene.background = this.shopBackground;
        this.renderer.toneMappingExposure = this.shopExposure;
        this.shopBackground = null;
        this.scene.fog = this.shopFog;
        this.shopEnvironment = null;
        this.shopFog = null;
        if (this.shopSavedView) {
            this.rig.snap(this.shopSavedView.pos, this.shopSavedView.target);
            this.shopSavedView = null;
        }
        this.controls.enabled = true;
        this.hud.toast('已返回社区总览', 1600);
    }
    focusUrbanShop(shop) {
        const f = SITE_FACILITIES.find(item => item.id === shop.id);
        if (f)
            shop.pick.userData.region = { south: '南侧社区生活商业街', east: '东侧生活服务组团', north: '北侧文化休闲街', west: '西侧便民服务组团' }[f.district];
        const district = f?.district === 'south' ? '南侧主入口商业街' :
            f?.district === 'east' ? '东侧生活服务街' :
                f?.district === 'north' ? '北侧文化生活街' : '西侧便民服务街';
        this.focusFacility(shop.name, shop.subtitle, `${district}的独立建筑`, shop.pick.position.x, shop.pick.position.z, shop.pick);
        if (f && this.facilityCard) {
            const profile = shopProfile(f);
            const info = document.createElement('p');
            info.className = 'shop-area';
            info.textContent = `建筑面积：约 ${profile.area} ㎡ · ${profile.hours}`;
            const intro = document.createElement('p');
            intro.textContent = profile.intro;
            const type = document.createElement('p');
            type.textContent = '服务类型：' + f.function;
            this.facilityCard.querySelector('button')?.before(type);
            this.facilityCard.querySelector('button')?.before(info, intro);
            mountShopServices(this.facilityCard, f);
            const enter = document.createElement('button');
            enter.type = 'button';
            enter.textContent = '进入商铺 · 3D 浏览商品';
            enter.className = 'shop-enter';
            enter.addEventListener('click', () => this.enterShop(f));
            this.facilityCard.append(enter);
            const switcher = document.createElement('select');
            switcher.setAttribute('aria-label', '切换社区配套');
            for (const facility of SITE_FACILITIES) {
                const option = document.createElement('option');
                option.value = facility.id;
                option.textContent = facility.name + ' · ' + ({ south: '南街', east: '东街', north: '北街', west: '西街' }[facility.district]);
                switcher.append(option);
            }
            switcher.value = f.id;
            switcher.onchange = () => { const next = this.urbanDistrict.shopPicks.find(p => p.id === switcher.value); if (next)
                this.focusUrbanShop(next); };
            this.facilityCard.append(switcher);
        }
    }
    pickUrbanShop(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.raycasterPointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(this.raycasterPointer, this.camera);
        const hits = raycaster.intersectObjects(this.urbanDistrict.shopPicks.map((item) => item.pick), false);
        const id = hits[0]?.object.userData.urbanShop;
        return this.urbanDistrict.shopPicks.find((item) => item.id === id) ?? null;
    }
    pickUrbanPlace(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.raycasterPointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(this.raycasterPointer, this.camera);
        const hits = raycaster.intersectObjects(this.urbanDistrict.pickTargets, false);
        const id = hits[0]?.object.userData.urbanPlace;
        return this.urbanDistrict.places.find((place) => place.id === id) ?? null;
    }
    focusUrbanPlace(place) {
        this.focusFacility(place.name, place.subtitle, `社区公共空间 · ${place.name}`, place.x, place.z, place.pick);
    }
    pickCommunityPlace(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.raycasterPointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(this.raycasterPointer, this.camera);
        const hits = raycaster.intersectObjects(this.communityEnv.pickTargets, false);
        const id = hits[0]?.object.userData.communityPlace;
        return this.communityEnv.places.find((place) => place.config.id === id) ?? null;
    }
    focusCommunityPlace(place) {
        const cfg = place.config;
        const distance = Math.max(16, Math.max(cfg.w, cfg.d) * 1.35);
        this.rig.snap(new THREE.Vector3(cfg.x + distance * 0.78, cfg.h + distance * 0.56, cfg.z + distance * 0.78), new THREE.Vector3(cfg.x, cfg.h * 0.45, cfg.z));
        this.hud.toast(`${cfg.name} · ${cfg.subtitle}`, 2200);
    }
    syncLabels() {
        const base = this.labelsOn &&
            !this.interior.buildingId &&
            !this.walk?.active &&
            !this.touring &&
            !this.floors.exploded;
        const communityLabels = this.labelsOn && !this.interior.buildingId && !this.walk?.active && !this.touring && !this.floors.exploded;
        this.communityEnv.setLabelsVisible(communityLabels);
        this.urbanDistrict.setLabelsVisible(communityLabels);
        const cam = this.camera.position;
        for (const place of this.communityEnv.places) {
            const dist = cam.distanceTo(place.label.position);
            place.label.visible = communityLabels && dist > 52;
            const size = Math.max(4.0, Math.min(9.0, dist * 0.065));
            place.label.scale.set(size, size * 0.31, 1);
        }
        for (const place of this.urbanDistrict.places) {
            const dist = cam.distanceTo(place.label.position);
            place.label.visible = communityLabels && dist > 55;
            const size = Math.max(4.0, Math.min(8.0, dist * 0.06));
            place.label.scale.set(size, size * 0.31, 1);
        }
        this.lakesidePark.setLabelsVisible(communityLabels);
        this.lakesideZones.setLabelsVisible(communityLabels);
        for (const place of this.lakesideZones.places) {
            const dist = cam.distanceTo(place.label.position);
            place.label.visible = communityLabels && dist > 30;
            const size = Math.max(4.0, Math.min(8.0, dist * 0.065));
            place.label.scale.set(size, size * 0.31, 1);
        }
        for (const place of this.lakesidePark.places) {
            const dist = cam.distanceTo(place.label.position);
            place.label.visible = communityLabels && dist > 30;
            const size = Math.max(4.0, Math.min(8.0, dist * 0.065));
            place.label.scale.set(size, size * 0.31, 1);
        }
        for (const villa of this.community.villas) {
            const dist = cam.distanceTo(villa.root.position);
            // 近距离或已选中的楼不显示标签，避免和楼层标签、面板重叠
            const visible = base && dist > 48 && villa.data.id !== this.model.selectedId;
            villa.label.visible = visible;
            if (!visible)
                continue;
            const h = Math.min(9.5, Math.max(3.2, dist * 0.03));
            villa.label.scale.set(h * 2, h, 1);
        }
    }
    async runInspection() {
        const started = performance.now();
        const failed = [];
        let passed = 0;
        // 巡检前先回到总览，避免从漫游 / 室内状态开始
        if (this.walk.active)
            this.walk.exit();
        if (this.interiorWalker.active)
            this.teardownInteriorWalk();
        if (this.interior.buildingId)
            this.exitInterior();
        this.model.select(null);
        this.hud.hidePlan();
        this.hud.hideWalk();
        this.hud.hideInterior();
        this.hud.setWalkPrompt(null);
        this.controls.enabled = true;
        await frame();
        const originalSelection = this.model.selectedId;
        for (const b of BUILDINGS) {
            this.selectBuilding(b.id, false);
            await frame();
            const snap = this.hud.panelSnapshot();
            const ok = snap.id === b.id &&
                snap.status === b.status &&
                snap.area === String(b.area) &&
                snap.view === `${b.orientation} · ${b.viewLabel}` &&
                snap.open === '1';
            if (ok)
                passed += 1;
            else
                failed.push(`${b.id}: ${JSON.stringify(snap)}`);
        }
        // 连续快速点击（模拟答辩时手快/重复点击）
        for (let i = 0; i < 40; i += 1) {
            const b = BUILDINGS[(i * 7 + 3) % BUILDINGS.length];
            this.selectBuilding(b.id, false);
        }
        await frame();
        const last = BUILDINGS[(39 * 7 + 3) % BUILDINGS.length];
        const rapidSnap = this.hud.panelSnapshot();
        if (rapidSnap.id !== last.id)
            failed.push(`连续点击后状态错乱：${rapidSnap.id} != ${last.id}`);
        const openPanels = document.querySelectorAll('#infoPanel.is-open').length;
        if (openPanels !== 1)
            failed.push(`信息面板重复打开：${openPanels}`);
        // 筛选
        let filterChecks = 0;
        for (const type of ['A', 'B', 'C']) {
            this.setFilter(type);
            await frame();
            const matches = this.model.matches;
            const dimmed = this.community.villas.filter((v) => v.dimmed).length;
            if (dimmed !== BUILDINGS.length - matches.length) {
                failed.push(`筛选 ${type} 弱化数量错误：${dimmed}`);
            }
            else {
                filterChecks += 1;
            }
            this.clearFilter();
            await frame();
            if (this.community.villas.some((v) => v.dimmed))
                failed.push(`取消筛选后仍有弱化：${type}`);
        }
        // 楼层分解 / 复位
        const sample = BUILDINGS.find((b) => b.type === 'A');
        this.selectBuilding(sample.id, false);
        await frame();
        await this.toggleExplode();
        await new Promise((r) => setTimeout(r, 950));
        const explodedOk = this.floors.exploded;
        await this.toggleExplode();
        await new Promise((r) => setTimeout(r, 950));
        if (!explodedOk)
            failed.push('楼层分解未生效');
        if (this.floors.exploded)
            failed.push('楼层复位未生效');
        // 户型下钻：楼栋 → 楼层 → 户 → 房间
        const planSample = BUILDINGS.find((b) => b.type === 'B');
        this.selectBuilding(planSample.id, false);
        await frame();
        await this.enterFloor('1F');
        await frame();
        const planSnap = this.hud.panelSnapshot();
        if (planSnap.planOpen !== '1')
            failed.push('户型面板未打开');
        if (Number(planSnap.roomCount) < 4)
            failed.push(`户型房间数异常：${planSnap.roomCount}`);
        if (!planSnap.planTitle.startsWith(`${planSample.id} · 1F`)) {
            failed.push(`户型标题异常：${planSnap.planTitle}`);
        }
        this.selectUnit('west');
        await frame();
        const westSnap = this.hud.panelSnapshot();
        if (Number(westSnap.roomCount) < 4)
            failed.push('切换户后房间列表为空');
        this.highlightRoom('客厅');
        await frame();
        // 室内漫游 + 楼梯
        await this.enterInterior('客厅');
        await frame();
        if (!this.interiorWalker.active)
            failed.push('室内漫游未启动');
        const beforeInterior = this.interiorWalker.localPosition;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
        this.interiorWalker.update(0.4);
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));
        const afterInterior = this.interiorWalker.localPosition;
        if (Math.hypot(afterInterior.x - beforeInterior.x, afterInterior.z - beforeInterior.z) < 0.01) {
            failed.push('室内移动无效');
        }
        const floorBefore = this.interior.floor;
        if (this.interiorBuild?.stairs) {
            this.interiorWalker.teleport(this.interiorBuild.stairs.x, this.interiorBuild.stairs.z + 0.5);
            this.interiorWalker.update(0.016);
            if (!this.interiorWalker.nearStair)
                failed.push('楼梯触发未识别');
            this.changeInteriorFloor(1);
            await frame();
            if (this.interior.floor === floorBefore)
                failed.push('楼梯上楼无效');
        }
        else {
            failed.push('室内缺少楼梯');
        }
        this.exitInteriorWalk();
        await frame();
        this.exitInterior();
        await frame();
        if (this.hud.planning)
            failed.push('退出户型后面板未关闭');
        // 漫游：进入第三人称，前进一小段后退出
        this.enterWalk('third');
        await frame();
        if (!this.walk.active)
            failed.push('漫游未启动');
        const beforeWalk = this.walk.position.clone();
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
        this.walk.update(0.25);
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));
        if (this.walk.position.distanceTo(beforeWalk) < 0.05)
            failed.push('漫游前进无效');
        this.walk.exit();
        await frame();
        // 恢复
        if (originalSelection)
            this.selectBuilding(originalSelection, false);
        else
            this.resetView();
        await frame();
        const report = {
            buildings: BUILDINGS.length,
            passed,
            failed,
            rapidClicks: 40,
            filterChecks,
            durationMs: Math.round(performance.now() - started),
        };
        if (failed.length === 0) {
            this.hud.toast(`巡检通过：${passed}/${BUILDINGS.length} 栋楼 · 连续点击 40 次 · 筛选 ${filterChecks}/3 · 楼层分解正常`, 4200);
        }
        else {
            this.hud.toast(`巡检发现 ${failed.length} 个问题，详见控制台`, 5200);
            console.warn('[巡检] 失败项', failed);
        }
        console.table({ passed, total: BUILDINGS.length, filterChecks, duration: report.durationMs });
        return report;
    }
    get api() {
        return {
            facilitiesReady: () => Promise.all(facilityJobs),
            facilityAudit: () => publicFacilityAudit(),
            geometryCleanup: () => ({ ...geometryCleanup }),
            collisionAudit: () => ({ world: this.walk.physicsAudit(), relocations: FACILITY_RELOCATIONS, routes: WALK_ROUTES.map(r => ({ id: r.id, width: r.width, kind: r.kind, points: r.points.map(p => p.toArray()) })) }),
            walkLook: (yaw, pitch) => this.walk.look(yaw, pitch),
            walkGround: (x, z) => this.walk.inspectGround(x, z),
            walkDriveTo: (x, z, dt = 1 / 60) => this.walk.driveTo(x, z, dt),
            walkPose: () => this.walk.poseAudit(),
            walkBlock: () => this.walk.blockAudit(),
            walkStep: (dt) => this.walk.update(dt),
            seatStand: (index) => this.walk.seatStand(this.walk.getSpots()[index]),
            buildings: BUILDINGS,
            model: this.model,
            select: (id) => this.selectBuilding(id, false),
            filter: (type) => this.setFilter(type),
            reset: () => this.resetView(),
            explode: () => this.toggleExplode(),
            runInspection: () => this.runInspection(),
            snapshot: () => this.hud.panelSnapshot(),
            screenPositionOf: (id) => {
                const villa = this.villas.get(id);
                if (!villa)
                    return null;
                const p = new THREE.Vector3(villa.data.x, 5, villa.data.z).project(this.camera);
                return {
                    x: (p.x * 0.5 + 0.5) * window.innerWidth,
                    y: (-p.y * 0.5 + 0.5) * window.innerHeight,
                };
            },
            setCamera: (px, py, pz, tx, ty, tz) => {
                this.rig.snap(new THREE.Vector3(px, py, pz), new THREE.Vector3(tx, ty, tz));
            },
            cameraInfo: () => ({
                position: this.camera.position.toArray(),
                target: this.controls.target.toArray(),
                distance: this.camera.position.distanceTo(this.controls.target),
            }),
            walk: (mode = 'first') => this.enterWalk(mode),
            exitWalk: () => this.walk.exit(),
            walkTeleport: (x, z, yaw = 0) => this.walk.teleport(x, z, yaw),
            walkState: () => ({
                active: this.walk.active,
                mode: this.walk.mode,
                busy: this.walk.busy,
                spot: this.walk.currentSpot ? { ...this.walk.currentSpot, held: undefined } : null,
                position: this.walk.position.toArray(),
            }),
            floor: (key) => this.enterFloor(key, false),
            exteriorReady: (id) => ensureExteriorDetail(id),
            exteriorAudit: () => exteriorAudit(),
            exteriorGeometryAudit: () => exteriorGeometryAudit(),
            exteriorDoorSpots: () => this.makeDoorSpots(),
            exteriorOverviewState: () => this.exteriorOverview?.state(),
            villaExplosionState: () => this.floors.state(),
            villaFloorState: () => ({ isolation: this.floorIsolation.state(), overlay: this.overlay.state(), assets: villaAssetState(), schema: this.model.selected && this.interior.floor ? floorPlanFor(this.model.selected, this.interior.floor)?.units.map(u => villaSchema(floorPlanFor(this.model.selected, this.interior.floor), u)) : [], walk: this.interiorBuild?.group.userData }),
            unit: (id) => this.selectUnit(id),
            room: (name) => this.highlightRoom(name),
            exitPlan: () => this.exitInterior(),
            enterInterior: (room) => this.enterInterior(room),
            exitInteriorWalk: () => this.exitInteriorWalk(),
            interiorState: () => ({
                active: this.interiorWalker.active,
                floor: this.interior.floor,
                room: this.interiorRoom,
                nearStair: this.interiorWalker.nearStair,
                stairs: this.interiorBuild?.stairs ?? null,
                position: this.interiorWalker.localPosition,
                camera: this.camera.position.toArray(), near: this.camera.near, baseY: this.interiorBuild?.group.position.y,
            }),
            interiorStep: (dt) => this.interiorWalker.update(dt),
            interiorLook: (yaw, pitch = -.05) => this.interiorWalker.setView(yaw, pitch),
            interiorTeleport: (x, z, yaw) => this.interiorWalker.teleport(x, z, yaw),
            interiorCollision: () => this.interiorBuild ? { walls: this.interiorBuild.solidWalls, blockers: this.interiorBuild.blockers, portals: this.interiorBuild.portals, walk: this.interiorBuild.walkRects } : null,
            interiorNamedRooms: () => this.interiorBuild?.namedRooms ?? [],
            interiorWalkInfo: () => this.interiorBuild?.group.children.map((c) => ({ name: c.name, type: c.type, visible: c.visible, children: c.children.length })),
            interiorPremiumBounds: () => {
                const group = this.interiorBuild?.group;
                if (!group)
                    return [];
                return group.children
                    .filter((child) => child.name.startsWith('premium'))
                    .map((child) => {
                    const box = new THREE.Box3().setFromObject(child);
                    return { min: box.min.toArray(), max: box.max.toArray() };
                });
            },
            interiorRects: () => ({
                rooms: this.interiorBuild?.rooms ?? [],
                walk: this.interiorBuild?.walkRects ?? [],
            }),
            interiorCanWalk: (x, z) => this.interiorWalker.canWalk(x, z),
            interiorMode: () => this.interiorWalker.mode,
            interiorView: (mode) => this.setInteriorView(mode),
            labelsVisible: () => this.community.villas.filter((v) => v.label.visible).length,
            focusCommunityPlace: (id) => {
                const place = this.communityEnv.places.find((item) => item.config.id === id);
                if (place)
                    this.focusCommunityPlace(place);
            },
            focusUrbanShop: (id) => {
                const shop = this.urbanDistrict.shopPicks.find((item) => item.id === id);
                if (shop)
                    this.focusUrbanShop(shop);
            },
            enterShop: (id) => {
                const facility = SITE_FACILITIES.find((item) => item.id === id);
                if (facility)
                    this.enterShop(facility);
            },
            exitShop: () => this.exitShop(),
            shopInspect: () => this.shopInterior ? (() => {
                const b = new THREE.Box3().setFromObject(this.shopInterior.group);
                return { camera: { pos: this.camera.position.toArray(), rot: [this.camera.rotation.x, this.camera.rotation.y, this.camera.rotation.z] }, group: this.shopInterior.group.position.toArray(), min: b.min.toArray(), max: b.max.toArray(), children: this.shopInterior.group.children.length };
            })() : null,
            shopState: () => this.shopSession?.state() ?? null,
            shopAudit: () => this.shopInterior?.audit() ?? null,
            shopCommerce: () => commerce.state(),
            shopCache: () => productCacheState(),
            shopResetDemo: () => { this.exitShop(); commerce.reset(); },
            shopWalkState: () => this.shopWalk.state(),
            shopToggleView: () => this.shopWalk.toggleView(),
            shopCanWalk: (x, z) => this.shopWalk.canWalk(x, z),
            shopPose: (x, z, yaw = 0) => this.shopWalk.setPose(x, z, yaw),
            shopProductScreenPosition: (id) => { const a = this.shopInterior?.productGroups.get(id); if (!a)
                return null; const p = a.position.clone().project(this.camera); return { x: (p.x * .5 + .5) * innerWidth, y: (-p.y * .5 + .5) * innerHeight }; },
            shopProducts: () => this.shopSession?.productList.map((item) => ({ id: item.id, name: item.name, price: item.price, stock: item.stock, shopId: item.shopId, category: item.category, model: item.model, dimensions: item.dimensions, displayPosition: item.displayPosition, interaction: item.stock > 0 ? 'available' : 'sold-out' })) ?? [],
            shopSelect: (id) => {
                const product = this.shopSession?.productList.find((item) => item.id === id);
                if (product)
                    this.shopSession?.selectProduct(product);
            },
            shopOpenCart: () => this.shopSession?.openCart(),
            shopFocusProduct: (id) => {
                const group = this.shopInterior?.productGroups.get(id);
                if (group)
                    this.shopWalk.focusOn(group.position.clone(), group.userData.rotation ?? 0);
            },
            urbanShops: () => this.urbanDistrict.shopPicks.map((item) => ({ id: item.id, name: item.name, subtitle: item.subtitle })),
            focusUrbanPlace: (id) => {
                const place = this.urbanDistrict.places.find((item) => item.id === id);
                if (place)
                    this.focusUrbanPlace(place);
            },
            focusParkPlace: (id) => {
                const place = this.lakesidePark.places.find((item) => item.id === id);
                if (place)
                    this.focusParkPlace(place);
            },
            parkSceneObjects: () => {
                const out = [];
                const box = new THREE.Box3();
                this.scene.traverse((obj) => {
                    if (!(obj instanceof THREE.Mesh))
                        return;
                    box.setFromObject(obj);
                    if (box.isEmpty())
                        return;
                    const cx = (box.min.x + box.max.x) / 2;
                    const cz = (box.min.z + box.max.z) / 2;
                    if (cx > -30 || cz < -130 || cz > 130)
                        return;
                    out.push({ name: obj.name || '(unnamed)', parent: obj.parent?.name ?? '', x: Math.round(cx), z: Math.round(cz), w: Math.round(box.max.x - box.min.x), d: Math.round(box.max.z - box.min.z) });
                });
                return out.slice(0, 200);
            },
            phase2Public: () => [...this.urbanDistrict.places, ...this.lakesidePark.places, ...this.lakesideZones.places].map(p => ({ id: p.id, name: p.name, x: p.x, z: p.z })),
            publicScreenPosition: (id) => { const p = [...this.urbanDistrict.places, ...this.lakesidePark.places, ...this.lakesideZones.places].find(p => p.id === id)?.pick.position.clone(); if (!p)
                return null; p.y = 2; p.project(this.camera); return { x: (p.x * .5 + .5) * window.innerWidth, y: (-p.y * .5 + .5) * window.innerHeight }; },
            phase2Planning: () => ({ issues: planningReport(), records: [...SPATIAL.values()], owners: SPACE_OWNERS }),
            landscapeReport: () => estateLandscapeReport(),
            overviewBatch: () => this.overviewBatch?.state(),
            urbanReport: () => [...validateSiteLayout(), ...walkAudit()],
            v7Layout: () => ({ footprints: SITE_FOOTPRINTS, plants: PLANT_RECORDS, landscape: LANDSCAPE_RECORDS, gates: entranceAudit(), paths: WALK_PATHS, shops: SITE_FACILITIES.map(f => ({ ...f, ...shopProfile(f) })) }),
            gateLaneAudit: () => entranceAudit().map(g => { const blocked = []; for (let t = -9; t <= 12; t += .5) {
                const x = g.x + g.normal[0] * t, z = g.z + g.normal[1] * t;
                for (const c of getColliders()) {
                    const dx = x - c.x, dz = z - c.z, lx = dx * Math.cos(c.rot) - dz * Math.sin(c.rot), lz = dx * Math.sin(c.rot) + dz * Math.cos(c.rot);
                    if (Math.abs(lx) < c.hw + 1.5 && Math.abs(lz) < c.hd + 1.5)
                        blocked.push(t);
                }
            } return { id: g.id, blocked }; }),
            urbanScreenPosition: (id) => { const p = this.urbanDistrict.shopPicks.find(p => p.id === id)?.pick.position.clone(); if (!p)
                return null; p.y = 2.5; p.project(this.camera); return { x: (p.x * .5 + .5) * window.innerWidth, y: (-p.y * .5 + .5) * window.innerHeight }; },
            parkReport: () => [...this.lakesidePark.overlaps, ...this.lakesideZones.overlaps],
            focusZonePlace: (id) => {
                const place = this.lakesideZones.places.find((item) => item.id === id);
                if (place)
                    this.focusZonePlace(place);
            },
            lakeZones: () => ({
                categories: Object.fromEntries(Object.entries(this.lakesideZones.categories).map(([key, group]) => [key, group.visible])),
                places: this.lakesideZones.places.map((p) => ({ id: p.id, name: p.name, x: p.x, z: p.z })),
                objects: this.lakesideZones.objects.map((o) => ({ name: o.name, kind: o.kind, x: o.x, z: o.z, min: o.box.min.toArray(), max: o.box.max.toArray() })),
            }),
            zoneReport: () => this.lakesideZones.overlaps,
            parkState: () => this.lakesideZones.state,
            lakesidePark: () => ({
                categories: Object.fromEntries(Object.entries(this.lakesidePark.categories).map(([key, group]) => [key, group.visible])),
                places: this.lakesidePark.places.map((place) => ({ id: place.id, name: place.name, x: place.x, z: place.z })),
                objects: this.lakesidePark.objects.map((o) => ({ name: o.name, kind: o.kind, x: o.x, z: o.z, min: o.box.min.toArray(), max: o.box.max.toArray() })),
            }),
            urbanDistrict: () => ({
                categories: Object.fromEntries(Object.entries(this.urbanDistrict.categories).map(([key, group]) => [key, group.visible])),
                places: this.urbanDistrict.places.map((place) => ({ id: place.id, name: place.name, x: place.x, z: place.z })),
            }),
            setUrbanCategory: (category, visible) => this.urbanDistrict.setCategoryVisible(category, visible),
            communityEnvironment: () => ({
                visible: this.communityEnv.group.visible,
                categories: Object.fromEntries(Object.entries(this.communityEnv.categories).map(([key, group]) => [key, group.visible])),
                places: this.communityEnv.places.map((place) => ({ id: place.config.id, name: place.config.name, x: place.config.x, z: place.config.z })),
            }),
            setCommunityCategory: (category, visible) => this.communityEnv.setCategoryVisible(category, visible),
            signatureState: () => this.community.villas.map((villa) => {
                const signature = villa.root.children.find((child) => child.name === `signature-${villa.data.id}`);
                return {
                    id: villa.data.id,
                    style: styleNameOf(villa.data),
                    signatureMeshes: signature?.children.length ?? 0,
                    note: signature?.userData.design ?? '',
                };
            }),
            walkSpots: () => this.walk.getSpots().map(s => ({ ...s, held: undefined })),
            walkBusy: () => this.walk.busy,
            walkSpot: () => this.walk.currentSpot ? { ...this.walk.currentSpot, held: undefined } : null,
            enterHouse: (id, unit) => this.enterHouseFromWalk(id, unit),
            interiorAvatar: () => {
                const g = this.interiorWalker.avatarGroup;
                return {
                    visible: g.visible,
                    parent: !!g.parent,
                    x: g.position.x,
                    y: g.position.y,
                    z: g.position.z,
                    camera: this.camera.position.toArray(),
                };
            },
            interiorDoors: () => this.interiorBuild?.doors.map((d) => ({ x: d.x, z: d.z, open: d.open })) ?? [],
            toggleDoor: () => this.interiorWalker.toggleNearestDoor(),
            planState: () => this.hud.panelSnapshot(),
            openRecommend: () => this.decision.openRecommend(),
            compareIds: () => this.decision.compareIds(),
            compareRows: () => this.decision.compareRows(),
            compareHighlightCount: () => this.compareGroup.children.length,
            envState: () => this.dayNight?.state() ?? null,
            snowState: () => this.snow?.state() ?? null,
            weatherState: () => ({
                mode: this.weatherMode,
                current: this.weatherData?.current ?? null,
                daily: this.weatherData?.daily ?? [],
                fetchedAt: this.weatherData?.fetchedAt ?? null,
            }),
            projectLocation: () => ({ ...PROJECT_GEO, timezone: this.weatherTimezone }),
            syncWeatherLocation: () => this.syncWeatherLocation(),
            refreshWeather: (force = true) => this.loadWeather(force),
            realtimeDrop: () => this.realtime?.drop(),
            openStats: () => this.statsPanel.open(),
            setQuality: (mode) => this.setQuality(mode, false),
            qualityState: () => this.quality,
            peopleState: () => this.people.state(),
            peopleReady: () => this.people.ready,
            peopleQuality: (q) => this.people.setQuality(q),
            peopleAudit: () => this.people.audit(),
            lifeState: () => ({ outdoor: this.people.state(), indoor: this.indoorLife.state(), animals: this.animals.state() }),
            lifeDay: () => this.people.onDay?.(),
            lifeObserve: () => this.people.onObserve?.(),
            lifeStep: (seconds) => { for (let t = 0; t < Math.min(40, seconds); t += .1)
                this.indoorLife.update(.1, this.camera); },
            lifeAdvance: (seconds) => { for (let t = 0; t < Math.min(80, seconds); t += .1) {
                this.people.update(.1, this.camera, .033);
                this.animals.update(.1, this.camera, this.people.animalOwners(), false);
            } },
            lifeRegion: (id) => this.people.onRegion?.(id),
            peopleEnabled: (enabled) => { this.people.enabled = enabled; this.indoorLife.setEnabled(enabled); },
            peoplePortrait: (id) => { const p = this.people.portrait(id); if (p)
                this.rig.snap(new THREE.Vector3(...p.position), new THREE.Vector3(...p.target)); },
            peopleFocus: (id) => { const p = this.people.state().people.find(a => a.id === id)?.position; if (p)
                this.rig.snap(new THREE.Vector3(p[0] + 4, p[1] + 2.3, p[2] + 5), new THREE.Vector3(p[0], p[1] + 1, p[2])); },
            frameTiming: () => ({ ...this.frameStats }),
            debugSetVisible: (name, visible) => {
                const object = this.scene.getObjectByName(name);
                if (object)
                    object.visible = visible;
                return !!object;
            },
            debugHideTransparent: (hidden) => {
                this.scene.traverse((object) => {
                    if (!(object instanceof THREE.Mesh))
                        return;
                    const materials = Array.isArray(object.material) ? object.material : [object.material];
                    if (materials.some((material) => material.transparent))
                        object.visible = !hidden;
                });
            },
            debugSetShadows: (enabled) => {
                this.renderer.shadowMap.enabled = enabled;
                this.renderer.shadowMap.needsUpdate = true;
            },
            leisureAudit: () => this.leisure.audit(),
            environmentAudit: () => ({ sky: this.env.audit(), context: this.outerContext.audit(), sunAnalysisMarkersVisible: !!this.sunPath?.visible }),
            environmentReady: () => this.outerContext.ready(),
            debugSceneNames: () => this.scene.children.map((child) => child.name || child.type),
            setGpuProfiling: (enabled) => this.gpuTimer?.setEnabled(enabled),
            textureCompressionState,
            benchBatchState: () => this.benchBatch?.state(),
            perfState: () => ({
                fps: this.lastPerf.fps,
                draws: this.renderer.info.render.calls,
                triangles: this.renderer.info.render.triangles,
                geometries: this.renderer.info.memory.geometries,
                textures: this.renderer.info.memory.textures,
                loadMs: this.loadMs,
                gpu: this.gpuTimer?.state(),
                quality: this.quality,
                pixelRatio: this.renderer.getPixelRatio(),
                shadows: this.renderer.shadowMap.enabled,
                shadowAutoUpdate: this.renderer.shadowMap.autoUpdate,
            }),
            sceneMeshCounts: () => this.scene.children.map((root) => {
                let meshes = 0;
                let sprites = 0;
                root.traverse((object) => {
                    if (object instanceof THREE.Mesh && object.visible)
                        meshes += 1;
                    if (object instanceof THREE.Sprite && object.visible)
                        sprites += 1;
                });
                return { name: root.name || root.type, meshes, sprites };
            }),
            realtimeState: () => ({
                version: store.version,
                lastEventAt: this.realtime?.lastEventTime ?? 0,
                sync: document.getElementById('syncState')?.textContent ?? '',
            }),
            setSnowDepth: (depth) => this.snow?.setDepth(depth),
            snowBuild: () => this.buildSnowman(),
            snowThrow: () => this.throwSnowball(),
            snowReset: () => this.clearSnowmen(),
            snapEnv: () => {
                this.dayNight?.snap();
                if (this.dayNight)
                    this.envPanel.setState(this.dayNight.state());
            },
            setHour: (hour) => this.setEnvHour(hour),
            setWeather: (weather) => this.setEnvWeather(weather),
            setEnvAuto: (auto) => this.setEnvAuto(auto),
            envScreenShot: () => true,
            solarState: () => {
                const sunrise = sunriseSunset(dateToDayOfYear(this.sunDate));
                const position = solarPosition(dateToDayOfYear(this.sunDate), this.sunHour);
                return { date: this.sunDate, hour: this.sunHour, altitude: position.altitude, azimuth: position.azimuth, ...sunrise };
            },
            routeCount: () => this.routeGroup.children.length,
            analysisView: (id) => {
                const record = store.building(id);
                return record ? lakeVisibility(record) : null;
            },
            analysisFacilities: (id) => {
                const record = store.building(id);
                return record ? pathDistances(record) : [];
            },
            analysisRoute: (id, facilityId) => {
                const record = store.building(id);
                return record ? routeToFacility(record, facilityId) : null;
            },
            analysisShadow: (id) => {
                const record = store.building(id);
                return record ? shadowCoverage(record, dateToDayOfYear(this.sunDate), 0.5, 5) : null;
            },
            setZones: (visible) => this.setZonesVisible(visible),
            zonesVisible: () => this.zoneGroup.visible,
            dataSummary: () => store.summary(),
            dataRecords: () => store.all(),
            reloadData: (base) => store.loadFromApi(base),
            debugPlan: () => {
                const v = this.model.selectedId ? this.villas.get(this.model.selectedId) : null;
                return {
                    selected: this.model.selectedId,
                    interior: { building: this.interior.buildingId, floor: this.interior.floor, unit: this.interior.unit },
                    floors: v ? v.model.floors.map((f) => ({ key: f.key, visible: f.group.visible, y: f.group.position.y })) : [],
                    overlayParent: this.overlay.group.parent?.name ?? null,
                    overlayChildren: this.overlay.group.children.map((c) => {
                        const m = c.material;
                        return {
                            name: c.name,
                            type: c.type,
                            visible: c.visible,
                            y: Number(c.position.y.toFixed(3)),
                            ro: c.renderOrder,
                            n: c.children.length,
                            color: m && m.color ? m.color.getHexString() : null,
                            opacity: m && typeof m.opacity === 'number' ? m.opacity : null,
                        };
                    }),
                    unitDetail: (() => {
                        const unit = this.overlay.group.children.find((c) => c.name === 'unit-east');
                        if (!unit)
                            return [];
                        return unit.children.slice(0, 10).map((c) => {
                            const m = c.material;
                            return {
                                type: c.type,
                                y: Number(c.position.y.toFixed(3)),
                                visible: c.visible,
                                ro: c.renderOrder,
                                color: m && 'color' in m ? m.color.getHexString() : null,
                                opacity: m && 'opacity' in m ? m.opacity : null,
                                transparent: m ? m.transparent : null,
                                depthWrite: m ? m.depthWrite : null,
                            };
                        });
                    })(),
                    camera: this.camera.position.toArray(),
                    target: this.controls.target.toArray(),
                };
            },
            errors: () => this.consoleErrors,
        };
    }
}
