"""Project point return amplitudes and heights to a local 40 cm analysis grid."""
import numpy as np
import sys,laspy,scipy.ndimage as ndi
from downtown import frame,origin,rotation
from relief import CACHE

scale=2.5
x0,z0=-300,-800
width,height=1250,1070
w,h=int(width*scale),int(height*scale)
def reduce(slots,cache_name='view',raw_name='sample'):
    size=w*h
    hi=np.full(size,-100.,dtype=np.float32)
    zbar=np.zeros(size,dtype=np.float32)
    ibar=np.zeros(size,dtype=np.float32)
    count=np.zeros(size,dtype=np.float32)
    for slot in slots:
        path=CACHE/(slot+'.laz')
        if not path.exists():continue
        with laspy.open(path) as reader:
            print('bounds',slot,reader.header.point_count,flush=True)
            for q in reader.chunk_iterator(500000):
                pts=frame(np.stack([np.asarray(q.x),np.asarray(q.y)],1))
                x,z=np.floor((pts-[x0,z0])*scale).astype('int32').T
                y=np.asarray(q.z,dtype=np.float32)
                c=np.asarray(q.classification)
                skip=np.asarray(q.withheld)
                s=np.asarray(q.intensity,dtype=np.float32)
                ok=(x>=0)&(z>=0)&(x<w)&(z<h)&(y>-4)&(y<180)&(c!=7)&(c!=18)&(skip==0)
                i=x[ok]+w*z[ok]
                np.maximum.at(hi,i,y[ok])
                np.add.at(zbar,i,y[ok]);np.add.at(ibar,i,s[ok]);np.add.at(count,i,1.)
    print('height',np.percentile(hi[hi>-9],[1,30,50,80,90,99,100]))
    print('intensity',np.percentile(ibar[count>0]/count[count>0],[1,30,50,80,90,99,100]))
    dens=ndi.gaussian_filter(count.reshape(h,w),.893)
    data=[]
    for field in [zbar,ibar]:
        agg=ndi.gaussian_filter(field.reshape(h,w),.893)/np.maximum(.001,dens)
        data.append(agg)
    np.savez_compressed(CACHE/(cache_name+'.npz'),surface=hi.reshape(h,w),z=data[0],intensity=data[1],count=count.reshape(h,w),density=dens)
    np.stack([*data,dens],-1).astype('float32').tofile(CACHE/(raw_name+'.raw'))
if __name__=='__main__':reduce(['484618','485618','484619','485619','484617','485617','483618','483619'])
