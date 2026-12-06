"""Extract reusable architectural pieces at their original resolution.

Coords below are traced against the 896 px source plates. The packed atlas has
no streetscape/background. Bounds, assembly offsets and a material pass travel
with each facade, so the renderer can direct local light at windows and ledges.
"""
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw

root=Path(__file__).resolve().parents[1]
art=root/"public"/"art"
src=root/"tools"/"art-source"

# (display width in game pixels, outer silhouette, cuts along masonry joints)
# Each cut is given a finish to let roof, glass, masonry and steel respond to light.
design={
 "ducba":(175,[(305,383),(307,318),(312,305),(314,281),(320,262),(337,262),(338,216),(343,211),(343,153),(339,148),(345,138),(344,107),(349,108),(354,111),(373,25),(374,18),(375,12),(368,12),(368,9),(375,9),(375,2),(378,2),(378,9),(385,9),(385,12),(378,12),(379,26),(397,109),(404,109),(405,138),(411,148),(405,154),(406,213),(410,216),(445,180),(447,171),(442,171),(442,168),(447,168),(447,163),(449,163),(449,168),(454,168),(454,171),(450,171),(451,180),(487,216),(491,213),(492,152),(485,148),(488,139),(486,107),(493,109),(516,24),(517,12),(510,12),(510,9),(517,9),(517,2),(521,2),(521,9),(527,9),(527,12),(521,12),(522,24),(541,110),(548,108),(548,139),(555,148),(550,154),(550,211),(557,217),(559,263),(569,262),(577,287),(584,319),(586,383)],[(0,0,410,451,"tower-west"),(486,0,896,451,"tower-east"),(405,141,492,258,"gable")]),
 "buudien":(367,[(68,389),(67,201),(98,181),(105,166),(124,163),(124,154),(313,153),(317,151),(317,119),(307,111),(303,101),(305,90),(302,75),(312,78),(321,90),(354,87),(356,72),(359,87),(377,84),(381,75),(385,81),(439,65),(442,57),(447,54),(447,28),(449,28),(451,53),(456,57),(455,65),(510,82),(518,76),(523,84),(549,87),(556,73),(560,87),(575,88),(586,76),(593,74),(591,99),(585,112),(576,119),(577,152),(776,154),(789,158),(821,165),(839,187),(834,389)],[(0,0,307,445,"wing-west"),(589,0,896,445,"wing-east"),(300,0,600,175,"roof"),(366,206,528,393,"clock-arch")]),
 "nhahat":(287,[(182,326),(188,289),(189,170),(179,158),(180,151),(190,148),(190,132),(201,130),(225,94),(244,81),(257,77),(257,69),(260,76),(306,76),(309,62),(313,75),(337,77),(354,58),(371,49),(419,52),(410,21),(431,32),(435,19),(446,7),(455,18),(462,32),(484,21),(476,49),(526,51),(549,69),(557,77),(583,76),(586,62),(589,77),(640,77),(644,69),(646,79),(664,82),(693,130),(704,132),(704,147),(718,150),(718,157),(705,170),(708,286),(716,315),(702,344),(625,345),(630,388),(269,389),(273,343),(182,344)],[(0,0,896,149,"crown"),(0,149,329,340,"wing-west"),(569,149,896,340,"wing-east"),(367,143,527,248,"glass"),(262,343,639,396,"steps")]),
 "nguyenhue":(188,[(265,4),(628,4),(631,185),(632,313),(624,316),(631,369),(627,378),(266,377),(265,350),(270,305),(266,294)],[(260,0,640,73,"attic"),(260,73,640,125,"gallery-5"),(260,125,640,179,"gallery-4"),(260,179,640,234,"gallery-3"),(260,234,640,294,"gallery-2")]),
 "benthanh":(358,[(75,376),(75,262),(83,254),(82,241),(86,224),(105,205),(186,202),(207,198),(294,200),(367,174),(383,173),(385,119),(379,101),(377,98),(372,96),(362,62),(440,40),(444,34),(446,24),(448,1),(451,26),(452,37),(459,41),(534,61),(522,95),(517,103),(515,118),(513,174),(531,176),(600,201),(681,201),(685,197),(700,204),(781,205),(810,227),(819,242),(818,376)],[(0,0,275,447,"arcade-west"),(622,0,896,447,"arcade-east"),(358,0,537,177,"clock-tower"),(393,228,501,371,"passage")]),
 "bitexco":(82,[(403,275),(410,167),(416,114),(420,92),(426,42),(430,19),(437,15),(445,19),(455,35),(470,85),(485,81),(513,80),(527,84),(530,91),(522,96),(495,102),(489,101),(490,182),(493,277)],[(456,78,536,103,"helipad"),(402,0,462,95,"crown"),(401,96,451,279,"west-glass")]),
 "landmark81":(85,[(415,302),(418,184),(437,183),(437,141),(443,139),(443,101),(451,99),(452,66),(458,65),(458,26),(461,22),(464,27),(464,65),(470,66),(470,101),(478,104),(478,170),(488,171),(489,233),(499,234),(500,289),(506,290),(507,303)],[(449,0,472,102,"spire"),(414,177,438,304,"west-step"),(477,170,508,304,"east-step"),(438,100,455,304,"glass")]),
 "binhtay":(373,[(33,375),(32,247),(39,240),(51,200),(134,194),(148,186),(154,193),(151,202),(292,202),(300,196),(294,190),(292,183),(297,182),(297,162),(304,160),(313,173),(334,165),(333,150),(341,146),(348,161),(389,158),(390,115),(374,102),(367,72),(373,70),(383,84),(397,82),(398,60),(388,39),(390,33),(397,34),(402,47),(424,45),(425,32),(441,34),(447,28),(450,24),(453,3),(457,24),(464,33),(483,33),(485,42),(504,45),(513,35),(517,34),(518,40),(506,62),(504,81),(526,80),(537,70),(542,76),(533,100),(519,116),(516,160),(556,160),(563,148),(572,145),(575,154),(568,165),(594,175),(606,163),(611,165),(608,183),(616,185),(617,192),(605,200),(753,201),(753,188),(760,186),(771,198),(844,200),(864,208),(871,241),(875,251),(874,375)],[(0,0,306,446,"west-stalls"),(603,0,896,446,"east-stalls"),(365,0,541,165,"clock-tower"),(348,165,550,243,"front-gable"),(385,254,520,375,"entrance")]),
 "thienhau":(366,[(47,380),(48,229),(30,216),(28,200),(51,172),(53,150),(47,136),(55,131),(75,150),(113,152),(124,119),(139,124),(149,147),(171,151),(179,137),(175,113),(182,106),(194,108),(199,132),(222,107),(228,98),(226,71),(236,64),(251,72),(248,89),(282,99),(281,86),(290,80),(303,89),(320,96),(327,77),(321,63),(329,61),(346,74),(352,56),(371,46),(396,54),(409,65),(399,80),(416,79),(429,62),(439,55),(447,26),(452,20),(458,32),(462,60),(475,73),(482,68),(496,57),(516,50),(524,57),(522,71),(540,79),(550,61),(558,51),(565,62),(575,65),(582,80),(596,92),(615,84),(626,90),(641,90),(652,80),(652,68),(669,64),(678,70),(670,95),(666,111),(686,134),(703,115),(705,106),(715,102),(722,114),(718,137),(731,149),(756,149),(773,128),(786,119),(791,127),(784,143),(807,147),(832,134),(842,123),(853,129),(860,140),(855,159),(872,169),(871,379)],[(0,0,200,395,"west-wall"),(700,0,896,395,"east-wall"),(171,0,729,179,"ceramic-roof"),(202,180,328,378,"west-door"),(567,180,697,378,"east-door")]),
 "nharong":(282,[(186,358),(187,202),(173,189),(170,179),(174,177),(183,187),(198,176),(192,166),(198,163),(207,173),(268,150),(265,135),(270,127),(277,137),(323,123),(329,112),(325,107),(336,104),(349,112),(361,102),(372,99),(390,102),(387,94),(392,87),(402,89),(410,96),(403,109),(397,114),(406,125),(440,126),(443,105),(450,94),(455,108),(455,126),(486,125),(493,115),(484,102),(484,94),(492,87),(507,89),(511,99),(502,102),(513,108),(528,101),(541,101),(553,111),(565,105),(568,110),(564,123),(609,137),(619,127),(626,133),(623,148),(691,172),(697,165),(700,169),(697,181),(713,185),(718,178),(722,182),(714,194),(704,197),(701,355),(706,374),(185,374)],[(160,0,735,197,"dragon-roof"),(185,197,704,267,"upper-arcade"),(186,267,300,378,"west-loggia"),(595,267,707,378,"east-loggia")]),
 "tandinh":(194,[(299,363),(300,306),(303,290),(307,276),(312,287),(313,303),(324,295),(327,221),(323,218),(326,208),(333,188),(339,170),(342,157),(336,156),(337,153),(343,153),(343,145),(346,145),(346,153),(352,152),(352,156),(346,157),(349,170),(356,190),(362,208),(363,225),(407,194),(411,177),(408,171),(414,160),(413,97),(419,94),(418,74),(422,64),(426,59),(428,74),(433,76),(439,45),(445,23),(447,13),(441,11),(440,7),(446,7),(446,1),(450,1),(450,7),(456,7),(456,11),(450,12),(452,25),(462,60),(468,75),(472,61),(476,65),(480,79),(479,93),(483,99),(480,150),(486,162),(489,170),(487,178),(490,194),(536,224),(539,204),(548,182),(552,158),(548,155),(548,153),(554,153),(554,145),(557,145),(557,153),(563,153),(563,156),(557,156),(563,180),(575,208),(573,221),(577,296),(588,304),(591,287),(595,276),(599,288),(601,303),(606,311),(606,363)],[(0,0,364,379,"west-spire"),(536,0,896,379,"east-spire"),(407,0,492,195,"bell-tower"),(422,192,476,242,"rose")]),
}

def poly(shape,pts):
    m=np.zeros(shape,np.uint8)
    cv2.fillPoly(m,[np.int32(pts)],255)
    return m

def refine(rgb,m,band):
    if band==0:return m
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(band*2+1,band*2+1))
    q=np.zeros(m.shape,np.uint8)
    q[cv2.dilate(m,k)>0]=cv2.GC_PR_BGD
    q[m>0]=cv2.GC_PR_FGD
    q[cv2.erode(m,k)>0]=cv2.GC_FGD
    cv2.grabCut(rgb,q,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK)
    return np.uint8(q%2)*255

def extract(name,rgb,mask,cuts):
    pieces=[]
    remaining=mask.copy()
    for x,y,b,r,key in cuts:
        cut=np.zeros_like(mask)
        cut[y:r,x:b]=remaining[y:r,x:b]
        if cut.any():pieces.append((key,cut))
        remaining[cut>0]=0
    if remaining.any():pieces.append(("masonry",remaining))
    return pieces

def ba_son(rgb):
    h,w=rgb.shape[:2]
    mast=poly((h,w),[(493,275),(502,240),(506,219),(518,165),(534,117),(551,78),(564,57),(573,50),(579,49),(582,52),(563,85),(551,117),(538,165),(532,207),(529,242),(530,277)])
    deck=poly((h,w),[(80,237),(203,235),(385,234),(518,235),(627,239),(777,249),(765,257),(636,249),(534,245),(432,245),(270,245),(81,246)])
    cables=np.zeros((h,w),np.uint8)
    # Cables have deliberate anchor points on the pylon; transplanting their
    # rectangular photo region would also transplant the skyline and sky.
    for i in range(11):
        a=(int(562-i*4.2),int(69+i*10.8));z=(int(194+i*27),235)
        cv2.line(cables,a,z,255,1)
        cv2.line(rgb,a,z,(239-i*2,181+i*3,106+i*4),1)
    for i in range(8):
        a=(int(556-i*3),int(86+i*12));z=(int(706-i*18),int(242-i*.4))
        cv2.line(cables,a,z,255,1);cv2.line(rgb,a,z,(216,161,130),1)
    foot=poly((h,w),[(490,275),(533,275),(537,282),(484,282)])
    for x in (118,279,675,714):
        cv2.rectangle(foot,(x,247),(x+4,273),255,-1)
    return [("stays",cables),("pylon",mast),("river-piers",foot),("span",deck)]

def down_iron(rgb):
    h,w=rgb.shape[:2]; yy,xx=np.indices((h,w))
    # The parapet and crossing deck describe distinct parabolas.
    curv=((xx-439)/276)**2
    top=192+42*curv; bottom=270+55*curv
    outline=(xx>163)&(xx<714)&(yy>=top)&(yy<=bottom)
    r,g,b=rgb.astype(float).transpose(2,0,1)
    truss=outline&(yy<254+28*curv)&((g>r*.94)&(g>b*.82))
    deck=outline&(yy>=251+28*curv)
    return [("iron-lattice",np.uint8(truss)*255),("curved-deck",np.uint8(deck)*255)]

def make(name):
    rgb=np.asarray(Image.open(art/f"{name}.webp").convert("RGB")).copy()
    h,w=rgb.shape[:2]
    if name=="dinh":
        rgba=np.asarray(Image.open(art/"dinh-palace.webp").convert("RGBA"))
        flag=np.asarray(Image.open(art/"dinh-flag.webp").convert("RGBA"))
        plane=json.loads((root/"src"/"scene-planes.json").read_text())["dinh"]["planes"]
        rgb=np.zeros((h,w,3),np.uint8);m=np.zeros((h,w),np.uint8)
        for key,image in (("palace",rgba),("flag",flag)):
            x,y,ww,hh=plane[key]
            a=image[:,:,3]>0
            rgb[y:y+hh,x:x+ww][a]=image[a][:,:3];m[y:y+hh,x:x+ww][a]=255
        cuts=[(453,89,494,130,"flag"),(357,133,544,175,"terrace"),(174,176,390,265,"brise-west"),(520,176,730,265,"brise-east"),(391,176,520,265,"loggia")]
        pieces=extract(name,rgb,m,cuts);width=356
    elif name=="bason":pieces=ba_son(rgb);width=365
    elif name=="caumong":pieces=down_iron(rgb);width=279
    else:
        width,pts,cuts=design[name]
        m=refine(rgb,poly((h,w),pts),0 if name in ('nguyenhue','landmark81') else 2)
        if name=="nguyenhue":
            # The reference crops the block at the skyline. Rebuild its rim
            # using adjacent ledge colors so the asset has a finished upper edge.
            for y,color in enumerate([(62,56,70),(111,90,89),(212,161,125),(161,122,103),(102,83,87)]):
                rgb[y,266:629]=color;m[y,266:629]=255
        pieces=extract(name,rgb,m,cuts)
    union=np.maximum.reduce([m for _,m in pieces]); yy,xx=np.where(union>0)
    ox,oy,x2,y2=xx.min(),yy.min(),xx.max()+1,yy.max()+1
    output=[];images=[]
    cursor_x=cursor_y=row_h=0
    for key,m in pieces:
        ys,xs=np.where(m>0);x,y,ex,ey=xs.min(),ys.min(),xs.max()+1,ys.max()+1
        p=Image.fromarray(np.dstack((rgb,m))[y:ey,x:ex])
        if cursor_x+p.width>850:
            cursor_y+=row_h+2;cursor_x=row_h=0
        images.append((p,cursor_x,cursor_y))
        output.append([key,cursor_x,cursor_y,p.width,p.height,int(x-ox),int(y-oy)])
        cursor_x+=p.width+2;row_h=max(row_h,p.height)
    atlas=Image.new("RGBA",(max(x+p.width for p,x,y in images),cursor_y+row_h))
    for p,x,y in images:atlas.paste(p,(x,y))
    atlas.save(art/f"facade-{name}.webp",quality=97,method=5,exact=True)
    # Authored semantic masks for glass, windows and eave shadows: encoded as
    # separate monochromatic colored planes to retain the antialias/alpha.
    patch=rgb[oy:y2,ox:x2]
    alpha=union[oy:y2,ox:x2];r,g,b=patch.astype(float).transpose(2,0,1)
    l=.26*r+.58*g+.16*b; grad=cv2.Sobel(l,cv2.CV_64F,0,1,ksize=3)
    # Restrict lightable surfaces to each structure's architectural fenestration.
    yr,xr=np.indices(l.shape);u=xr/max(1,l.shape[1]-1);v=yr/max(1,l.shape[0]-1)
    warm=((r>g*1.10)&(g>b*1.20)&(l>125))|((l>188)&(r>b*1.15))
    if name in ("bitexco","landmark81"):
        windows=warm & (v>.09)
    elif name in ("nhahat","nguyenhue","benthanh"):
        windows=warm & ((v>.46) | ((name=="nhahat")&(u>.39)&(u<.62)&(v>.23)))
    elif name in ("bason","caumong"):
        windows=warm & (v>.57)
    else:
        windows=(l<88)&(v>.56)&(u>.05)&(u<.95)&(abs(g-r)<40)
    windows=cv2.erode(np.uint8(windows)*255,np.ones((2,2),np.uint8))>0
    lit=np.uint8(np.clip(grad*.60,0,230))
    mat=np.zeros((*l.shape,4),np.uint8)
    mat[:,:,0]=lit; mat[:,:,1]=np.where(windows,235,0)
    mat[:,:,2]=np.uint8(np.clip(-grad*.46,0,200));mat[:,:,3]=alpha
    Image.fromarray(mat).save(art/f"facade-{name}-material.webp",lossless=True,method=5)
    preview=Image.fromarray(np.dstack((patch,alpha)))
    return {"width":int(x2-ox),"height":int(y2-oy),"display":width,"parts":output},preview

if __name__=="__main__":
    cv2.setRNGSeed(14)
    manifest={}; sheet=Image.new("RGB",(1120,720),"#abbab3");d=ImageDraw.Draw(sheet)
    for i,name in enumerate(["dinh","ducba","buudien","nhahat","nguyenhue","benthanh","bitexco","bason","landmark81","binhtay","thienhau","nharong","caumong","tandinh"]):
        manifest[name],sprite=make(name)
        sprite.thumbnail((263,152),Image.Resampling.LANCZOS)
        x=(i%4)*280;y=(i//4)*180
        sheet.paste(sprite,(x+(280-sprite.width)//2,y+151-sprite.height),sprite)
        d.text((x+8,y+155),name,fill="#21332f")
    (root/"src"/"facades.json").write_text(json.dumps(manifest,separators=(",",":")),encoding="utf-8")
    (root/"evidence").mkdir(exist_ok=True)
    sheet.save(root/"evidence"/"facades-contact.jpg",quality=95)
