"""Bake the rain-tree shadow and dappled exposure along the playable footway.

Run with the Python environment containing bpy, Pillow and numpy after
scene-layers.py. The geometry uses the same physical trunk and branch anchor as
the composited tree. Each shadow ray intersects actual Blender canopy geometry.
"""
import json
import math
import random
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()
rng = random.Random(39)
bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=.34,radius2=.19,depth=2.8,location=(0,0,1.4))
bpy.context.object.name = "Thân me tây"
crowns = [(-1.45,.06,3.62,.81),(-.82,-.17,4.20,.98),(-.17,.16,4.69,.94),(.53,0,4.74,.92),
          (1.22,-.04,4.40,.91),(1.63,.02,3.94,.66),(.55,-.40,3.78,.61),(-1.72,-.12,3.26,.57)]
for cx,cy,cz,size in crowns:
    for i in range(19):
        a = rng.random()*math.tau
        r = math.sqrt(rng.random())*size
        z = cz + rng.uniform(-.21,.21)+(.2*(size-r))
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(cx+r*math.cos(a),cy+r*.6*math.sin(a),z))
        leaf = bpy.context.object
        leaf.name = "Cụm lá"
        leaf.scale = (rng.uniform(.15,.39),rng.uniform(.12,.34),rng.uniform(.09,.23))
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
scene=bpy.context.scene
sun=Vector((.56,-.36,1)).normalized()
x_min,x_max=-5.6,2.4
y_min,y_max=-.35,2.8
w,h=192,64
field=np.zeros((h,w),dtype=np.float32)
for j in range(h):
    for i in range(w):
        for ox,oy in [(0.18,.19),(.75,.25),(.31,.71),(.69,.78)]:
            x=x_min+(x_max-x_min)*(i+ox)/w
            y=y_max-(y_max-y_min)*(j+oy)/h
            if scene.ray_cast(dg,Vector((x,y,.015)),sun)[0]:
                field[j,i] += .25
image=Image.fromarray(np.uint8(field*255)).filter(ImageFilter.GaussianBlur(.65))
shadow=Image.new("RGBA",(w,h),(29,39,58));shadow.putalpha(image)
shadow.save(root/"public"/"art"/"tree-shadow.webp",lossless=True,exact=True)
# Walkers pass two metres behind the root line; sample the same projection.
row=int((y_max-1.55)/(y_max-y_min)*h)
shade=Image.fromarray(np.uint8(field[row-3:row+4].mean(axis=0)[None,:]*255)).resize((96,1),Image.Resampling.BOX)
profile={"min":x_min,"max":x_max,"shade":list(shade.getdata())}
(root/"src"/"canopy-light.json").write_text(json.dumps(profile,separators=(",",":")),encoding="utf-8")
print("Blender",bpy.app.version_string,"samples",field.size*4,"shadow range",field.min(),field.max(),flush=True)
