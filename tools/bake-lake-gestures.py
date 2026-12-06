"""Tạo chu kỳ gảy đàn, thu dây câu và chia bài từ các hình vẽ của nhóm bạn."""
from pathlib import Path
from PIL import Image
import cv2, numpy as np

ART=Path(__file__).resolve().parents[1]/"public/art"
source=Image.open(ART/"lake-friends.webp").convert("RGBA")
W,H,N=150,140,16
# Tâm khớp, bán kính ảnh hưởng, độ dịch chuyển và độ lệch nhịp.
actors=[
 ((0,0,360,457),[(.45,.50,.14,.105,2.3,4.1,.0),(.77,.46,.11,.13,1.1,-1.8,.8),(.51,.27,.16,.14,1.2,1,.6)]),
 ((0,472,445,416),[(.98,.39,.34,.52,.8,6.0,0),(.83,.30,.30,.16,1,3.8,0),(.54,.46,.18,.16,1.6,2,0),(.35,.21,.19,.19,.7,.9,.45)]),
 ((370,33,503,382),[(.42,.56,.13,.16,3.2,2,.1),(.77,.45,.13,.18,-1.6,2,.7),(.30,.25,.15,.16,.7,.8,.60)]),
 ((872,35,476,377),[(.20,.53,.14,.16,2.0,-3.1,.6),(.67,.49,.18,.15,-1.8,2,.2),(.76,.24,.15,.2,.8,.9,.2)])]
y,x=np.mgrid[:H,:W].astype('float32')
atlas=Image.new("RGBA",(W*N,H*len(actors)))
for row,((sx,sy,sw,sh),joints) in enumerate(actors):
    tile=np.asarray(source.crop((sx,sy,sx+sw,sy+sh)).resize((W,H),Image.Resampling.LANCZOS),dtype=np.float32)
    tile[:,:,:3]*=tile[:,:,3:]/255
    for i in range(N):
        dx=np.zeros_like(x);dy=np.zeros_like(y)
        for cx,cy,rx,ry,mx,my,phase in joints:
            weight=np.exp(-((x/W-cx)/rx)**2-((y/H-cy)/ry)**2)*np.sin(2*np.pi*(i/N+phase))
            dx+=weight*mx;dy+=weight*my
        warped=cv2.remap(tile,x-dx,y-dy,cv2.INTER_LINEAR)
        warped[:,:,:3]*=255/np.maximum(1,warped[:,:,3:])
        atlas.paste(Image.fromarray(warped.clip(0,255).astype('uint8')),(W*i,H*row))
atlas.save(ART/'lake-gestures.webp',quality=89,method=6)
