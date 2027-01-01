"""Exercise the real Three.js materials on a tiny grid with Playwright."""
import shutil
import sys
from playwright.sync_api import sync_playwright

origin = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page()
    url = origin.rstrip('/') + '/test-surfaces'
    page.route(url, lambda r: r.fulfill(content_type='text/html', body='<title>Terrain</title>'))
    page.goto(url)
    usage = page.evaluate("""async () => {
      const {dress}=await import('./materials.js');
      const T=await import('./vendor/engine.js');
      function tile(name,kind){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,12,0,0,0,0,16],3));
        g.setAttribute('uv',new T.Float32BufferAttribute([1,1,1,1,1,1],2));
        const mesh=new T.Mesh(g,new T.MeshStandardMaterial({name}));
        mesh.userData.kind=kind;
        return mesh;
      }
      const near=['grass','dirt','asphalt','gravel','concrete'].map(k=>tile('ground95_'+k,'TERRAIN'));
      near.push(tile('verge','VERGE'),tile('grass','VERGE'));
      const far=tile('ground95_grass','BACKDROP');
      far.material=near[0].material;
      const p={records:[far,...near],visual:new T.Group()};
      await dress(p,{detail:true,metres:4,check(){}});
      if(far.material.name===near[0].material.name) throw Error('Backdrop alias');
      for(const m of near){
        const uv=m.geometry.attributes.uv;
        if(uv.getX(1)!==3||uv.getY(2)!==4)throw Error('Wrong tile scale');
        for(const k of ['normalMap','roughnessMap','map']){
          const tex=m.material[k];
          if(tex?.channel!==0||!tex.image.width)throw Error(m.name+' '+k);
          if((k==='map')!==(tex.colorSpace===T.SRGBColorSpace))throw Error('Color space '+k);
        }
      }
      const compact=tile('ground95_grass','TERRAIN'),original=compact.material;
      await dress({records:[compact],visual:p.visual},{compact:true,detail:true});
      if(compact.material!==original)throw Error('Compact material changed');
      return p.surfaceUsage;
    }""")
    assert usage == {'4585': 2, '7656': 1, 'GroundDirtRocky020': 1, 'worn_asphalt': 1,
                     'gravel_ground_01': 1, 'GroundDirtWeedsPatchy004': 1}
    page.evaluate("""async () => {
      const {blendTerrain}=await import('./game/src/terrainBlend.js');
      const {makeClassifier}=await import('./ground-surfaces95.js');
      const T=await import('./vendor/engine.js');
      const tex=new T.CanvasTexture(document.createElement('canvas'));
      function triangle(type,vertices) {
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
        g.setIndex([0,1,2]);
        g.computeVertexNormals();
        const material=new T.MeshStandardMaterial({name:'ground95_'+type,map:tex});
        return new T.Mesh(g,material);
      }
      const left=triangle('grass',[0,0,0,0,0,8,8,0,0]);
      const right=triangle('dirt',[8,0,0,0,0,8,8,0,8]);
      const lot=triangle('asphalt',[8,0,0,8,0,8,16,0,0]);
      const land=[left,right,lot];
      if(blendTerrain(T,land)!==2 || left.material!==right.material || lot.material===left.material)
        throw Error('Mixed ground or mapped asphalt failed');
      for(const [i,j] of [[2,0],[1,1]]){
        for(const channel of ['color','uv']){
          const a=left.geometry.attributes[channel],b=right.geometry.attributes[channel];
          for(let k=0;k<a.itemSize;k++)if(a.array[i*a.itemSize+k]!==b.array[j*b.itemSize+k])
            throw Error('Discontinuous '+channel);
        }
      }
      if(blendTerrain(T,land)!==0)throw Error('Applied blend twice');
      const tile={span:60,w:3,chunk:{minX:0,maxY:60},data:new Uint8Array([1,1,1,1,4,1,1,1,1])};
      const areas=[{tags:{surface:'asphalt'},pts:[[0,0],[15,0],[15,15],[0,15]]}];
      const {classify}=makeClassifier([tile],areas,{toLocal:p=>p});
      if(classify(30,30)!=='grass'||classify(5,5)!=='asphalt')throw Error('Aerial vs mapped land');
    }""")
    print('Shared vertex colors, UVs, mapped pavement, imagery fallback and repeat loading passed.')
    print('All five classified surfaces, verge, legacy grass, backdrop and Compact passed.')
    browser.close()
