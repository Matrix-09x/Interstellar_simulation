import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();

const container = document.getElementById('miller-preview');
const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
container.appendChild(renderer.domElement);

camera.position.set(0, 3.0, 16);
camera.lookAt(0, 0, 0);


const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 8;
controls.maxDistance = 40;



const millerGeometry = new THREE.PlaneGeometry(2,2);

const millerMaterial = new THREE.ShaderMaterial({uniforms :
    {time : {value: 0.0},

    aspect : { value : container.clientWidth / container.clientHeight},
    camPos : {value : new THREE.Vector3()},
    camRot : {value : new THREE.Matrix3()},
    tanHalfFov : {value : Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))}
}
})








