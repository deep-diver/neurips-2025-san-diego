"""A compact streetscape derived from ORNL/FEMA USA Structures, CC BY 4.0.
Use just plan outlines and generalized elevations. The waterfront facing
hotels and the stadium are built separately. No address fields are loaded.
"""
import json,math
from pathlib import Path
import numpy as np
from shapely import transform,affinity,contains_xy
from shapely.geometry import shape,box,Polygon
from pyproj import Transformer
from relief import CACHE,TILES

theta=math.radians(39.97)
c,s=math.cos(theta),math.sin(theta)
xaxis=np.array([-c,s])
zaxis=np.array([s,c])
rotation=np.array([xaxis,zaxis])
origin=np.array([485093.,3618610.])
conv=Transformer.from_crs(4326,32611,always_xy=True)

def frame(q):
    return (q-origin)@rotation

def footprints():
    ff=json.loads((CACHE/'buildings.json').read_text())['features']
    for i,f in enumerate(ff):
        g=transform(shape(f['geometry']),conv.transform,interleaved=False)
        if g.geom_type!='Polygon':g=max(g.geoms,key=lambda o:o.area)
        if not g.is_valid: g=g.buffer(0)
        if g.geom_type!='Polygon':continue
        p=frame(np.asarray(g.exterior.coords))
        plan=Polygon(p)
        if not plan.is_valid:plan=plan.buffer(0)
        if plan.is_empty or plan.geom_type!='Polygon':continue
        yield i,f['properties']['HEIGHT'],plan

def world(x,z):
    return (24.8+(x-299.67)*.604,33.87+z*.683)
def point(a):
    return [round(float(v),1) for v in world(*a)]
def record(plan,h,terrain,base=0):
    outline=np.array(plan.simplify(1.22).exterior.coords[:-1])
    ring=[point(v) for v in outline]
    cut=max(0,round(base*.679,1))
    return [ring,round(float(max(4,h*.679)+terrain),1),cut]

def load_heights():
    hm=np.full((3000,4000),np.nan,dtype='float32')
    dem=hm.copy()
    for slot in TILES:
        data=CACHE/(slot+'.npz')
        if not data.exists():continue
        x,y=(int(slot[:3])-483)*1000,(int(slot[3:])-617)*1000
        info=np.load(data)
        if info['highest'].shape!=(1000,1000):continue
        hm[y:y+1000,x:x+1000]=info['highest']
        dem[y:y+1000,x:x+1000]=info['bare']
    return hm,dem

if __name__=='__main__':
    from scipy import ndimage as ndi
    hm,dem=load_heights()
    old=CACHE/'historic.npz'
    older=None
    if old.exists():
        with np.load(old) as grid:
            older,dem14=grid['h'],grid['ground']
            originX,originZ=int(grid['left']),int(grid['back'])
    records=[];totals=[0,0,0,0]
    # Hold out the foreground buildings for hand-modelled features.
    foreground=np.array([[323,142],[287.55,158.55],[170.38,142.4],[40.72,233.71],[525,118]])
    for i,supplied,plan in footprints():
        gx,gz=np.asarray(plan.centroid.coords[0])
        x,z=world(gx,gz)
        if math.hypot(x-37.4,.81*z)>810 or z<99.41:continue
        if world(0,plan.bounds[1])[1]<90:continue
        # Include only the part of the city visible above or beside the venue.
        if z>516 and (supplied or 0)<24 and plan.area<1283:continue
        if z>274 and plan.area<320:continue
        left,back,right,front=plan.bounds
        if min(right-left,front-back)<6:continue
        if np.min(np.linalg.norm(foreground-[gx,gz],axis=1))<3.8:continue
        # A roof height is only used when sampled over a substantial part
        # of the polygon. A few crowns or isolated spikes must not dominate.
        xz=(np.array(plan.exterior.coords)@rotation+origin-[483000,3617000])
        u,v=xz.min(0).astype(int)-6
        w,d=xz.max(0).astype(int)+7
        u=max(u,0);v=max(v,0);w=min(4000,w);d=min(3000,d)
        measured,terrain=None,0
        if u<w and v<d:
            top=hm[v:d,u:w];ground=dem[v:d,u:w]
            if np.isfinite(top).any() and np.isfinite(ground).any():
                yy,xx=np.mgrid[v:d,u:w]
                floors=ground[np.isfinite(ground)]
                lowest=np.percentile(floors,26)
                terrain=float(np.clip((lowest-3.495)*.52,0.,17.))
                roof=top[contains_xy(Polygon(xz),xx+.5,yy+.5)&np.isfinite(top)]
                if len(roof)>plan.area*.3:
                    measured=np.clip(np.percentile(roof,84)-lowest,3.,161.)
        # Older coastal survey is useful near the western edge of the
        # reference grid. Ignore water and flight-line gaps, never fill a
        # new tower from a bare construction site.
        source=0
        if older is not None and measured is None:
            u=max(0,math.floor(left-originX)-8);v=max(0,math.floor(back-originZ)-8)
            w=min(older.shape[1],math.ceil(right-originX)+8)
            d=min(older.shape[0],math.ceil(front-originZ)+8)
            if u<w and v<d:
                top=older[v:d,u:w];ground=dem14[v:d,u:w]
                yy,xx=np.mgrid[v:d,u:w]
                inside=contains_xy(plan,xx+originX+.5,yy+originZ+.5)
                floors=ground[(~inside)&np.isfinite(ground)]
                lowest=np.percentile(floors,26) if len(floors)>16 else 3.45
                roof=top[inside&(top>lowest+3.1)]
                if len(roof)>plan.area*.326:
                    candidate=np.clip(np.percentile(roof,84)-lowest,3.,161.)
                    if not supplied or candidate>supplied*.943:
                        source=1
                        measured=candidate
                        terrain=float(np.clip((lowest-3.45)*.52,0.,17.))
        if measured is not None:
            h=measured
        elif supplied and supplied>3:
            h=supplied;source=2
        else:
            # Provisional infill where a survey has no returns.
            h=9.78+math.sqrt(plan.area)*.177+abs(8.234*math.sin(gx*.83+gz*.93))
            if abs(gx-228)<3 and abs(gz-194)<3:h=38.148
            if plan.area>1984 and gz>280:h*=1.32
            source=3
        seed=int(abs(gx)*4.56+abs(gz)*3.91)%997
        if z>418 and h<19: continue
        totals[source]+=1
        records.append([seed,*record(plan,h,terrain)])
    print('Footprints',len(records),'height samples (2024 lidar,2014 lidar,inventory,approx.)',totals)
    Path('content/downtown.json').write_text(json.dumps(records,separators=(',',':'))+'\n')
