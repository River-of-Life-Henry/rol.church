#!/usr/bin/env python3
"""
Home slider photos: a color-corrected, web-sized copy of each photo.

  python3 scripts/enhance-slide-photos.py <name> [<name> ...]

<name> is a file in public/hero/ without .jpg (e.g. fb_20251214_..._p1139532801674981).
Writes public/hero/home/<name>.jpg (q78, progressive) and .webp (cwebp q70), at most
1600px wide: partial white balance, auto levels, gentle contrast, vibrance (skin
protected), light sharpening. The original in public/hero/ is not touched.
Then: python3 scripts/update-photo-faces.py, and use homeSlide('<name>') in
HOME_SLIDES (src/utils/pagePhotos.ts). Needs Pillow, numpy and cwebp.
"""
import sys, os, subprocess, tempfile, numpy as np
from PIL import Image, ImageFilter, ImageEnhance
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','hero')+'/'
names=sys.argv[1:]
def enhance(im):
    a=np.asarray(im).astype(np.float32)/255.0
    # 1. partial gray-world white balance (50%) to tame yellow/blue casts
    m=a.reshape(-1,3).mean(0); g=m.mean()
    a=a*(1+0.5*(g/m-1))
    # 2. auto levels on luminance: black point 0.4%, white point 99.6%
    L=a@np.array([0.299,0.587,0.114])
    lo,hi=np.percentile(L,0.4),np.percentile(L,99.6)
    a=(a-lo)/max(hi-lo,1e-3)
    a=np.clip(a,0,1)
    # 3. gentle S-curve for contrast + slight midtone lift
    a=a**0.95
    a=a+0.12*(a-a**2)*(2*a-1)  # mild S-curve
    a=np.clip(a,0,1)
    # 4. vibrance: boost low-saturation pixels more than saturated ones (protect skin)
    mx=a.max(2,keepdims=True); mn=a.min(2,keepdims=True); sat=mx-mn
    mean=a.mean(2,keepdims=True)
    a=mean+(a-mean)*(1+0.22*(1-sat))
    a=np.clip(a,0,1)
    out=Image.fromarray((a*255+0.5).astype(np.uint8))
    # 5. light sharpening for web downscale
    return out.filter(ImageFilter.UnsharpMask(radius=1.2,percent=35,threshold=4))
for n in names:
    src=H+n+'.jpg'; im=Image.open(src).convert('RGB')
    if im.width>1600: im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS)
    out=enhance(im)
    dst=H+'home/'+n+'.jpg'
    out.save(dst,'JPEG',quality=78,optimize=True,progressive=True,subsampling='4:2:0')
    tmp=os.path.join(tempfile.mkdtemp(),'slide.png'); out.save(tmp)
    subprocess.run(['cwebp','-quiet','-q','70','-m','6','-sharp_yuv',tmp,'-o',H+'home/'+n+'.webp'],check=True)
    print(n[-20:],os.path.getsize(src)//1024,'->',os.path.getsize(dst)//1024,'KB jpg,',os.path.getsize(H+'home/'+n+'.webp')//1024,'KB webp')
