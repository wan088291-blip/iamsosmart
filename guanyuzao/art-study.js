import * as T from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";

const presets={
  fangyi:[["斜视",[3,1.7,4]],["俯视",[.01,5,.01]],["侧视",[4,.8,0]]],
  cave:[["入口",[0,1.35,4.8]],["看窟顶",[.01,7,.01]],["剖视",[4,4.2,5.4]]],
  landscape:[["正视",[0,1.6,5.3]],["侧视",[5,2.1,1]],["俯视",[.01,6,.01]]],
  relief:[["正视",[0,1.05,4]],["斜视",[3,2.2,2.6]]],
  lighting:[["正面",[0,1.3,5.5]],["斜侧",[3.7,2.6,5]]],
  gallery:[["入场",[0,1.3,5]],["斜侧",[3.3,2.1,4]],["俯视",[.01,6,.01]]]
};
const views={
  cave:"窟室空间为教学简模，壁面色块只表示观察位置。",
  landscape:"三层是读图的空间类比。光线和地形使用简化形状。",
  relief:"教学浮雕使用自制纹样。把光移到一侧，找最先变深的边。",
  lighting:"人物为教学替身。留意光线怎样把一组人从背景中分离出来。",
  gallery:"自制小展厅。比较正面阅读、从侧面靠近和俯视的空间关系。"
};

function printStudy(target) {
  target.innerHTML=`<div class="art-print"><canvas width="576" height="290" role="img" aria-label="三层色版叠印和套准模拟"></canvas><div class="art-print-controls">
    <label>色版层数<input type="range" min="1" max="3" value="3" data-layers></label>
    <label>上层横向偏移<input type="range" min="-25" max="25" value="0" data-offset></label>
  </div><p role="status"></p></div>`;
  const canvas=target.querySelector("canvas");
  const ctx=canvas.getContext("2d");
  const layers=target.querySelector("[data-layers]");
  const offset=target.querySelector("[data-offset]");
  const status=target.querySelector("[role=status]");
  function draw(){
    const n=Number(layers.value),dx=Number(offset.value);
    ctx.globalCompositeOperation="source-over";
    ctx.fillStyle="#eee4c8";ctx.fillRect(0,0,576,290);
    const paths=[
      ["#76a9a1",[[0,217],[87,208],[154,116],[218,192],[281,175],[350,217],[400,212],[450,183],[576,206],[576,290],[0,290]]],
      ["#d5a45f",[[0,237],[101,225],[200,248],[298,206],[402,157],[491,225],[576,199],[576,290],[0,290]]],
      ["#24476a",[[0,256],[102,237],[163,186],[192,222],[232,239],[307,228],[389,203],[401,196],[432,224],[511,234],[576,213],[576,290],[0,290]]]
    ];
    ctx.globalCompositeOperation="multiply";
    for(let i=0;i<n;i++){
      const [color,p]=paths[i];
      ctx.fillStyle=color;ctx.beginPath();
      p.forEach(([x,y],j)=>j?ctx.lineTo(x+(i===n-1?dx:0),y):ctx.moveTo(x+(i===n-1?dx:0),y));
      ctx.closePath();ctx.fill();
      if(i===0) {ctx.beginPath();ctx.arc(429,83,34,0,2*Math.PI);ctx.fill();}
    }
    status.textContent=`已叠印 ${n} 层 · 最上层偏移 ${dx} 像素`;
  }
  layers.addEventListener("input",draw);offset.addEventListener("input",draw);draw();
  return ()=>{layers.removeEventListener("input",draw);offset.removeEventListener("input",draw);};
}

function sceneObjects(scene,mode) {
  const material=(color)=>new T.MeshStandardMaterial({color,roughness:.83});
  function mesh(geometry,color,x,y,z){
    const node=new T.Mesh(geometry,material(color));
    node.position.set(x,y,z);
    scene.add(node);
    return node;
  }
  function box(x,y,z,w,h,d,color){
    return mesh(new T.BoxGeometry(w,h,d),color,x,y,z);
  }
  const stone="#b4a078", floor="#bcb39c";
  if(mode==="cave"){
    box(0,-.08,0,3.1,.16,3.2,floor);
    box(-1.53,.82,0,.12,1.8,3.2,stone);
    box(1.53,.82,0,.12,1.8,3.2,stone);
    box(0,.82,-1.62,3.1,1.8,.14,stone);
    box(-.91,.72,1.57,1.16,1.45,.15,stone);
    box(.91,.72,1.57,1.16,1.45,.15,stone);
    const roof=mesh(new T.CylinderGeometry(1.08,2.14,.5,4), "#aa8967",0,1.99,0);
    roof.rotation.y=Math.PI/4;
    box(-1.43,1.13,0,.06,.57,2.85,"#a45641");
    box(1.43,.87,0,.06,.33,2.82,"#567c79");
    box(0,1,-1.51,1.9,.77,.08,"#b68455");
    box(0,.26,-1.07,1.16,.52,.7,"#776856");
    return;
  }
  if(mode==="landscape"){
    box(0,-.1,.14,4,.12,4,"#b8b6a0");
    const hills=[[0,1.1,-1.2,1.0,2.28,"#7f8e83"],[-.89,.60,-.23,.9,1.2,"#5a7169"],[.75,.27,.92,.88,.58,"#334a44"]];
    for(const [x,y,z,r,h,c] of hills) {
      const ridge=mesh(new T.IcosahedronGeometry(1,1),c,x,y,z);
      ridge.scale.set(r,h*.66,.37);
      ridge.rotation.z=x*.33;
    }
    for(const [x,z,h] of [[.48,1.05,.58],[.75,1.23,.65],[1.08,.91,.47],[-.8,.02,.38]]){
      mesh(new T.CylinderGeometry(.016,.035,h,6),"#4b4030",x,h/2,z);
      mesh(new T.ConeGeometry(h*.25,h*.57,8),"#41594b",x,.8*h,z);
    }
    box(-.65,.01,.68,1.09,.015,.80,"#c4cfbf");
    return;
  }
  if(mode==="relief"){
    box(0,.83,0,2.7,1.6,.24,"#a28562");
    const ring=mesh(new T.TorusGeometry(.39,.055,14,72),"#a98965",-.59,.86,.12);
    ring.rotation.z=-.21;
    for(let i=0;i<7;i++){
      const seam=box(-.25+i*.21,.94-i*.074,.131,.29,.049,.066,"#a3835f");
      seam.rotation.z=-.42;
    }
    const ridge=mesh(new T.IcosahedronGeometry(.45,2),"#ab8a65",.75,.48,.04);
    ridge.scale.set(1,.45,.38);
    return;
  }
  box(0,-.07,0,4.2,.12,3.4,floor);
  box(0,1.02,-1.65,4.2,2.14,.11,mode==="gallery"?"#384b44":"#564130");
  if(mode==="gallery"){
    for(const [x,w,h,color] of [[-1.25,.71,1.32,"#b49a74"],[-.10,1.04,.71,"#2d6082"],[1.12,1.19,.94,"#a0774e"]]){
      box(x,1.18,-1.55,w+.09,h+.09,.09,"#b08955");
      box(x,1.18,-1.49,w,h,.06,color);
    }
    box(0,.23,.38,1.04,.11,.38,"#766049");
  }
  for(const [x,z,h,color] of (mode==="gallery"? [[.74,.93,.87,"#624c3f"]]:[[-1.35,.44,.94,"#a58868"],[-.54,.65,1.19,"#6a322c"],[.19,.15,.81,"#a48956"],[.92,-.32,.94,"#625e47"],[1.48,.27,.83,"#6f5234"]])){
    mesh(new T.CapsuleGeometry(.14,h*.62,7,12),color,x,h*.48,z);
    mesh(new T.SphereGeometry(.138,18,12),"#b69b77",x,h,z);
  }
}

export async function mountArtStudy(target,mode) {
  if(mode==="print")return printStudy(target);
  const buttons=presets[mode];
  const hasLight=mode==="relief" || mode==="lighting";
  target.innerHTML=`<div class="art-3d"><div class="art-3d-frame" data-art-canvas></div><div class="art-3d-controls" aria-label="模型视角">${buttons.map(([label],i)=>`<button type="button" class="art-mini" data-view="${i}" aria-pressed="${i===0}">${label}</button>`).join("")}
    ${hasLight ? '<button class="art-mini" type="button" data-light aria-pressed="false">切到侧光</button>':""}
    ${mode==="fangyi" ? '<button class="art-mini" type="button" data-lid aria-pressed="false">抬起盖子</button>':""}</div><p>${views[mode]??"馆藏 3D 扫描 · 史密森尼国立亚洲艺术博物馆（F1930.54a–b，CC0）。方彝和图中的盉是不同器型。"}</p></div>`;
  const frame=target.querySelector("[data-art-canvas]");
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene();
  scene.background=new T.Color("#e3d4b7");
  const camera=new T.PerspectiveCamera(39,1,.05,40);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.minDistance=1.6;
  controls.maxDistance=10;
  const fill=new T.HemisphereLight("#fff9e7","#685137",2.1);
  const light=new T.DirectionalLight("#fff2ce",2.8);
  light.position.set(1,4,4);
  scene.add(fill,light);
  const focus=[0,mode==="relief"?.82:mode==="cave"?.85:.64,0];
  let resize, drawn=false;
  const draw=()=>{if(drawn)renderer.render(scene,camera);};
  function dispose(){
    resize?.disconnect();
    controls.dispose();
    const materials=new Set(), geometries=new Set(), textures=new Set();
    scene.traverse(obj=>{
      if(obj.geometry)geometries.add(obj.geometry);
      if(!obj.material)return;
      for(const mat of [obj.material].flat()){
        materials.add(mat);
        for(const value of Object.values(mat))if(value?.isTexture)textures.add(value);
      }
    });
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
    for(const t of textures)t.dispose();
    renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }
  try{
    if(mode==="fangyi"){
      const loader=new GLTFLoader();
      const object=new T.Group(), pieces=new T.Group();
      object.add(pieces);
      scene.add(object);
      const parts=await Promise.allSettled(["body","lid"].map(piece=>loader.loadAsync(`./media/art-fangyi-${piece}.glb`)));
      for(const part of parts)if(part.status==="fulfilled")pieces.add(part.value.scene);
      if(parts.some(part=>part.status==="rejected"))throw new Error("A model part failed to load.");
      const lid=parts[1].value.scene;
      const bounds=new T.Box3().setFromObject(object);
      const size=bounds.getSize(new T.Vector3()).length();
      const center=bounds.getCenter(new T.Vector3());
      pieces.position.sub(center);
      object.scale.setScalar(2/size);
      object.position.y=.57;
      object.rotation.y=Math.PI/6;
      target.querySelector("[data-lid]").addEventListener("click",event=>{
        const b=event.currentTarget, open=b.getAttribute("aria-pressed")!=="true";
        lid.position.y=open?size*.26:0;
        b.setAttribute("aria-pressed",String(open));
        b.textContent=open?"合上盖子":"抬起盖子";
        draw();
      });
    }else sceneObjects(scene,mode);
    if(!target.isConnected){dispose();return ()=>{};}
    const canvas=renderer.domElement;
    canvas.tabIndex=0;
    canvas.setAttribute("aria-label","用方向键转动三维模型，也可选择预设视角。");
    frame.append(canvas);
    const setView=i=>{
      camera.position.set(...buttons[i][1]);
      controls.target.set(...focus);
      controls.update();
      for(const button of target.querySelectorAll("[data-view]"))button.setAttribute("aria-pressed",String(Number(button.dataset.view)===i));
      draw();
    };
    canvas.addEventListener("keydown",event=>{
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;
      event.preventDefault();
      const offset=camera.position.clone().sub(controls.target);
      const spherical=new T.Spherical().setFromVector3(offset);
      if(event.key==="ArrowLeft")spherical.theta-=.14;
      if(event.key==="ArrowRight")spherical.theta+=.14;
      if(event.key==="ArrowUp")spherical.phi-=.10;
      if(event.key==="ArrowDown")spherical.phi+=.10;
      spherical.makeSafe();
      camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(spherical));
      controls.update();draw();
    });
    target.querySelectorAll("[data-view]").forEach(button=>button.addEventListener("click",()=>setView(Number(button.dataset.view))));
    target.querySelector("[data-light]")?.addEventListener("click",event=>{
      const b=event.currentTarget, next=b.getAttribute("aria-pressed")!=="true";
      b.setAttribute("aria-pressed",String(next));
      b.textContent=next?"切到正光":"切到侧光";
      light.position.set(...(next?[-4,1.8,.38]:[1,4,4]));
      fill.intensity=next?.39:2.1;
      draw();
    });
    controls.addEventListener("change",draw);
    function fit(){
      const {width,height}=frame.getBoundingClientRect();
      if(!width||!height)return;
      camera.aspect=width/height;camera.updateProjectionMatrix();
      renderer.setSize(width,height,false);drawn=true;draw();
    }
    setView(0);
    resize=new ResizeObserver(fit);
    resize.observe(frame);
    fit();
    return dispose;
  } catch(error) {
    dispose();
    throw error;
  }
}
