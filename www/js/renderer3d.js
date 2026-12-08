import * as THREE from '../vendor/three.module.js';
import { AR, TH } from './data.js';

const SCALE = 0.045;
const UP = new THREE.Vector3(0, 1, 0);
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

function to3(x, y, W) {
  return [(x - W * 0.5) * SCALE, (400 - y) * SCALE];
}

function createLimbMesh(mat, radius) {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.9, 1, 8);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  return mesh;
}

function alignLimb(mesh, x1, y1, x2, y2, W, z = 0) {
  const [ax, ay] = to3(x1, y1, W);
  const [bx, by] = to3(x2, y2, W);
  tmpA.set(ax, ay, z);
  tmpB.set(bx, by, z);
  const len = tmpA.distanceTo(tmpB) || 0.001;
  mesh.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
  tmpDir.subVectors(tmpB, tmpA).normalize();
  mesh.quaternion.setFromUnitVectors(UP, tmpDir);
  mesh.scale.set(1, len, 1);
}

function createFighterRig() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffb347, roughness: 0.45, metalness: 0.15 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(9 * SCALE, 14, 12), mat);
  const bandMat = new THREE.MeshBasicMaterial({ color: 0x12132b });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(9.3 * SCALE, 9.3 * SCALE, 3 * SCALE, 12), bandMat);
  head.add(band);

  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x553300, roughness: 0.3 });
  const crown = new THREE.Mesh(new THREE.ConeGeometry(8 * SCALE, 10 * SCALE, 5), crownMat);
  crown.position.y = 12 * SCALE;
  crown.visible = false;
  head.add(crown);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(13 * SCALE, 1.4 * SCALE, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd23f })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 14 * SCALE;
  halo.visible = false;
  head.add(halo);

  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(34 * SCALE, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x9db4ff, transparent: true, opacity: 0.25, wireframe: true })
  );
  shield.visible = false;

  const torso = createLimbMesh(mat, 3.4 * SCALE);
  const legL = createLimbMesh(mat, 2.6 * SCALE);
  const legR = createLimbMesh(mat, 2.6 * SCALE);
  const armF = createLimbMesh(mat, 2.2 * SCALE);
  const armB = createLimbMesh(mat, 2.2 * SCALE);
  const neckJoint = new THREE.Mesh(new THREE.SphereGeometry(3.5 * SCALE, 10, 8), mat);
  const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(3.6 * SCALE, 10, 8), mat);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(18 * SCALE, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 })
  );
  shadow.rotation.x = -Math.PI / 2;

  const bowMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.4, metalness: 0.2 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(18 * SCALE, 1.5 * SCALE, 8, 16, Math.PI * 0.9), bowMat);
  const stringGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, 0),
  ]);
  const bowString = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xeeeeee }));
  const nockedArrow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6 * SCALE, 0.6 * SCALE, 22 * SCALE, 6),
    new THREE.MeshBasicMaterial({ color: 0xf5e6c8 })
  );
  nockedArrow.visible = false;

  group.add(head, neckJoint, hipJoint, torso, legL, legR, armF, armB, bow, bowString, nockedArrow, shield, shadow);
  return { group, mat, head, neckJoint, hipJoint, crown, halo, shield, shadow, torso, legL, legR, armF, armB, bow, bowMat, bowString, nockedArrow };
}

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 220);

    // Lighting
    this.hemi = new THREE.HemisphereLight(0xffe9b8, 0x151633, 0.95);
    this.dirLight = new THREE.DirectionalLight(0xfff1d6, 1.25);
    this.dirLight.position.set(14, 22, 18);
    this.scene.add(this.hemi, this.dirLight);

    // Environment
    this.skyMat = new THREE.MeshBasicMaterial({ color: 0x1d2050, side: THREE.BackSide });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), this.skyMat);
    this.scene.add(this.skyDome);

    this.sunMat = new THREE.MeshBasicMaterial({ color: 0xffe9b8 });
    this.sun = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 16), this.sunMat);
    this.sunGlow = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.22 })
    );
    this.scene.add(this.sun, this.sunGlow);

    // Ground + platforms
    this.groundMat = new THREE.MeshStandardMaterial({ color: 0x151633, roughness: 0.9 });
    this.ground = new THREE.Mesh(new THREE.BoxGeometry(120, 6, 28), this.groundMat);
    this.ground.position.set(0, -3, 0);
    this.scene.add(this.ground);

    this.pPlatMat = new THREE.MeshStandardMaterial({ color: 0x262957, roughness: 0.8 });
    this.pPlat = new THREE.Mesh(new THREE.BoxGeometry(150 * SCALE, 70 * SCALE, 3.2), this.pPlatMat);
    this.ePlat = new THREE.Mesh(new THREE.BoxGeometry(90 * SCALE, 1, 3.2), this.pPlatMat);
    this.scene.add(this.pPlat, this.ePlat);

    // Background mountain ridges
    this.ridge1Mat = new THREE.MeshStandardMaterial({ color: 0x4a3466, roughness: 0.95 });
    this.ridge2Mat = new THREE.MeshStandardMaterial({ color: 0x352a58, roughness: 0.95 });
    this.ridges = [];
    for (let i = 0; i < 14; i++) {
      const h = 4 + (i % 3) * 2.5;
      const m = new THREE.Mesh(new THREE.ConeGeometry(6 + (i % 2) * 2, h, 4), i % 2 === 0 ? this.ridge1Mat : this.ridge2Mat);
      m.position.set(-34 + i * 5.2, h * 0.45 - 0.5, i % 2 === 0 ? -18 : -11);
      m.rotation.y = Math.PI * 0.25;
      this.scene.add(m);
      this.ridges.push(m);
    }

    // Fighters
    this.pRig = createFighterRig();
    this.eRig = createFighterRig();
    this.scene.add(this.pRig.group, this.eRig.group);

    // Dynamic pools
    this.arrowPool = [];
    this.obPool = [];
    this.partPool = [];
    this.bhPool = [];
    this.ringPool = [];
    this.boltLines = [];
    this.lastTh = -1;
    this.camPos = new THREE.Vector3(0, 5.4, 28);
    this.lookPos = new THREE.Vector3(0, 4.6, 0);
  }

  resize(w, h) {
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  applyTheme(thIdx) {
    if (this.lastTh === thIdx) return;
    this.lastTh = thIdx;
    const t = TH[thIdx] || TH[0];
    this.skyMat.color.set(t.s[1]);
    this.scene.fog = new THREE.Fog(t.s[2], 24, 95);
    this.sunMat.color.set(t.sun);
    this.sunGlow.material.color.set(t.sun);
    this.groundMat.color.set(t.gr);
    this.pPlatMat.color.set(t.h2);
    this.ridge1Mat.color.set(t.h1);
    this.ridge2Mat.color.set(t.h2);
    this.hemi.color.set(t.sun);
    this.hemi.groundColor.set(t.gr);
  }

  updateRig(rig, f, W) {
    const p = f.p;
    if (!p || p.length < 7) return;
    rig.mat.color.set(f.flash > 0 ? '#ffffff' : f.col);
    rig.bowMat.color.set(f.bc || '#8a5a2b');
    rig.crown.visible = !!f.boss;
    rig.halo.visible = !!f.el;
    rig.shield.visible = f.sh > 0 && !f.dead;

    const [hx, hy] = to3(p[0].x, p[0].y, W);
    rig.head.position.set(hx, hy, 0);
    const [nx, ny] = to3(p[1].x, p[1].y, W);
    rig.neckJoint.position.set(nx, ny, 0);
    const [cx, cy] = to3(p[2].x, p[2].y, W);
    rig.hipJoint.position.set(cx, cy, 0);
    rig.shield.position.set(cx, cy + 12 * SCALE, 0);
    const [shx] = to3(p[2].x, 400, W);
    const [, shy] = to3(p[2].x, f.y, W);
    rig.shadow.position.set(shx, shy + 0.03, 0);
    rig.shadow.scale.setScalar(f.dead ? 1.3 : 1.0);

    alignLimb(rig.torso, p[1].x, p[1].y, p[2].x, p[2].y, W, 0);
    alignLimb(rig.legL, p[2].x, p[2].y, p[5].x, p[5].y, W, -0.09);
    alignLimb(rig.legR, p[2].x, p[2].y, p[6].x, p[6].y, W, 0.09);
    alignLimb(rig.armF, p[1].x, p[1].y, p[3].x, p[3].y, W, 0.12);
    alignLimb(rig.armB, p[1].x, p[1].y, p[4].x, p[4].y, W, -0.12);

    if (f.dead) {
      rig.bow.visible = false;
      rig.bowString.visible = false;
      rig.nockedArrow.visible = false;
      return;
    }
    rig.bow.visible = true;
    rig.bowString.visible = true;
    const a = Math.atan2(f.av.y, f.av.x);
    const [bx, by] = to3(p[3].x, p[3].y, W);
    rig.bow.position.set(bx, by, 0.12);
    rig.bow.rotation.set(0, 0, -a - Math.PI * 0.45);

    const ux = Math.cos(a), uy = Math.sin(a);
    const px = -uy * 16, py = ux * 16;
    const [t1x, t1y] = to3(p[3].x + px, p[3].y + py, W);
    const [t2x, t2y] = to3(p[3].x - px, p[3].y - py, W);
    const [n4x, n4y] = to3(p[4].x, p[4].y, W);
    const pos = rig.bowString.geometry.attributes.position;
    pos.setXYZ(0, t1x, t1y, 0.12);
    pos.setXYZ(1, n4x, n4y, 0.12);
    pos.setXYZ(2, t2x, t2y, 0.12);
    pos.needsUpdate = true;

    rig.nockedArrow.visible = f.pull > 0.05;
    if (rig.nockedArrow.visible) {
      rig.nockedArrow.position.set((n4x + bx) * 0.5, (n4y + by) * 0.5, 0.14);
      rig.nockedArrow.rotation.set(0, 0, -a - Math.PI * 0.5);
    }
  }

  syncPool(pool, count, factory) {
    while (pool.length < count) {
      const m = factory();
      this.scene.add(m);
      pool.push(m);
    }
    for (let i = 0; i < pool.length; i++) pool[i].visible = i < count;
  }

  render(S) {
    const { W, PX, L, P, E, arrows, ob, parts, wl, rg, zp, th, shake, slow, tm } = S;
    this.applyTheme(th);

    // Sun position
    const [sx, sy] = to3(W * 0.78, 175, W);
    this.sun.position.set(sx, sy, -38);
    this.sunGlow.position.set(sx, sy, -38);

    // Platforms
    const [ppx, ppy] = to3(PX, 365, W);
    this.pPlat.position.set(ppx, ppy, 0);
    if (L.ey < 400) {
      this.ePlat.visible = true;
      const eh = Math.max(4, 400 - L.ey);
      const [epx, epy] = to3(L.ex, L.ey + eh * 0.5, W);
      this.ePlat.position.set(epx, epy, 0);
      this.ePlat.scale.y = eh * SCALE;
    } else {
      this.ePlat.visible = false;
    }

    // Fighters
    this.updateRig(this.pRig, P, W);
    this.updateRig(this.eRig, E, W);

    // Arrows
    this.syncPool(this.arrowPool, arrows.length, () => {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6 * SCALE, 0.6 * SCALE, 24 * SCALE, 6),
        new THREE.MeshBasicMaterial({ color: 0xf5e6c8 })
      );
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(1.6 * SCALE, 5 * SCALE, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      tip.position.y = 13 * SCALE;
      g.add(shaft, tip);
      return g;
    });
    for (let i = 0; i < arrows.length; i++) {
      const a = arrows[i], m = this.arrowPool[i];
      const [ax, ay] = to3(a.x, a.y, W);
      m.position.set(ax, ay, 0.1);
      const ang = Math.atan2(-a.vy, a.vx);
      m.rotation.set(0, 0, ang - Math.PI / 2);
      m.children[0].material.color.set(AR[a.o.type]?.[2] || '#f5e6c8');
    }

    // Obstacles
    this.syncPool(this.obPool, ob.length, () =>
      new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x777cb0, roughness: 0.4, metalness: 0.3 })
      )
    );
    for (let i = 0; i < ob.length; i++) {
      const o = ob[i], m = this.obPool[i];
      const ch = o.h * o.s;
      const [ox, oy] = to3(o.x + o.w * 0.5, o.y + o.h - ch * 0.5, W);
      m.position.set(ox, oy, 0);
      m.scale.set(o.w * SCALE, Math.max(0.01, ch * SCALE), 1);
    }

    // Particles
    const pCount = Math.min(parts.length, 90);
    this.syncPool(this.partPool, pCount, () =>
      new THREE.Mesh(new THREE.SphereGeometry(2.2 * SCALE, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }))
    );
    for (let i = 0; i < pCount; i++) {
      const q = parts[i], m = this.partPool[i];
      const [qx, qy] = to3(q.x, q.y, W);
      m.position.set(qx, qy, 0.2);
      m.scale.setScalar(Math.max(0.3, q.r * 0.45));
      m.material.color.set(q.c || '#ffffff');
    }

    // Black holes
    this.syncPool(this.bhPool, wl.length, () => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(9 * SCALE, 12, 10), new THREE.MeshBasicMaterial({ color: 0x05050a })));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(18 * SCALE, 1.5 * SCALE, 8, 20), new THREE.MeshBasicMaterial({ color: 0x9664ff })));
      return g;
    });
    for (let i = 0; i < wl.length; i++) {
      const w = wl[i], m = this.bhPool[i];
      const [wx, wy] = to3(w.x, w.y, W);
      m.position.set(wx, wy, 0.2);
      m.children[1].rotation.set(tm * 3, tm * 2, 0);
    }

    // Shockwave rings
    this.syncPool(this.ringPool, rg.length, () =>
      new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 20), new THREE.MeshBasicMaterial({ color: 0xffaa3c, side: THREE.DoubleSide, transparent: true }))
    );
    for (let i = 0; i < rg.length; i++) {
      const r = rg[i], m = this.ringPool[i];
      const [rx, ry] = to3(r.x, r.y, W);
      m.position.set(rx, ry, 0.3);
      m.scale.setScalar(Math.max(0.1, r.t * 3.2 * SCALE));
      m.material.opacity = Math.max(0, 1 - r.t / 20);
    }

    // Lightning bolts
    this.syncPool(this.boltLines, zp.length, () => {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      return new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffee55 }));
    });
    for (let i = 0; i < zp.length; i++) {
      const z = zp[i], line = this.boltLines[i];
      const [x1, y1] = to3(z.x1, z.y1, W);
      const [x2, y2] = to3(z.x2, z.y2, W);
      const pos = line.geometry.attributes.position;
      pos.setXYZ(0, x1, y1, 0.2);
      pos.setXYZ(1, x2, y2, 0.2);
      pos.needsUpdate = true;
    }

    // Dynamic 3D Camera (silky smoothing + non-accumulating shake offset)
    let targetX = 0, targetY = 5.4, targetZ = Math.max(26, (W * SCALE) / (2 * Math.tan((18 * Math.PI) / 180) * this.camera.aspect) * 0.92);
    let lookX = 0, lookY = 4.6;
    if (slow > 0) {
      const focus = E.dead ? E.p[0] : P.p[0];
      const [fx, fy] = to3(focus.x, focus.y, W);
      targetX = fx * 0.65;
      targetY = Math.max(3.4, fy + 1.2);
      targetZ *= 0.68;
      lookX = fx * 0.85;
      lookY = Math.max(2.2, fy * 0.7 + 1.5);
    } else if (P.drag) {
      targetX = -1.1;
      targetZ *= 0.95;
    }
    this.camPos.x += (targetX - this.camPos.x) * 0.08;
    this.camPos.y += (targetY - this.camPos.y) * 0.08;
    this.camPos.z += (targetZ - this.camPos.z) * 0.08;
    this.lookPos.x += (lookX - this.lookPos.x) * 0.1;
    this.lookPos.y += (lookY - this.lookPos.y) * 0.1;

    const sxk = Math.sin(tm * 47) * shake * 0.045;
    const syk = Math.cos(tm * 53) * shake * 0.045;
    this.camera.position.set(this.camPos.x + sxk, this.camPos.y + syk, this.camPos.z);
    this.camera.lookAt(this.lookPos);

    this.renderer.render(this.scene, this.camera);
  }
}
