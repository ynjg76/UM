import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const scene=new T.Scene(), camera=new T.PerspectiveCamera(47,1,.45,6500)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.prepend(renderer.domElement)
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const controls=new OrbitControls(camera,renderer.domElement)
controls.screenSpacePanning=false
controls.maxPolarAngle=1.51
controls.maxDistance=2000
controls.minDistance=6
scene.background=new T.Color(0xb6d4e6)
scene.fog=new T.FogExp2(0xd3e1e5,.00021)
const sun=new T.DirectionalLight(0xffeed0,2.5)
scene.add(new T.HemisphereLight(0xfffaff,0xc2ceec,.45),sun,sun.target)
sun.castShadow=true
sun.shadow.mapSize.setScalar(Math.min(4096,renderer.capabilities.maxTextureSize))
sun.shadow.normalBias=.09
sun.shadow.bias=-.00016
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.84
const pending=[]
function load(id,color=false){
 const t=new T.TextureLoader().load(images[id],()=>request())
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 if(color)t.colorSpace=T.SRGBColorSpace
 pending.push(t.image?.decode?.())
 return t
}
function surface(key,tint,strength=.65){
 const mat=new T.MeshStandardMaterial({color:tint,roughness:1})
 for(const [channel,suffix] of Object.entries({map:'diff',normalMap:'nor_gl',roughnessMap:'rough',aoMap:'ao'})){
 const url=images[key+'_'+suffix]
 pending.push(new Promise((resolve,reject)=>{
 new T.TextureLoader().load(url,t=>{
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 if(channel=='map')t.colorSpace=T.SRGBColorSpace
 mat[channel]=t;mat.needsUpdate=true;resolve();request()
 },undefined,reject)
 }))
 }
 mat.normalScale.setScalar(strength);mat.aoMapIntensity=.65
 return mat
}
const brick=surface('red_brick_03',0xc38e80),cement=surface('brushed_concrete',0xe5d7c4),paving=surface('asphalt_02',0xbdbcc0)
const meadow=surface('grass_ground',0xb1ec8f)
pending.push(new Promise((resolve,reject)=>new RGBELoader().load(images['sky.hdr'],t=>{
 t.mapping=T.EquirectangularReflectionMapping
 scene.environment=t;scene.background=t;scene.environmentIntensity=.52;scene.backgroundIntensity=.95
 request();resolve()
},undefined,reject)))
const glass=new T.MeshStandardMaterial({color:0x15232a,metalness:.42,roughness:.17,envMapIntensity:1.15})
function consolidate(parent){
 const sets=new Map()
 for(const o of [...parent.children]){
 if(!o.isMesh)continue
 o.updateMatrix()
 const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 g.applyMatrix4(o.matrix)
 if(!sets.has(o.material))sets.set(o.material,[])
 sets.get(o.material).push(g);parent.remove(o)
 }
 for(const [m,gs] of sets)mesh(parent,mergeGeometries(gs),m)
}

let seed=417
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const tau=Math.PI*2,cream=0xfff6e2,navy=0x142d4e
function canvas(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function texture(c){
 const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
const paint=new Map()
function material(m){
 if(m.isMaterial)return m
 if(!paint.has(m))paint.set(m,new T.MeshStandardMaterial({color:m,roughness:.87}))
 return paint.get(m)
}
function mesh(parent,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,material(m));o.position.set(x,y,z);parent.add(o)
 o.castShadow=o.receiveShadow=true;return o
}
const cube=new T.BoxGeometry()
function box(p,m,x,y,z,w,h,d){
 const o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o
}
function column(p,m,x,y,z,r,h,top=r){
 return mesh(p,new T.CylinderGeometry(top,r,h,24),m,x,y,z)
}
function group(x,z,angle){
 const p=new T.Group();scene.add(p);p.position.set(x,0,z);p.rotation.y=angle;return p
}
function facade(base,shutter=false){
 const c=canvas(256,320)
 function rect(color,...a){c.fillStyle=color;c.fillRect(...a)}
 rect('#b4927d',0,0,256,320)
 for(let i=0;i<40;i++)for(let j=-1;j<11;j++){
 c.globalAlpha=.7+random()*.3;rect(base,j*25.6+(i%2)*12.8,i*8,24.8,7.3)
 }
 c.globalAlpha=1
 if(shutter)for(let x of [40,173]){
 rect('#202f2c',x,66,43,181)
 for(let i=70;i<245;i+=5)rect('#3d4942',x,i,42,1)
 }
 rect('#53372e',79,55,102,204);rect('#eee4d2',83,62,90,186)
 const grad=c.createLinearGradient(0,66,0,242);grad.addColorStop(0,'#192833');grad.addColorStop(.55,'#536878');grad.addColorStop(1,'#263831')
 rect(grad,89,68,78,174)
 for(let i=1;i<3;i++)rect('#ded8c8',89+26*i,68,2,174)
 for(let i=1;i<6;i++)rect('#ded8c8',89,68+i*29,78,i==3?5:2)
 rect('#fff1d7',75,51,106,12);rect('#fff1d7',76,246,104,8);rect('#38261d88',76,254,104,5)
 return new T.MeshStandardMaterial({map:texture(c)})
}
const walls=[facade('#88412e'),facade('#a25139'),facade('#77402f'),facade('#bc9873'),facade('#944931',true)]
// USGS grid, cell-centred. Feather the grade around the hand-modelled foundations.
function elevation(x,z){
 const u=T.MathUtils.clamp((x+1400)*512/2800-.5,0,510.99),v=T.MathUtils.clamp((z+1250)*512/2800-.5,0,510.99)
 const i=Math.floor(u)+512*Math.floor(v),a=u%1,b=v%1
 return ((dem[i]*(1-a)+dem[i+1]*a)*(1-b)+(dem[i+512]*(1-a)+dem[i+513]*a)*b)*.01
}
function level(x,z){
 let h=elevation(x,z)
 for(const [X,Z,w,d] of [[0,0,45,42],[165,390,103,111],[12,288,55,62],[150,-158,42,54],[209,6,15,10]]){
 const t=Math.max(Math.abs(x-X)-w,Math.abs(z-Z)-d)
 if(t<29)h=T.MathUtils.lerp(X===0?0:elevation(X,Z),h,T.MathUtils.smoothstep(t,0,29))
 }
 return h
}
function groundMesh(){
 const g=new T.PlaneGeometry(2800,2800,512,512),v=g.attributes.position
 for(let i=0;i<v.count;i++)v.setZ(i,level(v.getX(i),150-v.getY(i)))
 g.computeVertexNormals();return g
}
function tileUv(g,size){
 const uv=g.attributes.uv,v=g.attributes.position
 for(let i=0;i<v.count;i++)uv.setXY(i,v.getX(i)/size,v.getZ(i)/size)
 return g
}

const ground=canvas(4096),scale=4096/2800
ground.scale(scale,scale);ground.translate(1400,1250)
ground.fillStyle='#92a769';ground.fillRect(-1400,-1250,2800,2800)
function path(r){
 ground.beginPath();for(const [x,z] of r)ground.lineTo(x,z)
}
const fills={wood:'#617643',lot:'#828482',park:'#84a25d',pitch:'#53935a',water:'#527e89',stadium:'#afa89e'}
for(const t of Object.keys(fills))for(const [k,r,n,b] of campus)if(k==t){
 path(r);ground.fillStyle=b=='tennis'?'#547e89':fills[k];ground.fill()
 if(k=='pitch'){ground.strokeStyle='#edead2';ground.lineWidth=.6;ground.stroke()}
 if(k=='lot'){
 ground.save();ground.clip();ground.strokeStyle='#dedace';ground.lineWidth=.28
 const xs=r.map(q=>q[0]),zs=r.map(q=>q[1])
 ground.beginPath()
 for(let z=Math.min(...zs)+2;z<Math.max(...zs);z+=16)for(let x=Math.min(...xs);x<Math.max(...xs);x+=3){ground.moveTo(x,z);ground.lineTo(x,z+10)}
 ground.stroke();ground.restore()
 }
}
for(let pass=0;pass<3;pass++)for(const [k,r,n,h] of campus)if(k=='r'&&r.length>1){
 const walk=/footway|path|steps|pedestrian|cycleway/.test(h),width=walk?1.9:h=='service'?4.4:/primary|secondary/.test(h)?11:7
 path(r);ground.lineJoin=ground.lineCap='round'
 if(pass==2&&(walk||width<7))continue
 ground.strokeStyle=pass==0?'#c7c2ae':pass==2?'#e5ca83':walk?'#ddcfb7':'#65676a'
 ground.lineWidth=pass==2?.22:width+(pass==0?1:0);ground.stroke()
}
const batches=new Map()
function batch(g,m){
 if(!batches.has(m))batches.set(m,[])
 batches.get(m).push(g.index?g.toNonIndexed():g)
}
function footprint(r,y,m){
 const shape=new T.Shape(r.map(([x,z])=>new T.Vector2(x,-z)))
 batch(new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,y,0),m)
}
function wall(r,bottom,height,m,floors=1){
 const pos=[],uv=[]
 for(let i=1;i<r.length;i++){
 const [x,z]=r[i-1],[X,Z]=r[i],count=Math.max(1,Math.round(Math.hypot(x-X,z-Z)/3.65)),y=bottom+height
 pos.push(x,bottom,z,X,bottom,Z,X,y,Z,x,bottom,z,X,y,Z,x,y,z)
 uv.push(0,0,count,0,count,floors,0,0,count,floors,0,floors)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const mat=material(m);mat.side=T.DoubleSide;batch(g,mat)
}
for(const [k,r,n,b,f] of campus)if(k=='b'&&r.length>=4){
 path(r);ground.strokeStyle='#60583e66';ground.lineWidth=4;ground.stroke();ground.fillStyle='#695848';ground.fill()
 if(n=='The Lyceum')continue
 if(r[0][0]===263.2&&r[0][1]===332.4){wall(r,level(165,390)-4,13,walls[0],3);wall(r,level(165,390)+9,.65,cream);continue}
 const base=level(r[0][0],r[0][1]); const levels=f||(/house|shed|garage|roof/.test(b)?1:b=='university'?3:2),height=levels*3.85
 const arena=n.includes('Pavilion at'),h=arena?22:height
 wall(r,base-4,h+4,arena?walls[2]:walls[Math.floor(random()*4)],arena?6:levels+1)
 wall(r,base+h,.55,0xf4ead8);footprint(r,base+h+.55,random()<.55?0x78746e:0x525656)
}
for(const [m,gs] of batches)mesh(scene,mergeGeometries(gs),m)
batches.clear()
// The Lyceum faces east across the Circle.
// Dimensions estimated from the mapped footprint and the Circle photograph.
const L=group(3.5,7.4,1.455)
const white=0xf6f3ea,trim=0xd6cab7
function masonry(x,y,z,w,h,d){
 const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv
 for(let i=0;i<uv.count;i++){
 const horizontal=i<8?d:w,vertical=i>=8&&i<16?d:h
 uv.setXY(i,uv.getX(i)*horizontal/1.34+x/1.34,uv.getY(i)*vertical/1.34+(y-h/2)/1.34)
 }
 mesh(L,g,brick,x,y,z)
}
function sash(x,y,z,w,h){
 box(L,glass,x,y,z-.14,w,h,.05)
 for(const s of [-1,1]){
 box(L,white,x+s*w/2,y,z-.06,.065,h,.14)
 box(L,white,x,y+s*h/2,z-.05,w+.09,.08,.16)
 }
 box(L,white,x,y,z-.07,w,.065,.08)
 box(L,trim,x,y-h/2,z,w+.24,.12,.41)
 for(let j=1;j<4;j++)box(L,white,x-w/2+j*w/4,y,z-.09,.023,h,.04)
 for(let j=1;j<8;j++)box(L,white,x,y-h/2+j*h/8,z-.09,w,.022,.035)
}
function wing(x,z,width,depth,height,rows,bays){
 const front=z+depth/2,pitch=width/bays,floor=(height-1)/rows
 masonry(x,height/2,z-.23,width,height,depth-.46)
 masonry(x,.5,front-.23,width,1,.46)
 for(let j=0;j<rows;j++){
 const y=1+floor*(j+.5),h=floor*.62,w=1.35
 for(let i=0;i<bays;i++){
 const a=x-width/2+pitch*(i+.5)
 for(const s of [-1,1]){
 masonry(a+s*(pitch+w)/4,y,front-.23,(pitch-w)/2,floor,.46)
 masonry(a,y+s*(floor+h)/4,front-.23,w,(floor-h)/2,.46)
 }
 if(!(j===0&&i===2&&x===0))sash(a,y,front,w,h)
 }
 }
 for(const s of [-1,1]){
 const side=new T.Group();side.position.set(x+s*width/2,0,z);side.rotation.y=s*Math.PI/2;L.add(side)
 for(let j=0;j<rows;j++)for(let i=1;i<depth/4;i++){
 const a=-depth/2+i*4,b=1+floor*(j+.5)
 box(side,glass,a,b,.02,1.3,2.3,.06)
 for(const q of [-1,1])box(side,white,a+q*.65,b,.06,.08,2.4,.1)
 for(let q=-3;q<=3;q++)box(side,white,a,b+q*.385,.06,1.4,.04,.1)
 }
 consolidate(side)
 column(L,0x3c3630,x+s*(width/2-.24),height/2,front+.09,.082,height)
 }
 for(const [dy,t,over] of [[0,.24,.21],[.19,.13,.46],[.33,.18,.72]])box(L,white,x,height+dy,z,width+over,t,depth+over)
 for(const s of [-1,1]){
 const slope=.17
 box(L,0x5b5d5d,x,height+.48+depth*slope/4,z+s*depth/4,width+.7,.18,depth*.51+.45).rotation.x=s*Math.atan(slope)
 }
}
wing(0,-15,18,38,14.3,3,5)
for(const s of [-1,1])wing(18*s,-14,18,26,10.6,2,5)
box(L,trim,0,.64,6,18,1.28,5)
for(let i=0;i<8;i++)box(L,trim,0,1.19-i*.16,8.65+i*.365,17,.17,.38)
for(let i=0;i<6;i++){
 const x=(i-2.5)*3.14
 const shaft=new T.CylinderGeometry(.52,.66,11.54,120,1),v=shaft.attributes.position
 for(let j=0;j<v.count;j++){
 const a=Math.atan2(v.getX(j),v.getZ(j)),f=1+.032*Math.cos(24*a)
 v.setXYZ(j,v.getX(j)*f,v.getY(j),v.getZ(j)*f)
 }
 shaft.computeVertexNormals();mesh(L,shaft,white,x,7.58,7)
 for(const [y,r,h] of [[1.45,.86,.31],[1.7,.76,.18],[1.84,.72,.13],[13.32,.62,.22],[13.51,.74,.18],[13.69,.79,.2]])column(L,white,x,y,7,r,h)
 box(L,white,x,13.95,7,1.85,.45,1.57)
 for(const s of [-1,1]){
 mesh(L,new T.TorusGeometry(.26,.075,8,24),white,x+s*.63,13.72,7.8)
 mesh(L,new T.CircleGeometry(.2,24),trim,x+s*.63,13.72,7.77)
 mesh(L,new T.TorusGeometry(.105,.04,6,16),white,x+s*.63,13.72,7.8)
 }
}
box(L,cream,0,14.63,6,18.6,1.15,5.5)
box(L,cream,0,15.28,6,19.4,.3,6)
const triangle=new T.Shape()
triangle.moveTo(-9.6,0);triangle.lineTo(0,3.8);triangle.lineTo(9.6,0);triangle.closePath()
mesh(L,new T.ExtrudeGeometry(triangle,{depth:5.6,bevelEnabled:false}),0xede3ce,0,15.42,3)
for(const s of [-1,1])box(L,cream,s*4.87,17.45,5.9,10.65,.33,6.4).rotation.z=-s*.377
const clock=canvas(256);clock.translate(128,128)
clock.fillStyle='#fdf3d9';clock.fillRect(-128,-128,256,256)
clock.fillStyle='#222329'
for(let i=0;i<12;i++){clock.fillRect(-3,-117,6,20);clock.rotate(tau/12)}
clock.rotate(-1.1);clock.fillRect(-6,-67,12,78);clock.rotate(2.2);clock.fillRect(-4,-93,8,104)
mesh(L,new T.CircleGeometry(1.13,48),0x352e27,0,16.95,8.66)
mesh(L,new T.CircleGeometry(1,48),new T.MeshStandardMaterial({map:texture(clock)}),0,16.95,8.69)
box(L,0x574f46,0,2.88,4.01,2.15,3.32,.3)
for(const s of [-1,1]){
 box(L,white,s*1.15,2.96,4.18,.17,3.45,.25)
 for(let j=0;j<3;j++)box(L,0x714636,s*.51,1.84+j,4.18,.79,.81,.06)
}
box(L,white,0,4.74,4.14,2.65,.19,.36)
box(L,0x555455,0,18,-11,4,2,4)
box(L,white,0,19,-11,4.4,.2,4.4)
box(L,glass,0,20.22,-11,2.55,2.45,2.55)
for(let a of [-1,1])for(let b of [-1,1])box(L,white,a*1.3,20.24,-11+b*1.3,.17,2.45,.17)
for(const s of [-1,1]){
 box(L,white,0,19.94,-11+s*2,4,.08,.1)
 box(L,white,s*2,19.94,-11,.1,.08,4)
 for(let j=-10;j<=10;j++){
 box(L,white,j*.2,19.5,-11+s*2,.04,.9,.04)
 box(L,white,s*2,19.5,-11+j*.2,.04,.9,.04)
 }
}
box(L,white,0,21.52,-11,3.12,.25,3.12)
column(L,0x393632,0,22.6,-11,.085,2.3,.01)
consolidate(L)
// Curved metal roof and glazed north entrance of the Pavilion
const arenaGroup=group(12,288,-.54)
for(let i=-11;i<=11;i++){
 const x=i*4.15,y=22.5+9*(1-(x/48)**2)
 box(arenaGroup,i%2?0x919997:0x9ca39e,x,(y+22)/2,-1,4.16,y-22,107)
 box(arenaGroup,0xb3bbba,x,y,-1,4.3,.32,107).rotation.z=-18*x/2304
}
for(let j=7;j<16;j++){
 const [x,z]=campus.find(row=>row[2]=='Pavilion at Ole Miss')[1][j]
 column(scene,cream,x,11+level(12,288),z,.86,22)
}
const ventress=group(209,6,-.115)
for(const s of [-1,1])box(ventress,0x51565b,0,14,s*3,26,.55,7.7).rotation.x=s*.56
column(ventress,0x95452d,-10,8,5,3.3,16)
column(ventress,cream,-10,16,5,3.5,.6)
column(ventress,0x40474b,-10,20,5,3.65,8,.09)
const unionGroup=group(157,-126,.605)
for(let i=-4;i<=4;i++)column(unionGroup,cream,i*4,6,12,.48,12)
box(unionGroup,cream,0,12,10,36,1,7)
box(unionGroup,0xc3baa6,0,.4,10,37,.8,10)

// Football field and tiered stands
const S=group(165.5,390,-.575)
const turf=canvas(512,1152)
for(let j=0;j<24;j++){
 turf.fillStyle=j<2||j>=22?'#132e53':j%2?'#508644':'#588f48';turf.fillRect(0,j*48,512,48)
 if(j>=2&&j<=22){turf.fillStyle='white';turf.fillRect(0,j*48,512,2)}
}
turf.textAlign='center';turf.fillStyle='white';turf.font='bold italic 68px Georgia'
for(let i=0;i<2;i++){turf.fillText('OLE MISS',256,72);turf.translate(512,1152);turf.rotate(Math.PI)}
turf.fillStyle='#bd2337';turf.font='bold italic 48px Georgia';turf.fillText('Ole Miss',256,590)
mesh(S,new T.PlaneGeometry(49,110),new T.MeshStandardMaterial({map:texture(turf)}),0,.18,0).rotation.x=-Math.PI/2
for(const s of [-1,1]){
 for(let i=0;i<22;i++){
 const m=i%7===0?navy:i%7===1?0xb14041:0xb7bab9
 box(S,m,s*(32+i*2),i*.61+.52,0,2.1,i*1.22+1,136)
 box(S,m,0,i*.43+.5,s*(69+i*1.5),100,1+i*.86,1.55)
 }
 box(S,0x913f2a,s*76,13,0,4,26,136)
 box(S,cream,s*73,29,0,12,7,98)
 box(S,navy,s*66.9,29,0,.4,4,96)
 box(S,0xe2b831,0,1.7,s*55,.17,3.4,.17)
 box(S,0xe2b831,0,3.4,s*55,6,.18,.18)
 for(const x of [-3,3])box(S,0xe2b831,x,7,s*55,.15,7,.15)
}
box(S,navy,0,25,-94,42,18,3)
box(S,0xba2836,0,34,-94,43,1,4)
// Sample planted areas from the ground drawing, keeping trunks off the paths.
const mask=ground.getImageData(0,0,4096,4096).data
const trees=[],occupied=new Set()
for(let i=0;i<48000;i++){
 const near=i<6500,x=near?random()*660-150:random()*2450-1250,z=near?random()*450-215:random()*2300-980
 const tone=mask[4*(Math.floor((z+1250)*scale)*4096+Math.floor((x+1400)*scale))]
 if(![146,132,97].includes(tone)||Math.abs(z-8-x*.11)<27&&x>-40&&x<78||x>-33&&x<14&&Math.abs(z-5)<34)continue
 if(tone==146&&random()<.86||tone==132&&random()<.41)continue
 const id=Math.floor(x/10)+1000*Math.floor(z/10)
 if(occupied.has(id))continue
 occupied.add(id)
 const r=3.4+random()*3.6
 trees.push([x,z,r])
 const shade=ground.createRadialGradient(x,z,0,x,z,r*1.6)
 shade.addColorStop(0,'#14200992');shade.addColorStop(1,'#25301900')
 ground.fillStyle=shade;ground.fillRect(x-2*r,z-2*r,4*r,4*r)
}
const dummy=new T.Object3D()
function instances(g,count,generate){
 const mat=new T.MeshStandardMaterial({roughness:1})
 if(g===crown){
 mat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 leafPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n leafPos=position;')
 shader.fragmentShader='varying vec3 leafPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 q=leafPos*32.;
 float light=sin(q.x+sin(q.z*3.))*sin(q.y+cos(q.x*2.))+cos(q.z*1.8+q.y)*sin(q.x*.4);
 diffuseColor.rgb *= 0.91 + light*0.27 + leafPos.y*0.17;
 `)
 }
 }
 const set=new T.InstancedMesh(g,mat,count)
 for(let i=0;i<count;i++){
 const [x,y,z,w,h,d,color]=generate(i)
 dummy.position.set(x,y,z);dummy.rotation.y=random()*tau;dummy.scale.set(w,h,d);dummy.updateMatrix()
 set.setMatrixAt(i,dummy.matrix);set.setColorAt(i,new T.Color(color))
 }
 scene.add(set);set.castShadow=set.receiveShadow=true
}
instances(new T.CylinderGeometry(.23,.49,1,7),trees.length,i=>{
 const [x,z,r]=trees[i];return [x,level(x,z)+r*.82,z,1,r*1.64,1,0x5b4836]
})
const crown=new T.IcosahedronGeometry(1,1),v=crown.attributes.position
for(let i=0;i<v.count;i++){
 const q=new T.Vector3().fromBufferAttribute(v,i)
 q.multiplyScalar(1+.13*Math.sin(q.x*23+q.y*12+q.z*7));v.setXYZ(i,q.x,q.y,q.z)
}
instances(crown,trees.length*6,i=>{
 const [x,z,r]=trees[Math.floor(i/6)],a=i%6*tau/5,d=i%6?r*.55:0,size=r*(.56+random()*.24)
 return [x+Math.sin(a)*d,level(x,z)+r*(i%6?1.52+random()*.42:2.22),z+Math.cos(a)*d,size,size*1.1,size,[0x476623,0x53752f,0x658237,0x395e2d,0x799443][Math.floor(random()*5)]]
})
const grain=canvas(512)
const pixels=grain.createImageData(512,512)
for(let i=0;i<pixels.data.length;i+=4){
 const value=165+random()*90
 pixels.data.set([value,value,value,255],i)
}
grain.putImageData(pixels,0,0)
const detail=texture(grain)
detail.repeat.setScalar(128)
const lawn=mesh(scene,groundMesh(),new T.MeshStandardMaterial({map:texture(ground),aoMap:detail,aoMapIntensity:.25}),0,0,150)
lawn.geometry.setAttribute("uv1",lawn.geometry.attributes.uv);lawn.rotation.x=-Math.PI/2;lawn.castShadow=false
// Local lawn and the paths around University Circle.
const park=new T.Group();scene.add(park)
const patch=new T.PlaneGeometry(91,82,220,200).rotateX(-Math.PI/2)
tileUv(patch,2.51)
meadow.displacementMap=load('grass_ground_disp');meadow.displacementScale=.025
mesh(park,patch,meadow,0,.024,0).castShadow=false
function ribbon(r,width,y,m,offset=0){
 const pos=[],uv=[]
 let dist=0
 for(let i=0;i<r.length;i++){
 const [x,z]=r[i],[a,b]=r[Math.max(i-1,0)],[c,d]=r[Math.min(r.length-1,i+1)]
 const len=Math.hypot(c-a,d-b)||1
 dist+=Math.hypot(x-a,z-b)
 for(const s of [-1,1]){
 const t=width*s/2+offset
 pos.push(x+(d-b)*t/len,level(x,z)+y,z-(c-a)*t/len);uv.push((s+1)*width/5,dist/2.5)
 }
 }
 const g=new T.BufferGeometry(),idx=[]
 for(let i=2;i<pos.length/3;i+=2)idx.push(i-2,i,i+1,i-2,i+1,i-1)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 m.side=T.DoubleSide;batch(g,m)
}
for(const [k,r,n,h] of campus)if(k==='r'&&r.length>1&&r.some(([x,z])=>Math.hypot(x,z)<550)){
 const walk=/footway|path|steps|pedestrian|cycleway/.test(h),w=walk?2.05:h=='service'?4.4:/primary|secondary/.test(h)?11:7
 const points=[]
 for(let i=1;i<r.length;i++){
 const [x,z]=r[i-1],[X,Z]=r[i],count=Math.ceil(Math.hypot(X-x,Z-z)/3)
 for(let j=0;j<count;j++)points.push([x+(X-x)*j/count,z+(Z-z)*j/count])
 }
 points.push(r.at(-1))
 if(points.length<2)continue
 ribbon(points,w,walk?.108:.081,walk?cement:paving)
 if(!walk)for(let s of [-1,1])ribbon(points,.23,.151,cement,s*w*.5)
}
for(const [m,gs] of batches){const o=mesh(scene,mergeGeometries(gs),m);o.castShadow=false}
batches.clear()
ribbon([[11,7.8],[14.6,8.2]],16.7,.127,cement)
ribbon([[21.55,9.2],[42,11.45],[48,12.1]],3.7,.146,cement)
for(const [m,gs] of batches)mesh(park,mergeGeometries(gs),m)
batches.clear()
const iron=0x24292a
for(const s of [-1,1]){
 const x=23,z=9+s*9
 column(park,iron,x,2.44,z,.086,4.8,.058)
 for(const [y,r,h] of [[.43,.18,.83],[.87,.14,.12],[4.63,.18,.25],[5.4,.23,.13]])column(park,iron,x,y,z,r,h)
 mesh(park,new T.SphereGeometry(.34,14,9),0xffefd1,x,5,z)
 for(const t of [-1,1]){
 const a=s*8.15
 column(L,iron,a,.92+t*.45,10-t*1.14,.037,1.01)
 }
 box(L,iron,s*8.15,1.47,10,.08,.082,3.03).rotation.x=.41
 const bz=9+s*4.6
 for(let i=0;i<5;i++)box(park,0x633e26,30+i*.12,.56,bz,.105,.075,2.1)
 for(let i=0;i<4;i++)box(park,0x633e26,30.52+i*.025,.7+i*.115,bz,.08,.09,2.1)
 for(const t of [-1,1])box(park,iron,30.23,.32,bz+t*.77,.45,.53,.085)
 for(let j=0;j<5;j++)mesh(park,new T.TorusGeometry(.38,.029,6,20,Math.PI),iron,12+j, .67,32).rotation.y=Math.PI/2
}
for(let j=0;j<5;j++)for(const s of [-1,1])column(park,iron,12+j,.36,32+s*.38,.029,.62)
const board=canvas(512,192)
board.fillStyle='#112842';board.fillRect(0,0,512,192);board.fillStyle='#fff8e9';board.textAlign='center'
board.font='54px Georgia';board.fillText('The Lyceum',256,96);board.font='21px Georgia';board.fillText('UNIVERSITY OF MISSISSIPPI',256,145)
mesh(park,new T.PlaneGeometry(2.3,.86),new T.MeshStandardMaterial({map:texture(board)}),12,1.18,-4).rotation.y=1.45
for(const z of [-5,-3])column(park,iron,12,.8,z,.045,1.58)
consolidate(park)

for(const g of [S,unionGroup,arenaGroup,ventress])g.position.y=level(g.position.x,g.position.z)
consolidate(S);consolidate(arenaGroup);consolidate(unionGroup);consolidate(ventress)
const views=[
 ['The Lyceum',5,8,7,48,2.1,23],
 ['Campus overview',0,0,110,225,1130,600],
 ['The Circle',95,0,15,243,111,109],
 ['The Grove',300,2,-30,417,145,103],
 ['Student Union',149,5,-158,237,83,-32],
 ['J.D. Williams Library',-128,5,10,-63,72,115],
 ['Vaught-Hemingway Stadium',165,9,390,361,165,575],
 ['The Pavilion',12,10,286,64,107,108],
 ['Lyceum aerial',-5,6,4,68,56,-32]
]
const select=document.querySelector('#places'),heading=document.querySelector('#title')
views.forEach(([name],i)=>select.add(new Option(name,i)))
let flight,frame,shadowSize=0
function draw(){
 frame=0
 if(flight){
 const t=Math.min(1,(performance.now()-flight.start)/1300),p=t*t*(3-2*t)
 camera.position.lerpVectors(flight.a,flight.b,p);camera.position.y+=Math.sin(Math.PI*t)*flight.lift
 controls.target.lerpVectors(flight.c,flight.d,p);controls.update()
 if(t===1)flight=null;else request()
 }
 const size=Math.max(95,controls.getDistance()*.95)
 if(!shadowSize||sun.target.position.distanceTo(controls.target)>size*.24||Math.abs(size-shadowSize)>size*.32){
 shadowSize=size;sun.target.position.copy(controls.target)
 sun.position.copy(controls.target).add(new T.Vector3(520,710,320))
 const c=sun.shadow.camera
 Object.assign(c,{left:-size,right:size,top:size,bottom:-size,near:.5,far:3600});c.updateProjectionMatrix()
 renderer.shadowMap.needsUpdate=true
 }
 renderer.render(scene,camera)
}
function request(){if(!frame)frame=requestAnimationFrame(draw)}
function visit(i,instant=false){
 const [name,x,y,z,u,v,w]=views[i],b=new T.Vector3(u,v,w),d=new T.Vector3(x,y,z)
 b.y+=level(x,z);d.y+=level(x,z);select.value=i;heading.textContent=name
 if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){
 flight=null;camera.position.copy(b);controls.target.copy(d);controls.update()
 }else flight={a:camera.position.clone(),b,c:controls.target.clone(),d,start:performance.now(),lift:controls.target.distanceTo(d)*.33}
 request()
}
controls.addEventListener('change',request)
controls.addEventListener('start',()=>flight=null)
select.onchange=()=>visit(+select.value)
document.querySelector('#home').onclick=()=>visit(0)
for(const [id,k] of [['plus',.7],['minus',1.4]])document.getElementById(id).onclick=()=>{
 flight=null;camera.position.sub(controls.target).multiplyScalar(k).add(controls.target);controls.update()
}
if(matchMedia('(pointer: coarse)').matches)document.querySelector('#hint').textContent='Drag to orbit · Pinch to zoom · Two fingers to pan'
function resize(){
 camera.zoom=Math.min(1,innerWidth/innerHeight*1.04);
 renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();request()
}
window.onresize=resize;resize();visit(0,true)
document.querySelector('#loading').remove();Promise.all(pending).then(()=>{requestAnimationFrame(()=>{draw();document.body.dataset.ready='ok'})})
