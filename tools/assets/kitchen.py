"""Build original metric GLBs. Author coordinates are game X/right, Y/up, Z/front."""
import hashlib
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector

out = Path("apps/game/public/fixtures").resolve()
registry, inventory = [], {}
tau = math.tau
source = {"creator": "Object Study project", "path": "tools/assets/kitchen.py",
          "history": "Original procedural prototype, authored in metres for AST-005."}
rights = {"id": "LicenseRef-ProjectFixture", "attribution": "Object Study development fixture",
          "terms": "Project-authored geometry for use in this game and its verification builds."}


def coord(p):
    x, y, z = p
    return (x, -z, y)


def empty(name, owner=None, pos=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = owner
    obj.location = coord(pos)
    return obj


def start(name, hinge=None):
    global asset_id, root, pivot, parent, slots, colliders, parts
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    asset_id = "kitchen." + name.replace("_", "-")
    root = empty("ROOT")
    pivot = empty("PIVOT_door" if hinge else "PIVOT_body", root, hinge or (0, 0, 0))
    parent = empty("PART_door", pivot) if hinge else root
    if hinge:
        parent.location = -Vector(coord(hinge))
    slots, colliders, parts = [], [], []
    if hinge:
        parts.append(dict(node="PART_door", pivot=pivot.name, collider="COL_panel", axis=[0, 1, 0], limitsDegrees=[-105, 0]))


def finish():
    bpy.context.view_layer.update()
    points = [o.matrix_world @ Vector(v) for o in bpy.context.scene.objects
              if o.name.startswith("MESH_") for v in o.bound_box]
    dims = [round(max(p[i] for p in points)-min(p[i] for p in points), 6) for i in (0, 2, 1)]
    file = out / (asset_id + "-v1.glb")
    bpy.ops.export_scene.gltf(filepath=str(file), export_format="GLB", export_yup=True)
    record = dict(schemaVersion=1, id=asset_id, version=1, title=asset_id[8:].replace("-", " ").title(),
                  model="/fixtures/"+file.name, sha256=hashlib.sha256(file.read_bytes()).hexdigest(),
                  dimensions=dims, pivot=pivot.name, meshes=slots, colliders=colliders, parts=parts, source=source, licence=rights)
    registry.append(record)
    return dict(id=asset_id, version=1, scale=dims)


def assign(obj, name, profile):
    obj.parent = parent
    obj.name = "MESH_" + name
    material = bpy.data.materials.get("MAT_"+profile) or bpy.data.materials.new("MAT_"+profile)
    obj.data.materials.append(material)
    slots.append(dict(node=obj.name, profile=profile))
    return obj


def solid(name, pos, dims, profile=None, collision=False, cylinder=False):
    if cylinder:
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.5, depth=1, location=coord(pos))
    else:
        bpy.ops.mesh.primitive_cube_add(size=1, location=coord(pos))
    obj = bpy.context.object
    obj.dimensions = (dims[0], dims[2], dims[1])
    obj.parent = parent
    if profile:
        assign(obj, name, profile)
    if collision:
        if profile:
            obj = obj.copy()
            obj.data = obj.data.copy()
            bpy.context.collection.objects.link(obj)
        obj.name = "COL_" + name
        obj.display_type = "WIRE"
        colliders.append(dict(node=obj.name, shape="cylinder" if cylinder else "box"))


def surface(name, vertices, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata([coord(v) for v in vertices], [], faces)
    data.update()
    obj = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    return assign(obj,name,mat)


def vessel(name, path, mat, offset=(0,0,0), stretch=1):
    # Cross-section runs from the underside around the lip to the inside floor.
    n=32
    verts=[(offset[0]+r*math.cos(tau*i/n),offset[1]+h,offset[2]+stretch*r*math.sin(tau*i/n))
           for r,h in path for i in range(n)]
    faces=[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(len(path)-1) for i in range(n)]
    faces.extend([tuple(range(n)),tuple(reversed(range((len(path)-1)*n,len(path)*n)))])
    surface(name,verts,faces,mat)


def tube(name, path, radius, mat):
    curve=bpy.data.curves.new(name,'CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=radius
    curve.bevel_resolution=2
    curve.use_fill_caps=True
    spline=curve.splines.new('POLY')
    spline.points.add(len(path)-1)
    for p,xyz in zip(spline.points,path):
        p.co=(*coord(xyz),1)
    obj=bpy.data.objects.new(name,curve)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.convert(target='MESH')
    assign(obj,name,mat)


def arch(name, x,y, rx,ry, mat, radius):
    path=[(x+rx*math.cos(tau*i/32), y+ry*math.sin(tau*i/32),0) for i in range(33)]
    tube(name,path,radius,mat)


def container(name,w,h,d,mat,shelf=False):
    t=.035
    solid("bottom",(0,t/2,0),(w,t,d),mat,True)
    solid("back",(0,h/2,-(d-t)/2),(w,h,t),mat,True)
    for sign,label in [(-1,"left"),(1,"right")]:
        solid(label,(sign*(w-t)/2,h/2,0),(t,h,d),mat,True)
    if shelf:
        solid("shelf",(0,h*.42,0),(w-2*t,t,d-.04),mat,True)
        solid("top",(0,h-t/2,0),(w,t,d),mat,True)


def make(name,mode,mass=.4):
    inventory[name]=dict(behavior=mode, body=finish(), mass=mass)


for name,w,h,d,mat in [("refrigerator",.72,1.68,.68,"plastic"),("microwave",.53,.33,.38,"metal"),("cupboard",.86,1.14,.48,"wood")]:
    start(name)
    container(name,w,h,d,mat,True)
    shell=finish()
    start(name+"-door",(-w/2,0,0))
    solid("panel",(0,h/2,0),(w,h-.012,.035),mat,True)
    if name=="microwave":
        solid("window",(-.045,h*.53,.021),(w*.65,h*.65,.014),"glass")
        for y in [.10,.20]:
            solid("dial",(w*.39,y,.034),(.042,.042,.025),"plastic")
    elif name=="refrigerator":
        solid("freezer-trim",(0,h*.71,.020),(w,.012,.01),"metal")
        solid("pull",(w*.37,h*.54,.044),(.024,.29,.065),"metal")
    else:
        for x in [-w*.40,w*.40]:
            solid("stile"+str(x),(x,h/2,.022),(.06,h*.9,.018),"wood")
        solid("pull",(w*.34,h*.53,.04),(.03,.11,.05),"metal")
    make(name,"hinge" if name=="microwave" else "hinge-storage",2)
    inventory[name].update(shell=shell, leafZ=d/2+.024, shelfHeight=h*.42+.0175)

for name,r,h,mat in [("drinking_glass",.042,.124,"glass"),("mug",.047,.105,"ceramic"),
                     ("plate",.115,.022,"ceramic"),("rice_bowl",.065,.067,"ceramic"),
                     ("frying_pan",.115,.042,"metal"),("pot",.10,.105,"metal"),("kettle",.095,.135,"metal")]:
    start(name)
    foot=.32 if name in ["plate","rice_bowl"] else .80
    waist=.98 if name not in ["rice_bowl","kettle"] else (1.15 if name=="kettle" else .82)
    lip=r*(.62 if name=="kettle" else 1)
    vessel("body",[(r*foot,0),(r*foot,.003),(r*waist,h*.53),(lip,h),(lip-.003,h),(r*foot,.007)],mat)
    solid("body",(0,h/2,0),(r*2,h,r*2),collision=True,cylinder=True)
    if name=="mug":
        arch("handle",.049,.059,.033,.033,mat,.008)
    if name=="frying_pan":
        solid("grip",(.17,.027,0),(.18,.021,.034),"plastic",True)
    if name=="pot":
        for i in [-1,1]:
            arch("ear"+str(i),i*.103,.070,.028,.015,"metal",.006)
    if name=="kettle":
        arch("bail",0,.141,.078,.081,"plastic",.009)
        tube("spout",[(-.068,.05,0),(-.100,.081,0),(-.13,.142,0)],.018,"metal")
        solid("lid",(0,.139,0),(.12,.011,.12),"metal",cylinder=True)
        solid("knob",(0,.151,0),(.031,.017,.031),"plastic",cylinder=True)
    make(name,"grab")

for name in ["spoon","fork","chopsticks","kitchen_knife","cutting_board"]:
    start(name)
    if name=="chopsticks":
        for i in [-1,1]:
            tube("stick"+str(i),[(-.115,.004,i*.007),(.115,.004,i*.011)],.0035,"wood")
        solid("pair",(0,.004,0),(.23,.008,.029),collision=True)
    elif name=="cutting_board":
        solid("board",(0,.009,0),(.32,.018,.21),"wood",True)
        solid("tab",(.17,.009,0),(.05,.018,.068),"wood")
    elif name=="kitchen_knife":
        solid("grip",(-.085,.009,0),(.105,.018,.025),"wood",True)

        outline=[(-.036,-.019),(.128,-.019),(.138,-.01),(.114,.015),(.087,.028),(-.036,.028)]
        verts=[(x,y,z) for y in [.005,.011] for x,z in outline]
        n=len(outline)
        surface("blade",verts,[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)],"metal")
        solid("blade",(.042,.008,0),(.162,.007,.04),collision=True)
    else:
        solid("handle",(-.034,.006,0),(.14,.01,.014),"metal",True)
        if name=="spoon":
            vessel("bowl",[(.004,0),(.021,.009),(.027,.015),(.025,.015),(.003,.003)],"metal",(.062,0,0),.70)
        else:
            solid("shoulder",(.040,.006,0),(.022,.009,.033),"metal")
            for i in range(4):
                solid("tine"+str(i),(.067,.008,(i-1.5)*.009),(.042,.006,.0045),"metal")
        solid("head",(.060,.009,0),(.055,.016,.036),collision=True)
    make(name,"grab-pair" if name=="chopsticks" else "grab",.2)

start("sink")
container("basin",.50,.16,.38,"metal")
solid("front",(0,.08,.173),(.50,.16,.034),"metal",True)
solid("drain",(0,.038,0),(.065,.006,.065),"plastic",cylinder=True)
make("sink","fixed",0)
start("faucet")
solid("foot",(0,.015,0),(.083,.030,.083),"metal",True,True)
tube("neck",[(0,.02,0),(0,.20,0),(0,.234,.016),(0,.249,.045),(0,.249,.11),(0,.23,.14),(0,.20,.14)],.014,"metal")
solid("stem",(0,.117,0),(.03,.21,.03),collision=True)
solid("lever",(.035,.085,0),(.085,.014,.019),"metal")
make("faucet","fixed",0)

start("drawer")
container("drawer",.54,.16,.42,"wood")
solid("front",(0,.09,.213),(.58,.18,.03),"wood",True)
solid("pull",(0,.1,.245),(.15,.019,.045),"metal")
make("drawer","slide",1.4)

for name,w,h,d in [("table",1.10,.72,.68),("chair",.43,.44,.43)]:
    start(name)
    solid("top",(0,h-.022,0),(w,.044,d),"wood",True)
    for x in [-1,1]:
        for z in [-1,1]:
            solid("leg"+str(x)+str(z),(x*(w/2-.04),h/2,z*(d/2-.04)),(.046,h,.046),"wood",True)
    if name=="chair":
        for x in [-1,1]:
            solid("upright"+str(x),(x*.169,.62,-.175),(.045,.39,.045),"wood",True)
        solid("backrest",(0,.76,-.175),(.39,.13,.044),"wood",True)
    make(name,"movable" if name=="chair" else "fixed",3 if name=="chair" else 0)

(out/"kitchen-registry.json").write_text(json.dumps(registry,indent=2)+"\n")
(out/"kitchen-prototypes.json").write_text(json.dumps(inventory,indent=2)+"\n")
print("Exported",len(registry),"pinned assets for",len(inventory),"concepts")
