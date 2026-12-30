import json,urllib.request,gzip,functools,concurrent.futures
from pathlib import Path
base='https://geo.sandag.org/server/rest/services/Hosted/'
sources={'city':'https://services3.arcgis.com/0OPQIK59PJJqLK0A/ArcGIS/rest/services/SanDiegoSidewalks/FeatureServer','Drain_Structure':base+'Drain_Structure/FeatureServer','Sewer_Manhole_SD':base+'Sewer_Manhole_SD/FeatureServer'}
def decode(name,data):
 for f in data['features']:
    p=f['properties']
    if name=='city':
        if not p.get('SidewalkYN') or float(p.get('Score') or 0)<.85:continue
        kind='walkEvidence'
    elif name=='Drain_Structure':
        if p.get('status')!='A' or p.get('structure_type')!='I':continue
        kind='drain'
    else:
        if p.get('fac_stat_cd')!='A' or p.get('asphalt_overlay_ind')=='Y' or p.get('concrete_overlay_ind')=='Y':continue
        kind='manhole'
    yield dict(kind=kind,pts=[f['geometry']['coordinates'][:2]],tags={'source':name})
@functools.lru_cache(maxsize=32)
def live(name,box):
 url=sources[name]+'/0/query?where=1%3D1&geometry='+box+'&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&outSR=4326&returnGeometry=true&f=geojson'
 with urllib.request.urlopen(url,timeout=8) as resp:return list(decode(name,json.loads(resp.read(12000000))))
def fetch(bounds):
 w,s,e,n=map(float,bounds)
 if not (-117.65<w<e<-116 and 32.5<s<n<33.55 and e-w<.1 and n-s<.1):return []
 def get(name):
    try:return live(name,','.join(map(str,[w,s,e,n])))
    except Exception:
        with gzip.open(Path(__file__).with_name('street-cache.gz'),'rt') as f:
            return [b for b in json.load(f)[name] if w<=b['pts'][0][0]<=e and s<=b['pts'][0][1]<=n]
 with concurrent.futures.ThreadPoolExecutor(3) as pool:return sum(pool.map(get,sources),[])
if __name__=='__main__':
 data={name:[v for k in '01' for v in decode(name,json.load(open(name+k)))] for name in sources}
 with gzip.open('street-cache.gz','wt') as f:json.dump(data,f)
