import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export async function buildViewer(frame, spec, signal) {
  const renderer = new T.WebGLRenderer({ antialias:true, alpha:false, powerPreference:"low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  const scene = new T.Scene();
  scene.background = new T.Color("#e9dfc8");
  const camera = new T.PerspectiveCamera(36,1,.05,150);
  const controls = new OrbitControls(camera,renderer.domElement);
  controls.enableDamping = false;
  controls.minDistance = .95;
  controls.maxDistance = 13;
  const fill = new T.HemisphereLight("#fff7e6","#806b53",2.38);
  const sun = new T.DirectionalLight("#fff1d7",2.15);
  sun.position.set(3,5,3);
  const spot = new T.SpotLight("#ffc083",0,9,.35,.65);
  spot.position.set(-1.15,1.65,-.9);
  spot.target.position.set(-.18,.84,-.42);
  scene.add(fill,sun,spot,spot.target);
  let asset;
  try {
    asset = await new GLTFLoader().loadAsync(spec.model);
  } catch (error) {
    controls.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
  const model = asset.scene;
  const white = new T.MeshStandardMaterial({color:"#efecdf",roughness:.88,side:T.DoubleSide});
  const originals = new Map();
  model.traverse(obj => {if (obj.isMesh) originals.set(obj,obj.material);});
  scene.add(model);
  const chair = model.getObjectByName("Chair");
  const chairHome = chair?.position.clone();
  const center = (spec.mode==="vessel") ? [0,.71,0] : [0,.86,-.12];
  const positions = spec.mode==="vessel" ? {main:[2.6,1.8,3.1], top:[.15,4,.015], side:[3.5,.88,.06]} :
    {main:[4.2,3.1,5.6], top:[0,6.45,.075], side:[4.58,1.5,3.2]};

  function draw() {renderer.render(scene,camera);}
  function chooseCamera(name) {
    camera.position.set(...positions[name]);
    controls.target.set(...center);
    controls.update();
    draw();
  }
  function setViewport() {
    const {width,height} = frame.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width,height,false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    draw();
  }
  function setState(state) {
    if (spec.mode==="material") {
      for (const [obj,mat] of originals) obj.material = state===0 ? white : mat;
    }
    if (spec.mode==="light") {
      fill.intensity = state===0 ? 2.38 : .69;
      sun.intensity = state===0 ? 2.15 : .42;
      spot.intensity = state===0 ? 0 : 22;
    }
    if (spec.mode==="path" && chairHome) {
      chair.position.copy(chairHome);
      if (state===0) { chair.position.x += .52; chair.position.z += .7; }
    }
    if (spec.mode==="vessel") chooseCamera(["main","top","side"][state]);
    draw();
  }
  function dispose() {
    observer?.disconnect();
    controls.dispose();
    const materials = new Set();
    for (const [obj,mat] of originals) {obj.geometry.dispose(); materials.add(mat);}
    for (const mat of materials) mat.dispose();
    white.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }
  let observer;
  if (signal.aborted) {dispose(); return null;}
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label","可旋转三维模型。用方向键旋转，用加号和减号缩放。");
  canvas.addEventListener("keydown",event => {
    const offset = camera.position.clone().sub(controls.target);
    const direction = {ArrowLeft:1,ArrowRight:-1,ArrowUp:1,ArrowDown:-1}[event.key];
    if (direction) {
      const axis = ["ArrowLeft","ArrowRight"].includes(event.key) ? new T.Vector3(0,1,0) : new T.Vector3(1,0,0);
      offset.applyAxisAngle(axis,direction*.15);
    } else if (event.key==="+" || event.key==="=") offset.multiplyScalar(.9);
    else if (event.key==="-") offset.multiplyScalar(1.1);
    else return;
    event.preventDefault();
    camera.position.copy(controls.target).add(offset);
    controls.update();
    draw();
  });
  frame.append(canvas);
  controls.addEventListener("change",draw);
  observer = new ResizeObserver(setViewport);
  observer.observe(frame);
  chooseCamera(spec.mode==="path" ? "top" : "main");
  setState(0);
  setViewport();
  return {setState,chooseCamera,dispose};
}
