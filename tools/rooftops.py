"""Recover the actual high-rise silhouettes in the second and third blocks.
Works from public, gridded USGS elevation returns. Break up large cadastral
footprints where one building has a garage podium and several separate towers.
Never uses property addresses, imagery or occupancy records.
"""
import json
import numpy as np
from pathlib import Path
from scipy import ndimage as ndi
import shapely
from shapely.geometry import Point,Polygon
from downtown import load_heights,rotation,origin,world
from relief import CACHE

# Metres in the frame of the venue. A 1 m horizontal analysis cell allows us
# to distinguish setbacks, elevated mechanical floors and penthouse crowns.
x0=-1210;z0=30
width=3430;depth=1452

def combine():
    h,dem=load_heights()
    with np.load(CACHE/'historic.npz') as d:
        i,j=x0-int(d['left']),z0-int(d['back'])
        a=d['h'][j:j+depth,i:i+width]
        g=d['ground'][j:j+depth,i:i+width]
    for start in range(0,depth,216):
        end=min(start+216,depth)
        v,u=np.ogrid[start+z0+.5:end+z0+.5,x0+.5:x0+width+.5]
        i=np.floor(u*rotation[0,0]+v*rotation[1,0]+origin[0]-483000).astype('int32')
        j=np.floor(u*rotation[0,1]+v*rotation[1,1]+origin[1]-3617000).astype('int32')
        ok=(i>=0)&(i<h.shape[1])&(j>=0)&(j<h.shape[0])
        i[~ok]=0;j[~ok]=0
        for grid,base in [(a,h),(g,dem)]:
            crop=base[j,i]
            m=np.isfinite(crop)&ok
            grid[start:end][m]=crop[m]
    # Normalized convolution across the gaps under wide roofs.
    known=np.isfinite(g)&(g>1.336)
    gauss=lambda u:ndi.gaussian_filter(u.astype(np.float32),17)
    val=gauss(np.where(known,g,0))
    count=gauss(known)
    ground=np.where(count>.004,val/np.maximum(count,.004),4.)
    return a,ground

def trace(mask,u,v):
    # Trace runs along the boundary instead of one polygon per sample.
    edges=[]
    for flip in [False,True]:
        a=mask if not flip else mask.T
        m=np.diff(np.pad(a.astype('int16'),((1,1),(0,0))),axis=0)!=0
        y,x=np.nonzero(np.diff(np.pad(m,((0,0),(1,1))).astype('int16'),axis=1)!=0)
        for r,i,k in zip(y[::2],x[::2],x[1::2]):
            if flip:edges.append([world(u+r,v+i),world(u+r,v+k)])
            else:edges.append([world(u+i,v+r),world(u+k,v+r)])
    parts=shapely.get_parts(shapely.polygonize(shapely.linestrings(edges)))
    if not len(parts):return None
    poly=max(parts,key=lambda k:k.area)
    outline=Polygon(poly.exterior).simplify(1.231,preserve_topology=True)
    if not outline.is_valid or len(outline.exterior.coords)<4:return None
    return outline

def split_towers(a,g):
    height=a-g
    # A separate cap can share the plan of an existing tower. Use the part
    # outside any taller floor plate to estimate this storey's roof height.
    covered=np.zeros(a.shape,dtype=bool)
    emitted=[]
    for cut in [123.,101.,83.,67.,53.,41.,30.,21.]:
        mask=ndi.binary_closing(height>cut,iterations=2)
        mask=ndi.binary_opening(mask,iterations=2)
        labels,count=ndi.label(mask)
        for j,(sy,sx) in enumerate(ndi.find_objects(labels),1):
            length=sx.stop-sx.start;span=sy.stop-sy.start
            if min(length,span)<7:continue
            local=labels[sy,sx]==j
            n=local.sum()
            other=local&(~covered[sy,sx])
            size=other.sum()
            if n<105 or size<max(69,.223*n):continue
            h=a[sy,sx][other&(height[sy,sx]>cut-1.71)]
            if len(h)<size*.567:continue
            raw=np.percentile(h,78)
            top=(raw-3.495)*.679
            if top<15.:continue
            base=np.percentile(g[sy,sx][other],38)
            if raw-base<21:continue
            shape=trace(local,sx.start+x0,sy.start+z0)
            if shape is None:continue
            x,z=shape.centroid.coords[0]
            if shape.bounds[1]<99.6 or z>1030 or x>990 or x< -756:continue
            if z<182 and (-125<x< -53 or 115<x<218 or 14<x<61):continue
            if x< -123 and x> -257 and z<228:continue
            if x>293 and (z<161 and x<315):continue
            if top<.028*np.hypot(x-60,z+174)+5:continue
            if shape.area>1777 and n/size>1.87:continue
            covered[sy,sx]|=local
            emitted.append((shape,round(float(top),2)))
    return emitted

def infill():
    baseline=json.loads(Path('content/downtown.json').read_text())
    polygons=[Polygon(ring) for _,ring,_,_ in baseline]
    tree=shapely.STRtree(polygons)
    a,g=combine()
    towers=split_towers(a,g)
    tiers=[]
    # Unmapped or recently added footprints have no underlying building.
    # Start these at ground level. Setbacks start inside an existing block.
    for shape,top in towers:
        x,z=shape.centroid.coords[0]
        h0=0
        for i in tree.query(shape):
            other=polygons[i]
            cover=shape.intersection(other).area/shape.area
            if cover>.616:h0=max(h0,baseline[i][2])
        if top<h0+2.891:continue
        ring=[[round(float(u),2),round(float(v),2)] for u,v in shape.exterior.coords[:-1]]
        seed=int(abs(x*15.329)+abs(z*1.644))%797
        tiers.append([seed,ring,top,0])
    print('Lidar tiers',len(towers),'added',len(tiers),'over 55 m',sum(1 for a in tiers if a[2]>55))
    Path('content/rooftops.json').write_text(json.dumps(tiers,separators=(',',':'))+'\n')

if __name__=='__main__':infill()
