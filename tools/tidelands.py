"""Simplified massing of eastern Coronado and moorings. USGS San Diego D24.
The earlier coast centreline is retained so the ferry and bridge use one
frame. No personal vessel names, parcel-level attributes or raw LAZ records.
"""
import json,math,sys
import numpy as np
from scipy import ndimage as nd
import basemap
from relief import CACHE
from pathlib import Path

x0,z0,scale=-1250,-2100,2.5
def prepare():
    basemap.x0,basemap.z0=x0,z0
    basemap.scale=scale
    basemap.w,basemap.h=3500,2875
    basemap.reduce(['484616','484617','485617'],'east','east')

# Wing centrelines in the bay station system. First twelve rows are the
# courtyard hotel. The low blocks beyond are grouped to the nearest wing.
wings=[
 (-368,-1279,-304,-1296,14.7),(-308,-1296,-249,-1310,14.5),
 (-341,-1267,-313,-1275,16.),(-311,-1273,-249,-1290,16.4),
 (-253,-1286,-204,-1300,51.2),(-206,-1274,-165,-1286,19.1),
 (-215,-1259,-199,-1191,16.8),(-193,-1265,-187,-1231,12.5),
 (-181,-1216,-136,-1228,12.5),(-198,-1190,-144,-1201,12.7),
 (-130,-1193,-117,-1151,15.9),(-183,-1217,-187,-1232,9.3),
 (-50,-1116,-13,-1124,19.7),(-4,-1134,7,-1095,19.6),
 (-83,-1140,-36,-1150,19.1),(-34,-1182,-24,-1142,20.4),
 (-81,-1198,-72,-1158,20.2),(-64,-1196,-13,-1207,19.4),
 (-18,-1264,3,-1203,20.3),(-27,-1255,21,-1266,19.6),
 (-104,-1330,-94,-1285,18.5),(-87,-1298,-44,-1308,19.7),
 (-77,-1345,-52,-1351,19),(-61,-1334,-57,-1318,18),
 (36,-1270,47,-1230,19.7),(21,-1310,29,-1278,19.6),
 (47,-1295,92,-1304,19.5),(-6,-1324,53,-1335,19),
 (64,-1345,68,-1328,20.2),(83,-1328,88,-1307,19),
 (50,-1210,91,-1219,16.6),(100,-1240,108,-1201,18.)]
def buildings():
    return [list(w)+[3,15.36 if i<12 else (11.33 if i<18 else 12.28)] for i,w in enumerate(wings)]
def crowded(x,z):
    for a,b,c,d,w in wings:
        l=math.hypot(c-a,d-b)
        f=(x-a)*(c-a)/l+(z-b)*(d-b)/l
        g=(z-b)*(c-a)/l-(x-a)*(d-b)/l
        if -1.9<f<l+1.9 and abs(g)<.5*w+1.9:return True
    return False

def boats_and_trees():
    a=np.load(CACHE/'east.npz')
    x,z=np.meshgrid(np.arange(3500)/scale+x0,np.arange(2875)/scale+z0,sparse=True)
    shore=np.array(json.loads(Path('content/harbor.json').read_text())['shore'])
    coast=np.interp(x,shore[:,0],shore[:,1])
    points=(z-coast>18)&(x< -610)&(z> -1615)&(z< -1210)&(a['z']>1.38)&(a['density']>.055)
    lbl,_=nd.label(nd.binary_closing(points,iterations=4))
    samples=[]
    for i,bb in enumerate(nd.find_objects(lbl)):
        active=lbl[bb]==i+1
        if active.sum()<42:continue
        dz,dx=np.argwhere(active).T
        q=np.stack([x[0,bb[1].start]+(dx+.5)/scale,z[bb[0].start,0]+(dz+.5)/scale],axis=1)
        mid=q.mean(axis=0)
        _,axes=np.linalg.eigh(np.cov(q.T))
        angle=np.arctan2(*axes[::-1,-1])%math.pi
        lengths=np.ptp((q-mid)@axes,axis=0)
        mast=a['surface'][bb][active].max()
        if not 4.2<lengths[1]<23 or lengths[0]>10:continue
        samples.append([*mid,lengths[1],angle,mast])
    # The local variance of the returns over tree crowns is higher than
    # over a roof. Keep one maximum per branch group, merging nearby peaks.
    roof=np.maximum(0,a['surface'])
    near=nd.gaussian_filter(roof,2.1)
    top=nd.maximum_filter(near,size=17)
    hits=a['density']>.17
    elev=nd.gaussian_filter(np.maximum(0,a['z'])*hits,2.1)
    square=nd.gaussian_filter(np.maximum(0,a['z'])**2*hits,2.1)
    dev=np.sqrt(np.maximum(0,square-elev**2))
    land=(z<coast-2.8)&(z>coast-220)&(x<112)&(x> -914)
    # Limit the far end to the park and the approach to the bridge.
    land&=(x> -680)|(z< -1600)
    land&=(x> -538)|(z> -1699)
    ys,xs=np.where(land&(near==top)&(near>5.27)&(dev>.46))
    centers=[]
    for i in np.argsort(-near[ys,xs]):
        v,u=ys[i],xs[i]
        px=x[0,u]+.2
        pz=z[v,0]+.2
        if crowded(px,pz):continue
        y=near[v,u]
        local=near[v-6:v+7,u-6:u+7]
        rough=dev[v-6:v+7,u-6:u+7]
        if y>31 or y<6.75 and x[0,u]<-600:continue
        # A narrow constant-height ridge indicates a roofline or parapet.
        if np.percentile(rough,38)<.407 or np.percentile(local,32)>y-.58:continue
        if -388<px<-109 and pz> -1320 and 13.23<y<20.6 and np.percentile(rough,62)<2.08:continue
        h=min(25.,float(max(y,roof[v,u]))-3.24)
        if h<2.2:continue
        region=near[v-13:v+14,u-13:u+14]
        diameter=min(13.4,math.sqrt(np.sum(region>max(4.77,y*.59))*.16)*1.111)
        if diameter<2.188:continue
        if any((px-a)**2+(pz-b)**2<(.387*(d+diameter)+1.8)**2 for a,b,_,d in centers):continue
        centers.append([px,pz,h,diameter])
    return {'wings':buildings(),'trees':np.array(centers).round(1).tolist(),'moorings':np.array(samples).round(3).tolist()}

if __name__=='__main__':
    if not (CACHE/'east.npz').exists() or '--render' in sys.argv:prepare()
    data=boats_and_trees()
    for label,rows in data.items():print(label,len(rows))
    Path('content/tidelands.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
