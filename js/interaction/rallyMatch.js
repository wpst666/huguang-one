/** Metre-space rally rules, independent of rendering and frame rate. */
export class RallyMatch {
    sport;
    length;
    width;
    netHeight;
    player = { x: 0, z: 0 };
    opponent = { x: 0, z: 0 };
    from = { x: 0, z: 0 };
    to = { x: 0, z: 0 };
    progress = 0;
    direction = -1;
    age = 0;
    struck = -10;
    opponentStruck = -10;
    pause = 0;
    feedback = '';
    seed = 41;
    arc = 1;
    scores = [0, 0];
    returns = 0;
    active = false;
    fault = false;
    constructor(sport) {
        this.sport = sport;
        this.length = sport === 'badminton' ? 11 : sport === 'tennis' ? 22 : 5;
        this.width = sport === 'badminton' ? 2.55 : sport === 'tennis' ? 3.5 : .95;
        this.netHeight = sport === 'badminton' ? 1.55 : sport === 'tennis' ? .87 : .92;
        this.opponent.z = this.length;
    }
    random() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
    start() { this.age = 0; this.struck = this.opponentStruck = -10; this.fault = false; this.player = { x: 0, z: 0 }; this.opponent = { x: 0, z: this.length }; this.scores = [0, 0]; this.returns = 0; this.seed = 41; this.active = true; this.pause = .65; this.feedback = '准备接发球'; this.serve(); }
    finish() { this.struck = this.opponentStruck = -10; this.active = false; this.pause = 0; this.feedback = ''; this.player = { x: 0, z: 0 }; this.opponent = { x: 0, z: this.length }; }
    move(x, z, dt) { if (!this.active)
        return; const n = Math.max(1, Math.hypot(x, z)), speed = this.sport === 'pingpong' ? 1.7 : 2.7; this.player.x = Math.max(-this.width, Math.min(this.width, this.player.x + x / n * speed * dt)); const front = this.sport === 'badminton' ? 3.4 : this.sport === 'tennis' ? 7.5 : .65; this.player.z = Math.max(-.65, Math.min(front, this.player.z + z / n * speed * dt)); }
    serve() { this.fault = false; this.direction = -1; this.progress = 0; this.arc = this.sport === 'badminton' ? 2.1 : this.sport === 'tennis' ? 1.05 : .22; this.from = { x: this.opponent.x, z: this.length - .35 }; this.to = { x: (this.random() - .5) * (this.sport === 'badminton' ? 3.8 : this.sport === 'tennis' ? 5.6 : 1.05), z: .20 }; }
    ball() {
        const t = Math.max(0, Math.min(1, this.progress)), x = this.from.x + (this.to.x - this.from.x) * t, z = this.from.z + (this.to.z - this.from.z) * t;
        let y;
        if (this.sport === 'badminton')
            y = 1.18 + Math.sin(t * Math.PI) * this.arc;
        else {
            const bounce = this.sport === 'tennis' ? .72 : .66, low = this.sport === 'tennis' ? .055 : .78;
            if (t < bounce) {
                const u = t / bounce;
                y = .98 + (low - .98) * u + Math.sin(u * Math.PI) * this.arc;
            }
            else {
                const u = (t - bounce) / (1 - bounce);
                y = low + (1.04 - low) * u + Math.sin(u * Math.PI) * .12;
            }
        }
        return { x, y, z, visible: this.active && this.pause <= 0 };
    }
    strike() {
        this.struck = this.age;
        if (!this.active || this.pause > 0)
            return false;
        const b = this.ball(), distance = Math.hypot(b.x - this.player.x, b.z - this.player.z - .35), reach = this.sport === 'pingpong' ? .80 : 1.05;
        if (this.direction !== -1 || distance > reach || b.y > 2.15) {
            this.feedback = distance > reach ? '靠近落点再挥拍' : '等待来球';
            return false;
        }
        this.fault = false;
        this.direction = 1;
        this.progress = 0;
        this.from = { x: b.x, z: b.z };
        this.to = { x: (this.random() - .5) * (this.sport === 'badminton' ? 4.1 : this.sport === 'tennis' ? 6 : 1.05), z: this.length - .35 };
        this.returns++;
        this.feedback = '有效回球';
        const quality = Math.max(0, 1 - distance / reach);
        this.arc = this.sport === 'badminton' ? .32 + quality * 1.9 : this.sport === 'tennis' ? .25 + quality * 1.05 : .07 + quality * .22;
        return true;
    }
    point(player, message) { this.fault = false; this.scores[player ? 0 : 1]++; this.feedback = message; this.pause = 1.15; this.returns = 0; }
    update(dt) {
        if (!this.active)
            return this.state();
        dt = Math.min(.1, Math.max(0, dt));
        this.age += dt;
        if (this.pause > 0) {
            this.pause -= dt;
            if (this.pause <= 0)
                this.serve();
            return this.state();
        }
        const before = this.ball();
        this.progress += dt / (this.sport === 'badminton' ? 2.0 : this.sport === 'tennis' ? 1.7 : 1.2);
        const ball = this.ball(), net = this.length / 2;
        if ((before.z - net) * (ball.z - net) <= 0 && before.z !== ball.z) {
            const u = (net - before.z) / (ball.z - before.z), height = before.y + (ball.y - before.y) * u;
            if (height < this.netHeight + (this.sport === 'pingpong' ? .025 : .035)) {
                this.point(this.direction < 0, '触网 · ' + (this.direction < 0 ? '你得分' : '对手得分'));
                return this.state();
            }
        }
        const target = this.direction > 0 ? this.to.x : this.opponent.x, step = dt * (this.sport === 'pingpong' ? 2 : 3.2);
        this.opponent.x += Math.max(-step, Math.min(step, target - this.opponent.x));
        if (this.progress >= 1) {
            if (this.direction < 0)
                this.point(this.fault, this.fault ? '对手回球出界 · 你得分' : '未接到来球 · 对手得分');
            else if (Math.abs(this.opponent.x - this.to.x) > .55 || this.returns >= 4 || this.random() > .91) {
                this.fault = true;
                this.opponentStruck = this.age;
                this.direction = -1;
                this.progress = 0;
                this.from = { x: this.opponent.x, z: this.length - .35 };
                this.to = { x: (this.random() > .5 ? 1 : -1) * (this.width + 1.6), z: .20 };
                this.arc = this.sport === 'badminton' ? 1.7 : this.sport === 'tennis' ? .8 : .20;
                this.feedback = '对手回球';
            }
            else {
                this.opponentStruck = this.age;
                this.feedback = '对手回球';
                this.serve();
            }
        }
        return this.state();
    }
    state() { return { player: { ...this.player }, opponent: { ...this.opponent, hit: this.age - this.opponentStruck < .45 }, ball: this.ball(), hit: this.age - this.struck < .45, prompt: `${this.sport === 'badminton' ? '羽毛球' : this.sport === 'tennis' ? '网球' : '乒乓球'} ${this.scores[0]} : ${this.scores[1]} · ${this.feedback} · WASD 接球 · 空格挥拍 · F 退出`, score: [...this.scores], active: this.active }; }
}
