import * as THREE from 'three';


const scene = new THREE.Scene();

const container = document.getElementById('gargantua-preview');
const camera = new THREE.PerspectiveCamera(75,container.clientWidth / container.clientHeight,0.1,1000);

const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});

renderer.setSize(container.clientWidth,container.clientHeight);

renderer
container.appendChild(renderer.domElement);

camera.position.z=4;

const geometry = new THREE.SphereGeometry(1.5,64,64);

const material = new THREE.MeshBasicMaterial({color: 0x000000});

const sphere = new THREE.Mesh(geometry,material);

scene.add(sphere);


const lensGeometry = new THREE.PlaneGeometry(8, 5);

const lensMaterial = new THREE.ShaderMaterial({
    uniforms: {time: { value: 0.0 }},
    transparent: true,
    depthWrite : false,

    vertexShader: `
        varying vec2 vUv;

        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        varying vec2 vUv;
        uniform float time;

        void main() {vec2 uv = vUv - 0.5;
        uv.x *= 1.6;

        uv.y *= 0.35;
        float radius = length(uv);


        float innerRadius = 0.28;
        float outerRadius = 0.48;

        float disk = smoothstep(innerRadius, innerRadius + 0.025, radius)* (1.0 - smoothstep(outerRadius - 0.025, outerRadius, radius));

vec3 color = vec3(1.0, 0.35, 0.05);

gl_FragColor = vec4(color, disk);}
    `,

    side: THREE.DoubleSide
});

const lensSurface = new THREE.Mesh(lensGeometry, lensMaterial);

lensSurface.position.z = 1;

scene.add(lensSurface);



const diskgeometry = new THREE.RingGeometry(1.6, 2.8, 128);

const diskmaterial = new THREE.ShaderMaterial({

    uniforms: {time: { value: 0.0 }},

    vertexShader: `varying vec3 vPosition;

        void main() {vPosition = position;
            gl_Position = projectionMatrix *modelViewMatrix *vec4(position, 1.0);}
    `,

    fragmentShader: `
        varying vec3 vPosition;
        uniform float time;
        void main() {float radius = length(vPosition.xy);
        float angle = atan(vPosition.y,vPosition.x);
        float rotatedangle = angle + time;  
        float wave = sin(rotatedangle * 8.0);
            float t = (radius - 1.6) / (2.8 - 1.6);
            t  += wave * 0.025;
            t = clamp(t,0.0,1.0);

            vec3 innerColor = vec3(1.0, 0.85, 0.55);
            vec3 middleColor = vec3(0.9, 0.35, 0.08);
            vec3 outerColor = vec3(0.18, 0.04, 0.02);

            vec3 color = mix(innerColor,middleColor,smoothstep(0.0, 0.6, t));

            color = mix(color,outerColor,smoothstep(0.6, 1.0, t));

            gl_FragColor = vec4(color, 1.0);
        }
    `,

    side: THREE.DoubleSide
});

const disk = new THREE.Mesh(diskgeometry,diskmaterial);
// scene.add(disk);



// scene.add(lensplane);

disk.rotation.x = Math.PI / 2.5;

renderer.render(scene,camera);

