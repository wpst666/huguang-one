import { CLUBHOUSE, ENTRANCE, GARDEN, LAKE_OUTLINE, PARKING, PROMENADE, ROADS, } from '../../data/community.js';
const PLOT_MARGIN = 5.2;
const FOOTPRINT = {
    A: [18, 14],
    B: [15, 12],
    C: [13, 11],
};
const PLAYGROUNDS = [
    { x: 35, z: 40 },
    { x: 35, z: -92 },
    { x: 146, z: 118 },
];
const TENNIS = { x: 148, z: 94 };
function lakeNearest(x, z) {
    let best = { x: LAKE_OUTLINE[0][0], z: LAKE_OUTLINE[0][1], distance: Infinity };
    for (let i = 0; i < LAKE_OUTLINE.length; i += 1) {
        const [x1, z1] = LAKE_OUTLINE[i];
        const [x2, z2] = LAKE_OUTLINE[(i + 1) % LAKE_OUTLINE.length];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = dx * dx + dz * dz;
        const t = len > 0 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / len)) : 0;
        const px = x1 + t * dx;
        const pz = z1 + t * dz;
        const distance = Math.hypot(x - px, z - pz);
        if (distance < best.distance)
            best = { x: px, z: pz, distance };
    }
    return best;
}
export function gateOf(building) {
    const [, d] = FOOTPRINT[building.type];
    const gateLocal = (d + PLOT_MARGIN * 2) / 2 - 0.7;
    // 前门在局部 +z，旋转到世界
    const cos = Math.cos(building.rotation);
    const sin = Math.sin(building.rotation);
    return {
        x: building.x + gateLocal * sin + 0 * cos,
        z: building.z + gateLocal * cos - 0 * sin,
    };
}
export function facilityAnchors(building) {
    const lake = lakeNearest(building.x, building.z);
    const playground = PLAYGROUNDS.reduce((best, item) => Math.hypot(building.x - item.x, building.z - item.z) <
        Math.hypot(building.x - best.x, building.z - best.z)
        ? item
        : best);
    return [
        { id: 'entrance', name: '入口广场', x: ENTRANCE.x, z: ENTRANCE.z },
        { id: 'lake', name: '中央湖区', x: lake.x, z: lake.z },
        { id: 'clubhouse', name: '会所', x: CLUBHOUSE.x, z: CLUBHOUSE.z },
        { id: 'tennis', name: '网球场', x: TENNIS.x, z: TENNIS.z },
        { id: 'playground', name: '儿童乐园', x: playground.x, z: playground.z },
        { id: 'parking', name: '停车场', x: PARKING.x, z: PARKING.z },
    ];
}
class WalkGraph {
    nodes = [];
    adjacency = [];
    addNode(x, z) {
        this.nodes.push({ x, z });
        this.adjacency.push([]);
        return this.nodes.length - 1;
    }
    addEdge(a, b) {
        if (a === b)
            return;
        const weight = Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].z - this.nodes[b].z);
        this.adjacency[a].push({ to: b, weight });
        this.adjacency[b].push({ to: a, weight });
    }
    nearest(x, z) {
        let best = { index: -1, distance: Infinity };
        for (let i = 0; i < this.nodes.length; i += 1) {
            const distance = Math.hypot(this.nodes[i].x - x, this.nodes[i].z - z);
            if (distance < best.distance)
                best = { index: i, distance };
        }
        return best;
    }
    shortest(start, end) {
        const size = this.nodes.length;
        const dist = new Array(size).fill(Infinity);
        const prev = new Array(size).fill(-1);
        const visited = new Array(size).fill(false);
        dist[start] = 0;
        for (let step = 0; step < size; step += 1) {
            let current = -1;
            let best = Infinity;
            for (let i = 0; i < size; i += 1) {
                if (!visited[i] && dist[i] < best) {
                    best = dist[i];
                    current = i;
                }
            }
            if (current < 0)
                break;
            if (current === end)
                break;
            visited[current] = true;
            for (const edge of this.adjacency[current]) {
                if (dist[current] + edge.weight < dist[edge.to]) {
                    dist[edge.to] = dist[current] + edge.weight;
                    prev[edge.to] = current;
                }
            }
        }
        if (!Number.isFinite(dist[end]))
            return { distance: Infinity, indices: [] };
        const indices = [];
        let node = end;
        while (node >= 0) {
            indices.push(node);
            node = prev[node];
        }
        indices.reverse();
        return { distance: dist[end], indices };
    }
}
function samplePolyline(points, step = 6) {
    const out = [];
    for (let i = 0; i < points.length - 1; i += 1) {
        const [x1, z1] = points[i];
        const [x2, z2] = points[i + 1];
        const length = Math.hypot(x2 - x1, z2 - z1);
        const count = Math.max(1, Math.ceil(length / step));
        for (let k = 0; k < count; k += 1) {
            const t = k / count;
            out.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]);
        }
    }
    const last = points[points.length - 1];
    if (last)
        out.push(last);
    return out;
}
let cachedGraph = null;
function buildGraph() {
    if (cachedGraph)
        return cachedGraph;
    const graph = new WalkGraph();
    const roadNodes = [];
    // 道路中心线
    for (const road of ROADS) {
        const samples = samplePolyline([road.from, road.to], 6);
        let previous = graph.addNode(samples[0][0], samples[0][1]);
        roadNodes.push(previous);
        for (let i = 1; i < samples.length; i += 1) {
            const current = graph.addNode(samples[i][0], samples[i][1]);
            roadNodes.push(current);
            graph.addEdge(previous, current);
            previous = current;
        }
    }
    // 滨湖步道
    const promenade = samplePolyline(PROMENADE, 6);
    const promenadeNodes = [];
    let promPrev = graph.addNode(promenade[0][0], promenade[0][1]);
    promenadeNodes.push(promPrev);
    for (let i = 1; i < promenade.length; i += 1) {
        const current = graph.addNode(promenade[i][0], promenade[i][1]);
        promenadeNodes.push(current);
        graph.addEdge(promPrev, current);
        promPrev = current;
    }
    // 滨湖步道接入最近道路节点，保证湖区可步行到达
    for (const promIndex of promenadeNodes) {
        let bestRoad = -1;
        let bestDistance = Infinity;
        for (const roadIndex of roadNodes) {
            const distance = Math.hypot(graph.nodes[promIndex].x - graph.nodes[roadIndex].x, graph.nodes[promIndex].z - graph.nodes[roadIndex].z);
            if (distance < bestDistance) {
                bestDistance = distance;
                bestRoad = roadIndex;
            }
        }
        if (bestRoad >= 0 && bestDistance < 40)
            graph.addEdge(promIndex, bestRoad);
    }
    // 中央园林环形步道，连接南北主路
    const ringSegments = 48;
    const ringNodes = [];
    for (let i = 0; i < ringSegments; i += 1) {
        const angle = (i / ringSegments) * Math.PI * 2;
        const x = GARDEN.x + Math.cos(angle) * GARDEN.ring;
        const z = GARDEN.z + Math.sin(angle) * GARDEN.ring;
        ringNodes.push(graph.addNode(x, z));
    }
    for (let i = 0; i < ringNodes.length; i += 1) {
        graph.addEdge(ringNodes[i], ringNodes[(i + 1) % ringNodes.length]);
    }
    // 交叉口/邻近节点互联
    for (let i = 0; i < graph.nodes.length; i += 1) {
        for (let j = i + 1; j < graph.nodes.length; j += 1) {
            const distance = Math.hypot(graph.nodes[i].x - graph.nodes[j].x, graph.nodes[i].z - graph.nodes[j].z);
            if (distance <= 7)
                graph.addEdge(i, j);
        }
    }
    cachedGraph = graph;
    return graph;
}
export function routeToFacility(building, facilityId) {
    const anchors = facilityAnchors(building);
    const anchor = anchors.find((item) => item.id === facilityId) ?? anchors[0];
    const gate = gateOf(building);
    const graph = buildGraph();
    const gateNode = graph.nearest(gate.x, gate.z);
    const anchorNode = graph.nearest(anchor.x, anchor.z);
    const straight = Math.hypot(anchor.x - gate.x, anchor.z - gate.z);
    if (gateNode.index < 0 || anchorNode.index < 0) {
        return {
            facilityId: anchor.id,
            facilityName: anchor.name,
            distance: Math.round(straight),
            method: 'straight',
            points: [
                [gate.x, gate.z],
                [anchor.x, anchor.z],
            ],
        };
    }
    const path = graph.shortest(gateNode.index, anchorNode.index);
    if (!Number.isFinite(path.distance)) {
        return {
            facilityId: anchor.id,
            facilityName: anchor.name,
            distance: Math.round(straight),
            method: 'straight',
            points: [
                [gate.x, gate.z],
                [anchor.x, anchor.z],
            ],
        };
    }
    const points = [[gate.x, gate.z]];
    for (const index of path.indices)
        points.push([graph.nodes[index].x, graph.nodes[index].z]);
    points.push([anchor.x, anchor.z]);
    const distance = gateNode.distance + path.distance + anchorNode.distance;
    return {
        facilityId: anchor.id,
        facilityName: anchor.name,
        distance: Math.round(distance),
        method: 'path',
        points,
    };
}
export function pathDistances(building) {
    return facilityAnchors(building).map((anchor) => {
        const route = routeToFacility(building, anchor.id);
        return { id: anchor.id, name: anchor.name, distance: route.distance, method: route.method };
    });
}
