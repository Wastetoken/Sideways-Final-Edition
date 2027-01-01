// Coordinates measured from square-on views of the prepared roster.
// 800 units from bumper to bumper. Per side, from the centerline and
// tire contact plane: x, y, width, height, roundness exponent, rise.
// The first front element is the optical center of the dipped beam.
// Closed pop-up models use the exposed fascia lamps.
const lenses = {
  ae86: [[[98,132,31,21,6]], [[110,128,15,17,4],[90,128,16,17,4],[68,128,17,16,4]]],
  s13: [[[102,105,12,12],[89,105,11,11],[71,105,12,9,4]], [[116,129,38,14,5,-2],[73,133,62,13,5],[73,123,62,5,5]]],
  e30: [[[108,110,21,21],[76,110,20,20]], [[130,120,14,22,4],[98,120,15,22,4],[63,119,11,21,4]]],
  s14: [[[106,105,24,13,4,2],[79,102,24,9,4,3]], [[91,138,27,13,4,-1],[65,139,21,13,4],[121,137,18,10,4,-3]]],
  fc: [[[98,98,36,9,5,1]], [[101,127,21,20,4],[80,127,21,20,4],[46,127,15,20,5]]],
  z350: [[[118,130,16,16],[111,121,27,6,4,1]], [[113,152,27,11,3,1],[106,141,31,6,4,1],[120,161,12,4,3,4]]],
  m3e46: [[[102,119,17,17],[76,119,16,16]], [[108,141,41,17,5,-1],[76,142,16,15,4,1]]],
  chaser: [[[103,104,17,16],[76,104,16,16]], [[113,124,22,18,3],[91,124,20,18,3]]],
  crown: [[[112,126,15,15],[100,118,39,5,5,6]], [[111,148,32,19,4,1],[76,147,32,16,5,1]]],
  mk4: [[[73,110,18,18],[95,110,13,13],[112,109,10,11]], [[101,141,13,13],[83,142,13,13],[64,142,13,13],[45,142,13,13]]],
  fd: [[[120,96,13,13],[102,94,10,10]], [[118,138,14,14],[87,141,14,14],[102,140,10,9]]],
  s197: [[[122,110,24,24],[67,110,18,18]], [[84,150,15,19,5],[106,149,16,19,5],[127,148,15,18,5]]],
  bmw850: [[[114,85,31,9,5],[74,85,26,9,5]], [[111,111,35,21,5,-1],[68,111,31,19,5,-2]]],
  ct5: [[[110,112,31,7,4,5],[130,120,4,19,4,10]], [[124,131,5,36,4,17],[110,148,19,4,5,2]]],
  chevelle: [[[117,116,20,20],[87,116,20,20]], [[114,96,21,9,6]]],
  c6: [[[138,117,14,14],[121,115,9,9],[105,112,11,11]], [[120,147,28,25],[79,148,28,25]]],
  z240: [[[119,116,29,29]], [[94,135,54,9,6,-1],[94,121,54,7,6,-1]]],
  // This export includes an outboard part, shifting the bounds center.
  d620: [[[113,108,21,21]], [[69,72,8,8],[84,72,8,8],[99,72,8,8]], 37],
  viper: [[[113,110,14,14],[135,112,18,9,3,3]], [[119,120,57,13,4,-2]]],
  gt18: [[[125,109,16,16],[106,105,15,4,3,-8]], [[82,139,7,23,4],[99,139,7,23,4],[116,138,7,22,4]]],
  shelby: [[[101,114,16,16]], [[72,147,11,20,6],[94,147,10,19,6],[114,146,10,17,5]]],
  g35: [[[118,126,14,13],[118,109,12,11]], [[118,142,14,14],[96,143,15,15],[78,136,18,7,4,3]]],
  fb: [[[101,101,29,11,4]], [[100,106,61,5,6],[100,100,61,4,6],[100,94,61,4,6]]],
  sx180: [[[93,97,45,6,5,1]], [[81,121,19,19],[117,120,19,19]]],
  z370: [[[122,135,14,14],[128,151,10,10]], [[122,159,15,24,4,2],[112,150,43,6,4,-1]]],
  onevia: [[[87,75,31,8,5]], [[106,121,47,15,5,-2],[61,121,27,13,5]]],
  s15: [[[107,108,13,13],[88,108,10,10]], [[116,138,16,13],[97,138,16,13]]],
  sileighty: [[[99,104,24,14,4],[68,104,19,13,4]], [[87,136,15,17,4],[69,137,11,16,4]]],
  strawberry: [[[108,98,13,13],[88,97,10,10]], [[83,122,18,18],[119,121,18,18]]],
  p964: [[[116,130,29,30]], [[104,94,30,13,5],[69,94,20,13,5]]],
  gr86: [[[122,121,14,14],[110,110,42,4,5,5]], [[123,151,13,14],[106,142,31,6,4,3]]],
  supragr: [[[119,119,9,7,3],[105,117,9,7,3],[133,121,9,7,3],[109,104,53,3,5,5]], [[116,142,29,8,4,-5],[79,147,40,3,6,1]]]
};

// An orthographic depth buffer for each end of the baked body. Even
// cars with a single texture for paint, trim and glass can have separate
// lens surfaces. Build once on car change, never read back the GPU.
function surface(root,sign) {
  const W=401,H=192,z=new Float32Array(W*H);
  root.traverse(o=>{
    if(!o.isMesh || !o.name.startsWith('Body_'))return;
    const g=o.geometry,p=g.attributes.position,idx=g.index?.array;
    if(!g.boundingBox)g.computeBoundingBox();
    if((sign>0?g.boundingBox.max.z:-g.boundingBox.min.z)<52)return;
    const n=idx?idx.length:p.count;
    for(let i=0;i<n;i+=3){
      const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2;
      const az=sign*p.getZ(a),bz=sign*p.getZ(b),cz=sign*p.getZ(c);
      if(Math.max(az,bz,cz)<52)continue;
      const ax=200+4*p.getX(a),bx=200+4*p.getX(b),cx=200+4*p.getX(c);
      const ay=4*p.getY(a),by=4*p.getY(b),cy=4*p.getY(c);
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(Math.abs(det)<1e-7)continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.max(ax,bx,cx));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.max(ay,by,cy));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
        const v=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det;
        if(u<0||v<0||u+v>1)continue;
        const k=x+W*y;
        z[k]=Math.max(z[k],az+u*(bz-az)+v*(cz-az));
      }
    }
  });
  return (x,y)=>z[200+Math.round(x)+W*Math.round(y)];
}

function cluster(T,root,sign,layout,center) {
  const front=sign>0, depth=surface(root,sign), anchors=[];
  const vertices=[],weights=[],indices=[];
  for(const side of [-1,1]){
    let anchored=false;
    for(const [offset,y,w,h,pow=2,rise=0] of layout){
      const x=offset+center*side;
      const z=depth(x*side,y);
      if(z<52)continue;
      if(!anchored){
        anchors.push(new T.Vector3(x*side/4,y/4,sign*z));
        anchored=true;
      }
      const nx=Math.max(6,Math.ceil(w/2)),ny=Math.max(6,Math.ceil(h/2));
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        const u=2*i/nx-1,v=2*j/ny-1;
        const X=side*(x+u*w/2),Y=y+(v*h+u*rise)/2;
        const d=depth(X,Y);
        const falloff=Math.pow(Math.abs(u)**pow+Math.abs(v)**pow,1/pow);
        const mask=Math.min(1,Math.max(0,(1-falloff)*5));
        const core=Math.exp(-4*(u*u+v*v));
        const edge=Math.exp(-100*(falloff-.74)**2);
        const k=weights.length;
        weights.push(mask*(front?.43+1.15*core+.25*edge:.56+.24*core+.48*edge));
        vertices.push(X/4,Y/4,sign*(d+.10));
        if(i&&j){
          const a=k-nx-2,b=k-nx-1,c=k-1;
          // Do not bridge openings or a recessed lens to another panel.
          if(Math.abs(vertices[3*a+2]-sign*d)<3 && Math.abs(vertices[3*b+2]-sign*d)<3 &&
             Math.abs(vertices[3*c+2]-sign*d)<3 && d>52)indices.push(a,b,k,a,k,c);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('power',new T.Float32BufferAttribute(weights,1));
  g.setIndex(indices);
  const mat=new T.ShaderMaterial({
    uniforms:{radiance:{value:new T.Color()},facing:{value:sign}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute float power;
      uniform float facing;
      varying float intensity;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float angle=dot(normalize(modelViewMatrix[2].xyz)*facing,normalize(-p.xyz));
        intensity=power*smoothstep(-.04,.38,angle);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float intensity;
      uniform vec3 radiance;
      void main(){
        gl_FragColor=vec4(radiance*intensity,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.name=front?'Low beams':'Stop and tail lamps';
  mesh.renderOrder=5;
  mesh.userData.isTailLamp=!front;
  root.add(mesh);
  return {mat,anchors};
}

export function installVehicleLamps(T,id,root){
  const [front,rear,center=0]=lenses[id];
  const h=cluster(T,root,1,front,center),r=cluster(T,root,-1,rear,center);
  return {head:[h.mat],brake:[r.mat],sources:h.anchors,tails:r.anchors};
}
export function setLampState(rig,level,braking,light){
  rig.head[0].uniforms.radiance.value.setRGB(1,.91,.73).multiplyScalar(6*level);
  const tail=light.brakeIdle*(level>0?1.65:0);
  const stop=braking?Math.max(tail*2.5,light.brake):tail;
  rig.brake[0].uniforms.radiance.value.setRGB(1,.008,.003).multiplyScalar(stop);
}
