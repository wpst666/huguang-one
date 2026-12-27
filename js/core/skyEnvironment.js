import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
/** All sky radiance is generated on the GPU. No panorama downloads or startup textures. */
export async function preloadSkyAssets() { }
export function createEnvironment(scene, renderer, sunDir) {
    const sky = new Sky();
    sky.name = 'sky';
    sky.scale.setScalar(3500);
    sky.frustumCulled = false;
    sky.renderOrder = 10000;
    const shader = sky.material, u = shader.uniforms;
    u.radianceScale = { value: 1 };
    u.nightFactor = { value: 0 };
    u.weatherGray = { value: 0 };
    u.flashAmount = { value: 0 };
    shader.fragmentShader = shader.fragmentShader.replace('varying vec3 vWorldPosition;', `uniform float radianceScale;uniform float nightFactor;uniform float weatherGray;uniform float flashAmount;varying vec3 vWorldPosition;`);
    shader.fragmentShader = shader.fragmentShader.replace('// Clouds', `
 float blueDay=smoothstep(.02,.25,vSunDirection.y);
 vec3 blueGradient=mix(vec3(.64,.78,.90),vec3(.065,.24,.57),pow(max(direction.y,0.0),.38));
 texColor=mix(texColor,texColor/(vec3(1.0)+texColor*.7),blueDay);
 texColor=mix(texColor,blueGradient,blueDay*(1.0-weatherGray)*.45);
 // Continuous twilight and moon radiance precede the cloud composite, so clouds occlude them.
 vec3 nightRadiance=mix(vec3(.009,.015,.033),vec3(.0015,.003,.009),smoothstep(0.0,.65,direction.y));
 vec3 moonDirection=normalize(vec3(-vSunDirection.x,.62,-vSunDirection.z));
 float moon=smoothstep(.99988,.99996,dot(direction,moonDirection));
 nightRadiance+=moon*vec3(.52,.61,.76)*(1.0-weatherGray*.95);
 texColor=mix(texColor,nightRadiance,nightFactor);
 // Clouds`);
    shader.fragmentShader = shader.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );', `
 vec3 neutral=vec3(dot(texColor,vec3(.2126,.7152,.0722)))*vec3(.94,.99,1.04);
 texColor=mix(texColor,neutral,weatherGray*.75);
 texColor+=vec3(.25,.28,.33)*flashAmount;
 gl_FragColor=vec4(max(texColor,vec3(.0001))*radianceScale,1.0);`);
    sky.onBeforeRender = (_r, _s, camera) => { sky.position.copy(camera.position); sky.updateMatrixWorld(); };
    scene.add(sky);
    scene.fog = new THREE.FogExp2(0xcddde5, .00055);
    const sun = new THREE.DirectionalLight(0xffe5c5, 3.1);
    sun.position.copy(sunDir).multiplyScalar(320);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 900;
    const camera = sun.shadow.camera;
    camera.left = -320;
    camera.right = 320;
    camera.top = 280;
    camera.bottom = -280;
    camera.updateProjectionMatrix();
    sun.shadow.bias = -.00012;
    sun.shadow.normalBias = .06;
    sun.shadow.radius = 1.6;
    scene.add(sun, sun.target);
    const hemi = new THREE.HemisphereLight(0xc7dff2, 0x667255, .60);
    scene.add(hemi);
    const fill = new THREE.DirectionalLight(0xc6dcf0, .35);
    fill.position.set(150, 110, -170);
    scene.add(fill);
    const pmrem = new THREE.PMREMGenerator(renderer), radianceScene = new THREE.Scene(), radianceSky = new THREE.Mesh(sky.geometry, shader);
    radianceSky.scale.setScalar(3500);
    radianceSky.frustumCulled = false;
    radianceScene.add(radianceSky);
    let reflection = null, builds = 0, lastTime = -100, lastWeather = '', weather = 'clear', lastDirection = sunDir.clone().normalize(), bakedDirection = new THREE.Vector3(), weights = [1, 0, 0, 0];
    const synchronize = ({ direction, weather: kind, time, flash }) => {
        const elevation = direction.y, day = THREE.MathUtils.smoothstep(elevation, -.11, .14), night = 1 - THREE.MathUtils.smoothstep(elevation, -.12, .02), dusk = (1 - THREE.MathUtils.smoothstep(Math.abs(elevation), .04, .4)) * day;
        const gray = { clear: 0, partlyCloudy: .10, cloudy: .38, overcast: .75, fog: .72, drizzle: .65, rain: .8, heavyRain: .95, thunder: 1, snow: .65 };
        const overcast = gray[kind] ?? 0;
        const cloud = { clear: .24, partlyCloudy: .50, cloudy: .69, overcast: .89, fog: .93, drizzle: .9, rain: .95, heavyRain: .99, thunder: 1, snow: .91 };
        u.nightFactor.value = night;
        u.weatherGray.value = overcast;
        u.flashAmount.value = flash;
        u.time.value = time;
        u.sunPosition.value.copy(direction).multiplyScalar(450000);
        u.turbidity.value = 2.2 + overcast * 6;
        u.rayleigh.value = 2;
        u.mieCoefficient.value = .005 + overcast * .009;
        u.mieDirectionalG.value = .79;
        u.cloudScale.value = .00085;
        u.cloudSpeed.value = .000025;
        u.cloudCoverage.value = cloud[kind] ?? .24;
        u.cloudDensity.value = .5 + overcast * .8;
        u.cloudElevation.value = .4;
        hemi.color.setHex(night > .7 ? 0x5875ab : dusk > .5 ? 0xe5b89c : 0xc9e1f3);
        fill.intensity = .30 * day * (1 - overcast * .6) + night * .03;
        weights = [day * (1 - dusk) * (1 - overcast), dusk * (1 - overcast), day * overcast, night];
        lastDirection.copy(direction);
        weather = kind;
        if (!sky.visible)
            return;
        scene.environmentRotation.set(0, 0, 0);
        scene.environmentIntensity = .12 + day * .46 * (1 - overcast * .25);
        // One 64px cube + PMREM, no world objects, at most once per three seconds on solar/weather changes.
        const changed = kind !== lastWeather || bakedDirection.dot(direction) < .996;
        if (!reflection || time - lastTime >= 20 || (changed && time - lastTime >= 3)) {
            u.radianceScale.value = .04;
            const next = pmrem.fromScene(radianceScene, .015, .1, 5000, { size: 64 });
            u.radianceScale.value = 1;
            scene.environment = next.texture;
            reflection?.dispose();
            reflection = next;
            lastTime = time;
            lastWeather = kind;
            bakedDirection.copy(direction);
            builds++;
        }
    };
    synchronize({ direction: sunDir.clone().normalize(), weather: 'clear', time: 0, flash: 0 });
    return { sun, hemi, sky, synchronize, audit: () => ({ mode: 'procedural-atmosphere-clouds', hdrs: [], weights, sun: lastDirection.toArray(), coverage: u.cloudCoverage.value, time: u.time.value, iblBuilds: builds, weather, reflectionSize: 64, reflectionInterval: 20 }) };
}
