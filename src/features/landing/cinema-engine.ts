import { combine, cord, fold, halfFieldOfView, lens, pose, roundedPaper, sheet, wax, type CinemaMatrix } from "./cinema-geometry";
import { cinemaFrame, easeBetween } from "./cinema-timing";
import { artFolk, artMemory, artNote, artPhoto, artReply, artSchedule, artWhisper, imprint, linen } from "./cinema-textures";

export type CinemaRenderer = {
  draw(progress: number, morph: number, pointerX: number, pointerY: number): void;
  resize(width: number, height: number, pixelRatio: number): void;
  selectTemplate(index: number|null): void;
  dispose(): void;
};

const vertex = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aUV;
uniform mat4 uLens;
uniform mat4 uModel;
varying vec3 vNormal;
varying vec2 vUV;
varying vec3 vWorld;
void main(){
  vec4 world = uModel * vec4(aPosition, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(uModel) * aNormal;
  vUV = aUV;
  gl_Position = uLens * world;
}`;

const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uMap;
uniform vec3 uTint;
uniform float uAlpha;
uniform float uKind;
varying vec3 vNormal;
varying vec2 vUV;
varying vec3 vWorld;
float grain(vec2 p){
  p = fract(p * vec2(.1031,.11369));
  p += dot(p,p.yx+19.19);
  return fract((p.x+p.y)*p.x);
}
void main(){
  if(uKind > .5 && uKind < 2.5){
    float r = length((vUV-.5)*2.0);
    float shape = 1.0-smoothstep(.04,1.0,r);
    gl_FragColor = vec4(uTint, uAlpha * shape * shape);
    return;
  }
  vec3 n = normalize(vNormal);
  vec3 key = normalize(vec3(-.57,.72,1.0));
  float diffuse = max(dot(n,key),0.0);
  float bounce = max(dot(n,normalize(vec3(.71,-.25,.44))),0.0);
  vec3 base = texture2D(uMap,vUV).rgb * uTint;
  float wash = (vWorld.x-1.10)*.75 + (vWorld.y-.45)*.55;
  float falloff = .90 + .13 * exp(-wash*wash) + .043*vWorld.y;
  float fiber = sin(vUV.x*523.0+sin(vUV.y*191.0))*sin(vUV.y*498.0);
  float texture = (grain(floor(vUV*500.0))-.5)*.022;
  if(uKind > 4.5) texture += .016*fiber;
  vec3 shade = base * (.62 + .37*diffuse + .068*bounce) * falloff + texture;
  if(uKind > 2.5 && uKind < 3.5){
    vec3 halfVector = normalize(key + vec3(0.,0.,1.));
    shade += vec3(.145,.076,.032)*pow(max(dot(n,halfVector),0.),29.);
  }
  if(uKind > 3.5 && uKind < 4.5) shade = mix(shade,base,.46);
  gl_FragColor = vec4(shade, uAlpha);
}`;

function makeProgram(gl:WebGLRenderingContext) {
  function compile(kind:number, source:string) {
    const shader=gl.createShader(kind);
    if (!shader) throw new Error("Cannot allocate the cinema shader");
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error || "Cannot compile the cinema shader");
    }
    return shader;
  }
  const a=compile(gl.VERTEX_SHADER,vertex);
  let b:WebGLShader|undefined;
  const program=gl.createProgram();
  try {
    if (!program) throw new Error("Cannot allocate the cinema program");
    b=compile(gl.FRAGMENT_SHADER,fragment);
    gl.attachShader(program,a);
    gl.attachShader(program,b);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error("Cannot link the cinema program");
    return program;
  } catch (error) {
    if (program) gl.deleteProgram(program);
    throw error;
  } finally {
    gl.deleteShader(a);
    if (b) gl.deleteShader(b);
  }
}

type Mesh = { buffer: WebGLBuffer; size: number };
type RGB = readonly [number,number,number];
const white:RGB = [1,1,1];
const paper:RGB = [1.01,1.01,1.005];
const dusk:RGB = [.71,.65,.49];
const dark:RGB = [.023,.028,.021];
const maxRatio = 2_300_000;

export function createCinema(canvas:HTMLCanvasElement): CinemaRenderer|null {
  const context = canvas.getContext("webgl",{
    alpha: true, antialias: true, depth: true, premultipliedAlpha: true,
    powerPreference: "low-power", preserveDrawingBuffer: false, stencil: false, desynchronized: true,
  });
  if (!context) return null;
  const gl = context;
  const program = makeProgram(gl);
  const buffers:WebGLBuffer[] = [];
  const textures:WebGLTexture[] = [];
  const images:HTMLImageElement[] = [];

  const p = gl.getAttribLocation(program,"aPosition");
  const n = gl.getAttribLocation(program,"aNormal");
  const uv = gl.getAttribLocation(program,"aUV");
  const uniforms = {
    lens: gl.getUniformLocation(program,"uLens"),
    model: gl.getUniformLocation(program,"uModel"),
    tint: gl.getUniformLocation(program,"uTint"),
    alpha: gl.getUniformLocation(program,"uAlpha"),
    kind: gl.getUniformLocation(program,"uKind"),
  };
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program,"uMap"),0);
  gl.enableVertexAttribArray(p);
  gl.enableVertexAttribArray(n);
  gl.enableVertexAttribArray(uv);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0,0,0,0);

  const mesh = (data:Float32Array):Mesh => {
    const buffer=gl.createBuffer();
    if (!buffer) throw new Error("Cannot allocate the cinema mesh");
    buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,size:data.length/8};
  };
  let lastBuffer: WebGLBuffer | null = null;
  let lastMap: WebGLTexture | null = null;
  let width=1,height=1;
  let disposed=false;
  let selectedTemplate:number|null=null;

  function upload(map:WebGLTexture,src:HTMLCanvasElement) {
    gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    gl.generateMipmap(gl.TEXTURE_2D);
    lastMap=map;
  }
  function map(src:HTMLCanvasElement) {
    const target=gl.createTexture();
    if (!target) throw new Error("Cannot allocate a cinema texture");
    textures.push(target);
    upload(target,src);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return target;
  }
  function load(path:string,apply:(image:HTMLImageElement)=>void) {
    const image=new Image();
    images.push(image);
    image.decoding="async";
    image.onload=() => {
      if (disposed || gl.isContextLost()) return;
      apply(image);
      canvas.dispatchEvent(new Event("cinemaasset"));
    };
    image.src=path;
  }
  function paint(shape:Mesh, model:CinemaMatrix, shade:RGB, texture:WebGLTexture, alpha:number, kind=0) {
    if (alpha<=.002) return;
    if (shape.buffer!==lastBuffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER,shape.buffer);
      gl.vertexAttribPointer(p,3,gl.FLOAT,false,32,0);
      gl.vertexAttribPointer(n,3,gl.FLOAT,false,32,12);
      gl.vertexAttribPointer(uv,2,gl.FLOAT,false,32,24);
      lastBuffer=shape.buffer;
    }
    if (texture!==lastMap) {
      gl.bindTexture(gl.TEXTURE_2D,texture);
      lastMap=texture;
    }
    gl.uniformMatrix4fv(uniforms.model,false,model);
    gl.uniform3f(uniforms.tint,shade[0],shade[1],shade[2]);
    gl.uniform1f(uniforms.alpha,alpha);
    gl.uniform1f(uniforms.kind,kind);
    gl.drawArrays(gl.TRIANGLES,0,shape.size);
  }

  const plane=mesh(sheet());
  const body=mesh(roundedPaper(3,1.86,.070,.032,.009));
  const card=mesh(roundedPaper(1.51,1.94,.035,.036,.006));
  const memory=mesh(roundedPaper(2.42,2.38,.043,.039,.008));
  const phone=mesh(roundedPaper(1.43,2.56,.116,.16,.024));
  const left=mesh(fold([[-1.486,-.916],[.14,-.255],[-1.486,.917]],.014,-.085));
  const right=mesh(fold([[1.486,-.916],[1.486,.917],[-.14,-.255]],.014,-.085));
  const base=mesh(fold([[-1.49,-.918],[1.49,-.918],[.21,.145],[-.21,.145]],.018,-.43));
  const flap=mesh(fold([[-1.487,0],[-.24,-.902],[0,-1.06],[.24,-.902],[1.487,0]],.018,-.47));
  const seal=mesh(wax());
  const tie=mesh(cord());

  const cloth=map(linen());
  const stamp=map(imprint());
  const picture=map(artPhoto(undefined));
  const framed=map(artFolk(undefined,undefined));
  const whisper=map(artWhisper(undefined));
  const answer=map(artReply());
  const schedule=map(artSchedule());
  const note=map(artNote());
  const keep=map(artMemory(undefined));

  let heroRequested=false, fanRequested=false, afterRequested=false;
  let heroImage:HTMLImageElement|undefined;
  let memoryImage:HTMLImageElement|undefined;
  function maybeLoad(progress:number, opening:number) {
    if (!heroRequested && (progress>.012 || opening>.001)) {
      heroRequested=true;
      load("/vowly/landing/cover-2027.webp",image=>{
        heroImage=image;
        upload(picture,artPhoto(image));
        if (!memoryImage) upload(keep,artMemory(image));
      });
    }
    if (progress>.29 && !fanRequested) {
      fanRequested=true;
      let portrait:HTMLImageElement|undefined, frame:HTMLImageElement|undefined;
      const repaint = () => upload(framed,artFolk(portrait,frame));
      load("/vowly/folk/portrait.webp",image=>{ portrait=image; repaint(); });
      load("/vowly/folk/carved-nalichnik.webp",image=>{ frame=image; repaint(); });
      load("/vowly/whisper/portrait.webp",image=>upload(whisper,artWhisper(image)));
    }
    if (progress>.77 && !afterRequested) {
      afterRequested=true;
      if (heroImage) upload(keep,artMemory(heroImage));
      load("/vowly/editorial-couple.webp",image=>{
        memoryImage=image;
        upload(keep,artMemory(image));
      });
    }
  }

  function shadow(root:CinemaMatrix,x:number,y:number,width:number,height:number,alpha:number,z=-.38) {
    paint(plane,combine(root,pose(x,y,z,0,0,0,width,height,1)),dark,cloth,alpha,1);
  }
  function postcard(root:CinemaMatrix,texture:WebGLTexture,alpha:number,shape=card) {
    const big = shape===memory;
    paint(shape,root,paper,cloth,alpha);
    paint(plane,combine(root,pose(0,0,big?.022:.018,0,0,0,big?2.36:1.46,big?2.32:1.89,1)),white,texture,alpha);
  }

  function resize(w:number,h:number,pixelRatio:number) {
    if (disposed) return;
    width=Math.max(1,w);
    height=Math.max(1,h);
    const scale=Math.min(1.75,Math.max(.5,pixelRatio),Math.sqrt(maxRatio/(width*height)));
    const tw=Math.max(1,Math.round(width*scale)), th=Math.max(1,Math.round(height*scale));
    if (canvas.width!==tw || canvas.height!==th) { canvas.width=tw;canvas.height=th; }
    gl.viewport(0,0,tw,th);
  }

  function draw(progress:number,morph:number,pointerX:number,pointerY:number) {
    if (disposed || gl.isContextLost()) return;
    const frame=cinemaFrame(progress,morph);
    maybeLoad(frame.p,frame.open);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);

    const mobile=width<=820;
    const aspect=width/height;
    const flight=frame.p*Math.PI*2;
    const distance=6.28-.37*Math.sin(frame.p*Math.PI)+.20*frame.lastCut-.12*frame.open*frame.envelope;
    const viewHeight=2*distance*Math.tan(halfFieldOfView);
    const viewWidth=viewHeight*aspect;
    const x=mobile?-.024:Math.min(viewWidth*.183,1.96);
    const openFit=frame.open*frame.envelope;
    const y=mobile?-viewHeight*.217:-viewHeight*.031-.082*openFit;
    const scale=mobile?Math.min(.91,viewWidth*.232):Math.min(1.00,viewWidth*.151)*(1-.105*openFit);
    const px=Number.isFinite(pointerX)?Math.max(-1,Math.min(1,pointerX)):0;
    const py=Number.isFinite(pointerY)?Math.max(-1,Math.min(1,pointerY)):0;

    // One dolly path, with a small continuous pan, tilt and roll through the cuts.
    const camera=pose(.067*Math.sin(flight),.028*Math.sin(flight*1.5),0,
      -.025*Math.sin(flight*.75),.057*Math.sin(flight),.012*Math.sin(flight));
    gl.uniformMatrix4fv(uniforms.lens,false,combine(lens(distance,aspect),camera));
    const set=pose(x,y,0,py*.068,px*.09,0,scale);
    gl.depthMask(false);
    paint(plane,combine(set,pose(-.22,.19,-1.1,0,0,0,6.65,5.25,1)),dusk,cloth,.25,2);
    shadow(set,.22,-.71,4.27,1.96,.67*frame.envelope,-.58);
    shadow(set,.22,-.77,4.79,1.56,.49*(frame.collection+frame.messages+frame.memory),-.58);
    gl.depthMask(true);

    if (frame.envelope>.002) {
      const {open,reveal,firstCut,envelope:alpha}=frame;
      const model=combine(set,pose(-.12*firstCut,-.43*open-.32*firstCut,-.22*firstCut,
        .19+.15*firstCut,-.23+.10*open,.165-.12*open-.15*firstCut,1-.08*firstCut));
      const carrier=combine(model,pose(.15,-.17-.05*open,-.095,.055,.01,-.084,.97));
      paint(body,carrier,[.88,.854,.786],cloth,alpha*(1-.5*reveal),5);
      paint(body,model,[.98,.965,.919],cloth,alpha,5);
      if (reveal>.005) {
        const cardPose=combine(model,pose(.09*reveal,-.07+1.48*reveal,.04+.28*reveal,-.07*reveal,.12*reveal,-.048*reveal,.93));
        postcard(cardPose,picture,Math.min(1,reveal*3.1)*alpha);
      }
      paint(left,combine(model,pose(0,0,.048)),[.936,.920,.873],cloth,alpha,5);
      paint(right,combine(model,pose(0,0,.052)),[.966,.951,.905],cloth,alpha,5);
      paint(base,combine(model,pose(0,0,.064)),[.994,.978,.921],cloth,alpha,5);
      const lid=combine(model,pose(0,.914,.082,-3.18*open,0,0));
      paint(flap,lid,[1.026,1.012,.977],cloth,alpha,5);
      paint(seal,combine(lid,pose(-.008,-.963,.021)),paper,stamp,alpha,3);
      const untied=easeBetween(.035,.48,open);
      paint(tie,combine(model,pose(1.17+.28*untied,0,.115+.12*untied,.16*untied,0,.06-.28*untied)),
        [.57,.45,.295],cloth,alpha*(1-untied),3);
    }

    if (frame.collection>.002) {
      const {firstCut,secondCut,collection:alpha}=frame;
      const spread=.48+.52*firstCut;
      const stage=combine(set,pose(.06+.16*secondCut,-.01-.18*(1-firstCut)-.20*secondCut,-.18*(1-firstCut)-.15*secondCut,
        .09,-.085,.03,(mobile?1:.89)-.09*secondCut));
      const selected = (index:number) => Number(selectedTemplate === index);
      const left = selected(1), right = selected(2), center = selected(0);
      postcard(combine(stage,pose(-1.03*spread-.085*left,-.065+.075*left,-.14+.24*left,.06,.24-.12*left,.21*spread,.88+.045*left)),framed,alpha);
      postcard(combine(stage,pose(1.04*spread+.085*right,-.01+.075*right,-.092+.24*right,.07,-.24+.12*right,-.215*spread,.88+.045*right)),whisper,alpha);
      postcard(combine(stage,pose(0,.115+.052*center,.20+.134*center-.035*(left+right),.025,.02,-.029,1.035+.035*center)),picture,alpha);
    }

    if (frame.messages>.002) {
      const {secondCut,lastCut,messages:alpha}=frame;
      const step=combine(set,pose(0,-.19*(1-secondCut)-.2*lastCut,-.17*(1-secondCut)-.18*lastCut,
        .084,-.103,-.015,1-.13*lastCut));
      postcard(combine(step,pose(-.91,-.22,-.14,.04,.16,.196,.86)),schedule,alpha);
      postcard(combine(step,pose(-.39,.31,-.02,.08,.15,.105,.76)),note,alpha);
      const device=combine(step,pose(.52,.051,.23,.012,.02,-.083,1.01));
      paint(phone,device,[.118,.137,.107],cloth,alpha);
      paint(plane,combine(device,pose(0,0,.059,0,0,0,1.23,2.31,1)),white,answer,alpha,4);
      paint(plane,combine(device,pose(0,1.145,.061,0,0,0,.23,.04,1)),[.1,.114,.091],cloth,alpha);
    }

    if (frame.memory>.002) {
      const {lastCut,memory:alpha}=frame;
      const final=combine(set,pose(-.02,-.17*(1-lastCut),.0,.102,-.101,.065,.982));
      postcard(combine(final,pose(.525,-.122,-.2,.09,.04,-.26,1.04)),note,alpha);
      postcard(combine(final,pose(-.10,.058,.06,.032,.018,.036,.965)),keep,alpha,memory);
    }
  }

  function selectTemplate(index:number|null) {
    const next = index === 0 || index === 1 || index === 2 ? index : null;
    if (disposed || selectedTemplate === next) return;
    selectedTemplate=next;
    canvas.dispatchEvent(new Event("cinemaasset"));
  }

  function dispose() {
    if (disposed) return;
    disposed=true;
    for (const image of images) image.onload=null;
    for (const texture of textures) gl.deleteTexture(texture);
    for (const buffer of buffers) gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  }
  return {draw,resize,selectTemplate,dispose};
}
