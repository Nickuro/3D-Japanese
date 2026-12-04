"""Create the reusable Blender material library and its runtime review asset."""
import hashlib
import json
from pathlib import Path
import bpy

root = Path.cwd()
fixtures = root / "apps/game/public/fixtures"
output = fixtures / "material-study-v1.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1


def empty(name, parent=None):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


assembly = empty("ROOT")
empty("PIVOT_study", assembly)
slots = []
colors = {"wood": "bf895b", "ceramic": "bce2d0", "metal": "b2b9b4",
          "glass": "9cd7cf", "fabric": "a56353", "plastic": "ddb35a"}
for i, (profile, color) in enumerate(colors.items()):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.5,
                                         location=((i-2.5)*1.55, 0, .58))
    sample = bpy.context.object
    sample.parent = assembly
    sample.name = "MESH_" + profile
    bpy.ops.object.shade_smooth()
    material = bpy.data.materials.new("MAT_" + profile)
    material.asset_mark()
    material.asset_data.author = "Object Study project"
    material.asset_data.description = "Export slot for the " + profile + " runtime profile"
    srgb = [int(color[j:j+2], 16)/255 for j in (0, 2, 4)]
    material.diffuse_color = [((v+.055)/1.055)**2.4 for v in srgb] + [1]
    sample.data.materials.append(material)
    slots.append(dict(node=sample.name, profile=profile))

bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .58))
collider = bpy.context.object
collider.name = "COL_study"
collider.parent = assembly
collider.dimensions = (8.75, 1, 1)
collider.display_type = "WIRE"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root / "tools/assets/material-study.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", export_yup=True)
asset = dict(schemaVersion=1, id="material-study", version=1, title="Material study",
             model="/fixtures/" + output.name, sha256=hashlib.sha256(output.read_bytes()).hexdigest(),
             dimensions=[8.75, 1, 1], pivot="PIVOT_study", meshes=slots,
             colliders=[dict(node="COL_study", shape="box")], parts=[],
             source=dict(creator="Object Study project", path="tools/assets/material-study.blend",
                         history="Original Blender primitives and six tagged material assets from tools/assets/swatches.py."),
             licence=dict(id="LicenseRef-ProjectFixture", attribution="Object Study development fixture",
                          terms="Project-authored geometry and swatches for use in this game and its verification builds."))
(fixtures / "material-study.json").write_text(json.dumps([asset], indent=2) + "\n")
