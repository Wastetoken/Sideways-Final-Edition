import json,math,time,urllib.request,io,re,os,tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sys
root = Path(__file__).resolve().parents[1]
deps = root / '.map-deps'
if deps.is_dir() and str(deps) not in sys.path:
    sys.path.insert(0, str(deps))
import numpy as np,laspy
import gzip
def match(x,y):
    def inside(r):
        return sum((b>y)!=(d>y) and x<a+(c-a)*(y-b)/(d-b) for (a,b),(c,d) in zip(r,r[1:]))%2
    with gzip.open(Path(__file__).with_name("surveys.gz")) as src:
        for f in json.load(src)["features"]:
            if any(inside(p[0]) and not any(inside(h) for h in p[1:]) for p in f["geometry"]["coordinates"]):
                yield f["properties"]["name"]
cache=(root if os.getenv('CODEX_ENVIRONMENT_ID') or os.getenv('SIDEWAYS_PREVIEW_ORIGIN') else Path.home())/'.sideways-lidar'
def collect(lon,lat,rows):
    start=time.monotonic()
    k=math.cos(math.radians(lat))
    x0=6378137*math.radians(lon)
    y0=6378137*math.asinh(math.tan(math.radians(lat)))
    sites={(round(x/40),round(y/40)) for x,y,*_ in rows}
    names=sorted({n for n in match(lon,lat) if re.fullmatch('[A-Za-z0-9_.-]+',n) and '..' not in n},key=lambda n:max(re.findall('20[012][0-9]',n) or ['0']),reverse=True)
    for name in names[:3]:
        folder=cache/name
        folder.mkdir(parents=True,exist_ok=True)
        def get(key):
            file=folder/key.replace('/','_')
            if not file.exists():
                with urllib.request.urlopen('https://usgs-lidar-public.s3.amazonaws.com/'+name+'/'+key,timeout=9) as r:
                    data=r.read(16000000)
                if key.endswith('json'):json.loads(data)
                elif not data.startswith(b'LASF') or len(data)==16000000:raise ValueError()
                with tempfile.NamedTemporaryFile(dir=folder,delete=False) as tmp:tmp.write(data)
                os.replace(tmp.name,file)
            return file.read_bytes()
        try:
            meta=json.loads(get('ept.json'))
            if str(meta['srs']['horizontal'])!='3857' or meta['dataType']!='laszip':continue
            a,b,c,d,e,f=meta['bounds']
            todo=['0-0-0-0']; keys=set();failed=0
            while todo and len(keys)<220 and time.monotonic()-start<45:
                root=todo.pop()
                try: nodes=json.loads(get('ept-hierarchy/'+root+'.json'))
                except Exception:failed+=1;continue
                for id,count in nodes.items():
                    if not re.fullmatch(r'\d+-\d+-\d+-\d+',id):continue
                    depth,i,j,z=map(int,id.split('-'))
                    size=(d-a)/2**depth
                    x=(a+i*size-x0)*k;y=(b+j*size-y0)*k
                    if not any(x-65<=u*40<=x+size*k+65 and y-65<=v*40<=y+size*k+65 for u,v in sites):continue
                    if count==-1 and id!=root:todo.append(id)
                    elif count>0:keys.add(id)
            def read(id):
                if time.monotonic()-start>80:return
                try:
                    las=laspy.read(io.BytesIO(get('ept-data/'+id+'.laz')),laz_backend=laspy.LazBackend.Lazrs)
                    x=(np.asarray(las.x)-x0)*k;y=(np.asarray(las.y)-y0)*k
                    keep=(np.asarray(las.withheld)==0)&(abs(x)<25000)&(abs(y)<25000)
                    return np.stack([x,y,np.asarray(las.z),np.asarray(las.classification)],1)[keep]
                except Exception:return
            with ThreadPoolExecutor(7) as pool:
                tiles=list(pool.map(read,sorted(keys,key=lambda s:-int(s.split('-')[0]))[:220]))
            good=[t for t in tiles if t is not None and len(t)]
            if good:return np.concatenate(good),dict(survey=name,tiles=len(good),incomplete=bool(todo or failed or len(good)<len(keys)))
        except Exception as exc:print('Survey unavailable',exc)
    return np.empty((0,4)),dict(survey=None)

def fit(points,rows):
    # Spatial bins limit each regression to a small neighbourhood.
    p=points[np.isin(points[:,3],[2,11]),:3]
    bins={}
    for j,(a,b) in enumerate(np.floor(p[:,:2]/16).astype(int)):
        bins.setdefault((a,b),[]).append(j)
    results=[]
    for x,y,l,m,w,z,skip in rows:
        results.append(None)
        if skip or w<4:continue
        i,j=math.floor(x/16),math.floor(y/16)
        ids=[idx for a in range(i-1,i+2) for b in range(j-1,j+2) for idx in bins.get((a,b),())]
        if len(ids)<18:continue
        dx,dy,h=p[ids].T
        u=(dx-x)*l+(dy-y)*m
        v=(dy-y)*l-(dx-x)*m
        radius=min(w*.38,6)
        mask=(abs(u)<radius)&(abs(v)<4)&(abs(h-z)<1.6)
        n=mask.sum()
        if n<18:continue
        for _ in range(2):
            A=np.column_stack((u[mask],v[mask],np.ones(mask.sum())))
            (bank,grade,height),_,rank,_=np.linalg.lstsq(A,h[mask],rcond=None)
            err=abs(h-height-bank*u-grade*v)
            mask &= err<.095
        if rank<3 or mask.sum()<max(16,.8*n) or abs(height-z)>.65 or abs(grade)>.24:continue
        if any((mask&(u*s>radius*.6)).sum()<3 for s in [-1,1]):continue
        if np.mean(err[mask]**2)>.045**2:continue
        results[-1]=[float(height),float(bank) if abs(bank)<.11 else None]
    return results

def process(payload):
    lon,lat=payload['origin']
    rows=payload['rows']
    if not (len(rows)<=12000 and abs(lon)<=180 and abs(lat)<85 and all(len(r)==7 and all(math.isfinite(q) for q in r) for r in rows)):raise ValueError()
    points,report=collect(lon,lat,rows)
    if len(points):
        a,b=np.min(np.array(rows)[:,:2],axis=0)-20
        c,d=np.max(np.array(rows)[:,:2],axis=0)+20
        points=points[(points[:,0]>=a)&(points[:,0]<=c)&(points[:,1]>=b)&(points[:,1]<=d)]
    report['pointsInBounds']=len(points)
    return dict(report=report,fits=fit(points,rows))
