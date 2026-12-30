import { waterRipples } from './typhoonRain.js';

// Tracks use different world scales. The rain camera looks downwind through
// a fixed volume in metres, so its first intersection can be a roof or a road.
export function makeRainSurface(T, renderer, scene) {
  const target = new T.WebGLRenderTarget(384,384, {depthBuffer:true});
  target.depthTexture = new T.DepthTexture(384,384,T.UnsignedIntType);
  target.depthTexture.minFilter = target.depthTexture.magFilter = T.NearestFilter;
  const camera = new T.OrthographicCamera();
  camera.layers.set(7);
  const depth = new T.MeshDepthMaterial({side:T.DoubleSide});
  const center = new T.Vector3(Infinity,0,0), direction = new T.Vector3();
  const incoming = new T.Vector3(), projection = new T.Matrix4();
  function include(group) {
    if (!group) return;
    group.traverse(o => {
      if (!o.isMesh || !o.geometry || /flag|foliage|tree|leaf|decal/i.test(o.name)) return;
      if ([].concat(o.material).some(m => m && m.depthWrite && !m.transparent)) o.layers.enable(7);
    });
    center.x = Infinity;
  }
  function update(eye, velocity, units) {
    incoming.copy(velocity).normalize();
    if (center.distanceToSquared(eye) < (5*units)**2 && direction.dot(incoming) > .997) return;
    center.copy(eye);
    direction.copy(incoming);
    camera.position.copy(eye).addScaledVector(direction,-90*units);
    camera.left = camera.bottom = -30*units;
    camera.right = camera.top = 30*units;
    camera.near = .1; camera.far = 160*units;
    camera.lookAt(center); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const oldTarget = renderer.getRenderTarget(), oldMaterial = scene.overrideMaterial;
    const oldShadow = renderer.shadowMap.autoUpdate;
    try {
      renderer.shadowMap.autoUpdate = false;
      scene.overrideMaterial = depth;
      renderer.setRenderTarget(target);
      renderer.clearDepth();
      renderer.render(scene,camera);
    } finally {
      renderer.setRenderTarget(oldTarget);
      scene.overrideMaterial = oldMaterial;
      renderer.shadowMap.autoUpdate = oldShadow;
    }
  }
  // Evaluate Typhoon's expanding impact rings once across a shared water tile.
  const tile = new T.WebGLRenderTarget(256,256,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  tile.texture.wrapS = tile.texture.wrapT = T.RepeatWrapping;
  const rippleScene = new T.Scene(), rippleCamera = new T.Camera();
  const material = new T.ShaderMaterial({
    uniforms:{clock:{value:0}},depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 xy; void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 xy;uniform float clock;\n'+waterRipples+
      '\nvoid main(){vec2 waves=tt_ripples(xy*16.,clock);gl_FragColor=vec4(clamp(.5+.4*waves,0.,1.),.5,1.);}'
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),material);
  rippleScene.add(quad);
  function updateRipples(time){
    if (time-material.uniforms.clock.value < 1/25) return;
    material.uniforms.clock.value = time;
    const previous=renderer.getRenderTarget();
    try { renderer.setRenderTarget(tile);renderer.render(rippleScene,rippleCamera); }
    finally { renderer.setRenderTarget(previous); }
  }
  function dispose(){target.dispose();depth.dispose();tile.dispose();quad.geometry.dispose();material.dispose();}
  return {include,update,updateRipples,projection,depth:target.depthTexture,ripples:tile.texture,dispose,
    invalidate(){center.x=Infinity;}};
}
