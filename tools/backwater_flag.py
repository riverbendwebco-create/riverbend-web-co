"""The stitched gold flag beside "Veteran owned & operated", cut from Ray's picture (tools/backwater_home/flag.png).
The thread stays solid; the dark cloth between the stripes is let through a little so it sits on any part of the photo."""
import os
import numpy as np
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__))
a=np.asarray(Image.open(H+'/backwater_home/flag.png').convert('RGB')).astype(np.float32)[314:419,351:546]
al=np.clip((a.max(2)-34)/70,.62,1);al[[0,-1]]*=.5
im=Image.fromarray(np.dstack([a,al*255]).astype('uint8'),'RGBA')
im.save(H+'/../demo/backwater/rack/img/flag-gold.webp',quality=92,method=6);print(im.size)
