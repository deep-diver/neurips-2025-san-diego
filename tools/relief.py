"""Offline surface survey. Public USGS 3DEP San Diego County, fall 2024.

Keep only 1 m sampling of heights, no raw records in the app. Uses laspy,
lazrs, pyproj, shapely, scipy and numpy. Reuses source tiles after verifying
their byte counts against The National Map catalog.
"""
import json, subprocess, time, re
from pathlib import Path
import numpy as np
import laspy

CACHE=Path('tmp/city')
CACHE.mkdir(exist_ok=True,parents=True)
BOUNDS='-117.1819,32.6975,-117.1482,32.7229'
AGENT='SD2025OfflineWalk/1.0'
TILES=['484618','485618','484619','485619','483618','483619','484617','485617','486618','486619']

def request(name,src,*options):
    path=CACHE/name
    if not path.exists():
        dest=path.with_suffix('.partial')
        for attempt in range(4):
            hdr=CACHE/(name+'.headers')
            resume=['-C','-'] if dest.exists() and path.suffix=='.laz' else []
            q=subprocess.run(['curl','-fsSL','--max-time','2700','--connect-timeout','24','-D',str(hdr),'-A',AGENT,*resume,*options,src,'-o',str(dest)])
            if q.returncode==0:break
            info=hdr.read_text()
            if attempt>=3 or not (re.search(r'HTTP/\S+ (?:429|50[234])',info) or q.returncode in {18,28,55,56} and '403' not in info):
                q.check_returncode()
            retry=re.search(r'retry-after:\s*(\d+)',info,re.I)
            delay=max(120*(attempt+1),int(retry.group(1))+1 if retry else 0)
            print('Backoff',delay,'seconds on',name,flush=True)
            time.sleep(delay)
        dest.replace(path)
    return path

def sources():
    request('buildings.json','https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0/query',
            '-G','--data-urlencode','where=SQMETERS>180','--data-urlencode','geometry='+BOUNDS,'-d',
            'geometryType=esriGeometryEnvelope&inSR=4326&outFields=HEIGHT,SQMETERS&outSR=4326&returnGeometry=true&f=geojson')
    return json.loads(request('lidar.json','https://tnmaccess.nationalmap.gov/api/v1/products','-G',
                   '--data-urlencode','datasets=Lidar Point Cloud (LPC)','--data-urlencode','bbox='+BOUNDS,
                   '-d','outputFormat=JSON&max=85').read_text())['items']

def raster(slot,tile):
    path=CACHE/(slot+'.npz')
    if path.exists(): return
    url=tile['downloadURL']
    assert 'usgs.gov/' in url and url.endswith('.laz')
    las=request(slot+'.laz',url)
    if las.stat().st_size!=tile['sizeInBytes']:
        raise ValueError('Size mismatch on '+str(las))
    with laspy.open(las) as rdr:
        x,y=int(slot[:3])*1000,3000000+int(slot[3:])*1000
        print(slot,'bounds',rdr.header.mins.round(3),rdr.header.maxs.round(3),rdr.header.point_count,flush=True)
        n=1000*1000
        highest=np.full(n,-999.,dtype=np.float32)
        bare=np.full(n,999.,dtype=np.float32)
        for q in rdr.chunk_iterator(1048576):
            c=np.asarray(q.classification)
            keep=(c<=6)|(c==9)|(c==11)|(c==17)
            xx=(q.x-x).astype('int32').clip(0,999)
            yy=(q.y-y).astype('int32').clip(0,999)
            ix=yy*1000+xx
            zz=np.asarray(q.z,dtype=np.float32)
            np.maximum.at(highest,ix[keep],zz[keep])
            ok=(c==2)|(c==9)
            np.minimum.at(bare,ix[ok],zz[ok])
        highest[highest< -30]=np.nan
        bare[bare>500]=np.nan
        np.savez_compressed(path,highest=highest.reshape(1000,1000),bare=bare.reshape(1000,1000))

if __name__=='__main__':
    spec={o['title'][-6:]:o for o in sources() if 'CA_SanDiegoCo_D24' in o['title']}
    for slot in TILES:
        if not (CACHE/(slot+'.laz')).exists(): time.sleep(32)
        raster(slot,spec[slot])
