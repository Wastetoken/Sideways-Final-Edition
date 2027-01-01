import sharp from "sharp";
// Run from game/.. with sharp, @gltf-transform/{core,extensions,functions} 4.5 and draco3dgltf.
import { NodeIO,Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress, prune, mergeDocuments, unpartition, draco } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'draco3d.encoder':await draco3d.createEncoderModule()});
const base='game/src/models/';
const output=new Document(),outScene=output.createScene('Wheels');
for(const source of ['cheby','e46']){
 const doc=await io.read(base+source+'-modular.glb');
 const root=doc.getRoot();
 const sets=root.listNodes().filter(n=>n.getExtras().sidewaysSlot==='wheels'&&
  (source==='cheby'?n.getExtras().sidewaysVariant!=='stock':n.getExtras().sidewaysVariant==='forged_mesh'));
 const gallery=doc.createScene('Isolated');
 for(const set of sets){
  const fl=set.listChildren().find(n=>n.getExtras().sidewaysCorner==='FL');
  set.removeChild(fl);
  const name=set.getExtras().sidewaysVariant;
  fl.setName(name).setExtras({wheelId:name}).setTranslation([0,0,0]).setScale([1,1,1]);
  gallery.addChild(fl);
 }
 for(const scene of root.listScenes())if(scene!==gallery)scene.dispose();
 root.setDefaultScene(gallery);
 const keep=new Set();gallery.traverse(n=>keep.add(n));
 for (const n of root.listNodes())if(!keep.has(n))n.dispose();
 await doc.transform(prune({keepExtras:false}));
 const merged=mergeDocuments(output,doc);
 for(const wheel of merged.get(gallery).listChildren())outScene.addChild(wheel);
 merged.get(gallery).dispose();
}
output.getRoot().setDefaultScene(outScene);
await output.transform(unpartition(),textureCompress({encoder:sharp,resize:[768,768],targetFormat:"webp",quality:86}),draco({quantizePosition:14}));
await io.write(base+'wheels.glb',output);
