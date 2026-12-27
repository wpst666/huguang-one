import { preloadSkyAssets } from './core/env.js';
import { preloadOuterContext } from './world/outerContext.js';
import { preloadVillaExteriorPlans } from './world/villaExteriors.js';
import { SandboxApp } from './app.js';
function showFatal(message, detail) {
    const loading = document.getElementById('loading');
    const text = document.getElementById('loadingText');
    if (text)
        text.textContent = message;
    if (detail && loading) {
        const div = document.createElement('div');
        div.className = 'loading__text';
        div.style.marginTop = '8px';
        div.style.maxWidth = '420px';
        div.style.lineHeight = '1.7';
        div.textContent = detail;
        loading.querySelector('.loading__inner')?.appendChild(div);
    }
}
async function boot() {
    const canvas = document.getElementById('scene');
    if (!canvas) {
        showFatal('页面结构缺失：找不到渲染画布');
        return;
    }
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) {
        showFatal('当前浏览器不支持 WebGL2', '请使用最新版 Chrome / Edge 打开，并确认已开启硬件加速。');
        return;
    }
    try {
        await Promise.all([preloadVillaExteriorPlans(), preloadSkyAssets(), preloadOuterContext()]);
        const app = new SandboxApp(canvas);
        await app.api.facilitiesReady();
        app.start();
        window.__sandbox = app.api;
        const params = new URLSearchParams(window.location.search);
        if (params.has('inspect')) {
            window.setTimeout(() => {
                void app.api.runInspection();
            }, 1400);
        }
    }
    catch (error) {
        console.error(error);
        showFatal('沙盘初始化失败', error instanceof Error ? error.message : String(error));
    }
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
}
else {
    boot();
}
