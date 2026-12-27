/**
 * 房源实时客户端：
 * - 连接 /ws 后服务端立即推送 snapshot；
 * - 收到 building:status-updated / building:updated 时按 version 幂等应用；
 * - 断线指数退避重连，重连成功后重新取 snapshot。
 */
export class RealtimeClient {
    url;
    handlers;
    socket = null;
    retryTimer = 0;
    retryDelay = 1000;
    closed = false;
    lastEventAt = 0;
    constructor(url, handlers) {
        this.url = url;
        this.handlers = handlers;
    }
    connect() {
        if (this.closed)
            return;
        this.handlers.onState('connecting');
        try {
            this.socket = new WebSocket(this.url);
        }
        catch {
            this.scheduleRetry();
            return;
        }
        this.socket.addEventListener('open', () => {
            this.retryDelay = 1000;
            this.handlers.onState('connected');
            this.socket?.send(JSON.stringify({ type: 'hello' }));
        });
        this.socket.addEventListener('message', (event) => {
            this.lastEventAt = Date.now();
            try {
                const message = JSON.parse(String(event.data));
                if (message.type === 'snapshot' && Array.isArray(message.buildings)) {
                    this.handlers.onSnapshot(message.buildings, Number(message.version ?? 0));
                }
                else if ((message.type === 'building:status-updated' || message.type === 'building:updated') &&
                    message.payload) {
                    this.handlers.onPatch(message.payload);
                }
            }
            catch {
                // 忽略无法解析的消息
            }
        });
        this.socket.addEventListener('close', () => {
            this.handlers.onState('disconnected');
            this.scheduleRetry();
        });
        this.socket.addEventListener('error', () => {
            this.socket?.close();
        });
    }
    scheduleRetry() {
        if (this.closed)
            return;
        window.clearTimeout(this.retryTimer);
        this.retryTimer = window.setTimeout(() => {
            this.retryDelay = Math.min(15_000, Math.round(this.retryDelay * 1.7));
            this.connect();
        }, this.retryDelay);
    }
    /** 测试/网络模拟：主动断开当前连接，客户端会自动重连并重新取快照 */
    drop() {
        this.socket?.close();
    }
    get lastEventTime() {
        return this.lastEventAt;
    }
    close() {
        this.closed = true;
        window.clearTimeout(this.retryTimer);
        this.socket?.close();
        this.socket = null;
    }
}
