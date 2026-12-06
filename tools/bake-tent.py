"""Dựng dải bóng người, đèn và thớ vải trên đúng chiếc lều ở bờ hồ."""
from pathlib import Path
import math
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "tools/art-source"
OUT = ROOT / "public/art"
cast = Image.open(ART / "tent-friends.webp").convert("RGBA")

def action_frames(row):
    # Keep all poses in their original cell. Trimming each arm independently
    # would also shift the seated bodies every time a hand moved.
    size = 254
    gx, gy = np.meshgrid(np.arange(size,dtype=np.float32), np.arange(size,dtype=np.float32))
    poses=[]
    for col in range(3):
        tile=cast.crop((col*512,row*512,(col+1)*512,(row+1)*512)).resize((size,size),Image.Resampling.LANCZOS)
        rgba=np.array(tile,dtype=np.float32)
        rgba[:,:,3]=np.where(rgba[:,:,3]<20,0,rgba[:,:,3])
        rgba[:,:,:3]*=rgba[:,:,3:]/255
        poses.append(rgba)
    def flow(a,b):
        gray=lambda p:cv2.cvtColor(p[:,:,:3].astype('uint8'),cv2.COLOR_RGB2GRAY)
        return cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(gray(a),gray(b),None)
    transitions={}
    for i,j in [(0,1),(1,2),(2,0)]:
        a,b=poses[i],poses[j];ab=flow(a,b);ba=flow(b,a)
        samples=[]
        for n in range(13):
            phase=n/12
            k=phase*phase*(3-2*phase)
            left=cv2.remap(a,gx-ab[:,:,0]*k,gy-ab[:,:,1]*k,cv2.INTER_LINEAR)
            right=cv2.remap(b,gx-ba[:,:,0]*(1-k),gy-ba[:,:,1]*(1-k),cv2.INTER_LINEAR)
            rgba=left*(1-k)+right*k
            alpha=rgba[:,:,3:4]
            rgba[:,:,:3]=np.minimum(255,rgba[:,:,:3]*255/np.maximum(1,alpha))
            samples.append(Image.fromarray(rgba.clip(0,255).astype('uint8')))
        transitions[i]=samples
    return transitions

def pose(track,t,offset):
    phase=(t+offset)%6
    idx=int(phase//2); within=phase%2
    # Give the audience time to see the cup at the lips and the card on the mat.
    blend=max(0,min(1,(within-.73)/.82))
    return track[idx][round(blend*12)]


# Tọa độ gốc 1000 × 400 của cảnh bờ hồ. Mép vải, cột và đèn thuộc cùng tranh nền.
LEFT, TOP, WIDTH, HEIGHT = 44, 216, 156, 110
SCALE, FRAMES, COLS = 2, 48, 8
size = (WIDTH * SCALE, HEIGHT * SCALE)
camp = Image.open(OUT / "lake-camp.webp").convert("RGB").resize((2000,800),Image.Resampling.LANCZOS)
plate = camp.crop((LEFT*2,TOP*2,(LEFT+WIDTH)*2,(TOP+HEIGHT)*2))
xx,yy=np.meshgrid(LEFT+(np.arange(size[0])+.5)/2,TOP+(np.arange(size[1])+.5)/2)
day=np.asarray(plate,dtype=np.float32)/255
weave=np.clip((day[:,:,0]-.46*day[:,:,2])*.96,0,1)
light=np.exp(-((xx-136)/43)**2-((yy-282)/32)**2)

def mask(points,softness):
    img=Image.new('L',size)
    ImageDraw.Draw(img).polygon([((x-LEFT)*2,(y-TOP)*2) for x,y in points],fill=255)
    return np.asarray(img.filter(ImageFilter.GaussianBlur(softness*2)),dtype=np.float32)/255

cloth=mask([(46,258),(61,245),(83,229),(106,221),(129,225),(143,232),(153,241),(164,253),(176,274),(187,302),(190,316),(160,321),(101,322),(78,325),(47,304)],1)
door=mask([(102,310),(108,283),(114,263),(125,252),(134,248),(144,254),(157,267),(167,283),(176,307),(175,312),(130,317),(103,317)],.8)
# Lõi đèn và viền cột vẫn nhìn rõ phía trước người ngồi.
bulb=1-.99*np.exp(-((xx-141)/4.2)**2-((yy-288)/7.2)**2)
seam=np.minimum(1,.48+.60*weave)
tracks=[action_frames(0),action_frames(1)]
sheet=Image.new('RGBA',(size[0]*COLS,size[1]*(FRAMES//COLS)))

for frame in range(FRAMES):
    t=frame/8
    strength=.89+.08*math.sin(t*math.tau/3)+.035*math.sin(t*math.tau/1.2)
    warm=np.zeros((*weave.shape,4),dtype=np.uint8)
    warm[:,:,:3]=np.clip(day*[183,143,115]+[49,32,20],0,255)
    warm[:,:,3]=np.clip(255*light*weave*cloth*strength*.89,0,255)
    texture=Image.fromarray(warm)
    for i,(x,y,w,h) in enumerate([(78,272,42,42),(125,281,40,34)]):
        sprite=pose(tracks[i],t,.1 if i==0 else 1.15).resize((w*2,h*2),Image.Resampling.LANCZOS)
        cast_layer=Image.new('RGBA',size)
        cast_layer.alpha_composite(sprite,((x-LEFT)*2,(y-TOP)*2))
        rgba=np.asarray(cast_layer,dtype=np.float32)/255
        raw=rgba[:,:,3]
        behind=cv2.GaussianBlur(raw,(0,0),1.5)
        shape=(raw*door+behind*(1-door))*cloth*bulb
        silhouette=np.zeros((*weave.shape,4),dtype=np.uint8)
        rim=rgba[:,:,0]*.67+rgba[:,:,1]*.33
        for c,(ink,gold) in enumerate([(36,49),(26,29),(37,13)]):
            silhouette[:,:,c]=np.clip(ink+gold*rim*door,0,255)
        silhouette[:,:,3]=np.clip(shape*(door*.82+(1-door)*.72)*seam*255,0,255)
        texture.alpha_composite(Image.fromarray(silhouette))
    sheet.paste(texture,((frame%COLS)*size[0],(frame//COLS)*size[1]))
sheet.save(OUT/"lake-lantern.webp",method=6,quality=92,alpha_quality=100)
