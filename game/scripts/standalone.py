"""Pack the Ridge + AE86 drive into one offline HTML file. Python stdlib only."""
import re,base64,json,sys,mimetypes
from pathlib import Path
from urllib.parse import urljoin

game=Path(__file__).resolve().parents[1]
def b64(data):return base64.b64encode(data).decode()
index=(game/'index.html').read_text()
im=re.search(r'<script type="importmap">(.*?)</script>',index)
aliases=json.loads(im[1])['imports']
root='https://sideways.invalid/game/'
modules={}
def read(path):
    url=urljoin(root,path)
    if url in modules:return url
    modules[url]=''
    file=game / url[len(root):]
    s=file.read_text().replace('import.meta.url',json.dumps(url))
    if file.name=='package.js':
        s=re.sub(r'new Worker\(new URL\(.*?\),\{type:.*?\}\)', 'new Worker(window.swWorker,{type:"module"})',s)
    if file.name=='physics.js':s=s.replace('import(RAPIER_URL)', "import('https://esm.sh/@dimforge/rapier3d-compat@0.21.0')")
    if file.name=='audio.js':s=s.replace('new MusicPlayer()','null')
    if file.name=='main.js':
        s=re.sub(r'let directEntry=.*?;', 'let directEntry=true;',s,count=1,flags=re.S).replace('settings = { ...settings, ...savedRaw };',"settings = { ...settings, ...savedRaw, car:'ae86',timeOfDay:'day',weather:'clear',qualityMode:'manual',quality:'med' };")
        s=s.replace("$('quitBtn').onclick = () => {","$('quitBtn').onclick = () => {location.reload();return;")
        s=s.replace('try { kickHwDetect(); }','try {}')
    if file.name=='mapmaker.js':s=s.replace("const demo=new URLSearchParams(location.search).get('demo');","const demo='ridge';")
    def swap(m):
        raw=m[2]
        target=urljoin(root,aliases[raw]) if raw in aliases else urljoin(url,raw)
        if not target.startswith(root):raise ValueError((file,raw))
        return m[1]+json.dumps(read(target))
    s=re.sub(r"""(\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]((?:\.{1,2}/[^'"\n ]+\.js|three|https://esm\.sh/[^'"\n ]+))['"]""",swap,s)
    modules[url]=b64(s.encode())
    return url
read('src/main.js')
worker=(game/'src/unpack.js').read_text().replace("import {unzipSync} from '../vendor/fflate.js';",(game/'vendor/fflate.js').read_text())
assets={}
def add(name,file=None):
    path=file or game/name
    assets[urljoin(root,name)]=[mimetypes.guess_type(str(path))[0] or 'application/octet-stream',b64(path.read_bytes())]
add('maps/ridge.zip',Path(sys.argv[2]) if len(sys.argv)>2 else None)
for f in ['src/models/wheels.glb','src/models/roster/ae86.glb','src/sky/kloofendal-2k.jpg','src/models/foliage/canopy.png']:
    add(f)
for suffix in ['.glb','-c.jpg','-n.jpg']:
    f='assets/pbr/RockBoulderLarge049'+suffix
    add('../'+f,game.parent/'mapmaker'/f)
for f in (game.parent/'mapmaker/draco').glob('draco_*'): add('../draco/'+f.name,f)
for pattern in ['dyno/*.zip','engines/bmw-e30/*.mp3','skid.mp3','turbo-spool.mp3','bov-*.mp3','inside-car*.mp3','outside-car*.mp3']:
    for f in (game/'src/audio/clips').glob(pattern):add(str(f.relative_to(game)),f)
index=index.replace(im[0],'<base href="'+root+'">').replace('<link rel="stylesheet" href="src/raceMenu.css">','<style>'+(game/'src/raceMenu.css').read_text()+'</style>')
index=index[:index.index('<script type="text/x-server-plugin">')]
index=index.replace('>QUIT TO GARAGE<','>RESTART<')
index=re.sub("url\\([^)]*menu-bg.png[^)]*\\)",'none',index)
boot="""
<script>
const bin=(s,type)=>URL.createObjectURL(new Blob([Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type}));
const js=s=>bin(s,'text/javascript');
const modules=MODULES;
const imports={};
for(const id in modules){imports[id]=js(modules[id]);delete modules[id]}
const map=document.createElement('script');map.type='importmap';map.textContent=JSON.stringify({imports});document.head.append(map);
window.swWorker=js('WORKER');
const data=ASSETS, cache=new Map();
const resolve=url=>{
 const key=new URL(url,document.baseURI).href.split('?')[0];
 if(key.includes('/sideways-art.jpg')||key.includes('/sideways-mask.png'))return 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
 if(!(key in data))return key;
 if(!cache.has(key)){cache.set(key,bin(data[key][1],data[key][0]));data[key]=null}
 return cache.get(key);
};
const get=window.fetch.bind(window);
window.fetch=(r,opts)=>{
 const u=resolve(r.url||r);
 if(u.startsWith('https://sideways.invalid/'))return Promise.resolve(new Response('',{status:404}));
 return get(u,opts);
};
const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(value){src.set.call(this,resolve(value))}});
import('https://sideways.invalid/game/src/main.js').catch(e=>{document.body.innerText='Unable to start Sideways. '+e.message;console.error(e)});
</script>"""
boot=boot.replace('MODULES',json.dumps(modules)).replace('WORKER',b64(worker.encode())).replace('ASSETS',json.dumps(assets))
out=Path(sys.argv[1]);out.write_text(index+boot)
print(len(modules),'modules,',len(assets),'assets,',out.stat().st_size,'bytes')
