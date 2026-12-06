"""Build the transparent moving planes from the original 16 location paintings.

Run with Python, Pillow, numpy and OpenCV. The coordinates are authored on a
100 x 100 thumbnail. Each contour follows the nearest tree or hanging foliage;
GrabCut refines it against the actual RGB pixels rather than cutting rectangles.
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"
SOURCE = ROOT / "tools" / "art-source"
manifest = {}

# Inner edges of near scenery, traced from the top towards the street.
# Right-hand silhouettes are traced in a coordinate system facing in from the right.
canopies = {
    "bason": ([(39,0),(30,8),(27,15),(21,19),(24,24),(18,31),(10,28),(9,39),(4,44),(0,59)],[(24,0),(22,10),(15,15),(9,13),(6,23),(0,24)]),
    "benthanh": ([(30,0),(23,9),(26,18),(20,24),(14,20),(8,32),(3,50),(0,60)],[(22,0),(19,10),(15,9),(12,19),(6,22),(2,36),(0,46)]),
    "binhtay": ([(44,0),(39,10),(29,13),(31,18),(23,24),(15,23),(9,32),(5,47),(2,57),(0,66)],[(19,0),(14,10),(18,18),(12,27),(6,22),(0,32)]),
    "bitexco": ([(39,0),(36,12),(27,12),(29,22),(19,26),(16,35),(11,33),(6,42),(1,58),(0,59)],[(26,0),(21,7),(20,18),(15,18),(16,27),(9,26),(6,32),(3,45),(0,49)]),
    "buudien": ([(44,0),(39,10),(32,11),(27,21),(23,20),(16,25),(13,33),(7,35),(4,56),(0,75)],[(24,0),(22,8),(18,17),(12,15),(8,23),(4,37),(0,62)]),
    "caumong": ([(39,0),(37,9),(30,10),(34,21),(24,19),(19,29),(11,33),(6,43),(0,63)],[(25,0),(20,9),(17,12),(15,9),(9,19),(4,19),(1,43),(0,42)]),
    "ducba": ([(40,0),(34,9),(26,13),(25,20),(18,24),(16,33),(10,31),(7,39),(3,45),(0,64)],[(28,0),(21,10),(23,15),(16,17),(14,29),(11,32),(8,29),(4,43),(0,48)]),
    "hem": ([(47,0),(45,6),(37,9),(28,8),(24,17),(17,16),(12,25),(9,28),(5,42),(0,53)],[(22,0),(18,7),(15,16),(8,16),(4,26),(0,30)]),
    "hemcho": ([(33,0),(26,8),(21,9),(19,19),(15,18),(10,23),(4,27),(1,39),(0,57)],[(20,0),(15,8),(9,7),(10,16),(4,17),(0,23)]),
    "landmark81": ([(43,0),(38,9),(35,15),(29,18),(25,25),(18,22),(15,33),(8,37),(3,49),(0,57)],[(40,0),(36,9),(28,8),(26,17),(20,20),(14,18),(7,31),(3,42),(0,54)]),
    "nguyenhue": ([(30,0),(25,8),(22,19),(14,17),(12,25),(6,29),(2,45),(0,59)],[(26,0),(21,12),(17,10),(16,21),(12,24),(9,21),(5,36),(0,43)]),
    "nhahat": ([(35,0),(31,9),(25,13),(18,11),(15,20),(10,23),(6,34),(1,41),(0,48)],[(18,0),(17,8),(9,13),(8,19),(3,21),(0,25)]),
    "nharong": ([(48,0),(43,9),(39,11),(34,10),(29,21),(21,22),(17,33),(11,28),(6,36),(0,58)],[(10,0),(9,6),(4,14),(0,13)]),
    "tandinh": ([(44,0),(39,12),(34,13),(30,22),(22,22),(16,29),(11,34),(5,43),(0,61)],[(33,0),(27,8),(24,15),(17,15),(14,22),(10,22),(7,33),(3,36),(0,42)]),
    "thienhau": ([(36,0),(33,11),(25,11),(23,20),(17,18),(12,25),(7,26),(3,40),(0,55)],[(24,0),(18,7),(19,14),(14,18),(8,14),(6,24),(0,26)]),
    "dinh": ([(55,0),(54,7),(48,9),(45,17),(47,20),(42,22),(37,15),(30,17),(27,26),(25,31),(21,28),(18,35),(13,37),(11,50),(16,54),(18,63),(21,72),(20,82),(15,84),(0,86)],[(32,0),(30,5),(23,7),(24,12),(21,15),(23,22),(19,26),(17,31),(12,28),(9,37),(8,47),(11,52),(14,61),(16,71),(17,79),(14,84),(0,86)]),
}


def rectangle_image(id, key, rgb, mask, placements):
    """Crop to the extent of the visible ink. Empty pixels cost no bandwidth."""
    ys, xs = np.where(mask > 0)
    x, y, right, bottom = xs.min(), ys.min(), xs.max()+1, ys.max()+1
    rgba = np.dstack((rgb, mask))[y:bottom, x:right]
    Image.fromarray(rgba).save(ART / f"{id}-{key}.webp", quality=93, method=5, exact=True)
    placements[key] = [int(x), int(y), int(right-x), int(bottom-y)]


def mask_edge(rgb, points, right):
    h, w = rgb.shape[:2]
    points = [(0,0), *points, (0,points[-1][1])]
    pts = np.int32([[(100-x if right else x)*(w-1)/100, y*(h-1)/100] for x,y in points])
    poly = np.zeros((h,w), np.uint8)
    cv2.fillPoly(poly, [pts], 255)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27))
    markers = np.zeros_like(poly)
    markers[cv2.dilate(poly,kernel)>0] = cv2.GC_PR_BGD
    markers[poly>0] = cv2.GC_PR_FGD
    markers[cv2.erode(poly,kernel)>0] = cv2.GC_FGD
    bg, fg = np.zeros((1,65)), np.zeros((1,65))
    cv2.grabCut(rgb, markers,None,bg,fg,4,cv2.GC_INIT_WITH_MASK)
    return np.uint8(markers%2)*255


def depth_planes(name):
    im = Image.open(ART / f"{name}.webp").convert("RGB")
    rgb = np.array(im)
    left, right = [mask_edge(rgb, p, i==1) for i,p in enumerate(canopies[name])]
    mask = np.maximum(left, right)
    if name == "dinh":
        # A reference-guided clean plate reconstructs the gardens, sky, lawn
        # and pavement which are completely hidden in the source painting.
        clean = np.array(Image.open(SOURCE/"dinh-restored.webp").convert("RGB"))
        # Preserve small blue sky holes between branches without painting halos.
        yy, xx = np.indices(mask.shape)
        r,g,b = rgb.astype(float).transpose(2,0,1)
        blue = (b > r*1.13) & (g > r*1.25) & (g>115) & (yy<160) & (xx<540)
        left[blue] = 0
        mask = np.maximum(left,right)
    else:
        # A margin wider than the maximum parallax displacement is rebuilt at
        # each cut. The rest is permanently behind the opaque body of the branch.
        clean = cv2.inpaint(rgb,mask,4,cv2.INPAINT_TELEA)
    # Detach the front half of the footway at an existing horizontal joint.
    # This layer has its own camera translation and carries the puddle pattern.
    h,w = mask.shape
    paving_y = int(h*({"dinh":.841, "bason":.876,"landmark81":.89,"bitexco":.87,"caumong":.84}.get(name,.867)))
    planes = {}
    if name == "dinh":
        # The six architectural steps of the roof and vertical brise-soleil
        # form one rigid piece. Sky and the garden are a separate distant plate.
        building = np.zeros((h,w),np.uint8)
        cv2.fillPoly(building,[np.int32([(174,174),(205,173),(209,163),(222,162),(236,166),(276,167),(282,151),(288,139),(296,148),(303,145),(314,165),(335,165),(342,157),(356,156),(357,140),(541,140),(541,157),(557,158),(561,148),(574,151),(581,159),(596,161),(603,153),(614,160),(623,163),(647,167),(684,169),(689,173),(726,174),(726,270),(720,276),(718,318),(545,321),(547,326),(354,326),(350,322),(178,321)])],255)
        cv2.rectangle(building,(451,89),(454,156),255,-1)
        flag = np.zeros((h,w),np.uint8)
        cv2.fillPoly(flag,[np.int32([(453,94),(470,98),(485,105),(490,123),(483,127),(469,125),(453,120)])],255)
        rectangle_image(name,"flag",clean,flag,planes)
        rectangle_image(name,"palace",clean,building,planes)
        footprint = np.maximum(building,flag)
        garden = np.asarray(Image.open(SOURCE/"dinh-garden.webp").convert("RGB"))
        # Entirely recover the occluded city, distant canopy and lawn. Widen
        # the footprint to eliminate the photographed object's antialiased rim.
        footprint = cv2.dilate(footprint,np.ones((7,7),np.uint8))
        clean = np.where(footprint[:,:,None]>0,garden,clean)
    walk = np.zeros((h,w),np.uint8)
    walk[paving_y:] = 255
    rectangle_image(name,"walk",clean,walk,planes)
    if name=="dinh":
        clean[paving_y:] = garden[paving_y:]
    else:
        # Continue the near bank/garden/stone underneath the separated paving.
        # Reflection across the join leaves a continuous texture if the camera
        # briefly exposes a ground pixel during a jump or resize.
        clean[paving_y:] = clean[paving_y-(h-paving_y):paving_y][::-1]
    Image.fromarray(clean).save(ART/f"{name}-far.webp", quality=93,method=5)
    rectangle_image(name,"left",rgb,left,planes)
    rectangle_image(name,"right",rgb,right,planes)
    manifest[name] = {"width":w,"height":h,"planes":planes}


def tree(source, key, crown):
    rgba = np.asarray(Image.open(SOURCE/source).convert("RGBA"))
    h,w = rgba.shape[:2]
    y,x = np.indices((h,w))
    r,g,b=rgba[:,:,:3].astype(float).transpose(2,0,1)
    leaf = (g>r*.90) & (g>b*1.06) & (y<h*crown) & (rgba[:,:,3]>0)
    # Break the leafy crown at branch junctions. Moving pieces retain the
    # original leaf silhouettes, highlights and internal negative space.
    # Avoid a straight vertical seam moving across a broad branch. Trace
    # winding cuts through leaf clusters and give the moving cels an overlap.
    west_edge=w*.32 + np.sin(y*.065)*10 + np.cos(y*.131)*5
    east_edge=w*.65 + np.sin(y*.091+.8)*9 + np.cos(y*.165)*5
    groups = np.select([leaf&(x<west_edge),leaf&(x>east_edge),leaf], [1,3,2], default=0)
    support=cv2.erode(rgba[:,:,3],np.ones((7,7),np.uint8))
    schemes = [
        ([1.,1.,1.],[0,0,0]), ([.93,.65,.87],[10,3,11]),
        ([.44,.55,.83],[4,4,16]), ([1.,.91,.78],[5,0,1]),
        ([.97,.70,.82],[8,1,7]),
    ]
    for ch,(gain,bias) in enumerate(schemes):
        planes = {}
        colors = np.uint8(np.clip(rgba[:,:,:3]*gain+bias,0,255))
        for group,name in enumerate(["wood","west","top","east"]):
            mask = np.where(groups==group,rgba[:,:,3],0).astype(np.uint8)
            if group:
                mask=cv2.bitwise_and(cv2.dilate(mask,np.ones((5,5),np.uint8)),rgba[:,:,3])
            else:
                # Wind can reveal the supporting underside, never a slit of sky
                # through the middle of an originally opaque crown.
                mask=np.maximum(mask,support)
            rectangle_image(f"{key}{ch}",name,colors,mask,planes)
        manifest[f"{key}{ch}"]={"width":w,"height":h,"planes":planes}


if __name__ == "__main__":
    cv2.setRNGSeed(27)
    for name in canopies:
        depth_planes(name)
    tree("rain-tree.webp","tree",.53)
    tree("tamarind.webp","tamarind",.64)
    (ROOT/"src"/"scene-planes.json").write_text(json.dumps(manifest,separators=(",",":")),encoding="utf-8")
