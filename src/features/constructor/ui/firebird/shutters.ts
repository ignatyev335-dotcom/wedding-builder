import {
  BoxGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  PerspectiveCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer,
} from "three";

// The centre 2 x 3 units coincide with the DOM portrait; the canvas includes
// transparent overscan so the leaves can swing outside the frame.
export async function makeShutters(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const painting = await new TextureLoader().loadAsync("/vowly/firebird/painted.webp");
  if (signal.aborted) { painting.dispose(); return; }
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) { painting.dispose(); return; }
  const renderer = new WebGLRenderer({ canvas, context, alpha:true, antialias:true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(2 * Math.atan(2.25 / 6) * 180 / Math.PI, 4 / 4.5, .1, 15);
  camera.position.z = 6;
  scene.add(new HemisphereLight(0xfffaf1,0xffe6ce,1.85));
  const sun = new DirectionalLight(0xfff9ed,1.9);
  sun.position.set(-2,3,5);
  scene.add(sun);
  painting.colorSpace = SRGBColorSpace;
  painting.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const rim = new MeshStandardMaterial({color:new Color("#c89049"),roughness:.43});
  const geometry = new BoxGeometry(1,3,.105);
  const bead = new BoxGeometry(.018,2.995,.11);
  const panels = [-1,1].map(side=>{
    const texture = painting.clone();
    texture.repeat.x = .5;
    texture.offset.x = side < 0 ? 0 : .5;
    const face = new MeshStandardMaterial({map:texture,roughness:.65});
    const pivot = new Group();
    pivot.position.set(side,0,-.0525);
    const back = new MeshStandardMaterial({map:texture,roughness:.85,emissive:0x71573d});
    const panel = new Mesh(geometry,[rim,rim,rim,rim,face,back]);
    panel.position.x = -side*.5;
    pivot.add(panel);
    const edge = new Mesh(bead,rim);
    edge.position.x = -side*.991;
    pivot.add(edge);
    scene.add(pivot);
    return {pivot,side,face,back,texture};
  });
  let frame = 0, progress = 0;
  function paint() {
    for (const {pivot,side} of panels) {
      const t = Math.max(0,Math.min(1,progress*1.08-(side > 0 ? .08 : 0)));
      pivot.rotation.y = side*2.15*t*t*(3-2*t);
    }
    sun.position.x = -2 + 4*progress;
    renderer.render(scene,camera);
  }
  const resize = new ResizeObserver(()=>{
    const w = Math.min(1280,Math.ceil(canvas.clientWidth*Math.min(devicePixelRatio,2)));
    if (!w) return;
    renderer.setSize(w, Math.round(w*4.5/4), false);
    paint();
  });
  resize.observe(canvas);
  signal.addEventListener("abort",()=>{
    resize.disconnect();
    cancelAnimationFrame(frame);
    for(const {texture,face,back} of panels){texture.dispose();face.dispose();back.dispose();}
    painting.dispose(); geometry.dispose(); bead.dispose(); rim.dispose();
    renderer.dispose();
  },{once:true});
  return (open:boolean, instant=false)=>{
    cancelAnimationFrame(frame);
    const from = progress, to = Number(open), start = performance.now();
    function draw(now:number) {
      const t = instant || from===to ? 1 : Math.min(1,(now-start)/(1600*Math.abs(to-from)));
      progress = from+(to-from)*t;
      paint();
      if(t<1) frame=requestAnimationFrame(draw);
    }
    draw(start);
  };
}
