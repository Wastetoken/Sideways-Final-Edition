(()=>{
const help={
restore81:"Bring back the previous drawing. Save your current route link first if you want to keep it.",
test81:"Load the San Diego freeway example to check the tunnel and park crossing.",
search:"Find a road or place, then click the map to set your route pins.",
route9:"Use a saved GPX, KML or GeoJSON path as the route. Choose a path below if the file contains several.",
paths9:"Choose which line from the imported file to use for this build.",
purge9:"Discard saved elevation samples so the next build requests fresh heights.",
brush9:"Place pins or edit a 15 m radius around each click. Terrain edits apply on rebuild and stay in this tab.",
undo9:"Remove the latest terrain brush edit. The counter shows how many edits you can undo.",
reverse:"Swap the start and finish and reverse the order of intermediate pins.",
loop:"Route the final pin back to the start to make a circuit.",
clear:"Remove the current route pins. Copy the link first if you want to revisit them.",
share:"Copy the route and settings to the clipboard. Local files, terrain edits and private tokens stay out of the link.",
"add-zone":"Click the map to keep the mapped line within 60 m of a troublesome photo trace, such as angled parking.",
name:"Set the track name used for identification and the download filename.",
width:"Auto uses road data where available. A fixed width overrides local changes and can affect curb placement.",
surface:"Photo uses aerial color. Auto selects pavement by road type. Choose a specific finish to override it. GLB material controls are under Materials.",
imagery:"Choose the target ground resolution. Smaller metres per pixel cost more memory and download time. Available photos limit sharpness.",
imagerySource:"Auto chooses available aerial coverage. Select a provider to test a specific source in its coverage area.",
corridor:"Set the detailed terrain width on each side of the road. Wider corridors can include more buildings and trees and increase file size.",
horizon:"Extend the distant landscape beyond the detailed corridor. Larger distances fill more of the skyline.",
walls:"Set how far invisible boundaries sit beyond the road edge. Choose None for open surroundings. ZIP collision has its own wall switch.",
buildings:"Generate buildings from available footprints. Coverage varies and missing architectural details are estimated.",
traceRoads:"Refine the mapped road line using aerial imagery. Shadows and parking areas can mislead the trace.",
kerbs:"Build raised curb edges and drainage channels on eligible sections. Also enables sidewalk estimates where supported.",
detailShaders:"Add fine road and ground detail up close. Extra shading can increase rendering cost.",
markings:"Draw painted road lines where the road class and width allow them.",
sideStreets:"Build connecting roads and alley entrances along the main route.",
streetSigns:"Add street names and supported traffic controls. Stop signs need a matching road approach.",
landmarks:"Add nearby points of interest and bus stops where source data is available.",
guardRails:"Add roadside safety rails along eligible stretches.",
guidePosts:"Add small roadside posts that make bends and road edges easier to follow.",
raceDress:"Add event scenery such as sponsor boards and barriers. Leave off for an everyday street.",
sponsors:"Separate sponsor names with commas. These names are drawn on race-day signs.",
mapillaryToken:"Provide a Mapillary client token to use available street-level detections such as lamps and signs.",
lineSmoothing:"Smooth bends over this distance in metres. Larger values reduce jitter but may round off hairpins.",
elevationSmoothing:"Smooth height changes over this many metres. Higher values soften bumps and can flatten short crests.",
pitCount:"Set the number of pit positions for the track. More cars need more space near the start.",
vergeWidth:"Set the shoulder strip width in metres outside the paved road edge.",
terrainBank:"Estimate the road's sideways slope from USGS terrain. Nearby banks can bias it. This is experimental.",
build:"Generate the track with the current pins and options. Change a setting and rebuild to update the result.",
jump81:"Move to a detected bridge or tunnel so you can check the crossing.",
drive9:"Open this build in Sideways. Keep this tab open while the game receives the map.",
split9:"Export scenery in 500 m sections for development. Shared textures can be duplicated between sections.",
save9:"Download the prepared scenery sections as a ZIP.",
download:"Save the completed build. For Sideways, keep the track and collision files together.",
"open-preview":"Inspect the generated map in 3D before downloading.",
"preview-drive":"Follow the route automatically to inspect it from road level.",
"preview-close":"Return to the map editor without discarding the completed build.",
inspect:"Preview one tree from the selected source before generating the entire route.",
abortGeneration:"Stop the current build. Your route remains available for another attempt.",
compat:"Prepare a separate GLB for viewers that have trouble with the optimized export.",
wire:"Toggle triangle edges to inspect the terrain and road mesh.",
veg:"Show or hide vegetation in the preview. This does not change the export.",
"mm-format":"Use SIDEWAYS ZIP to carry the game files together. Standalone GLB saves just the model. Assetto Corsa uses a track package.",
"mm-pack":"High uses the included PBR materials. Compact uses procedural asphalt, lighter scenery and a 1K texture limit.",
"mm-source":"Choose procedural trees, flat foliage cards or an uploaded GLB for detected tree sites.",
"mm-profile":"Adjust tree geometry complexity. Performance reduces mesh cost. Ultra adds detail at a higher cost.",
"mm-preset":"Choose a procedural tree shape or mix recipes. Choosing a recipe switches the source to local procedural trees.",
"mm-custom":"Select a GLB tree model. Large meshes increase the cost of every visible instance.",
"mm-seed":"Repeat the same procedural variations with the same seed, or change it to try another mix.",
"mm-variants":"Set how many reusable tree variations are generated. A larger set uses more geometry.",
"mm-scale":"Multiply tree size. A value of 1 keeps the original scale.",
"mm-near":"Set the distance in metres from the road edge for nearby tree detail.",
"mm-far":"Set the outer detail range in metres. Increasing it can increase rendering cost.",
"mm-fallback":"Allow flat foliage cards when the detail budget runs out. Leave off to keep your chosen tree source.",
"mm-shadow":"Mark trees as eligible to cast shadows where the renderer supports them.",
"mm-paving":"Choose the GLB road finish. High includes City Street, Track and Worn asphalt. Custom uses the maps in Materials.",
"mm-color":"Upload the asphalt base color. Choose a seamless texture without baked lighting.",
"mm-normal":"Select OpenGL or DirectX to match the uploaded normal map. It changes lighting without changing tire contact.",
"mm-normalFormat":"Choose DirectX for a NormalDX file. The builder converts its green channel to OpenGL during export.",
"mm-rough":"Scale the road finish from glossy at 0 to matte at 1. This affects reflections, not tire grip.",
"mm-roughness":"Control asphalt reflections. Light pixels produce a matte finish and darker pixels look glossier.",
"mm-tile":"Change how often the road texture repeats. Higher values make each repeat smaller.",
"mm-bark":"Adjust how frequently bark repeats on the trunk and branches.",
"mm-detail":"Layer close-up ground texture over terrain to reduce blur near the car.",
"mm-metres":"Set the real-world width of one ground texture repeat. Smaller values show finer detail.",
"mm-mode":"GPU instancing draws repeated plants efficiently. Shared mesh nodes work with more GLB viewers.",
"mm-limit":"Cap texture dimensions in pixels. Lower limits reduce memory use and soften close-up surfaces.",
"mm-interval":"Space route checkpoints this many metres apart. Smaller values create more checkpoints.",
"mm-collision":"Include collision.glb alongside track.glb in a ZIP. Keep enabled for Sideways so the car uses the dedicated driving surface and barriers.",
"mm-walls":"Include invisible boundary walls in the collision file. Set their distance under Road and scenery settings.",
"mm-shared":"Package reusable plants separately for Sideways. Other viewers may need a loader to restore the vegetation.",
"Advanced settings":"Adjust trees, surface materials, file size and collision output.",
"Road & scenery settings":"Set pavement, aerial imagery, terrain extent and roadside features.",
"Import GPX, KML or GeoJSON":"Load a recorded route or clear cached elevation data.",
"Edit terrain":"Adjust local ground height or clear vegetation with a brush.",
"Road geometry":"Adjust smoothing, shoulders, pit positions and terrain banking.",
"Race day":"Set up event barriers and sponsor signage.",
"Street-level detail (Mapillary)":"Use available street photo detections to locate roadside objects.",
"Environment":"Choose the tree source and control mesh detail and variation.",
"Materials":"Adjust pavement, ground texture scale and bark detail.",
"Export settings":"Configure vegetation packaging, texture limits, checkpoints and collision.",
"Build report":"Check source coverage, generated geometry and which features were estimated.",
"Developer export":"Split the scenery into smaller sections for external editing.",
"Route statistics":"Review length, elevation and generated feature counts."
};
const box=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('div');
box.id='help95';box.role='tooltip';box.hidden=true;box.append(title,desc);document.body.append(box);
box.style.cssText='position:fixed;pointer-events:none;z-index:2147483647;box-sizing:border-box;width:min(320px,calc(100vw - 16px));padding:11px 13px;background:#1b1e23;color:#e4e7ed;border:1px solid #51565d;border-radius:6px;box-shadow:0 5px 18px #0008;font:13px/1.45 system-ui;text-align:left;white-space:normal';
title.style.cssText='display:block;color:#ffcd51;margin-bottom:4px;font-size:13px';
const selector='input,select,button,summary,a.button,#profile9,[role=button],.leaflet-control-layers-toggle,a[href="/game/"]';
const control=n=>n?.closest?.(selector)||n?.closest?.('label')?.querySelector('input,select');
let current,timer,old;
function hide(){
 clearTimeout(timer);box.hidden=true;
 if(current){if(old==null)current.removeAttribute('aria-describedby');else current.setAttribute('aria-describedby',old)}
 current=null;
}
function show(n,x,y,delay){
 if(n===current)return;
 hide();if(!n)return;
 const label=n.closest('label'),key=n.id||n.textContent.trim();
 const name=label?.childNodes&&Array.from(label.childNodes).filter(c=>c.nodeType===3).map(c=>c.textContent).join(' ').trim()||n.getAttribute('aria-label')||n.textContent.trim()||n.placeholder||n.title||'Map Maker';
 const text=n.classList.contains('leaflet-control-layers-selector')?'Switch the map background for drawing. Export imagery is set separately under Road and scenery settings.':n.classList.contains('leaflet-control-layers-toggle')?'Choose the background map for route planning.':help[key]||n.title||label?.title||(key==='profile9'?'Click the elevation chart to inspect a point along the route.':n.getAttribute('href')==='/game/'?'Launch the Sideways garage in a separate tab.':null);
 if(!text)return;
 current=n;old=n.getAttribute('aria-describedby');
 timer=setTimeout(()=>{
 if(!n.isConnected||!n.getClientRects().length)return hide();
 title.textContent=name.split(' (comma-')[0].slice(0,80);
 desc.textContent=text+(n.disabled?' This control is currently unavailable.':'');
 box.hidden=false;n.setAttribute('aria-describedby',((old||'')+' help95').trim());
 box.style.left=Math.max(8,Math.min(x+12,innerWidth-box.offsetWidth-8))+'px';
 box.style.top=Math.max(8,y+24+box.offsetHeight>innerHeight-8?y-box.offsetHeight-12:y+24)+'px';
 },delay)
}
document.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&!e.buttons)show(control(e.target),e.clientX,e.clientY,460)},true);
document.addEventListener('focusin',e=>{const n=control(e.target);if(n?.matches(':focus-visible')){const r=n.getBoundingClientRect();show(n,r.left,r.bottom,250)}});
for(const ev of ['scroll','pointerdown','focusout','input','change','keydown','resize','blur'])window.addEventListener(ev,hide,true);
document.documentElement.addEventListener('pointerleave',hide);
function clean(root){
 for(const n of root.querySelectorAll(selector))if(help[n.id]){n.removeAttribute('title');n.closest('label')?.removeAttribute('title')}
}
clean(document);
new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1&&n!==box)clean(n)}).observe(document.querySelector('aside')||document.body,{childList:true,subtree:true});
})();
