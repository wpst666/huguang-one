// Diagnostics must load before the scene's module graph.
const text = document.getElementById('loadingText');
let ready = false;
window.__loadStatus = message => { if (!ready && text) text.textContent = message; };
function failed(message) {
  if (ready) return;
  window.__loadStatus(message);
  if (!document.getElementById('retryLoad')) {
    const button = document.createElement('button'); button.id = 'retryLoad'; button.className = 'btn';
    button.textContent = '重新加载'; button.onclick = () => location.reload();
    text?.parentElement?.appendChild(button);
  }
}
const nativeFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  if (url.origin !== location.origin || !/\.(glb|json)$/.test(url.pathname)) return nativeFetch(input, init);
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const signal = init?.signal || (input instanceof Request ? input.signal : null);
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, {once: true});
    if (signal?.aborted) controller.abort();
    const timer = setTimeout(abort, 45000);
    try {
      const response = await nativeFetch(input, {...init, signal: controller.signal});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const body = await response.arrayBuffer();
      return new Response(body, {status: response.status, statusText: response.statusText, headers: response.headers});
    } catch (error) {
      if (signal?.aborted || attempt === 2) throw new Error('资源下载失败：' + url.pathname + '。请检查网络后重试。', {cause: error});
      window.__loadStatus('网络较慢，正在重试资源（' + (attempt + 1) + '/2）…');
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
  }
};
window.addEventListener('error', e => failed('启动失败：' + (e.message || '程序下载中断')));
window.addEventListener('unhandledrejection', e => failed(String(e.reason?.message || e.reason)));
const started = Date.now();
const watchdog = setInterval(() => {
  if (document.body.dataset.ready === '1') { ready = true; clearInterval(watchdog); return; }
  if (Date.now() - started > 180000) { failed('加载超过3分钟，可能有资源下载失败或设备内存不足。请切换网络后重试。'); clearInterval(watchdog); }
}, 1000);
window.__loadStatus('正在下载场景程序，首次访问需要一些时间…');
import('./scene.bundle.js?v=20261228-3').catch(e => failed('场景程序下载失败：' + e.message + '。请切换网络后重试。'));

