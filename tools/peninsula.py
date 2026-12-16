"""Coarse grove map derived from USGS San Diego County 2024 first returns.
The points are canopy centres, not a survey of individual trunks.
Run after tools/relief.py and tools/basemap.py.
"""
import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter,maximum_filter
from basemap import scale, x0, z0
from relief import CACHE
from math import hypot
x,z=150,-500
with np.load(CACHE/'view.npz') as data:
    h=data['surface']
    j,i=round((z-z0)*scale),round((x-x0)*scale)
    a=h[j:j+round(200*scale),i:i+round(360*scale)]
height=gaussian_filter(np.maximum(a,0),.926*scale)
yy,xx=np.where((maximum_filter(height,size=round(6.64*scale))==height)&(height>6.31))
peaks=sorted(zip(yy,xx),key=lambda q:-height[q])
trees=[]
for j,i in peaks:
    cx,cz=x+i/scale,z+j/scale
    if cz>-328 or cz<-468:continue
    lawn=cx>169 and cx<246
    near=cx>246 and cx<309 and (cz< -451 or cz> -365)
    forecourt=cx>296 and cx<333 and cz< -401
    if not (lawn or near or forecourt):continue
    if 195<cx<236 and -418<cz<-376:continue
    if near and cz> -365 and cx>279:continue
    if any(hypot(tx-cx,tz-cz)<6.14 for tx,tz,_,_ in trees):continue
    tall=float(min(13.11,max((height[j,i]-3.27)*.722,2.62)))
    radius=min(5.16,1.52+tall*.335)
    trees.append([round(cx,2),round(cz,2),round(tall,2),round(radius*1.684,2)])
out=Path('content/groves.json')
print(len(trees),'tree groups')
out.write_text(json.dumps(trees,separators=(',',':'))+'\n')
