import * as THREE from 'three';

import { OrbitControls, ThreeMFLoader } from 'three/examples/jsm/Addons.js';
const scene = new THREE.Scene();

const container = document.getElementById('gargantua-preview');
const camera = new THREE.PerspectiveCamera(45,container.clientWidth / container.clientHeight,0.1,1000);

const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});

renderer.setSize(container.clientWidth,container.clientHeight);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

container.appendChild(renderer.domElement);

camera.position.set(0,2.0,20);
camera.lookAt(0,0,0);

const controls = new OrbitControls(camera,renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 8;
controls.maxDistance = 60;


const lensGeometry = new THREE.PlaneGeometry(2,2);

const lensMaterial = new THREE.ShaderMaterial({
    uniforms  : {time : {value: 0.0},
    aspect: { value: container.clientWidth / container.clientHeight },
    camPos: { value: new THREE.Vector3() },

    camRot: { value: new THREE.Matrix3() },
    tanHalfFov: { value: Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) }},

    vertexShader:` varying vec2 vUv;
    void main() {vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
    }
    `,
    fragmentShader: `varying vec2 vUv;
    uniform float time;
    uniform float aspect;
    uniform vec3 camPos;
    uniform mat3 camRot;
    uniform float tanHalfFov;
    float hash21(vec2 p) {
    p = fract(p * vec2(123.34,456.21));
    p += dot(p,p + 45.32);
    return fract(p.x * p.y); 
    }

    float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));}

    float noise(vec2,p) {vec2 i = floor(p);
    vec2 f = fract(p);
    f = f+f * (3.0-2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);}

    vec3 starfield(vec3 d) {
    vec3 p = d * 80.0;
    vec3 id = floor(p);
    vec3 f = fract(p);
    float h = hash31(id);
    if (h < 0.975) return vec3(0.0);
    vec3 c = vec3(hash31(id + 1.7), hash31(id + 3.1), hash31(id + 5.3));
    float dist = length(f - c);
    float s = smoothstep(0.18, 0.0, dist) * (h - 0.975) / 0.025;
    vec3 tint = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), hash31(id + 9.1));
    return tint * s * 1.5;
}

    void main() {vec2 uv = vUv * 2.0 - 1.0;
    uv.x *= aspect;
    vec3 rd = normalize(camRot * vec3(uv * tanHalfFov, -1.0));
    vec3 pos = camPos;
    vec3 vel  = rd;
    vec3 hv = cross(pos,vel);
    float h2 = dot(hv,hv);
    float b = sqrt(h2);

    }

`,
        
});


