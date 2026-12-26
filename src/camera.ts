import { PerspectiveCamera, Vector3, Quaternion, Euler, Plane, Raycaster, Vector2 } from 'three'
import { bounds, clamp, distance, ease, mix, offset, turn, smooth, mobile } from './data'
import type { Point, Mode, Place, Settings, Data } from './data'
import { Spatial } from './spatial'
import { underpassDistance } from './scene/railway/plan'
import { Router, sample } from './route'
import type { Route } from './route'
export type Pose = { x: number; y: number; z: number; radius: number; bearing: number; tilt: number }
interface Tween {
  start: Pose
  end: Pose
  elapsed: number
  duration: number
  arch: number
}
export interface Walkthrough {
  routes: Route[]
  index: number
  metres: number
  paused: boolean
  pace: number
  dwell: number
}
const home: Pose = { x: -126, y: 1, z: 83, radius: mobile ? 997 : 784, bearing: -0.463, tilt: 0.585 }
const make = (c: Point, r: number, b: number, t: number, y = 2): Pose => ({
  x: c[0],
  z: c[1],
  y,
  radius: r,
  bearing: b,
  tilt: t,
})
const eye = (p: Pose) =>
  new Vector3(
    p.x + Math.sin(p.bearing) * p.radius * Math.cos(p.tilt),
    p.y + p.radius * Math.sin(p.tilt),
    p.z + Math.cos(p.bearing) * p.radius * Math.cos(p.tilt),
  )
const toPose = (from: Point, y: number, to: Point, ty: number): Pose => {
  const h = Math.hypot(from[0] - to[0], from[1] - to[1])
  return {
    x: to[0],
    y: ty,
    z: to[1],
    radius: Math.hypot(h, y - ty),
    bearing: Math.atan2(from[0] - to[0], from[1] - to[1]),
    tilt: Math.atan2(y - ty, h),
  }
}
export function focusPose(q: Place, close = false): Pose {
  let c = q.center
  const a = q.angle,
    b = q.profile
  const obs = (x: number, y: number, z: number, tx: number, ty: number, tz: number, angle = a) =>
    toPose(offset(c, angle, x, z), y, offset(c, angle, tx, tz), ty)
  switch (b) {
    case 'southgate':
      return close ? obs(1, 3.15, 25, 0, 2.05, 0) : obs(7, 7.5, 52, 0, 3.2, 0)
    case 'westgate':
      return close ? obs(4, 3.6, -41, 0, 5, -65) : obs(17, 13, -13, 0, 4.7, -62)
    case 'eastgate':
      return close ? obs(1, 2.15, 15, 0, 2.7, 0) : obs(4.9, 6, 26, 0, 2.7, 0)
    case 'northgate':
    case 'gradgate':
      return obs(4, 4, close ? 13 : 24, 0, 2.6, 0)
    case 'library':
      return close ? obs(53, 4.9, 70, 26, 16, -6, -0.317) : obs(79, 49, 119, 25, 18, -14, -0.317)
    case 'physics':
      return close ? obs(3, 2.6, 44, 3, 6, 17, -0.317) : toPose([-157, 575], 48, [-216, 483], 8.1)
    case 'optics':
      return close ? obs(-84, 4.2, 22, -46, 7.6, 13, 0) : toPose([-489, -202], 31, [-380, -213], 11.4)
    case 'finance':
      return close ? toPose([30, 361], 3.4, [67, 350], 6) : toPose([-17, 417], 52, [92, 346], 9)
    case 'humanities':
      return close ? toPose([-14, 240], 3.6, [35, 246], 9.1) : toPose([-55, 282], 48, [75, 248], 9)
    case 'language':
      return close ? toPose([48.84, 453.83], 2.8, [82.84, 420.83], 8.8) : toPose([42, 496], 36, c, 7.7)
    case 'admin':
      return close ? toPose([104, 582], 7, c, 18) : toPose([57, 598], 43, [138, 536], 19)
    case 'theatre':
      return close ? toPose([192, -699], 4.8, [159, -690], 8.2) : toPose([246, -691], 37, [150, -688], 10)
    case 'greenchem':
      return close ? obs(45, 11, 86, 9, 19, 18) : obs(108, 75, 157, 0, 16, 0)
    case 'xiayu':
      return close ? toPose([69, -121], 6, [101, -152], 7) : toPose([37, -99], 28, [117, -163], 6)
    case 'union':
      return close ? toPose([-39, -212], 5, [6, -249], 7) : toPose([-60, -164], 49, [19, -261], 6)
    case 'underpass':
      return close ? obs(-21, 2.4, 0, 0, 0.35, 0) : obs(-44, 17, 24, 0, 1.9, 0)
    case 'monument':
      return toPose(close ? [11, -127] : [19, -121], close ? 2.1 : 5.6, c, 3.46)
    case 'gym':
      return close ? toPose([-26, -310], 3.1, [4, -340], 7) : toPose([-68, -230], 67, c, 10)
    case 'coast':
      return toPose(close ? [-243, 565] : [-376, 693], close ? 5 : 53, c, close ? 14 : 18)
    case 'stadium':
      return obs(close ? 31 : 118, close ? 13 : 112, close ? 64 : 158, 0, close ? 3 : 0, 0)
    case 'stand':
      return toPose(close ? [211, -325] : [255, -302], close ? 4 : 39, c, 5)
    case 'bridge':
      return q.id === 'w351181088'
        ? make(c, close ? 14 : 32, 0.53, close ? 0.19 : 0.46, 1.12)
        : make(c, close ? 29 : 71, 0.78, close ? 0.21 : 0.54, 1.3)
    case 'landscape':
      return q.id === 'blossom'
        ? close
          ? toPose([-17.33, -217.54], 7.8, [-68.49, -246.44], 1.6)
          : toPose([18, -170], 29, [-65, -239], 2.2)
        : make(c, close ? 81 : 173, 0.41, close ? 0.24 : 0.59, 1)
  }
  if (q.id === 'w288190683') return close ? obs(-15, 2.15, -30, -24, 4.65, -10) : obs(-42, 45, 109, 0, 7, 0)
  if (q.id === 'w288190684') return close ? obs(19, 1.9, 33, 19, 4.33, 11) : obs(-47, 48, -96, 0, 7, 0)
  if (q.id === 'w288190693')
    return close ? obs(-21.8, 2.05, -11, -22, 3.86, 7.46) : obs(-80, 59, -81, -3, 8, 2)
  if (q.id === 'w288190692')
    return close ? obs(-5.8, 1.86, 29, -5.64, 4.23, 7.4) : obs(-37, 44, 116, -1, 7, 0)
  const bb = bounds(q.rings.flat(2)),
    span = Math.max(bb.w, bb.d, 32)
  c = bb.c
  let bearing = Math.atan2((q.access?.[0] ?? c[0] + 10) - c[0], (q.access?.[1] ?? c[1] + 20) - c[1])
  bearing += 0.31
  if (close && q.access && distance(c, q.access) > 9)
    return toPose(q.access, 3.1, c, Math.min(q.height * 0.42, 13))
  return make(
    c,
    Math.max(span * (close ? 0.78 : 1.26), q.height * 2.4, 31),
    bearing,
    close ? 0.25 : 0.49,
    q.height * 0.34,
  )
}
export class Controls {
  camera = new PerspectiveCamera(mobile ? 57 : 46, 1, 0.15, 6000)
  mode: Mode = 'orbit'
  pose: Pose = { ...home }
  desired: Pose = { ...home }
  tour: Walkthrough | null = null
  held = new Set<string>()
  speed = 33
  moving = false
  stick: Point = [0, 0]
  onMode: () => void = () => {}
  onTour: (finish?: boolean) => void = () => {}
  onClick: (x: number, y: number, dbl: boolean) => void = () => {}
  onHover: (x: number, y: number) => void = () => {}
  onManual: () => void = () => {}
  onLock: () => void = () => {}
  private tween: Tween | null = null
  onPin: (id: string) => void = () => {}
  private pointer = new Map<number, { x: number; y: number; button: number; pin?: string }>()
  private lastPress: { x: number; y: number; at: number } | null = null
  private dragTotal = 0
  private yaw = 0
  private pitch = 0
  private yawTarget = 0
  private pitchTarget = 0
  private velocity = new Vector3()
  private flight: {
    p: Vector3
    q: Quaternion
    t: number
    to: Vector3
    end: Quaternion
    len: number
    hop: number
  } | null = null
  private bob = 0
  private lift = 0
  private frameOffset = new Vector2()
  readonly frameAim = new Vector2()
  constructor(
    public canvas: HTMLCanvasElement,
    public data: Data,
    public spatial: Spatial,
    public router: Router,
    public settings: Settings,
  ) {
    this.bind()
    this.resize()
    this.pose = { ...home, bearing: -0.218, radius: 1090, tilt: 0.79, z: -27 }
    this.setOrbit(this.pose)
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight
    this.frameOffset.set(0, 0)
    this.camera.clearViewOffset()
    this.camera.updateProjectionMatrix()
  }
  startIntro() {
    this.glide({ ...home }, this.settings.motion ? 2.3 : 0, 0)
  }
  get locked() {
    return document.pointerLockElement === this.canvas
  }
  get target(): Point {
    return this.mode === 'orbit'
      ? [this.pose.x, this.pose.z]
      : [this.camera.position.x, this.camera.position.z]
  }
  get heading() {
    return this.camera.rotation.order === 'YXZ'
      ? -this.camera.rotation.y
      : this.mode === 'orbit'
        ? -this.pose.bearing
        : -this.yaw
  }
  get compass() {
    const dir = this.camera.getWorldDirection(new Vector3())
    return Math.atan2(dir.x, -dir.z)
  }
  get transitioning() {
    return !!this.tween || !!this.flight
  }
  private setOrbit(p: Pose) {
    const pos = eye(p)
    if (pos.y < 1.5) pos.y = 1.5
    // Raise a shallow orbit eye above geometry while preserving the point of interest.
    const obj = this.spatial.at([pos.x, pos.z], pos.y, 0.16)
    if (obj && pos.y < obj.height + 1.4) pos.y = obj.height + 1.52
    this.camera.position.copy(pos)
    this.camera.lookAt(p.x, p.y, p.z)
  }
  private bind() {
    const c = this.canvas
    c.addEventListener('contextmenu', e => e.preventDefault())
    c.addEventListener(
      'wheel',
      e => {
        e.preventDefault()
        this.manual()
        const d = clamp(e.deltaY * (e.deltaMode === 1 ? 18 : 1), -250, 250)
        if (this.mode === 'orbit') this.zoom(Math.exp(d * 0.00142), e.clientX, e.clientY)
        else if (this.mode === 'fly') {
          this.speed = clamp(this.speed * Math.exp(-d * 0.0019), 3, 160)
          this.onMode()
        }
      },
      { passive: false },
    )
    document.addEventListener('pointerdown', e => {
      const pin = (e.target as HTMLElement).closest<HTMLElement>('[data-pin]')?.dataset.pin
      if (this.locked || (e.target !== c && !pin)) return
      c.focus({ preventScroll: true })
      this.pointer.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, pin })
      if (this.pointer.size === 1) this.dragTotal = 0
      else this.dragTotal = 20
      try {
        c.setPointerCapture(e.pointerId)
      } catch {}
    })
    c.addEventListener('pointermove', e => {
      if (this.locked) return
      const p = this.pointer.get(e.pointerId)
      if (!p) {
        if (e.pointerType !== 'touch') this.onHover(e.clientX, e.clientY)
        return
      }
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      this.dragTotal += Math.hypot(dx, dy)
      if (this.dragTotal > 3.2) {
        this.manual()
        const other = Array.from(this.pointer.entries()).find(([id]) => id !== e.pointerId)?.[1]
        if (other && this.mode === 'orbit') {
          const oldD = Math.hypot(p.x - other.x, p.y - other.y),
            nd = Math.hypot(e.clientX - other.x, e.clientY - other.y)
          if (nd > 8 && oldD > 8) this.zoom(oldD / nd)
          this.pan(dx * 0.5, dy * 0.5)
        } else if (this.mode === 'orbit') {
          if (p.button !== 0 || e.shiftKey || e.ctrlKey) this.pan(dx, dy)
          else {
            this.desired.bearing -= dx * 0.0052
            this.desired.tilt = clamp(
              this.desired.tilt + dy * 0.0043,
              Math.asin(clamp((1.49 - this.desired.y) / this.desired.radius, -0.74, 0.1)),
              Math.PI * 0.5 - 0.002,
            )
          }
        } else this.look(dx, dy, e.pointerType === 'touch' ? 0.004 : 0.0032)
      }
      p.x = e.clientX
      p.y = e.clientY
    })
    c.addEventListener('pointerleave', () => this.onHover(-1, -1))
    c.addEventListener('pointerup', e => {
      const p = this.pointer.get(e.pointerId)
      this.pointer.delete(e.pointerId)
      if (!p || this.dragTotal > 5 || p.button !== 0 || this.locked) return
      if (p.pin) {
        this.onPin(p.pin)
        return
      }
      let last = this.lastPress,
        t = performance.now(),
        dbl = !!last && t - last.at < 360 && Math.hypot(last.x - e.clientX, last.y - e.clientY) < 14
      this.lastPress = dbl ? null : { x: e.clientX, y: e.clientY, at: t }
      if (this.mode === 'walk' || this.mode === 'fly') {
        if (e.pointerType !== 'touch') this.requestLock()
        return
      }
      this.onClick(e.clientX, e.clientY, dbl)
    })
    c.addEventListener('pointercancel', e => this.pointer.delete(e.pointerId))
    document.addEventListener('mousemove', e => {
      if (this.locked) this.look(e.movementX, e.movementY, 0.0021)
    })
    document.addEventListener('pointerlockchange', () => {
      this.held.clear()
      this.pointer.clear()
      this.onLock()
    })
    document.addEventListener('pointerlockerror', () => this.onLock())
    window.addEventListener('blur', () => {
      this.held.clear()
      this.pointer.clear()
      this.stick = [0, 0]
      this.velocity.set(0, 0, 0)
    })
    window.addEventListener('keydown', e => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey
      )
        return
      if (
        [
          'KeyW',
          'KeyS',
          'KeyA',
          'KeyD',
          'KeyQ',
          'KeyE',
          'ShiftLeft',
          'ShiftRight',
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          'Space',
        ].includes(e.code)
      ) {
        if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return
        e.preventDefault()
        if (this.tour && e.code === 'Space' && !e.repeat) {
          this.pauseTour()
          return
        }
        if (this.tour) this.takeover()
        this.manual()
        this.held.add(e.code)
      }
      if ((this.mode === 'walk' || this.mode === 'fly') && e.code === 'KeyL') this.requestLock()
    })
    window.addEventListener('keyup', e => this.held.delete(e.code))
  }
  requestLock() {
    if (this.locked || !this.canvas.requestPointerLock) return
    try {
      const r = this.canvas.requestPointerLock() as Promise<void> | undefined
      r?.catch(() => this.onLock())
    } catch {
      this.onLock()
    }
  }
  unlock() {
    if (this.locked) document.exitPointerLock?.()
  }
  private look(x: number, y: number, rate: number) {
    this.yawTarget -= x * rate
    this.pitchTarget = clamp(this.pitchTarget - y * rate, -1.48, 1.45)
  }
  private manual() {
    if (this.tour) this.takeover()
    if (this.tween) {
      this.tween = null
      this.desired = { ...this.pose }
    }
    this.onManual()
  }
  private pan(dx: number, dy: number) {
    let p = this.desired,
      k = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * p.radius) / innerHeight
    const x = -dx * k,
      z = (-dy * k) / Math.max(0.32, Math.sin(p.tilt)),
      a = p.bearing
    this.moveFocus(x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a))
  }
  private moveFocus(x: number, z: number) {
    const p = this.desired
    p.x = clamp(p.x + x, -920, 920)
    p.z = clamp(p.z + z, -954, 954)
  }
  groundHit(x: number, y: number) {
    let ray = new Raycaster()
    ray.setFromCamera(new Vector2((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight), this.camera)
    const q = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3())
    return q && Math.abs(q.x) < 1500 && Math.abs(q.z) < 1500 ? ([q.x, q.z] as Point) : null
  }
  zoom(factor: number, x?: number, y?: number) {
    if (this.mode !== 'orbit') {
      if (this.mode === 'fly') {
        this.speed = clamp(this.speed / factor, 3, 160)
        this.onMode()
      }
      return
    }
    this.manual()
    let p = this.desired
    if (x !== undefined && y !== undefined) {
      const hit = this.groundHit(x, y)
      if (hit) {
        let k = clamp((1 - factor) * 0.72, -0.16, 0.18)
        this.moveFocus((hit[0] - p.x) * k, (hit[1] - p.z) * k)
      }
    }
    p.radius = clamp(p.radius * factor, 2.2, mobile ? 4600 : 3200)
    if (p.radius < 110) p.y = Math.min(p.y, p.radius * 0.3)
  }
  private orbitHere() {
    if (this.mode === 'orbit') return
    this.flight = null
    const eye = this.camera.position,
      dir = this.camera.getWorldDirection(new Vector3())
    const r = clamp(eye.y / Math.max(-dir.y, 0.14), 8, 940),
      tilt = clamp(Math.asin(-dir.y), 0.065, 1.565)
    let pos = eye.clone().addScaledVector(dir, r)
    this.pose = make(
      [pos.x, pos.z],
      r,
      Math.atan2(-dir.x, -dir.z),
      tilt,
      Math.max(0.5, eye.y - r * Math.sin(tilt)),
    )
    this.desired = { ...this.pose }
    this.tour = null
    this.mode = 'orbit'
    this.unlock()
    this.onMode()
  }
  glide(p: Pose, duration = 1.4, hop?: number) {
    this.orbitHere()
    const travel = distance([this.pose.x, this.pose.z], [p.x, p.z])
    let arch = hop ?? Math.min(travel * 0.32, 205) * (1 - clamp((this.pose.radius + p.radius) / 1750))
    this.desired = { ...p }
    this.tween = {
      start: { ...this.pose },
      end: { ...p },
      elapsed: 0,
      duration: this.settings.motion ? duration : 0.001,
      arch,
    }
  }
  /**
   * Use the mapped entrance as the anchor for close-ups. Try adjacent angles if an actual
   * volume or foreground tree blocks the sightline. The model itself is never repositioned.
   */
  clearPose(q: Place, close = false) {
    let desired = focusPose(q, close)
    const plaque = this.data.models.signs.find(s => s.id === q.id && !s.round)
    if (
      close &&
      plaque &&
      q.profile !== 'theatre' &&
      q.category !== '校门' &&
      !['admin', 'greenchem', 'union', 'xiayu'].includes(q.profile)
    ) {
      const p = plaque.p
      const wide = q.profile === 'teaching' || q.profile === 'research'
      const eyeTarget = Math.min(q.height * 0.57, wide ? 6.15 : 4.55)
      desired = make(p, wide ? 32 : 23, -plaque.a + 0.11, q.height < 7 ? -0.015 : -0.068, eyeTarget)
    }
    if (innerWidth <= 760) desired.radius *= 1.25
    const original = desired
    const focus: Point = [desired.x, desired.z]
    const corners = this.data.landscape.trees.filter(
      t => t[4] !== 5 && Math.hypot(t[0] - focus[0], t[1] - focus[1]) < desired.radius + 13,
    )
    const isGate = q.category === '校门' || q.profile === 'monument' || q.profile === 'underpass'
    let best = 1e9
    const delta = [0, 0.19, -0.19, 0.37, -0.37, 0.65, -0.65, 1.04, -1.04, 1.58, -1.58, 2.12, -2.12, Math.PI]
    for (const up of [0, 0.16, 0.34]) {
      for (let da of delta) {
        const a = original.bearing + da
        const p = { ...original, bearing: a, tilt: clamp(original.tilt + up, -0.63, 1.32) }
        let pos = eye(p),
          start: Point = [pos.x, pos.z]
        let score = Math.abs(da) * (isGate ? 12 : 2.2) + up * 11
        if (score >= best) continue
        const obj = this.spatial.at(start, pos.y, 0.45)
        if (obj) {
          score += 200 + obj.height
        }
        const dx = p.x - pos.x,
          dz = p.z - pos.z,
          dd = dx * dx + dz * dz || 1
        for (let k = 1; k < 24; k++) {
          const f = k / 24,
            o = this.spatial.at([pos.x + dx * f, pos.z + dz * f], mix(pos.y, p.y, f), 0.015)
          if (o?.place && o.place.id !== q.id) {
            score += 32
            break
          }
        }
        for (const [x, z, h, w] of corners) {
          const t = clamp(((x - pos.x) * dx + (z - pos.z) * dz) / dd)
          if (t > 0.85) continue
          const d = Math.hypot(x - pos.x - dx * t, z - pos.z - dz * t)
          const ht = mix(pos.y, p.y, t)
          if (d < w * 0.785 && ht < h * 1.09 && ht > h * 0.2) score += (1 - d / (w * 0.84)) * 9 * (1 - t)
          if (d < 0.6 && ht < h * 0.65) score += 3
        }
        if (score < best) {
          best = score
          desired = p
        }
      }
      if (best < 0.32) break
    }
    return desired
  }
  landing(q: Place): { pos: Point; target: Point } {
    const sign = this.data.models.signs.find(s => s.id === q.id && !s.round)
    let aim = sign?.p ?? q.center
    if (q.profile === 'underpass') return { pos: q.access ?? q.center, target: q.center }
    if (q.profile === 'library') aim = [-143, 191]
    else if (q.profile === 'westgate' || q.id === 'westgate') aim = offset(q.center, q.angle, 0, -65)
    else if (q.id === 'southgate') aim = offset(q.center, q.angle, -22, -130)
    else if (q.profile === 'bridge' && q.access && distance(q.center, q.access) < 7) {
      aim = offset(q.center, q.angle, 20, 0)
    }
    const start = q.access ?? q.center
    const candidates = this.data.graph.nodes.filter(p => distance(start, p) < 21 && this.spatial.legal(p))
    const near = this.data.landscape.trees.filter(t => Math.hypot(start[0] - t[0], start[1] - t[1]) < 43)
    let best = Infinity,
      pos = start
    for (let p of candidates) {
      const dx = aim[0] - p[0],
        dz = aim[1] - p[1],
        d = Math.hypot(dx, dz)
      let score = distance(start, p) * 0.124 + (d < 6 ? 2 : 0)
      for (let i = 1; i <= 18; i++) {
        const t = Math.min(1, ((Math.min(d, 28) / (d || 1)) * i) / 18)
        const obj = this.spatial.at([p[0] + dx * t, p[1] + dz * t], 1.8, 0.25)
        if (obj?.place && obj.place.id !== q.id) score += 1.5
        else if (obj && !obj.place && i < 10) score += 1
      }
      for (const [x, z, , w, k] of near) {
        const t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (d * d || 1))
        if (t < 0.73 && Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < (k === 5 ? w * 0.6 : 0.75))
          score += 2
      }
      if (score < best) {
        best = score
        pos = p
      }
    }
    return { pos, target: aim }
  }
  focus(q: Place, close = false) {
    const dest = this.clearPose(q, close)
    this.glide(dest, close ? 1.05 : 1.65)
  }
  locate(p: Point, range = 146) {
    this.glide(make(p, range, this.pose.bearing, 0.79), 1.1)
  }
  overview() {
    this.glide({ ...home, radius: mobile ? 1090 : 784 }, 1.65)
  }
  top() {
    const f = 2 * Math.tan((this.camera.fov * Math.PI) / 360)
    const altitude = clamp(Math.max(1810 / f, 1720 / (f * this.camera.aspect)), 1690, 4480)
    this.glide(make([0, 0], altitude, 0, 1.555, 0), 1.45)
  }
  north() {
    if (this.mode === 'orbit') {
      this.manual()
      this.desired.bearing = 0
    } else if (this.mode === 'tour') this.takeover()
    else this.yawTarget = 0
  }
  frame(r: Route) {
    const bb = bounds(r.path)
    this.glide(
      make(bb.c, Math.max(110, Math.max(bb.w / this.camera.aspect, bb.d) * 1.62 + 100), 0, 1.16),
      1.28,
    )
  }
  switchMode(next: 'walk' | 'orbit' | 'fly', here?: Point, look?: Point) {
    if (next === 'orbit') {
      if (this.mode === 'orbit') return
      this.orbitHere()
      const p = this.pose
      this.glide(
        { ...p, y: Math.min(p.y, 18), radius: clamp(p.radius, 75, 1060), tilt: clamp(p.tilt, 0.46, 1.25) },
        0.83,
        0,
      )
      return
    }
    this.unlock()
    this.held.clear()
    this.velocity.set(0, 0, 0)
    this.tween = null
    this.flight = null
    const pos = this.camera.position.clone(),
      dir = this.camera.getWorldDirection(new Vector3())
    let aim = here || this.target
    if (!here && this.mode === 'orbit' && this.pose.radius > 780 && next === 'walk') {
      aim = this.data.byId.get('w544282891')!.access!
      look = [-146, 187]
    }
    let p: Point = aim
    if (next === 'walk') {
      p = this.data.graph.nodes[this.router.nearest(aim, x => this.spatial.legal(x))]
    } else if (!here) p = [pos.x, pos.z]
    let head = look ? Math.atan2(p[0] - look[0], p[1] - look[1]) : Math.atan2(-dir.x, -dir.z)
    const pitch = next === 'walk' ? -0.018 : clamp(Math.asin(dir.y), -1.31, 1.31)
    this.yaw = this.yawTarget = head
    this.pitch = this.pitchTarget = pitch
    this.mode = next
    this.tour = null
    this.bob = 0
    const height = next === 'walk' ? this.spatial.ground(p) + 1.68 : clamp(Math.max(pos.y, 8), 3, 1450)
    const dest = new Vector3(p[0], height, p[1]),
      rot = new Quaternion().setFromEuler(new Euler(pitch, head, 0, 'YXZ'))
    if (this.settings.motion && pos.distanceTo(dest) > 2) {
      this.flight = {
        p: pos,
        q: this.camera.quaternion.clone(),
        t: 0,
        to: dest,
        end: rot,
        len: 1.25,
        hop: clamp(pos.distanceTo(dest) * 0.24, 0, 110),
      }
    } else {
      this.camera.position.copy(dest)
      this.camera.quaternion.copy(rot)
    }
    this.lift = height
    this.onMode()
  }
  beginTour(ids: string[]) {
    this.unlock()
    this.tween = null
    this.flight = null
    const routes: Route[] = []
    for (let i = 1; i < ids.length; i++) {
      const a = this.data.byId.get(ids[i - 1])!,
        b = this.data.byId.get(ids[i])!
      if (a.node === null || b.node === null) continue
      const q = this.router.route(a.node, b.node, a.id, b.id)
      if (q && q.length > 1) routes.push(q)
    }
    if (!routes.length) return
    this.tour = { routes, index: 0, metres: 0, paused: false, pace: 1, dwell: 0 }
    this.mode = 'tour'
    this.onMode()
    this.onTour()
    this.updateTour(0, true)
  }
  pauseTour() {
    if (this.tour) {
      this.tour.paused = !this.tour.paused
      this.onTour()
    }
  }
  seekTour(n: number) {
    const t = this.tour
    if (!t) return
    t.index = clamp(n, 0, t.routes.length - 1)
    t.metres = 0
    t.dwell = 0
    this.updateTour(0, true)
    this.onTour()
  }
  takeover() {
    if (!this.tour) return
    this.orbitHere()
    this.onTour(true)
  }
  private updateTour(dt: number, force = false) {
    const tour = this.tour!
    if (!force && tour.paused) return
    const r = tour.routes[tour.index],
      dest = this.data.byId.get(r.end)!
    if (tour.metres < r.length) tour.metres = Math.min(r.length, tour.metres + dt * 13.5 * tour.pace)
    else {
      tour.dwell += dt
      if (tour.dwell > 3.7) {
        if (tour.index === tour.routes.length - 1) {
          this.takeover()
          this.focus(dest)
          return
        }
        tour.index++
        tour.metres = 0
        tour.dwell = 0
        this.onTour()
        return
      }
    }
    const p = sample(r, tour.metres)
    const look = sample(r, tour.metres + 27)
    const s = smooth((tour.metres - r.length + 46) / 43)
    const target = new Vector3(
      mix(look[0], dest.center[0], s),
      mix(2.5, Math.min(26, dest.height * 0.45), s),
      mix(look[1], dest.center[1], s),
    )
    const tunnel = 1 - smooth(underpassDistance(p) / 23)
    const height = mix(6.2 + 3.3 * s, 1.86, tunnel) + this.spatial.ground(p)
    target.y = mix(target.y, 1.85 + this.spatial.ground(sample(r, tour.metres + 8)), tunnel)
    this.camera.position.set(p[0], height, p[1])
    const old = this.camera.quaternion.clone()
    this.camera.lookAt(target)
    const end = this.camera.quaternion.clone()
    if (!force) this.camera.quaternion.copy(old).slerp(end, ease(3.8 * dt))
  }
  update(dt: number) {
    const cam = this.camera
    const before = cam.position.clone(),
      q0 = cam.quaternion.clone()
    const key = (n: string) => (this.held.has(n) ? 1 : 0),
      strafe = key('KeyD') - key('KeyA') + this.stick[0],
      forward = key('KeyW') - key('KeyS') - this.stick[1]
    const fast = key('ShiftLeft') + key('ShiftRight') > 0
    if (this.mode === 'tour' && this.tour) this.updateTour(dt)
    else if (this.mode === 'orbit') {
      if (this.tween) {
        const tr = this.tween
        tr.elapsed += dt
        let t = smooth(tr.elapsed / Math.max(tr.duration, 0.001)),
          s = tr.start,
          b = tr.end
        const k = 4 * t * (1 - t)
        this.pose = {
          x: mix(s.x, b.x, t),
          y: mix(s.y, b.y, t),
          z: mix(s.z, b.z, t),
          bearing: s.bearing + turn(s.bearing, b.bearing) * t,
          tilt: mix(s.tilt, b.tilt, t) + Math.min(0.21, tr.arch / 490) * k,
          radius: mix(s.radius, b.radius, t) + tr.arch * k,
        }
        this.pose.tilt = Math.min(this.pose.tilt, 1.567)
        if (t >= 1) {
          this.tween = null
          this.pose = { ...b }
        }
      } else {
        const p = this.desired,
          f = this.pose,
          a = p.bearing
        let k = (fast ? 1.25 : 0.55) * dt * p.radius
        this.moveFocus(
          k * (strafe * Math.cos(a) - forward * Math.sin(a)),
          k * (-strafe * Math.sin(a) - forward * Math.cos(a)),
        )
        p.bearing += (key('ArrowLeft') - key('ArrowRight')) * dt
        p.tilt = clamp(
          p.tilt + (key('ArrowUp') - key('ArrowDown')) * dt,
          Math.asin(clamp((1.49 - p.y) / p.radius, -0.74, 0.1)),
          1.568,
        )
        const e = ease(dt * 13)
        for (const field of ['x', 'z', 'y', 'tilt', 'radius'] as const)
          f[field] = mix(f[field], p[field], e)
        f.bearing += turn(f.bearing, p.bearing) * e
      }
      this.setOrbit(this.pose)
    } else if (this.flight) {
      const f = this.flight
      f.t += dt
      let t = smooth(f.t / f.len)
      cam.position.copy(f.p).lerp(f.to, t)
      cam.position.y += f.hop * 4 * t * (1 - t)
      cam.quaternion.copy(f.q).slerp(f.end, t)
      if (t >= 1) this.flight = null
    } else {
      const walk = this.mode === 'walk',
        p = cam.position
      this.yawTarget += (key('ArrowLeft') - key('ArrowRight')) * dt * 1.6
      this.pitchTarget = clamp(this.pitchTarget + (key('ArrowUp') - key('ArrowDown')) * dt, -1.46, 1.46)
      this.yaw += turn(this.yaw, this.yawTarget) * ease(30 * dt)
      this.pitch = mix(this.pitch, this.pitchTarget, ease(30 * dt))
      cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
      const a = this.yaw,
        h = walk ? 1 : Math.cos(this.pitch)
      const v = new Vector3(
        strafe * Math.cos(a) - forward * Math.sin(a) * h,
        walk ? 0 : key('KeyE') + key('Space') - key('KeyQ') + Math.sin(this.pitch) * forward,
        -strafe * Math.sin(a) - forward * Math.cos(a) * h,
      )
      v.clampLength(0, 1).multiplyScalar(
        (walk ? (fast ? 5.65 : 2.06) : this.speed * (fast ? 2.8 : 1)) * this.settings.speed,
      )
      this.velocity.lerp(v, ease((walk ? 13 : 8) * dt))
      const xz: Point = [p.x, p.z]
      if (!walk) {
        let y = clamp(p.y + this.velocity.y * dt, 1.8, 1700)
        const obj = this.spatial.at(xz, y, 0.24)
        p.y = obj ? obj.height + 1.58 : y
      }
      const next = this.spatial.step(xz, [this.velocity.x * dt, this.velocity.z * dt], walk ? 0 : p.y)
      p.x = next[0]
      p.z = next[1]
      if (walk) {
        let speed = this.velocity.length()
        this.bob += dt * speed * 4.4
        this.lift = mix(this.lift, this.spatial.ground(next) + 1.68, ease(21 * dt))
        p.y =
          this.lift + (this.settings.motion ? Math.min(1, speed * 0.67) * Math.sin(this.bob) * 0.019 : 0)
      } else p.y = Math.max(p.y, this.spatial.ground(next) + 1.65)
    }
    this.moving =
      before.distanceToSquared(cam.position) > 0.000001 || 1 - Math.abs(q0.dot(cam.quaternion)) > 1e-8
    const near = clamp(cam.position.y * 0.008, 0.11, 8)
    if (Math.abs(cam.near - near) > 0.01) {
      cam.near = near
      cam.updateProjectionMatrix()
    }
    if (this.frameOffset.distanceToSquared(this.frameAim) > 0.04) {
      this.frameOffset.lerp(this.frameAim, this.settings.motion ? ease(10 * dt) : 1)
      if (this.frameOffset.distanceToSquared(this.frameAim) < 0.09) this.frameOffset.copy(this.frameAim)
      if (this.frameOffset.lengthSq() < 0.04) cam.clearViewOffset()
      else
        cam.setViewOffset(
          innerWidth,
          innerHeight,
          this.frameOffset.x,
          this.frameOffset.y,
          innerWidth,
          innerHeight,
        )
      this.moving = true
    }
    cam.updateMatrixWorld()
  }
}
