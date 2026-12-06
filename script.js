import * as THREE from 'three';

import {OrbitControls} from 'three/examples/jsm/Addons.js';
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

    depthTest : false,
    depthWrite: false,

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

    const float diskIn = 3.0;
    const float diskOut = 11.0;
    float hash21(vec2 p) {
    p = fract(p * vec2(123.34,456.21));
    p += dot(p,p + 45.32);
    return fract(p.x * p.y); 
    }

    float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));}

    float noise(vec2 p) {vec2 i = floor(p);
    vec2 f = fract(p);
    f = f*f*(3.0 - 2.0 * f);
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

    vec3 innercolor = vec3(1.0,0.85,0.55);
    vec3 middlecolor = vec3(0.9,0.35,0.08);
    vec3 outercolor = vec3(0.18,0.04,0.02);

    vec3 col = vec3(0.0);
    float trans = 1.0;
    bool captured  = false;
     
    for (int i = 0; i < 300;i++) {float r = length(pos);
    if (r<1.0) {captured = true; break;}
    float dt = clamp(0.03 * r,0.015,0.6);
    vel += -1.5 * h2 * pos / (r*r*r*r*r) * dt;
    vel = normalize(vel);


    vec3 old = pos;
    pos += vel * dt;

    if (old.y * pos.y < 0.0) {float f = old.y / (old.y - pos.y);
    vec3 hit = mix(old, pos, f);
    float rr = length(hit.xz);

    if (rr > diskIn && rr < diskOut) {float t = (rr - diskIn) / (diskOut - diskIn);
    float a = -time * 0.8 / pow(rr,1.5);
    vec2 q = vec2(cos(a) * hit.x - sin(a) * hit.z,
    sin(a) * hit.x + cos(a) * hit.z);

    float n = noise(q*1.8) * 0.6+ noise(q * 5.0) * 0.4;
    float bands = 0.8 + 0.4  * noise(vec2(rr* 9.0,3.7));

    vec3 color = mix(innercolor , middlecolor , smoothstep(0.0,0.6,t));
    color = mix(color, outercolor, smoothstep(0.6,1.0,t));

    float radial = pow(1.0 - t,2.0)  * smoothstep(0.0,0.05,t);
    float intensity = radial * (0.4 + 1.2 * n) * bands * 3.0;

    vec3 tangent = normalize(vec3(-hit.z,0.0,hit.x));
    float d  = dot(tangent, -vel);
    float dop = clamp(1.0 + 0.55 * d, 0.3, 1.8);
    intensity *= dop * dop;
   
    col += trans * color * intensity;
    trans *= 1.0 - clamp(intensity * 0.5, 0.0, 0.97);

    }

    }

    if (trans < 0.02) break;
    if (dot(pos, vel) > 0.0 && dot(pos, pos) > 1600.0) break;

    }
    if (!captured) {
               
                float ring = exp(-(b - 2.6) * 8.0) * step(2.6, b);
                col += trans * vec3(1.0, 0.85, 0.6) * ring * 0.9;
                col += trans * starfield(vel);

               
          }
    col = 1.0 - exp(-col * 1.1);
    col = pow(col, vec3(1.0 / 2.2));

    gl_FragColor = vec4(col, 1.0);
}

`,
        
});



const lensSurface = new THREE.Mesh(lensGeometry, lensMaterial);
lensSurface.frustumCulled = false; 
scene.add(lensSurface);

const clock = new THREE.Clock();

function animate() {requestAnimationFrame(animate);

    controls.update();
    camera.updateMatrixWorld();
    lensMaterial.uniforms.time.value = clock.getElapsedTime();
    lensMaterial.uniforms.camPos.value.copy(camera.position);
    lensMaterial.uniforms.camRot.value.setFromMatrix4(camera.matrixWorld);

    renderer.render(scene, camera);
}


animate();

window.addEventListener('resize', () => {camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    lensMaterial.uniforms.aspect.value = camera.aspect;
});





