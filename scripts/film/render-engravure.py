"""One practical tabletop set; one camera; animation and stills share it."""
import bpy
import math
import os
import random
import sys
import argparse
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ap=argparse.ArgumentParser()
ap.add_argument("--res",type=int,default=880)
ap.add_argument("--samples",type=int,default=36)
ap.add_argument("--threads",type=int,default=8)
ap.add_argument("--frames",type=int,default=44)
ap.add_argument("--stills",nargs="*",type=int)
ap.add_argument("--animate",action="store_true")
ap.add_argument("--save",action="store_true")
ap.add_argument("--name",default="take")
ap.add_argument("--output",default="/tmp/vowly-engrave")
ap.add_argument("--portrait",default=str(ROOT / "public/vowly/landing/cover-2027.webp"))
opts=ap.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
WORK=os.path.abspath(opts.output)
os.makedirs(WORK, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
for mat in list(bpy.data.materials):
    bpy.data.materials.remove(mat)

S=.10
def P(v): return tuple(c*S for c in v)
def rgb(h):
    x=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in x)+(1,)
def sat(x): return max(0.,min(1.,x))
def smooth(a,b,n):
    t=sat((n-a)/(b-a))
    return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t

def material(name,color,rough=.52,metal=0.,coat=0.,sheen=0.):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgb(color)
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=rgb(color)
    p.inputs["Roughness"].default_value=rough
    p.inputs["Metallic"].default_value=metal
    p.inputs["Coat Weight"].default_value=coat
    p.inputs["Coat Roughness"].default_value=.31
    p.inputs["Sheen Weight"].default_value=sheen
    p.inputs["Specular IOR Level"].default_value=.32
    return m

def rag(name, pale, shadow, rough=.65, factor=17000, relief=.00011, sheen=.1):
    m=material(name,pale,rough,sheen=sheen)
    n=m.node_tree.nodes
    l=m.node_tree.links
    bs=n.get("Principled BSDF")
    uv=n.new("ShaderNodeTexCoord")
    xyz=n.new("ShaderNodeSeparateXYZ"); l.new(uv.outputs["Object"],xyz.inputs[0])
    def mathnode(kind,a,b=None):
        v=n.new("ShaderNodeMath"); v.operation=kind
        for i,k in enumerate([a,b]):
            if k is None: continue
            if isinstance(k,(int,float)):v.inputs[i].default_value=k
            else:l.new(k,v.inputs[i])
        return v.outputs[0]
    tx=mathnode("MULTIPLY",xyz.outputs[0],factor)
    ty=mathnode("MULTIPLY",xyz.outputs[1],factor*.94)
    sx=mathnode("SINE",tx); sy=mathnode("SINE",ty)
    cross=mathnode("MULTIPLY",sx,sy)
    wx=mathnode("MULTIPLY",sx,.23)
    wy=mathnode("MULTIPLY",sy,.21)
    wob=mathnode("MULTIPLY",cross,.63)
    thread=mathnode("ADD",mathnode("ADD",wx,wy),wob)
    roughnoise=n.new("ShaderNodeTexNoise")
    roughnoise.inputs["Scale"].default_value=110.
    roughnoise.inputs["Detail"].default_value=3.0
    l.new(uv.outputs["Object"],roughnoise.inputs["Vector"])
    bumpN=n.new("ShaderNodeBump"); bumpN.inputs["Strength"].default_value=.27;bumpN.inputs["Distance"].default_value=relief*1.95
    l.new(roughnoise.outputs["Fac"],bumpN.inputs["Height"])
    bump=n.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=.48; bump.inputs["Distance"].default_value=relief
    l.new(thread,bump.inputs["Height"]);l.new(bumpN.outputs["Normal"],bump.inputs["Normal"]); l.new(bump.outputs["Normal"],bs.inputs["Normal"])
    marble=mathnode("ADD",mathnode("MULTIPLY",roughnoise.outputs["Fac"],.75),mathnode("MULTIPLY",thread,.13))
    mix=n.new("ShaderNodeMixRGB");mix.blend_type="MIX"
    mix.inputs[1].default_value=rgb(shadow);mix.inputs[2].default_value=rgb(pale)
    l.new(marble,mix.inputs[0]);l.new(mix.outputs[0],bs.inputs["Base Color"])
    return m

cloth=rag("Olive linen • uneven cross weave", "333D24","202718", .78,17000,.00014,.19)
hem=rag("Olive selvedge", "424B32","313A22", .76,11300,.00015,.22)
paper=rag("Heavy ivory cotton", "F2E6CA","DECCAA", .65,23500,.000041,.09)
pocket=rag("Uncoated ivory cotton", "EEE0C0","CAB893", .68,21000,.000045,.11)
side=rag("Paper folded in shade", "E7D8B8","CDB691", .69,22000,.00004,.09)
liner=rag("Biscuit inner lining", "D6C199","BEA775", .66,19600,.000036,.11)
backing=rag("Faint sand card stock", "E4D4B4","BFA980", .72,18500,.00005,.09)
photo_stock=rag("Matte photo print board", "F6EAD2","E4D0A7", .56,26300,.000035,.08)
wax=material("Old olive sealing wax", "333E24", .42,.025,.19,.03)
seal_groove=material("Deeper olive impression", "343C28", .47,.08,.14)
seal_rim=material("Burnished raised wax edge", "4E5734", .36,.06,.18)
cord_a=material("Soft brass thread", "9A7950", .48,.22)
cord_b=material("High fibre of twisted cord", "BD9E6B", .52,.14)
twig_mat=material("Dried twig bark", "64593A", .78)
leaf_dark=material("Olive leaf • dusty upper surface", "3F4A29", .62,sheen=.05)
leaf_light=material("Olive leaf • softened underside", "596847", .68,sheen=.06)
bud_mat=material("Dried olive bud", "76684B", .66)

def mesh(name,verts,faces,mat,parent=None,uv=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata([P(v) for v in verts],[],faces);data.update()
    ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob)
    if mat:ob.data.materials.append(mat)
    if parent:ob.parent=parent
    if uv:
        layer=data.uv_layers.new(name="Photographic UV")
        for poly in data.polygons:
            for loop in poly.loop_indices:
                layer.data[loop].uv=uv[data.loops[loop].vertex_index]
    return ob

def empty(name,position=(0,0,0),parent=None):
    ob=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(ob)
    if parent:ob.parent=parent
    ob.location=P(position);return ob

def bevel(ob,width=.01,segments=3):
    md=ob.modifiers.new("Soft material edges","BEVEL")
    md.width=width*S;md.segments=segments;md.limit_method="ANGLE"
    return ob

def poly(name,coords,z,depth,mat,parent=None,rounding=.007):
    ob=mesh(name,[(x,y,z) for x,y in coords],[list(range(len(coords)))],mat,parent)
    sol=ob.modifiers.new("Paper stock thickness","SOLIDIFY");sol.thickness=depth*S;sol.offset=-.5
    return bevel(ob,rounding,3)

def rect(w,h,r=.025):
    pts=[]
    for i,(x,y) in enumerate([(w/2-r,h/2-r),(-w/2+r,h/2-r),(-w/2+r,-h/2+r),(w/2-r,-h/2+r)]):
        for j in range(7):
            a=math.pi*(i/2+j/12)
            pts.append((x+r*math.cos(a),y+r*math.sin(a)))
    return pts

def yarn(name,pts,radius,mat,parent=None,bz=0,res=8):
    data=bpy.data.curves.new(name,"CURVE");data.dimensions="3D";data.resolution_u=res
    data.bevel_depth=radius*S;data.bevel_resolution=2;data.resolution_u=res
    sp=data.splines.new("POLY");sp.points.add(len(pts)-1)
    for i,pt in enumerate(pts):
        sp.points[i].co=(*P(pt),1)
        if bz:sp.points[i].radius=1-i/max(1,len(pts)-1)*bz
    ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat)
    if parent:ob.parent=parent
    return ob

# One continuous practical cloth: nearly flat beneath the envelope, pushed up
# into loose dimensional waves at the perimeter by an off-camera fold.
nx=154; ny=160
v=[]; f=[]
for j in range(ny+1):
    for i in range(nx+1):
        x=(i/nx-.5)*12
        y=-6+(j/ny)*19
        rim=smooth(1.35,3.8,abs(x-.17*y))*.65+smooth(1.6,4.7,abs(y+.14*x))*.50
        fold=.31*math.exp(-((x-(2.56-.40*y))/.36)**2)*smooth(.9,2.1,abs(x))
        weave=rim*(.15*math.sin(y*2.7+x*.56)+.072*math.sin(x*6.2+y*.90))
        z=-.052+weave+fold+.004*math.sin(x*7.*math.cos(y*2.2)+y*16.)
        v.append((x,y,z))
for j in range(ny):
    for i in range(nx):
        a=j*(nx+1)+i; f.append((a,a+1,a+nx+2,a+nx+1))
table=mesh("One draped olive linen cloth",v,f,cloth)
for p in table.data.polygons:p.use_smooth=True
# A muted matching border/hem in the soft periphery.
pts=[]
for i in range(44):
    y=-3.9+i*.19;x=2.79-.32*y + .06*math.sin(y*1.75)
    pts.append((x,y,.04+.15*math.exp(-((x-(2.56-.40*y))/.36)**2)+.06*math.cos(y*2.7)))
yarn("Soft raised selvedge",pts,.015,hem)

desk=empty("Stationery arranged on table",(-.06,-.02,.0))
desk.rotation_euler.z=math.radians(12.5)
stock=empty("Underlying offset stationery",( .12,-.175,.017),desk)
stock.rotation_euler.z=math.radians(-9)
poly("Second invitation stock",rect(2.94,1.94,.035),0,.031,backing,stock,.009)
poly("Envelope backing cotton",rect(2.91,1.88,.038),.059,.063,paper,desk,.012)
poly("Envelope deep liner",rect(2.867,1.83,.028),.093,.022,liner,desk,.004)
poly("Left inward fold",[(-1.437,-.891),(.142,-.14),(-1.434,.912)],.125,.023,side,desk,.007)
poly("Right inward fold",[(1.438,-.891),(1.434,.912),(-.120,-.14)],.131,.023,side,desk,.007)
front=[(-1.446,-.917),(1.444,-.917),(1.418,-.879),(.232,.180),(.090,.220),(-.110,.214),(-.254,.164),(-1.420,-.882)]
poly("Front pocket, squared bottom fold",front,.149,.032,pocket,desk,.011)

hinge=empty("Flap crease joint",(0,.910,.157),desk)
v=[]; f=[]
N=18; M=14
for j in range(N+1):
    t=j/N
    w=1.425*(1-t)*(.93+.07*math.cos(t*math.pi*.5))+.014
    for i in range(M+1):
        q=2*i/M-1
        z=.014+.043*math.sin(math.pi*t)*(1-.44*q*q)-.006*t*q
        y=-1.071*t + .031*t*q*q
        v.append((q*w,y,z))
for j in range(N):
    for i in range(M):
        a=j*(M+1)+i;f.append((a,a+M+1,a+M+2,a+1))
lid=mesh("Curved, lofted envelope flap",v,f,paper,hinge)
lid.data.materials.append(liner)
for face in lid.data.polygons:face.use_smooth=True
so=lid.modifiers.new("Curved card flap thickness","SOLIDIFY");so.thickness=.025*S;so.offset=0;so.material_offset=1
bevel(lid,.009,3)

# Irregular sealing wax with softened meniscus and a dropped-edge ridge.
seal=empty("Wax seal on flap tip",(0,-.965,.051),hinge)
N=68
radii=[(.231,.000),(.246,.013),(.234,.030),(.213,.049),(.176,.052),(.085,.044)]
v=[]; f=[]
for radius,z in radii:
    for i in range(N):
        a=2*math.pi*i/N
        slope=1+.026*math.cos(a*7+.3)+.038*math.sin(a*4-.6)+.012*math.sin(a*15)
        v.append((radius*slope*math.cos(a),radius*slope*math.sin(a),z+.0038*math.sin(a*8)))
for j in range(len(radii)-1):
    for i in range(N):
        k=j*N+i;b=j*N+(i+1)%N
        f.append((k,b,b+N,k+N))
f.append(tuple(range(N-1,-1,-1)))
f.append(tuple(range(N*(len(radii)-1),N*len(radii))))
wax_ob=mesh("Meniscus and soft wax rim",v,f,wax,seal)
for q in wax_ob.data.polygons:q.use_smooth=True
for r,bump,mat in [(.190,.056,seal_groove),(.183,.054,seal_rim)]:
    pts=[(r*math.cos(2*math.pi*i/83),r*math.sin(2*math.pi*i/83),bump+.0012*math.sin(i*.48)) for i in range(84)]
    yarn("Debossed concentric wax ring",pts,.0039,mat,seal)
for offset,mat in [(-.002,seal_groove),(.001,seal_rim)]:
    pts=[(-.058+.104*t,-.073+.165*t,.046+offset+.003*math.sin(t*math.pi)) for t in [i/20 for i in range(21)]]
    yarn("Pressed olive sprig • central stem",pts,.0035,mat,seal,bz=.3)
    for i in range(6):
        t=(i+1)/7
        sig=1 if i%2 else -1
        x=-.058+.104*t;y=-.073+.165*t
        p=[(x+sig*d*.037,y+d*.048 + .027*math.sin(math.pi*d),.049+offset) for d in [j/12 for j in range(13)]]
        yarn("Pressed olive sprig • leaflet",p,.0034,mat,seal,bz=.68)

# A genuinely twisted two-strand golden thread, unlooped and swept off the flap
# before the hinge crosses it.
tie=empty("Unlooping cord",(.985,-.012,.195),desk)
for phase,mat in [(0,cord_a),(math.pi,cord_b)]:
    pts=[]
    for i in range(140):
        t=i/139
        y=1.294-2.67*t
        x=.045*math.sin(t*17.)+.045*math.cos(t*6.)+.006*math.cos(t*268+phase)
        z=.075*(1-smooth(.83,1.32,abs(y))) - .17*smooth(.90,1.38,abs(y)) + .005*math.sin(t*268+phase)
        pts.append((x,y,z))
    yarn("Twisted gold cotton cord",pts,.0068,mat,tie)

photo=empty("Physical matte photograph",(-.019,-.02,.131),desk)
poly("Heavy matte print board",rect(1.375,1.795,.025),0,.035,photo_stock,photo,.007)
photo_img=bpy.data.images.load(os.path.abspath(opts.portrait),check_existing=True)
imgmat=material("Printed Vowly portrait pigment","F4EDD9",.51)
nodes=imgmat.node_tree.nodes; links=imgmat.node_tree.links
tex=nodes.new("ShaderNodeTexImage");tex.image=photo_img;tex.interpolation="Linear"
links.new(tex.outputs["Color"],nodes.get("Principled BSDF").inputs["Base Color"])
pic=mesh("Photograph image emulsion",[(-.622,-.668,.024),(.622,-.668,.024),(.622,.833,.024),(-.622,.833,.024)],[(0,1,2,3)],imgmat,photo,[(0,.045),(1,.045),(1,.955),(0,.955)])

lettering=bpy.data.curves.new("Lightly inked type in the mat","FONT")
lettering.body="Анна и Иван"
lettering.size=.103*S
lettering.align_x="CENTER"
lettering.align_y="CENTER"
font_path="/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
if os.path.exists(font_path):lettering.font=bpy.data.fonts.load(font_path,check_existing=True)
caption=bpy.data.objects.new("Physical printed names",lettering)
bpy.context.collection.objects.link(caption)
caption.parent=photo
caption.location=P((0,-.782,.020))
lettering.materials.append(material("Warm engraved ink","4C432C",.81))

random.seed(17)
def branch(name, base, angle, scale):
    ob=empty(name,base)
    ob.rotation_euler.z=angle
    ob.scale=(scale,scale,scale)
    core=lambda t:(.15*math.sin(t*3.)+.39*t,1.9*t,.065+.25*t*t)
    yarn(name+" stem",[core(i/34) for i in range(35)],.018,twig_mat,ob,bz=.75)
    for j in range(13):
        t=.10+j*.062
        x,y,z=core(t)
        sig=-1 if j%2==0 else 1
        axis=(sig*(.29+random.uniform(-.11,.12)),.34+random.uniform(-.10,.10))
        length=math.hypot(*axis)
        zmove=.21+random.uniform(-.04,.15)
        pts=[]; faces=[]
        for i in range(12):
            q=i/11
            width=.078*(math.sin(math.pi*q)**.84)
            for s in (-1,0,1):
                pts.append((x+axis[0]*q+s*width*axis[1]/length,
                       y+axis[1]*q-s*width*axis[0]/length,
                       z+zmove*q+.088*math.sin(math.pi*q)-.038*abs(s)*math.sin(math.pi*q)))
        for i in range(11):
            a=i*3
            faces += [(a,a+3,a+4,a+1),(a+1,a+4,a+5,a+2)]
        leaf=mesh(name+" curled leaf",pts,faces,leaf_dark if j%3 else leaf_light,ob)
        for p in leaf.data.polygons:p.use_smooth=True
        so=leaf.modifiers.new("Thin leaf tissue","SOLIDIFY");so.thickness=.00028
        yarn("Dry leaf vein", [pts[i*3+1] for i in range(10)],.002,twig_mat,ob,bz=.8)
        if j in (2,5,7,9,10,12):
            stop=(x+axis[0]*.39,y+axis[1]*.83,z+zmove*.59)
            yarn("Bud pedicel",[(x,y,z),stop],.0042,twig_mat,ob,bz=.52)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.022*S)
            bud=bpy.context.object;bud.name="Dried light olive husk";bud.parent=ob;bud.location=P(stop);bud.scale=(.92,1.05,1.2);bud.data.materials.append(bud_mat)
    return ob

branch("Olive sprig • practical right edge",(1.87,.95,-.009),-.53,.92)
branch("Soft shadow • distant botanical",(-3.45,1.13,-.035),-.87,.61)
branch("Detached olive twig lower right",(2.48,-1.49,-.035),.98,.52)

def area(name,xyz,aim,power,kelvin,radius,shape="DISK",size_y=None):
    data=bpy.data.lights.new(name,"AREA");data.energy=power;data.shape=shape;data.size=radius*S
    if size_y and shape=="RECTANGLE":data.size_y=size_y*S
    data.color=kelvin;ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob)
    ob.location=P(xyz);ob.rotation_euler=(Vector(P(aim))-ob.location).to_track_quat("-Z","Y").to_euler()
    return ob
area("Warm window upper right",(3.68,2.38,4.72),(-.1,.08,.0),35,(1.,.846,.656),2.6,"RECTANGLE",4.0)
area("Cool room reflected fill",(-4.4,-3.6,3.2),(.05,0.,.04),5.9,(.773,.816,1.),4.6)
area("Low linen bounce from front right",(3.,-4.1,2.0),(.0,.0,.08),4.8,(1.,.85,.644),3.7)
# Real narrow shutters outside frame cast a gentle streak onto the far linen,
# not a composited mask or crushed black overlay.
flagmat=material("Blackout window flag","211C16",.80)
for p in range(2):
    b=poly("Off-camera window stile",rect(.115,4.4,.02),.0,.07,flagmat,None,.011)
    b.location=P((2.61+p*.62,1.36+p*.1,3.16));b.rotation_euler.z=math.radians(30)

scene=bpy.context.scene
scene.world.color=(0.11,0.11,0.09)
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value=(.235,.26,.195,1)
bg.inputs["Strength"].default_value=.125

camdata=bpy.data.cameras.new("Warm editorial macro")
cam=bpy.data.objects.new("Camera • continuous small dolly",camdata);bpy.context.collection.objects.link(cam);scene.camera=cam
focus=empty("Focus follows the actual print")
camdata.dof.use_dof=True;camdata.dof.focus_object=focus;camdata.dof.aperture_blades=8;camdata.dof.aperture_ratio=1.02
camdata.sensor_width=36
cam.rotation_mode="QUATERNION"

scene.frame_start=1;scene.frame_end=opts.frames;scene.render.fps=24
def animate(frame):
    n=(frame-1)/(opts.frames-1)
    split=smooth(.04,.44,n)
    lift=smooth(.28,.78,n)
    dolly=smooth(.36,.88,n)
    pose=smooth(.31,.91,n)
    ease=smooth(.05,.27,n)
    # Paper sitting deep in the pocket before it glides behind the crease
    # and advances toward the lens. The front edge remains supported.
    hinge.rotation_euler.x=-3.27*split
    hinge.keyframe_insert("rotation_euler",frame=frame)
    tie.location=P((.985+.715*ease,-.012-.24*ease,.195-.109*ease+.21*math.sin(math.pi*ease)))
    tie.rotation_euler=(.07*ease,.17*ease,-.51*ease)
    tie.keyframe_insert("location",frame=frame);tie.keyframe_insert("rotation_euler",frame=frame)
    # Early movement lifts the matte print clear of the pocket seam.
    photo.location=P((-.019+.022*lift,-.005+1.78*lift,.101+.278*lift+.201*math.sin(math.pi*lift)))
    photo.rotation_euler=(.29*lift,-.052*lift,-.072*lift)
    photo.keyframe_insert("location",frame=frame);photo.keyframe_insert("rotation_euler",frame=frame)
    cam.location=P((lerp(-.34,-.24,dolly),lerp(-5.65,-3.78,dolly),lerp(5.09,4.33,dolly)))
    look=P((lerp(.025,-.36,dolly),lerp(.019,1.54,dolly),lerp(.08,.41,dolly)))
    cam.rotation_quaternion=(Vector(look)-cam.location).to_track_quat("-Z","Y")
    camdata.lens=lerp(56.7,71.5,dolly)
    camdata.dof.aperture_fstop=lerp(9.5,7.3,pose)
    focus.location=desk.matrix_world @ Vector(P((.037,.045+1.73*lift,.145+.30*lift)))
    cam.keyframe_insert("location",frame=frame);cam.keyframe_insert("rotation_quaternion",frame=frame)
    camdata.keyframe_insert("lens",frame=frame);camdata.keyframe_insert("dof.aperture_fstop",frame=frame)
    focus.keyframe_insert("location",frame=frame)

bpy.context.view_layer.update()
for i in range(1,opts.frames+1):animate(i)
scene.frame_set(1)
scene.render.engine="CYCLES"
scene.cycles.device="CPU"
scene.cycles.samples=opts.samples
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.064
scene.cycles.adaptive_min_samples=9
scene.cycles.use_denoising=False
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.transmission_bounces=0
scene.cycles.volume_bounces=0
scene.cycles.sample_clamp_indirect=1.6
scene.render.use_persistent_data=True
scene.render.threads_mode="FIXED"
scene.render.threads=opts.threads
scene.render.resolution_x=opts.res
scene.render.resolution_y=(opts.res*3//8)*2
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.render.image_settings.color_mode="RGB"
scene.render.image_settings.color_depth="8"
scene.render.image_settings.compression=11
scene.view_settings.view_transform="AgX"
scene.view_settings.look="AgX - Medium High Contrast"
scene.view_settings.exposure=-1.85
scene.render.film_transparent=False

if opts.save:
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK,"atelier-source.blend"))
if opts.stills:
    for frame in opts.stills:
        scene.frame_set(frame)
        scene.render.filepath=os.path.join(WORK, f"{opts.name}-{frame:03d}.png")
        bpy.ops.render.render(write_still=True)
elif opts.animate:
    out=os.path.join(WORK,opts.name)
    os.makedirs(out,exist_ok=True)
    scene.render.filepath=os.path.join(out,"frame-")
    bpy.ops.render.render(animation=True)
