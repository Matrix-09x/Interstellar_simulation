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
},

    depthTest : false,
    depthWrite : false,

    vertexShader: `varying vec2 vUv;
    void main() {vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);}
    `,

    fragmentShader: ` 
    varying vec2 vUv ;
    uniform float time;
    uniform float aspect;
    uniform vec3 camPos;
    uniform mat3 camRot;
    uniform float tanHalfFov;
    const float planetR = 5.0;

    const vec3 sunDir = vec3(-0.8,0.35,0.5);
    float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y +p.z));
    }

    float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash31(i);
    float b = hash31(i + vec3(1.0,0.0,0.0));
    float c = hash31(i + vec3(0.0,1.0,0.0));
    float d = hash31(i + vec3(1.0, 1.0, 0.0));
    float e = hash31(i + vec3(0.0, 0.0, 1.0));
    float g = hash31(i + vec3(1.0, 0.0, 1.0));
    float h = hash31(i + vec3(0.0, 1.0, 1.0));
    float k = hash31(i + vec3(1.0, 1.0, 1.0));
    return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
     mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
        
    }

    vec3 starfield(vec3 d){
    vec3 p = d * 80.0;
    vec3 id = floor(p);
    vec3 f = fract(p);
    float h =  hash31(id);

    if (h < 0.98) return vec3(0.0);
    vec3 c = vec3(hash31(id + 1.7), hash31(id + 3.1), hash31(id + 5.3));
    float s = smoothstep(0.16, 0.0, length(f - c)) * (h - 0.98) / 0.02;
    return vec3(0.8,0.85,1.0) * s;
    }

    void main() {
    vec2 uv = vUv * 2.0 - 1.0;
    uv.x *= aspect;
    vec3 rd = normalize(camRot * vec3(uv * tanHalfFov, -1.0));
    vec3 ro = camPos;
    vec3 sun = normalize(sunDir);

    
    float b = dot(ro, rd);
    float c = dot(ro, ro) - planetR * planetR;
    float disc = b * b - c;

    vec3 col = vec3(0.0);

    if (disc > 0.0 && b < 0.0) {float t = -b - sqrt(disc);
        vec3 p = ro + rd * t;
        vec3 n = normalize(p);

        float wt = time * 0.08;
        vec3 ripple = vec3(noise3(p * 2.5 + wt),
            noise3(p * 2.5 + 17.0 - wt),
            noise3(p * 2.5 + 31.0 + wt)) - 0.5;
        vec3 swell = vec3(
                    noise3(p * 0.7 + wt * 0.5),
                    noise3(p * 0.7 + 11.0 + wt * 0.5),
                    noise3(p * 0.7 + 23.0 - wt * 0.5)) - 0.5;
        vec3 nw = normalize(n + 0.30 * ripple + 0.55 * swell);

                
        float diff = max(dot(nw, sun), 0.0);
        float day = smoothstep(-0.1, 0.25, dot(n, sun)); 

        vec3 water = vec3(0.04, 0.10, 0.14);
        vec3 lit = water * (0.06 + 1.8 * diff);

               
        vec3 refl = reflect(rd, nw);
        float spec = pow(max(dot(refl, sun), 0.0), 60.0);
        lit += vec3(1.0, 0.85, 0.6) * spec * 1.2 * day;

        float fres = pow(1.0 - max(dot(nw, -rd), 0.0), 4.0);
        lit += vec3(0.25, 0.45, 0.65) * fres * 0.5 * (0.15 + day);

        col = lit;} 
        else {col += starfield(rd);}

          
        float dist = length(cross(ro, rd));          
        vec3 q = ro + rd * max(-b, 0.0);             
        float litSide = clamp(dot(normalize(q), sun) * 0.5 + 0.5, 0.0, 1.0);
        float glow = exp(-abs(dist - planetR) * 2.5) * step(planetR, dist);
        col += vec3(0.3, 0.5, 0.8) * glow * litSide * 0.35;

        col = 1.0 - exp(-col * 1.2);
        col = pow(col, vec3(1.0 / 2.2));

        gl_FragColor = vec4(col, 1.0);
        }
    `
});

const millerSurface = new THREE.Mesh(millerGeometry, millerMaterial);
millerSurface.frustumCulled = false;
scene.add(millerSurface);


const clock = new THREE.Clock();

function animate() {requestAnimationFrame(animate);
    controls.update();
    camera.updateMatrixWorld();
    millerMaterial.uniforms.time.value = clock.getElapsedTime();
    millerMaterial.uniforms.camPos.value.copy(camera.position);
    millerMaterial.uniforms.camRot.value.setFromMatrix4(camera.matrixWorld);
    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    millerMaterial.uniforms.aspect.value = camera.aspect;
});
    
    
    
    
    







