"""Run from the repository root with blender -b -P tools/assets/door.py."""
import hashlib
import json
from pathlib import Path

import bpy
from mathutils import Vector

root = Path.cwd()
fixtures = root / "apps/game/public/fixtures"
source = json.loads((fixtures / "manifest.json").read_text())[1]
assert (source["id"], source["version"]) == ("door", 2)
asset = dict(source, version=3, model="/fixtures/door-v3.glb")
asset["source"] = dict(source["source"], path="tools/assets/door.blend",
                       history="Imported project door@2 into a metric Blender scene and re-exported as GLB.")
part = asset["parts"][0]
output = fixtures / "door-v3.glb"


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    bpy.context.scene.unit_settings.scale_length = 1


def close(actual, expected):
    assert (Vector(actual) - Vector(expected)).length < 1e-5, (tuple(actual), tuple(expected))


def measure():
    objects = bpy.context.scene.objects
    pivot = objects[part["pivot"]]
    moving = objects[part["node"]]
    collider = objects[part["collider"]]
    assert pivot.parent == objects["ROOT"] and moving.parent == pivot and collider.parent == moving
    assert all(objects[m["node"]].parent == moving for m in asset["meshes"])
    for mesh in asset["meshes"]:
        assert objects[mesh["node"]].active_material.name == "MAT_" + mesh["profile"]

    def bounds(obj):
        points = [obj.matrix_world @ v.co for v in obj.data.vertices]
        return [tuple(fn(p[i] for p in points) for i in range(3)) for fn in (min, max)]

    # Manifest dimensions describe the slab. glTF +Y up, +Z front maps to Blender +Z up, -Y front.
    width, height, depth = asset["dimensions"]
    for obj in [collider, objects["MESH_panel"]]:
        low, high = bounds(obj)
        close(low, (-width/2, -depth/2, -height/2))
        close(high, (width/2, depth/2, height/2))
    close(pivot.matrix_world.translation, (-width/2, 0, 0))
    axis = part["axis"]
    close(pivot.matrix_world.to_3x3() @ Vector((0, 0, 1)), (axis[0], -axis[2], axis[1]))
    pull = bounds(objects["MESH_pull"])
    assert pull[0][0] > 0 and pull[1][1] <= -depth/2 + 1e-5, pull
    return dict(panel=bounds(objects["MESH_panel"]), collider=bounds(collider), pull=pull,
                pivot=tuple(pivot.matrix_world.translation), parts=sorted(o.name for o in objects))


reset()
bpy.ops.import_scene.gltf(filepath=str(fixtures / "door-v2.glb"))
before = measure()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root / "tools/assets/door.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", export_yup=True)
reset()
bpy.ops.import_scene.gltf(filepath=str(output))
after = measure()
asset["sha256"] = hashlib.sha256(output.read_bytes()).hexdigest()
(fixtures / "door-export.json").write_text(json.dumps([asset], indent=2) + "\n")
print(json.dumps(dict(blender=bpy.app.version_string, units="Blender XYZ metres", before=before,
                      reimport=after, sha256=asset["sha256"]), indent=2))
