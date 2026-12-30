"""San Diego regional building outlines. Use only the fixed public endpoint."""
import json, urllib.request, math
from functools import lru_cache

@lru_cache(maxsize=12)
def request(w,s,e,n):
    box=','.join(str(x) for x in (w,s,e,n))
    url=('https://geo.sandag.org/server/rest/services/Hosted/Building_Outlines/FeatureServer/0/query?where=1%3D1&geometry='+box+'&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&outSR=4326&returnGeometry=true&f=geojson')
    with urllib.request.urlopen(url,timeout=5) as r:
        data=json.loads(r.read(16000000))
    result=[]
    for f in data['features']:
        g=f.get('geometry') or {}
        polys=[g['coordinates']] if g.get('type')=='Polygon' else g.get('coordinates',[]) if g.get('type')=='MultiPolygon' else []
        for poly in polys:
            if len(poly)!=1 or len(poly[0])<4:continue
            ring=[p[:2] for p in poly[0][:-1]]
            result.append(dict(ring=ring,tags={'regional':'SANDAG','building':'yes'}))
    return result

def live(bounds):
    w,s,e,n=map(float,bounds)
    if not (-117.65<w<e<-116 and 32.5<s<n<33.55 and e-w<.1 and n-s<.1):return []
    return request(math.floor(w*1000)/1000, math.floor(s*1000)/1000, math.ceil(e*1000)/1000, math.ceil(n*1000)/1000)

@lru_cache(maxsize=1)
def saved():
    import gzip
    from pathlib import Path
    with gzip.open(Path(__file__).with_name('sd-buildings.gz'),'rt') as stream:
        return json.load(stream)

def fetch(bounds):
    w,s,e,n=map(float,bounds)
    if not (-117.65<w<e<-116 and 32.5<s<n<33.55 and e-w<.1 and n-s<.1):return []
    try:
        found=live(bounds)
        if found:return found
    except Exception as exc:
        print('SANDAG live query failed',exc)
    result=[dict(ring=b['ring'],tags=dict(b['tags'],cached=True)) for b in saved()
            if any(w<=x<=e and s<=y<=n for x,y in b['ring'])]
    print('Using cached SANDAG outlines',len(result))
    return result
