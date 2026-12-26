import { clamp, distance, mix, segment } from './data'
import type { Graph, Point } from './data'
export interface Route {
  path: Point[]
  length: number
  distances: number[]
  nodes: number[]
  start: string
  end: string
}
export class Router {
  private links: [number, number][][]
  constructor(public graph: Graph) {
    this.links = graph.nodes.map(() => [])
    graph.edges.forEach(([a, b]) => {
      const w = distance(graph.nodes[a], graph.nodes[b])
      this.links[a].push([b, w])
      this.links[b].push([a, w])
    })
  }
  nearest(p: Point, predicate?: (p: Point) => boolean) {
    let best = 1e12,
      index = -1
    this.graph.nodes.forEach((q, i) => {
      const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2
      if (d < best && (!predicate || predicate(q))) {
        best = d
        index = i
      }
    })
    return index
  }
  // Straight-line distance is an admissible heuristic for the length-weighted pedestrian graph.
  route(from: number, to: number, start = '', end = ''): Route | null {
    const n = this.links.length
    if (!this.links[from] || !this.links[to]) return null
    const { nodes } = this.graph
    const cost = new Float64Array(n).fill(Infinity),
      prev = new Int32Array(n).fill(-1),
      closed = new Uint8Array(n)
    const heap: [number, number][] = []
    function push(v: [number, number]) {
      let i = heap.length
      heap.push(v)
      while (i) {
        let k = (i - 1) >> 1
        if (heap[k][0] <= v[0]) break
        heap[i] = heap[k]
        i = k
      }
      heap[i] = v
    }
    function pop() {
      const v = heap[0],
        last = heap.pop()!
      if (heap.length) {
        let i = 0
        while (i * 2 + 1 < heap.length) {
          let k = i * 2 + 1
          if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++
          if (heap[k][0] >= last[0]) break
          heap[i] = heap[k]
          i = k
        }
        heap[i] = last
      }
      return v
    }
    cost[from] = 0
    push([0, from])
    while (heap.length) {
      const [, u] = pop()
      if (closed[u]) continue
      if (u === to) break
      closed[u] = 1
      for (const [v, w] of this.links[u]) {
        if (closed[v]) continue
        const c = cost[u] + w
        if (c >= cost[v]) continue
        cost[v] = c
        prev[v] = u
        push([c + distance(nodes[v], nodes[to]), v])
      }
    }
    if (!isFinite(cost[to])) return null
    const order = []
    for (let v = to; v >= 0; v = prev[v]) order.push(v)
    order.reverse()
    return {
      path: order.map(i => nodes[i]),
      length: cost[to],
      distances: order.map(i => cost[i]),
      nodes: order,
      start,
      end,
    }
  }
}
export function sample(r: Route, s: number): Point {
  const d = clamp(s, 0, r.length)
  if (d <= 0 || r.path.length === 1) return r.path[0]
  let a = 0,
    b = r.path.length - 1
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (r.distances[m] < d) a = m
    else b = m
  }
  const p = r.path[a],
    q = r.path[b],
    t = clamp((d - r.distances[a]) / (r.distances[b] - r.distances[a] || 1))
  return [mix(p[0], q[0], t), mix(p[1], q[1], t)]
}
export function closestOnRoute(p: Point, r: Route) {
  let d = Infinity,
    s = 0
  for (let i = 1; i < r.path.length; i++) {
    const nearest = segment(p, r.path[i - 1], r.path[i])
    if (nearest.d < d) {
      d = nearest.d
      s = mix(r.distances[i - 1], r.distances[i], nearest.t)
    }
  }
  return { d, s }
}
