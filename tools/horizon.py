"""Generalised silhouette of the public bay, from USGS 2014 QL2.
Coordinates are survey-frame metres. Retain broad shore profiles only.
Histogram and morphological filtering remove isolated returns and slips.
"""
import json
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
from relief import CACHE

g=np.load(CACHE/'historic.npz')
h=g['h']
left,back=int(g['left']),int(g['back'])
def crop(x1,z1,x2,z2): return h[z1-back:z2-back,x1-left:x2-left]

def bridge():
    # Follow a wide window around the blue deck, first by cross-street
    # sections then along the other axis as it bends towards the island.
    line=[]
    for z in range(155,-1522,-6):
        near=np.interp(z,[-1522,-1500,-1400,-1300,-1200,-1000,0,160],[-1373,-1390,-1453,-1491,-1511,-1509,-1503,-1501])
        x0=int(near)-23
        y=crop(x0,z-2,x0+46,z+3)
        peak=np.flatnonzero(np.max(y,axis=0)>31)
        if len(peak)<11:continue
        x=(peak[0]+peak[-1])*.5+x0
        level=np.median(y[:,int(x-x0)-5:int(x-x0)+5])
        if level>31:line.append([x,z,level])
    for x in range(-1363,-746,6):
        near=np.interp(x,[-1363,-1300,-1200,-1100,-1000,-900,-746],[-1533,-1587,-1651,-1689,-1704,-1706,-1706])
        z0=int(near)-20
        y=crop(x-2,z0,x+3,z0+40)
        peak=np.flatnonzero(np.max(y,axis=1)>12)
        if len(peak)<11:continue
        z=(peak[0]+peak[-1])*.5+z0 if x< -916 else near
        level=np.median(y[int(z-z0)-6:int(z-z0)+6])
        if level>12.:line.append([x,z,level])
    p=np.array(line)
    p=nd.gaussian_filter1d(p,2.39,axis=0,mode='nearest')
    # Arc-length sampling prevents faceting and keeps successive bays
    # aligned through the curved transition. Anchor at a visible footing.
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,:2],axis=0),axis=1))]
    d-=np.interp(857.,-p[:,1],d)
    f=CubicSpline(d,p)
    spans=[150,162,162,215.25]+[222+1/3]*11+[242,280,660,660,560,280,250]+[231]*4+[144]*3
    joints=np.r_[0,np.cumsum(spans)]*.3048
    joints=joints[18]-joints
    # Subdivide again between supports to retain the crest and curve.
    samples=[]
    for a,b in zip(joints[:-1],joints[1:]):
        for t in range(5): samples.append(a+(b-a)*t*.2)
    samples.append(joints[-1])
    v=f(np.clip(samples,d.min(),d.max()))
    # Inland part of each approach gradually drops behind the skyline.
    for i,c in enumerate(samples):
        if c>d.max():v[i]=p[-1]+[c-d.max(),0,-(c-d.max())*.047]
        if c<d.min():v[i]=p[0]+[0,d.min()-c,(c-d.min())*.046]
    print('Bridge profile',np.round(v[[0,90,-1]],1).tolist(),'high point',round(v[:,2].max(),2))
    assert 73<v[:,2].max()<77 and max(np.abs(np.diff(v[:,2])))<2.3
    return v.round(2).tolist()

def shoreline():
    # Coarse coastal strip rather than identifiable property boundaries.
    xmin,xmax=-1054,1461
    zmin,zmax=-2110,-855
    data=crop(xmin,zmin,xmax,zmax)
    present=nd.uniform_filter((data>1.75).astype(float),size=13)>.523
    land=nd.binary_opening(present,structure=np.ones((24,24),dtype=bool))
    reach=np.where(land,np.arange(zmin,zmax)[:,None],-2500).max(axis=0)
    keep=np.flatnonzero(reach>-1950)
    edge=nd.gaussian_filter1d(np.interp(np.arange(xmax-xmin),keep,reach[keep]),4.)
    bank=[]
    for i in range(8,xmax-xmin-9,9):
        z=int(edge[i])-zmin
        record=[int(xmin+i),round(float(edge[i]),1)]
        # Approximate overall frontage heights and the taller silhouettes.
        for a,b in [(8,49),(49,127),(127,266)]:
            region=data[z-b:z-a,i-7:i+7]
            if region.size==0:record.extend([0,0]);continue
            top=np.percentile(region,96)
            base=np.percentile(region,62.5)
            record.extend([round(float(base),1),round(float(top),1)])
        bank.append(record)
    print('Shore profile',len(bank),'range',bank[0][:2],bank[-1][:2],'nearest',max(q[1] for q in bank))
    assert -1090<max(q[1] for q in bank)<-990
    return bank

if __name__=='__main__':
    path=Path('content/harbor.json')
    path.write_text(json.dumps({'bridge':bridge(),'shore':shoreline()},separators=(',',':'))+'\n')
