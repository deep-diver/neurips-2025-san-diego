"""Copernicus DEM GLO-30, derived relief of the distant San Diego basin.
The local spillways, piers and green spaces remain the high density survey.
"""
from pathlib import Path
import subprocess
import sys

CACHE=Path('tmp/ranges')
SCHEME='https://copernicus-dem-30m.s3.amazonaws.com'
def get(lat,west):
    stem=f'Copernicus_DSM_COG_10_N{lat:02}_00_W{west:03}_00_DEM'
    path=CACHE/(stem+'.tif')
    CACHE.mkdir(parents=True,exist_ok=True)
    if not path.exists():
        partial=path.with_suffix('.partial')
        print('Surface',lat,west,flush=True)
        subprocess.run(['curl','--connect-timeout','10','--max-time','900','-fsSL','--retry','3','-C','-',
            f'{SCHEME}/{stem}/{stem}.tif','-o',str(partial)],check=True)
        partial.replace(path)
    return path
def tiles():
    # The farthest samples in the scene remain north of 32 degrees.
    for lat in (32,33):
        for west in (118,117):
            yield lat,west,get(lat,west)

if __name__=='__main__' and '--fetch' in sys.argv:
    for lat,west,path in tiles():
        print(path.name,path.stat().st_size,flush=True)
    sys.exit(0)

def cover():
    folder='https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map'
    for lat in (30,33):
        for west in (120,117):
            name=f"ESA_WorldCover_10m_2021_v200_N{lat}W{west}_Map.tif"
            path=CACHE/name
            if not path.exists():
                print(name,flush=True)
                CACHE.mkdir(parents=True,exist_ok=True)
                partial=path.with_suffix('.partial')
                subprocess.run(['curl','-fLsS','--retry','3','--limit-rate','920k',
                                '--max-time','2040','-C','-',folder+'/'+name,'-o',str(partial)],check=True)
                partial.replace(path)
            yield lat,west,path

if __name__=='__main__' and '--cover' in sys.argv:
    for lat,west,path in cover():
        print(path.stat().st_size,flush=True)
    sys.exit(0)

# The input rasters are used only for numerical elevation and class queries.
# Only compact, rescaled vertex attributes and triangle indices ship.
import numpy as np
import rasterio
from scipy import ndimage as nd
from scipy.spatial import Delaunay
from downtown import conv,rotation,origin

NA,NR=3072,320
R0,R1=1680.,74000.
centre=np.array([299.67+19.125/.604,-500.+(301.519-139.)/.617])
direction=np.arange(NA)*(2*np.pi/NA)
sine,cosine=np.sin(direction),np.cos(direction)
radius=np.geomspace(R0,R1,NR+1)[:,None]
R=6371000.
def clamp(f):
    return np.clip(f,0.,1.)

def coords(r,delta=0.):
    # Polar grid in local UTM metres with the same bearing as the pier.
    x=centre[0]+r*np.sin(direction+delta)
    z=centre[1]-r*np.cos(direction+delta)
    a=origin[0]+x*rotation[0,0]+z*rotation[1,0]
    b=origin[1]+x*rotation[0,1]+z*rotation[1,1]
    lon,lat=conv.transform(a,b,direction='INVERSE')
    assert np.all((32.<lat)&(lat<=34.)&(-118.<=lon)&(lon< -116.))
    return 34.-lat,lon+118.

def heights():
    src=np.zeros((7200,7200),np.float32)
    for lat,west,f in tiles():
        with rasterio.open(f) as data:
            assert data.shape==(3600,3600)
            y,x=(33-lat)*3600,(118-west)*3600
            src[y:y+3600,x:x+3600]=data.read(1)
    # Small gaps between isolated rooftops should not be filled in as
    # spires. Model individual buildings and bridge spans in the near field.
    near=int(np.ceil((34-32.756)*3600)),int(np.ceil((-117.215+118)*3600))
    y,x=near
    block=src[y:y+374,x:x+422]
    low=nd.minimum_filter(block,3)
    base=nd.gaussian_filter(nd.maximum_filter(low,3),.7)
    block[:]=np.minimum(block,base+np.minimum(6.75,.54*np.maximum(0,block-base)))
    nd.gaussian_filter(src,.498,output=src,mode='nearest')
    # Multiple measurements per radial cell. The upper envelope matters
    # mostly at the horizon, a mean alone erases summits seen across water.
    def sample(r,da=0):
        return nd.map_coordinates(src,np.array(coords(r,da))*3600,order=1,mode='nearest')
    h=sample(radius)
    mx=h.copy()
    acc=h.copy()
    step=np.log(R1/R0)/NR
    for j in (-3,-2,-1,1,2,3):
        da=.328*np.sign(j)*(-1 if j%2 else 1)*2*np.pi/NA
        a=sample(radius*np.exp(step*j/7),da)
        np.maximum(mx,a,out=mx)
        acc+=a
    h=.26*h+.32*acc/7+.42*mx
    # Below the skyline the Earth's curvature screens more distant peaks.
    # Use nominal terrestrial refraction. Shore elevations use the same
    # water reference as the local survey, fading in from the detailed area.
    h=h-1.27
    h-=.87*radius**2/(2*R)
    h=nd.gaussian_filter(h,(.29,.535),mode=('nearest','wrap'))
    print('Heights',h.shape,'range m',np.round([h.min(),h.max()],3),flush=True)
    np.save(CACHE/'heights.npy',h)
    return h

def classes():
    # Read four degree windows around the site, never the complete 10 m
    # world map. Estimate land use by averaging label indicators locally.
    lat,lon=coords(radius)
    step=12000.
    row=np.rint(lat*step-.5).astype('i')
    col=np.rint(lon*step-.5).astype('i')
    vals=np.zeros((3,NR+1,NA),np.float32)
    for south,west,f in cover():
        with rasterio.open(f) as data:
            assert data.shape==(36000,36000)
            r0,r1=(0,12000) if south==33 else (12000,24000)
            c0,c1=(0,12000) if west==120 else (12000,24000)
            inside=(row>=r0)&(row<r1)&(col>=c0)&(col<c1)
            rr,cc=row[inside],col[inside]
            # Two dozen 10 m samples across the viewing footprint. For
            # urban shorelines avoid mixing across the coast itself.
            space=np.broadcast_to(np.clip((radius/12500)**.861,1.,4.),inside.shape)[inside]
            y=(south+3-34)*12000
            x=(west-118)*12000
            ly,hy=max(0,rr.min()+y-24),min(36000,rr.max()+y+25)
            lx,hx=max(0,cc.min()+x-24),min(36000,cc.max()+x+25)
            print('Land cover',south,west,hy-ly,hx-lx,len(rr),flush=True)
            lab=data.read(1,window=((ly,hy),(lx,hx)))
            for k in range(27):
                t=np.sqrt(k)*.889*space
                a=k*2.399963
                iy=np.clip(rr+y-ly+np.rint(t*np.sin(a)).astype(int),0,lab.shape[0]-1)
                ix=np.clip(cc+x-lx+np.rint(t*np.cos(a)).astype(int),0,lab.shape[1]-1)
                v=lab[iy,ix]
                vals[0,inside]+=v==50
                vals[1,inside]+=(v==10)+.343*(v==40)+.113*(v==20)+.137*(v==90)
                vals[2,inside]+=(v==80)
    vals=nd.gaussian_filter(vals/27,(0,.47,.718),mode=('nearest','nearest','wrap'))
    print('Tree/urban/sea thresholds',np.around(vals.mean((1,2)),3),flush=True)
    np.save(CACHE/'classes.npy',vals)
    return vals

def gradient(h):
    # Central differences in the horizontal (pier) axes. Broader surface
    # normals suppress tiny spikes but leave narrow ridges for the skyline.
    blurred=nd.gaussian_filter(h,(.719,1.21),mode=('nearest','wrap'))
    dr=np.gradient(blurred,radius[:,0],axis=0)
    da=(np.roll(blurred,-1,axis=1)-np.roll(blurred,1,axis=1))/(4*np.pi/NA*radius)
    sx=da*cosine+dr*sine
    sz=da*sine-dr*cosine
    occlusion=clamp(.67+47.*(h-nd.gaussian_filter(h,(3.,8.),mode=('nearest','wrap')))/radius)
    return np.stack([clamp(.5-sx*.636),clamp(.5-sz*.636),occlusion])

def wrap(v):
    return np.concatenate((v,v[...,:1]),axis=-1)

def triangulate(h,cls,budget=32500):
    # Bound errors as *angles* from the promenade, not differences in
    # absolute height. A ten metre hill on the near bank can hide a
    # distant summit, while a 10 m error 60 km away is sub-pixel.
    visible=np.maximum.accumulate((h-21.)/radius,axis=0)
    surface=h/radius
    under=clamp((visible-surface-.000966)/.006)
    weight=wrap((1.-.68*under)*(1.014-.32*clamp((radius-14000.)/51000)))
    limit=.000589/weight
    use=np.zeros((NR+1,NA+1),bool)
    use[::20,::32]=True
    use[:,0]=True
    use[:,-1]=True
    use[0,::6]=True
    use[-1,::12]=True
    for i in range(0,NR+1,10):
        use[i,16*(i//10%2)::32]=True
    # Seed each visible ridge at the locations of strong changes of
    # curvature, including the profile edges either side of low passes.
    high=np.argmax((h-5.)/radius,axis=0)
    use[high[::5],np.arange(0,NA,5)]=True
    step=np.log(R1/R0)/NR*NA/(2*np.pi)
    row,col=np.indices(use.shape)
    xy=np.stack([col,row*step],axis=2).reshape(-1,2)
    ref=wrap(np.concatenate([(h/radius)[None],cls],axis=0)).reshape(4,-1).T
    detail=wrap(clamp((18500.-radius)/14000.)*np.ones_like(h)*(1.-.78*under))
    for i in range(12):
        ids=np.flatnonzero(use)
        tri=Delaunay(xy[ids])
        bins=tri.find_simplex(xy,tol=1.e-8)
        assert bins.min()>=0
        u=tri.transform[bins]
        d=xy-u[:,2]
        a=np.einsum('nij,nj->ni',u[:,:2],d)
        w=np.column_stack([a,1-a.sum(axis=1)])
        q=ids[tri.simplices[bins]]
        guess=np.einsum('ni,nij->nj',w,ref[q])
        out=np.abs(ref-guess).T.reshape(4,*use.shape)
        error=out[0]/limit
        texture=np.maximum.reduce((out[1]*1.49,out[2]*1.16,out[3]*1.438))
        cost=np.hypot(error,detail*texture*1.314)
        cost[use]=0.
        # Advance one most significant vertex in each currently coarsely
        # sampled patch. Vary patch size as the approximation converges.
        size=max(3,13-2*i)
        peaks=nd.maximum_filter(cost,(max(3,2*(size//6)+1),size))
        places=np.flatnonzero((cost>=peaks)&(cost>1.))
        print('Pass',i,'vertices',len(ids),'angular error mrad',
              np.round(np.quantile(out[0],[.95,.99,.999,1])*1000,2),
              'candidates',len(places),flush=True)
        space=budget-len(ids)
        if space<=0 or not len(places) or i==11:break
        if len(places)>space:places=places[np.argpartition(cost.ravel()[places],-space)[-space:]]
        use.ravel()[places]=True
    # Use a common seam along the southern viewing ray. Include the two
    # rows sharing that bearing so all their attributes coincide exactly.
    jj,kk=np.unravel_index(ids,use.shape)
    rr=radius[jj,0]
    az=kk*2*np.pi/NA
    xx,zz=np.sin(az)*rr,-np.cos(az)*rr
    faces=tri.simplices.copy()
    a,b,c=faces.T
    area=(xx[b]-xx[a])*(zz[c]-zz[a])-(xx[c]-xx[a])*(zz[b]-zz[a])
    print('Orientation',np.sum(area<0),np.sum(area>=0),flush=True)
    assert np.count_nonzero(area>=.0)<len(area)*.001
    keep=(area<0.)
    # Sort far-to-near for the small number of distant faces that lie
    # within one depth buffer unit of each other. Retain normal z-testing.
    faces=faces[keep]
    faces=faces[np.argsort(-rr[faces].sum(axis=1),kind='stable')]
    closest=np.flatnonzero(jj==0)
    n=len(ids)
    base=n+np.arange(len(closest))
    skirt=np.vstack([np.stack([closest[:-1],base[:-1],closest[1:]],1),
                     np.stack([base[:-1],base[1:],closest[1:]],1)])
    faces=np.concatenate([faces,skirt])
    jj=np.append(jj,jj[closest])
    kk=np.append(kk,kk[closest])%NA
    assert len(kk)<65536
    nverts=len(kk)
    # Sixteen bytes per vertex, independent of the source pixel grid.
    # Angle, radius, height encoded to .04 m. Last row is the coastal
    # skirt that meets the independently measured near-shore geometry.
    raw=np.zeros((nverts,16),np.uint8)
    xyz=raw[:,:8].copy().view('<u2')
    xyz[:,0]=kk
    xyz[:,1]=jj
    y=h[jj,kk].copy()
    y[n:]=-19.34
    assert np.all((-480.<y)&(y<2141.))
    xyz[:,2]=np.rint((y+480.)*25.)
    raw[:,:8]=xyz.view(np.uint8)
    raw[:,8:11]=np.rint(255*clamp(cls[:,jj,kk].T)).astype(np.uint8)
    raw[n:,10]=255
    raw[:,12:15]=np.rint(255*gradient(h)[:,jj,kk].T).astype(np.uint8)
    raw[:n,11]=255
    raw[:,15]=255
    file=Path('static/marina/ranges.bin')
    with file.open('wb') as f:
        f.write(np.asarray([nverts,len(faces),NA,NR],'<u4').tobytes())
        f.write(np.asarray([R0,R1],'<f4').tobytes())
        f.write(raw.tobytes())
        f.write(faces.astype('<u2').tobytes())
    print('Packed',nverts,len(faces),file.stat().st_size)
    return faces

if __name__=='__main__':
    h=np.load(CACHE/'heights.npy') if '--cached' in sys.argv else heights()
    if '--topology' in sys.argv:
        c=np.zeros((3,NR+1,NA),np.float32)
    elif '--cached' in sys.argv and (CACHE/'classes.npy').exists():
        c=np.load(CACHE/'classes.npy')
    else:c=classes()
    triangulate(h,c)
