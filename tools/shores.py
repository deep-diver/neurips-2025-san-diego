"""Tall forms against the Pacific skyline, surveyed in 2024 by the USGS.
Retain only broad roof outlines and public landmarks at the far shore.
"""
from pathlib import Path
import json,time
import numpy as np
from scipy import ndimage as nd
from relief import CACHE,request,raster
from downtown import frame

BOUNDS='-117.1816,32.6711,-117.1682,32.6846'
SLOTS=['483615','484615','483616','484616']

def download():
    data=json.loads(request('pacific-shore.json','https://tnmaccess.nationalmap.gov/api/v1/products','-G',
                 '--data-urlencode','datasets=Lidar Point Cloud (LPC)','--data-urlencode','bbox='+BOUNDS,
                 '-d','outputFormat=JSON&max=100').read_text())
    lookup={o['title'][-6:]:o for o in data['items'] if 'CA_SanDiegoCo_D24' in o['title']}
    for slot in SLOTS:
        print('Tile',slot,lookup[slot]['sizeInBytes'],flush=True)
        raster(slot,lookup[slot])
        if slot!=SLOTS[-1] and not (CACHE/(SLOTS[SLOTS.index(slot)+1]+'.npz')).exists():
            time.sleep(15)

def grid():
    a=np.zeros((2000,2000),dtype='float32')
    for slot in SLOTS:
        path=CACHE/(slot+'.npz')
        if not path.exists():continue
        x=(int(slot[:3])-483)*1000
        y=(int(slot[3:])-615)*1000
        a[y:y+1000,x:x+1000]=np.nan_to_num(np.load(path)['highest'])
    return a

def centres(q):
    return frame(q+[483000.,3615000.])

def components(mask,minimum,iterations=1):
    labels,_=nd.label(nd.binary_closing(mask,iterations=iterations))
    for k,bb in enumerate(nd.find_objects(labels)):
        patch=labels[bb]==k+1
        if np.count_nonzero(patch)<minimum:continue
        yield np.argwhere(patch)+np.array([v.start for v in bb])

def rectangle(coords):
    from shapely.geometry import MultiPoint
    ring=np.array(MultiPoint(coords).minimum_rotated_rectangle.exterior.coords)[:-1]
    side=ring[1]-ring[0]
    width=np.linalg.norm(side)
    depth=np.linalg.norm(ring[2]-ring[1])
    if width<depth:
        width,depth=depth,width
        side=ring[2]-ring[1]
    yaw=np.arctan2(-side[1],side[0])%np.pi
    core=ring.mean(axis=0)
    return [*core,width+.71,depth+.71,yaw]

def towers(a):
    rows=[]
    for pts in components(a>43,1050,2):
        cloud=centres(pts[:,::-1]+.5)
        values=a[tuple(pts.T)]
        roof=np.percentile(values,51)
        x,z,w,d,yaw=rectangle(cloud)
        equip=cloud[values>roof+2.93]
        if len(equip)>13:
            side=np.array([np.cos(yaw),-np.sin(yaw)])
            back=np.array([-side[1],side[0]])
            u=(equip-[x,z])@side
            v=(equip-[x,z])@back
            i,j=np.percentile(u,[.75,99.25])
            k,l=np.percentile(v,[.75,99.25])
            top=np.percentile(values[values>roof+1.75],83)
            box=[(i+j)*.5,(k+l)*.5,j-i+.6,l-k+.6,top]
        else:raise ValueError('Missing mechanical roof')
        rows.append([round(float(p),5 if n==4 else 2) for n,p in enumerate([x,z,w,d,yaw,roof,*box])])
    rows.sort()
    assert len(rows)==10
    return rows

# Roof ridges and chimneys, in the frame of the public venue survey.
def victorian():
    outlines=[
       # UTM (483000,3615000) + plan offsets in metres.
       ((295,867),(314,889),26.1,17.,28.3),
       ((314,889),(331,920),26.,20.,33.2),
       ((331,920),(318,938),32.,22.4,31.8),
       ((318,938),(250,987),21.3,22.,29.3),
       ((250,987),(210,931),20.4,21.4,28.1),
       ((210,931),(277,879),19.5,17.5,23.2),
       ((296,865),(273,882),21.6,17.7,23.3)
    ]
    ridge=[]
    for p,q,width,wall,top in outlines:
        x,z=centres((np.array(p)+q)/2)
        v=centres(np.array(q))-centres(np.array(p))
        length=np.linalg.norm(v)
        yaw=np.arctan2(-v[1],v[0])
        ridge.append([round(float(y),4) for y in [x,z,length+10.5,width,yaw,wall,top]])
    caps=[
       (295,867,21.1,18.8,55.1),(293,959,9.65,27.2,48.0),
       (314,889,5.71,27.1,40.7),(251,987,4.2,29.5,38.1),
       (311,1005,22.,18.6,27.7)]
    return {'ridge':ridge,'caps':[[*centres(np.array([x,y])).round(2),r,a,b] for x,y,r,a,b in caps]}

def export(a,groves=()):
    data={'towers':towers(a),'hotel':victorian(),'groves':list(groves)}
    Path('content/shores.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    print(len(data['towers']),'towers and',len(data['groves']),'canopies')

def canopies(a):
    # Broad peaks above the low roofs. Only retain clusters with a
    # rounded crown and a visible falloff towards the neighbouring cells.
    # The 3DEP tiles used here classify ground, but not vegetation species.
    y,x=np.ogrid[-10:11,-10:11]
    d=np.hypot(x,y)
    candidate=(a>18.4)&(nd.maximum_filter(a,size=13)==a)
    trees=[]
    for j,i in np.argwhere(candidate):
        if min(i,j,1999-i,1999-j)<10:continue
        if 193<i<351 and 850<j<1035:continue  # main roof and turrets
        if 351<=i<417 and 895<j<992:conifer=True
        else:conifer=False
        top=a[j,i]
        if top>42.8 and not conifer:continue
        patch=a[j-10:j+11,i-10:i+11]
        crown=patch[d<3.5]
        outer=patch[(d>7)&(d<=9)]
        if np.count_nonzero(crown>top-5.7)<11:continue
        if np.count_nonzero(crown>top-.68)>21:continue
        if np.quantile(outer,.61)>top-6.:continue
        if np.median(crown)<top-7.35:continue
        if (patch[d<=5]>top+2).sum()>7:continue
        # Estimate a spread from the area of the upper crown. Oversized
        # multitrunk patches stay a single cluster from across the water.
        m=(patch>top-7.3)&(d<9)
        spread=np.clip(1.32*np.sqrt(m.sum()/np.pi),2.7,8.)
        if conifer:spread=max(4.52,spread*.86)
        trees.append([int(i),int(j),float(top),float(spread)])
    selected=[]
    for i,j,h,r in sorted(trees,key=lambda v:(-v[2],v[1],v[0])):
        # Preserve the highest silhouette in a patch, not every point.
        if any((i-x)**2+(j-y)**2<max(9 if h>=35 else 22,r+s-1)**2 for x,y,_,s in selected):continue
        selected.append((i,j,h,r))
    print('Peaks',len(trees),'selected',len(selected),'tallest',selected[:5])
    out=[]
    for i,j,h,r in selected[:420]:
        x,z=centres(np.array([i+.5,j+.5]))
        out.append([round(float(p),2) for p in (x,z,h,r)])
    return out

if __name__=='__main__':
    download()
    a=grid()
    export(a,canopies(a))
