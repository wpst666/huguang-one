/** Non-blocking GPU measurements; unsupported extensions are reported as unavailable. */
export class GpuFrameTimer {
    gl;
    ext;
    query = null;
    frame = 0;
    active = false;
    value = null;
    samples = 0;
    enabled = false;
    constructor(renderer) { this.gl = renderer.getContext(); this.ext = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); }
    setEnabled(enabled) { this.enabled = enabled; if (enabled) {
        this.value = null;
        this.samples = 0;
        this.frame = 0;
    } if (!enabled && this.query) {
        if (this.active && this.ext)
            this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
        this.gl.deleteQuery(this.query);
        this.query = null;
        this.active = false;
    } }
    begin() { if (!this.ext || !this.enabled)
        return; const gl = this.gl; if (this.query && gl.getQueryParameter(this.query, gl.QUERY_RESULT_AVAILABLE)) {
        if (!gl.getParameter(this.ext.GPU_DISJOINT_EXT)) {
            const ms = gl.getQueryParameter(this.query, gl.QUERY_RESULT) / 1e6;
            this.value = this.value === null ? ms : this.value * .8 + ms * .2;
            this.samples++;
        }
        gl.deleteQuery(this.query);
        this.query = null;
    } if (!this.query && ++this.frame % 30 === 0) {
        this.query = gl.createQuery();
        if (this.query) {
            gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.query);
            this.active = true;
        }
    } }
    end() { if (this.active && this.ext) {
        this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
        this.active = false;
    } }
    state() { return { supported: !!this.ext, enabled: this.enabled, milliseconds: this.value, samples: this.samples }; }
}
