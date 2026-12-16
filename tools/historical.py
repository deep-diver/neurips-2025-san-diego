"""Make an independent 1m surface model of the bay in the venue frame.
2014 USGS QL2 LiDAR (NAD83 2011 UTM 11N, orthometric metres) via NOAA.
https://portal.opentopography.org/noaaDataset?noaaID=8611

The 2014 data is used for the tent, the waterfront's existing landforms,
and as a fallback for gaps in the recent elevation survey. Use a roof
height only when it is consistent with the more recent building footprints.
"""
import sys, time
import laspy, numpy as np
from downtown import frame
from relief import CACHE,request

BUCKET='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/8611/'
TILES=('280835','280840','275835','275840','285835','285840','280830','275830','285830')
LEFT,BACK=-2400,-2500
WIDTH,DEPTH=4690,4000

def historic(tiles):
    hi=np.full(WIDTH*DEPTH,-999.,dtype=np.float32)
    low=np.full(WIDTH*DEPTH,999.,dtype=np.float32)
    for slot in tiles:
        if not (CACHE/(slot+'.laz')).exists(): time.sleep(7)
        path=request(slot+'.laz',BUCKET+'20141123_SanDiegoQL2_'+slot+'.copc.laz')
        with laspy.open(path) as tile:
            print('Survey',slot,tile.header.point_count,flush=True)
            for r in tile.chunk_iterator(800_000):
                pos=frame(np.stack([np.asarray(r.x),np.asarray(r.y)],1))
                x,z=np.floor(pos-[LEFT,BACK]).astype('int32').T
                h=np.asarray(r.z,dtype='float32')
                c=np.asarray(r.classification)
                keep=(x>=0)&(z>=0)&(x<WIDTH)&(z<DEPTH)&(h> -7)&(h<192)
                i=x+WIDTH*z
                ok=keep & ((c<=6)|(c==17))
                np.maximum.at(hi,i[ok],h[ok])
                ok=keep & ((c==2)|(c==9))
                np.minimum.at(low,i[ok],h[ok])
        print('Area',round((hi>-9).sum()*1e-6,3),'km²',flush=True)
    hi[hi==-999]=0
    low[low==999]=np.nan
    size=(DEPTH,WIDTH)
    path=CACHE/'historic-next.npz'
    np.savez_compressed(path,h=hi.reshape(size),ground=low.reshape(size),left=LEFT,back=BACK)
    path.replace(CACHE/'historic.npz')

if __name__=='__main__':
    options=sys.argv[1:]
    historic([slot for slot in TILES if not options or slot in options])
