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



const geometry = new THREE.PlaneGeometry(2,2);

const matrial = new THREE.ShaderMaterial({uniforms :
    {time : {value: 0.0},

    aspect : { value : container.clientWidth / container.clientHeight},
    cam_postion : {value : new THREE.Vector3()},
    rott_camera : {value : new THREE.Matrix3()},
    tanfo : {value : Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))}
},

    depthTest : false,
    depthWrite : false,

    vertexShader: `varying vec2 vertees;
    void main() {vertees = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);}
    `,

    fragmentShader: ` varying vec2 vertees ;
    uniform float time;
    uniform float aspect;
    uniform vec3 cam_postion;
    uniform mat3 rott_camera;
    uniform float tanfo;
    const float planet = 5.0;

    const vec3 sunnny = vec3(-0.8,0.35,0.5);
    float hashfunc(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y +p.z));}

    float noise_func(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hashfunc(i);
    float b = hashfunc(i + vec3(1.0,0.0,0.0));
    float c = hashfunc(i + vec3(0.0,1.0,0.0));

    float d = hashfunc(i + vec3(1.0, 1.0, 0.0));

    float e = hashfunc(i + vec3(0.0, 0.0, 1.0));
    float g = hashfunc(i + vec3(1.0, 0.0, 1.0));
    float h = hashfunc(i + vec3(0.0, 1.0, 1.0));
    float k = hashfunc(i + vec3(1.0, 1.0, 1.0));
    return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
     mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
        
    }

    vec3 stars(vec3 d){
    vec3 p = d * 80.0;
    vec3 id = floor(p);
    vec3 f = fract(p);
    float h =  hashfunc(id);

    if (h < 0.98) return vec3(0.0);
    vec3 c = vec3(hashfunc(id + 1.7), hashfunc(id + 3.1), hashfunc(id + 5.3));

    float s = smoothstep(0.16, 0.0, length(f - c)) * (h - 0.98) / 0.02;
    return vec3(0.8,0.85,1.0) * s;


    }



    void main() {
    vec2 uv = vertees * 2.0 - 1.0;
    uv.x *= aspect;
    vec3 rd = normalize(rott_camera * vec3(uv * tanfo, -1.0));
    vec3 ro = cam_postion;

    vec3 sun = normalize(sunnny);

    
    float b = dot(ro, rd);
    float c = dot(ro, ro) - planet * planet;
    float disc = b * b - c;

    vec3 col = vec3(0.0);

    if (disc > 0.0 && b < 0.0) {float t = -b - sqrt(disc);
    vec3 p = ro + rd * t;
        vec3 n = normalize(p);

    float wt = time * 0.08;
        vec3 ripple_effct = vec3(noise_func(p * 2.5 + wt),
            noise_func(p * 2.5 + 17.0 - wt),
            noise_func(p * 2.5 + 31.0 + wt)) - 0.5;
        vec3 swell = vec3(
                    noise_func(p * 0.7 + wt * 0.5),
                    noise_func(p * 0.7 + 11.0 + wt * 0.5),
                    noise_func(p * 0.7 + 23.0 - wt * 0.5)) - 0.5;
        vec3 nw = normalize(n + 0.30 * ripple_effct + 0.55 * swell);

                
        float differnce = max(dot(nw, sun), 0.0);
        float day = smoothstep(-0.1, 0.25, dot(n, sun)); 

        vec3 water = vec3(0.04, 0.10, 0.14);
        vec3 lighted = water * (0.06 + 1.8 * differnce);

               
        vec3 refl = reflect(rd, nw);
        float spec = pow(max(dot(refl, sun), 0.0), 60.0);
        lighted += vec3(1.0, 0.85, 0.6) * spec * 1.2 * day;

        float fesss = pow(1.0 - max(dot(nw, -rd), 0.0), 4.0);
        lighted += vec3(0.25, 0.45, 0.65) * fesss * 0.5 * (0.15 + day);

        col = lighted;} 
        else {col += stars(rd);}

          
        float dist = length(cross(ro, rd));          
        vec3 q = ro + rd * max(-b, 0.0);             
    float light_side = clamp(dot(normalize(q), sun) * 0.5 + 0.5, 0.0, 1.0);
        float glow_side = exp(-abs(dist - planet) * 2.5) * step(planet, dist);
        col += vec3(0.3, 0.5, 0.8) * glow_side * light_side * 0.35;

        col = 1.0 - exp(-col * 1.2);
        col = pow(col, vec3(1.0 / 2.2));

        gl_FragColor = vec4(col, 1.0);
        }
    `
});

const surface = new THREE.Mesh(geometry, matrial);
surface.frustumCulled = false;
scene.add(surface);

const ticktick = new THREE.Clock();

function animate() {requestAnimationFrame(animate);
    controls.update();
    camera.updateMatrixWorld();
    matrial.uniforms.time.value = ticktick.getElapsedTime();
    matrial.uniforms.cam_postion.value.copy(camera.position);
    matrial.uniforms.rott_camera.value.setFromMatrix4(camera.matrixWorld);
    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    matrial.uniforms.aspect.value = camera.aspect;
});
    
    
    
    
    







