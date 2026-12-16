"""Bake the December sky in the horizontal coordinate system used on site.
Run from the app directory with NumPy and pyerfa. No runtime geolocation.
The small stellar data product is separate from the renderer (CC BY-SA 4).
"""
import csv
from datetime import datetime, timedelta
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode, quote

import erfa
import numpy as np

PROBES = {
    'welcome': '2025-12-03 02:20',
    'dusk3': '2025-12-04 01:10', 'dusk4': '2025-12-05 01:10', 'dusk5': '2025-12-06 01:10',
    'night3': '2025-12-04 02:45', 'night4': '2025-12-05 02:45', 'night5': '2025-12-06 02:45',
    'farewell': '2025-12-06 04:30'
}
CACHE = Path('tmp/stars')
DEST = Path('static/marina')
HYG = 'https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv'
NASA = 'https://svs.gsfc.nasa.gov/vis/a000000/a005400/a005415/frames/730x730_1x1_30p/'
LON, LAT = -117.162, 32.706

def download(url, path):
    if not path.exists():
        temp = path.with_suffix('.partial')
        subprocess.run(['curl','-fsSL','--proto','=https','--proto-redir','=https','--max-time','160',url,'-o',str(temp)],check=True)
        temp.replace(path)
    return path

def positions(target):
    params = dict(COMMAND=target,MAKE_EPHEM='YES',EPHEM_TYPE='OBSERVER',CENTER='coord@399',OBJ_DATA='NO',
        SITE_COORD=f'{LON},{LAT},0.017',COORD_TYPE='GEODETIC',QUANTITIES='2,4,10,13,17,23,24',
        APPARENT='AIRLESS',CSV_FORMAT='YES',TIME_TYPE='UT',TLIST_TYPE='CAL')
    times = ' '.join("'"+s+"'" for s in sorted(PROBES.values()))
    api = 'https://ssd.jpl.nasa.gov/api/horizons.api?'+urlencode(
        dict(format='text',**{k:"'"+v+"'" for k,v in params.items()},TLIST=times),quote_via=quote)
    data = download(api,CACHE/(target+'.txt')).read_text()
    result = {}
    for line in data.split('$$SOE')[1].split('$$EOE')[0].splitlines():
        if not line.strip(): continue
        vals = line.split(',')
        time = datetime.strptime(vals[0].strip(),'%Y-%b-%d %H:%M:%S.%f')
        result[time.strftime('%Y-%m-%d %H:%M')] = list(map(float,vals[5:9]))
    return result

def main():
    CACHE.mkdir(parents=True,exist_ok=True)
    (DEST/'moon').mkdir(parents=True,exist_ok=True)
    sun,moon = positions('10'),positions('301')
    observations = {}
    for name,when in PROBES.items():
        dt = datetime.fromisoformat(when)
        local = dt-timedelta(hours=8)
        earth = erfa.cal2jd(dt.year,dt.month,dt.day)
        ut = earth[1]+(dt.hour+dt.minute/60)/24
        angle = erfa.gst06a(earth[0],ut,earth[0],ut+69.184/86400)+np.deg2rad(LON)
        frame = int((dt-datetime(2025,1,1)).total_seconds()/3600+.5)+1
        if moon[when][1]>0:
            download(NASA+f'moon.{frame}.jpg',DEST/f'moon/{frame}.jpg')
        else:
            frame = 0
        observations[name] = dict(local=local.strftime('%Y-%m-%d %H:%M'),clock=round(float(angle),9),
            moon=moon[when],sun=sun[when][:2],frame=frame)
    Path('content/observations.json').write_text(json.dumps(observations,indent=2)+'\n')
    # Move the brightest catalog entries from ICRS to the true equator and
    # equinox around the centre of the conference. Exclude the Sun. The
    # renderer uses local apparent sidereal time to place the field overhead.
    day = erfa.cal2jd(2025,12,5)
    precession = erfa.pnm06a(*day)
    rows=[]
    with download(HYG,CACHE/'hyg.csv').open() as f:
        for row in csv.DictReader(f):
            if row['id']=='0' or not row['mag'] or float(row['mag'])>3.96: continue
            xyz = np.array([float(row[k])+25.93*float(row['v'+k] or 0) for k in 'xyz'])
            vector = precession @ (xyz/np.linalg.norm(xyz))
            rows.append(list(vector.round(7))+[float(row['mag']),float(row['ci'] or '.63')])
    assert 450<len(rows)<660
    data = {
      'source':'HYG Stellar Database v4.1 by David Nash, https://github.com/astronexus/HYG-Database/tree/main/hyg',
      'license':'CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/',
      'change':'Bright sources V <= 3.96. Positions propagated to 2025 December. True-of-date unit vectors with original visual magnitude and B-V colour index.',
      'stars':rows
    }
    (DEST/'stars.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    print(len(rows),'bright stars,',len(observations),'epochs')

if __name__=='__main__':main()
