type P2 = readonly [number, number];
type P3 = readonly [number, number, number];
export type CinemaMatrix = Float32Array;

export function pose(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): CinemaMatrix {
  const ax = Math.sin(rx), bx = Math.cos(rx), ay = Math.sin(ry), by = Math.cos(ry), az = Math.sin(rz), bz = Math.cos(rz);
  return new Float32Array([
    bz * by * sx, az * by * sx, -ay * sx, 0,
    (bz * ay * ax - az * bx) * sy, (az * ay * ax + bz * bx) * sy, by * ax * sy, 0,
    (bz * ay * bx + az * ax) * sz, (az * ay * bx - bz * ax) * sz, by * bx * sz, 0,
    x, y, z, 1,
  ]);
}

export function combine(a: CinemaMatrix, b: CinemaMatrix): CinemaMatrix {
  const out = new Float32Array(16);
  for (let i = 0; i < 16; i += 4) {
    for (let j = 0; j < 4; j++) {
      out[i + j] = a[j] * b[i] + a[j + 4] * b[i + 1] + a[j + 8] * b[i + 2] + a[j + 12] * b[i + 3];
    }
  }
  return out;
}

export const halfFieldOfView = .318;
export function lens(distance: number, aspect: number) {
  const f = 1 / Math.tan(halfFieldOfView), near = .15, far = 36;
  const scale = -(far + near) / (far - near), bias = -(2 * far * near) / (far - near);
  return new Float32Array([f/aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, scale, -1, 0, 0, bias - scale * distance, distance]);
}

function vertices(width: number, height: number, baseY = 0) {
  const output: number[] = [];
  function triangle(a: P3, b: P3, c: P3) {
    const ab = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], ac = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
    const nx = ab[1]*ac[2]-ab[2]*ac[1], ny = ab[2]*ac[0]-ab[0]*ac[2], nz = ab[0]*ac[1]-ab[1]*ac[0];
    const length = Math.hypot(nx,ny,nz) || 1;
    for (const [x,y,z] of [a,b,c]) {
      output.push(x,y,z, nx/length,ny/length,nz/length, x/width+.5, 1-(y-baseY)/height-.5);
    }
  }
  return { triangle, done: () => new Float32Array(output) };
}

export function sheet() {
  const g = vertices(1,1);
  const a = [-.5,-.5,0] as const, b = [.5,-.5,0] as const, c = [.5,.5,0] as const, d = [-.5,.5,0] as const;
  g.triangle(a,b,c);
  g.triangle(a,c,d);
  return g.done();
}

function solid(width: number, height: number, rings: P3[][], baseY = 0) {
  const g = vertices(width,height,baseY);
  const n = rings[0].length;
  const center = (points:P3[]):P3 => [
    points.reduce((n, pt) => n + pt[0],0) / points.length,
    points.reduce((n, pt) => n + pt[1],0) / points.length,
    points[0][2],
  ];
  const frontCenter = center(rings[0]);
  const back = rings[rings.length-1];
  const backCenter = center(back);
  for (let i=0; i<n; i++) {
    const next = (i+1)%n;
    g.triangle(frontCenter,rings[0][i],rings[0][next]);
    for (let layer=1; layer<rings.length; layer++) {
      const first=rings[layer-1], second=rings[layer];
      g.triangle(first[i],second[i],first[next]);
      g.triangle(first[next],second[i],second[next]);
    }
    g.triangle(backCenter,back[next],back[i]);
  }
  return g.done();
}

export function roundedPaper(width:number, height:number, depth:number, radius:number, bevel:number) {
  function ring(inset:number,z:number): P3[] {
    const corner = Math.max(.001,radius-inset);
    return Array.from({length: 24},(_,i) => {
      const q = Math.floor(i/6), a = q*Math.PI/2 + i%6*Math.PI/10;
      const x = (q===0||q===3?1:-1)*(width/2-radius);
      const y = (q<2?1:-1)*(height/2-radius);
      return [x+corner*Math.cos(a),y+corner*Math.sin(a),z];
    });
  }
  return solid(width,height,[
    ring(bevel,depth/2), ring(0,depth/2-bevel), ring(0,-depth/2+bevel), ring(bevel,-depth/2),
  ]);
}

export function fold(points: P2[], thickness: number, y:number) {
  return solid(3,2,[
    points.map(([x,y])=>[x,y,thickness/2]),
    points.map(([x,y])=>[x,y,-thickness/2]),
  ],y);
}

export function wax() {
  function ring(radius:number,z:number): P3[] {
    return Array.from({length: 52}, (_,i) => {
      const a=i/52*Math.PI*2;
      const v=1+.032*Math.sin(5*a+.4)+.028*Math.cos(9*a-2)+.016*Math.sin(17*a);
      return [v*radius*Math.cos(a), v*radius*Math.sin(a), z];
    });
  }
  return solid(.48,.48,[ring(.203,.051),ring(.226,.038),ring(.231,.008),ring(.217,-.008)]);
}

export function cord() {
  const g=vertices(3,2);
  const point=(i:number,j:number):P3=>{
    const t=i/36, a=j*Math.PI/3;
    const r=.009+.0016*Math.sin(i*2.7+j*.7);
    return [.023*Math.sin(t*5)+.011*Math.sin(t*13)+r*Math.cos(a),
      (t-.5)*1.87,.013*Math.sin(t*7)+r*Math.sin(a)];
  };
  for(let i=0;i<36;i++) for(let j=0;j<6;j++){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
    g.triangle(a,b,c);
    g.triangle(a,c,d);
  }
  return g.done();
}

/** Open, slightly arched envelope flap; real surface curvature makes a
 * highlight move from the crease to the edge as it rotates. */
export function curvedFlap() {
  const g=vertices(3,2,-.44);
  const a=Array.from({length:11},(_,v)=>{
    const t=v/10;
    const width=1.485*(1-t)*(.93+.07*Math.cos(t*Math.PI*.5))+.01*t;
    return Array.from({length:9},(_,i):P3=>{
      const q=i/4-1;
      const y=-1.071*t + .058*t*q*q;
      const z=.078*Math.sin(t*Math.PI)*(1-.58*q*q)-.024*t*q;
      return [q*width,y,z];
    });
  });
  for (let j=0;j<a.length-1;j++) for(let i=0;i<8;i++){
    const [v,w,x,y]=[a[j][i],a[j][i+1],a[j+1][i+1],a[j+1][i]];
    g.triangle(v,x,w); g.triangle(v,y,x);
  }
  return g.done();
}

/** Interpolate two uniformly scaled rigid transforms. Re-orthogonalize the
 * axes after blending so the paper never shears during the handoff. */
export function blendPose(a:CinemaMatrix,b:CinemaMatrix,t:number):CinemaMatrix {
  if (t<=0) return a;
  if (t>=1) return b;
  const lerp=(i:number)=>a[i]+(b[i]-a[i])*t;
  const scaleA=Math.hypot(a[0],a[1],a[2]), scaleB=Math.hypot(b[0],b[1],b[2]);
  const scale=scaleA+(scaleB-scaleA)*t;
  const ux=lerp(0),uy=lerp(1),uz=lerp(2);
  const ul=Math.hypot(ux,uy,uz)||1;
  const x=ux/ul,y=uy/ul,z=uz/ul;
  const vx=lerp(4),vy=lerp(5),vz=lerp(6);
  const dot=x*vx+y*vy+z*vz;
  const wx=vx-dot*x,wy=vy-dot*y,wz=vz-dot*z;
  const wl=Math.hypot(wx,wy,wz)||1;
  const r=wx/wl,s=wy/wl,q=wz/wl;
  return new Float32Array([
    x*scale,y*scale,z*scale,0,r*scale,s*scale,q*scale,0,
    (y*q-z*s)*scale,(z*r-x*q)*scale,(x*s-y*r)*scale,0,
    lerp(12),lerp(13),lerp(14),1,
  ]);
}
