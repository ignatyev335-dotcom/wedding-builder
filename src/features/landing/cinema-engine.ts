import { blendPose, combine, cord, curvedFlap, fold, halfFieldOfView, lens, pose, roundedPaper, sheet, wax, type CinemaMatrix } from "./cinema-geometry";
import { cinemaFrame, easeBetween } from "./cinema-timing";
import { artFolk, artMemory, artNote, artReply, artSchedule, artWhisper, imprint, linen, printBack, studioProof } from "./cinema-textures";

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
    vec2 p = (vUV-.5)*2.0;
    float wave = length(p);
    vec2 bounds = abs(p)-vec2(.65,.55);
    float box = length(max(bounds,0.)) + min(max(bounds.x,bounds.y),0.);
    float shape = 1.0-smoothstep(-.16,.27,box);
    if(uKind > 1.5) shape = pow(1.0-smoothstep(.03,1.0,wave),1.85);
    gl_FragColor = vec4(uTint,uAlpha*shape);
    return;
  }
  vec3 n = normalize(vNormal);
  if(!gl_FrontFacing) n=-n;
  vec3 key = normalize(vec3(.65,.76,1.09));
  vec3 base = texture2D(uMap,vUV).rgb * uTint;
  vec3 halfVector = normalize(key+vec3(0.,0.,1.));
  float keyLight = max(dot(n,key),0.);
  float bounce = max(dot(n,normalize(vec3(-.77,-.41,.4))),0.);
  float falloff = 1.02+.11*smoothstep(-1.4,1.8,vWorld.x+vWorld.y*.95);
  float fiber = sin(vUV.x*453.0+sin(vUV.y*195.0))*sin(vUV.y*398.0);
  float freckle = (grain(floor(vUV*624.0))-.5)*.019;
  vec3 shade = base * (.45 + .57*keyLight + .16*bounce) * falloff * vec3(1.03,1.,.945);
  if(uKind > 4.5 && uKind < 6.5){
    float weave = .024*fiber + .012*cos(vUV.y*1040.+vUV.x*7.);
    float gloss = pow(max(dot(n,halfVector),0.),16.);
    shade += vec3(.108,.077,.044)*gloss + weave;
    if(uKind>5.5) {
      // Light reflected from the inner liner. The edge remains darker than
      // the centre, so the open envelope appears hollow rather than flat.
      float crease = abs(vUV.x-.5)*1.35;
      shade *= .85+.15*smoothstep(.1,.45,crease);
    }
  }
  if(uKind > 2.5 && uKind < 3.5){
    float rim = .07 + .18*pow(1.-abs(n.z),2.);
    shade += vec3(.31,.22,.11)*pow(max(dot(n,halfVector),0.),17.)+rim*base;
  }
  if(uKind > 3.5 && uKind < 4.5) shade = mix(shade,base,.66);
  gl_FragColor = vec4(shade+freckle,uAlpha);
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
const paper:RGB = [1.06,1.02,.96];
const dusk:RGB = [.91,.78,.51];
const dark:RGB = [.023,.028,.017];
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
  const card=mesh(roundedPaper(1.51,1.94,.068,.040,.012));
  const miniature=mesh(roundedPaper(1.35,2.09,.042,.068,.009));
  const longprint=mesh(roundedPaper(1.62,1.88,.055,.024,.01));
  const book=mesh(roundedPaper(2.45,2.34,.10,.045,.02));
  const memory=mesh(roundedPaper(2.42,2.38,.043,.039,.008));
  const phone=mesh(roundedPaper(1.43,2.56,.116,.16,.024));
  const left=mesh(fold([[-1.486,-.916],[.14,-.255],[-1.486,.917]],.014,-.085));
  const right=mesh(fold([[1.486,-.916],[1.486,.917],[-.14,-.255]],.014,-.085));
  const base=mesh(fold([[-1.49,-.918],[1.49,-.918],[.21,.145],[-.21,.145]],.018,-.43));
  const flap=mesh(curvedFlap());
  const seal=mesh(wax());
  const tie=mesh(cord());


  const cloth=map(linen());
  const stamp=map(imprint());
  const picture=map(studioProof(undefined));
  const backing=map(printBack());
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
        upload(picture,studioProof(image));
        if (!memoryImage) upload(keep,artMemory(image));
      });
    }
    if (progress>.205 && !fanRequested) {
      fanRequested=true;
      let portrait:HTMLImageElement|undefined, frame:HTMLImageElement|undefined;
      const repaint = () => upload(framed,artFolk(portrait,frame));
      load("/vowly/folk/portrait.webp",image=>{ portrait=image; repaint(); });
      load("/vowly/folk/carved-nalichnik.webp",image=>{ frame=image; repaint(); });
      load("/vowly/whisper/portrait.webp",image=>upload(whisper,artWhisper(image)));
    }
    if (progress>.685 && !afterRequested) {
      afterRequested=true;
      if (heroImage) upload(keep,artMemory(heroImage));
      load("/vowly/landing/atelier-finale.webp",image=>{
        memoryImage=image;
        upload(keep,artMemory(image));
      });
    }
  }

  function shadow(root:CinemaMatrix,x:number,y:number,w:number,h:number,alpha:number,z=-.38,angle=0) {
    paint(plane,combine(root,pose(x,y,z,0,0,angle,w,h,1)),dark,cloth,alpha,1);
  }
  function postcard(root:CinemaMatrix,texture:WebGLTexture,alpha:number,shape=card) {
    const [w,h,z]=shape===memory?[2.36,2.32,.022]:shape===miniature?[1.27,2.01,.022]:shape===longprint?[1.56,1.82,.029]:[1.44,1.88,.035];
    paint(shape,root,paper,cloth,alpha,5);
    paint(plane,combine(root,pose(0,0,z,0,0,0,w,h,1)),white,texture,alpha);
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
    const dolly=frame.reveal*frame.envelope;
    const distance=6.38-.42*Math.sin(frame.p*Math.PI)+.22*frame.lastCut-.20*dolly-.28*frame.portraitClose*frame.envelope;
    const viewHeight=2*distance*Math.tan(halfFieldOfView);
    const viewWidth=viewHeight*aspect;
    const x=mobile?-.024+.10*frame.messages-.10*dolly:Math.min(viewWidth*.183,1.96);
    const openFit=frame.open*frame.envelope;
    const compact=1-easeBetween(325,390,width);
    const y=mobile?-viewHeight*(.134+.037*compact+.033*openFit):-viewHeight*.028-.088*openFit;
    const scale=mobile?Math.min(.91,viewWidth*(.232-.004*compact)):Math.min(1.045,viewWidth*.151)*(1-.105*openFit);
    const px=Number.isFinite(pointerX)?Math.max(-1,Math.min(1,pointerX)):0;
    const py=Number.isFinite(pointerY)?Math.max(-1,Math.min(1,pointerY)):0;

    // One dolly path, with a small continuous pan, tilt and roll through the cuts.
    const camera=pose(.103*Math.sin(flight),.045*Math.sin(flight*1.5),0,
      -.036*Math.sin(flight*.75),.068*Math.sin(flight),.025*Math.sin(flight));
    gl.uniformMatrix4fv(uniforms.lens,false,combine(lens(distance,aspect),camera));
    const set=pose(x,y,0,py*.068,px*.09,0,scale);
    gl.depthMask(false);
    // Transparent compositing: a practical light plus directional contact
    // shadows on the real linen backdrop, no opaque competing background.
    paint(plane,combine(set,pose(.22,.39,-1.1,0,0,-.17,6.25,5.32,1)),dusk,cloth,.14,2);
    const {envelope,collection,messages,memory:ending}=frame;
    const closeShot=frame.portraitClose;
    shadow(set,-.36-.18*closeShot,-.43-.45*frame.open,4.26,2.83,.48*envelope,-.43,.17);
    shadow(set,-.16-.24*closeShot,-.15-.43*frame.open-.2*closeShot,3.54,2.44,.50*envelope,-.26,.17);
    shadow(set,-.15,-.13,2.78,3.14,.42*envelope*closeShot,-.32,-.07);
    shadow(set,-.45,-.29,4.15,2.80,.43*(collection+messages),-.40,.15);
    shadow(set,-.20,-.26,3.25,2.63,.37*ending,-.39,.12);
    gl.depthMask(true);

    const {open,reveal,firstCut,secondCut,lastCut}=frame;
    // Keep the new objects almost solid during the overlap. Geometry and
    // depth conceal the departing props; the short tail just softens their exit.
    const materialOpacity=(weight:number)=>1-Math.pow(1-weight,4);
    let portraitFrom:CinemaMatrix|undefined, portraitTo:CinemaMatrix|undefined;

    if (envelope>.002 || (frame.p<.5 && reveal>.005)) {
      const model=combine(set,pose(-.12*firstCut,-.43*open-.32*firstCut,-.22*firstCut,
        .19+.15*firstCut,-.23+.10*open,.165-.12*open-.15*firstCut,1-.08*firstCut));
      if (reveal>.005) portraitFrom=combine(model,pose(.09*reveal+.10*closeShot,-.07+1.48*reveal-.63*closeShot,.04+.28*reveal+.21*closeShot,
        -.07*reveal+.10*closeShot,.12*reveal-.05*closeShot,-.048*reveal+.032*closeShot,.93+.43*closeShot));

      if (envelope>.002) {
        const outer=combine(model,pose(-.38*closeShot,-.47*closeShot,-.23*closeShot,
          -.24*closeShot,.02*closeShot,-.29*closeShot,1-.14*closeShot));
        const carrier=combine(outer,pose(.26-.16*reveal,-.25-.05*open,-.10,.055,.025,-.13,.97));
        paint(body,carrier,[.88,.854,.786],cloth,envelope,5);
        paint(plane,combine(carrier,pose(0,0,.036,0,0,0,2.96,1.82,1)),white,backing,envelope);
        paint(body,outer,[.968,.934,.871],cloth,envelope,5);
        paint(left,combine(outer,pose(0,0,.048)),[.936,.920,.873],cloth,envelope,5);
        paint(right,combine(outer,pose(0,0,.052)),[.966,.951,.905],cloth,envelope,5);
        paint(base,combine(outer,pose(0,0,.064)),[.994,.978,.921],cloth,envelope,5);
        const lid=combine(outer,pose(0,.914,.082,-3.18*open,0,0));
        paint(flap,lid,[1.048,1.027,.968],cloth,envelope,6);
        paint(seal,combine(lid,pose(-.008,-.945,.042,0,0,.12,1.11)),paper,stamp,envelope,3);
        const untied=easeBetween(.035,.48,open);
        paint(tie,combine(outer,pose(1.17+.28*untied,0,.115+.12*untied,.16*untied,0,.06-.28*untied)),
          [.57,.45,.295],cloth,envelope*(1-untied),3);
      }
    }

    if (collection>.002 || (frame.p>.25 && frame.p<.50)){
      const spread=.48+.52*firstCut;
      const stage=combine(set,pose(.06+(mobile?-.27:.26)*secondCut,-.01-.18*(1-firstCut)-.24*secondCut,-.18*(1-firstCut)-.47*secondCut,
        .09+.18*secondCut,-.085,.03-.09*secondCut,(mobile?1:.89)-.09*secondCut));
      const selected = (index:number) => Number(selectedTemplate === index);
      const left = selected(1), right = selected(2), center = selected(0);
      const red=combine(stage,pose(-1.07*spread-.055*left,-.30+.106*left,-.14+.29*left,.151,.30-.11*left,.28*spread,.91+.045*left));
      const minimal=combine(stage,pose(1.02*spread+.055*right,.22+.08*right,-.132+.28*right,.09,-.26+.14*right,-.17*spread,.90+.045*right));
      portraitTo=combine(stage,pose(-.045,-.065+.15*center,.25+.134*center-.065*(left+right),.08,-.075,.068,1.085+.035*center));
      const alpha=frame.p>.50?materialOpacity(collection):collection;
      postcard(red,framed,alpha,longprint);
      postcard(minimal,whisper,alpha,miniature);
    }

    const portrait=portraitFrom && portraitTo
      ? blendPose(portraitFrom,portraitTo,1-envelope)
      : portraitFrom ?? portraitTo;
    if (portrait) postcard(portrait,picture,frame.p>.50?materialOpacity(frame.portraitOpacity):frame.portraitOpacity);

    // Physically separate the two rigid props while they overlap.
    const bridge=4*lastCut*(1-lastCut);
    if (frame.messages>.002) {
      const alpha=materialOpacity(frame.messages);
      const step=combine(set,pose(.21*(1-secondCut)+(mobile?.26:.48)*lastCut,-.19*(1-secondCut)+.035*lastCut,-.17*(1-secondCut)-.29*lastCut-.48*bridge,
        .084 + .14*(1-secondCut),-.103-.18*lastCut,-.015-.12*lastCut,1-.13*lastCut));
      postcard(combine(step,pose(-.98,-.25,-.18,.08,.19,.26,.86)),schedule,alpha,longprint);
      postcard(combine(step,pose(-.59,.34,-.03,.12,.19,.151,.83)),note,alpha);
      const device=combine(step,pose(.56,.062,.27+.19*4*secondCut*(1-secondCut),.12,-.11,-.12,1.068));
      paint(phone,device,[.113,.137,.105],cloth,alpha,3);
      paint(plane,combine(device,pose(0,0,.059,0,0,0,1.23,2.31,1)),white,answer,alpha,4);
      paint(plane,combine(device,pose(0,1.145,.061,0,0,0,.23,.04,1)),[.1,.114,.091],cloth,alpha);
    }

    if (frame.memory>.002) {
      const alpha=materialOpacity(frame.memory);
      const final=combine(set,pose(-.02+(mobile?-.30:.08)*(1-lastCut),-.17*(1-lastCut),.18*(1-lastCut)+.35*bridge,
        .102+.18*(1-lastCut)-.16*bridge,-.101,.065+.19*(1-lastCut),.982-.10*(1-lastCut)));
      const proof=combine(final,pose(-.10,.058,.06,.083,-.064,.07,.95));
      const album=combine(final,pose(.11,-.101,-.13,.041,-.015,-.10,1.07));
      paint(book,album,[.55,.542,.36],cloth,alpha,5);
      postcard(combine(final,pose(.67,-.26,-.038,.09,-.03,-.29,.91)),note,alpha,miniature);
      postcard(proof,keep,alpha,memory);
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
