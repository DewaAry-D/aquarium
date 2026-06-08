// ==========================================
// KONFIGURASI UTAMA (BACKEND)
// ==========================================
const BACKEND_URL = 'http://localhost:3000';

// ==========================================
// 1. INISIALISASI THREE.JS
// ==========================================
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0a1e3f, 0.0015);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 250; 

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});


function getScreenBoundaryX(zDepth) {
    const distance = camera.position.z - zDepth;
    const vFov = (camera.fov * Math.PI) / 180; 
    const visibleHeight = 2 * Math.tan(vFov / 2) * distance; 
    const visibleWidth = visibleHeight * camera.aspect; 
    return (visibleWidth / 2) + 60; 
}

const fishesArray = [];
const textureLoader = new THREE.TextureLoader();

function addFishToAquarium(imageUrl, creatorName, facingDirection = 'right') {
    textureLoader.load(BACKEND_URL + imageUrl, (texture) => {
        const material = new THREE.MeshBasicMaterial({ 
            map: texture, 
            transparent: true, 
            side: THREE.DoubleSide,
            depthWrite: false 
        });

        const aspect = texture.image.width / texture.image.height;
        const size = 60; 
        const width = size * aspect;
        
        const geometry = new THREE.PlaneGeometry(width, size, 15, 15);
        
        const positions = geometry.attributes.position;
        const tailFactors = new Float32Array(positions.count);
        
        for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i);
            const y = positions.getY(i);
            
            let factor = 0;
            if (facingDirection === 'left') {
                factor = (x + (width/2)) / width;
            } else if (facingDirection === 'up') {
                factor = ((size/2) - y) / size;
            } else {
                factor = ((width/2) - x) / width;
            }
            
            tailFactors[i] = Math.pow(factor, 1.5); 
        }
        
        geometry.setAttribute('tailFactor', new THREE.BufferAttribute(tailFactors, 1));

        const fishMesh = new THREE.Mesh(geometry, material);

        let baseScaleX = 1;
        let baseRotationZ = 0;
        
        if (facingDirection === 'left') {
            baseScaleX = -1; 
        } else if (facingDirection === 'up') {
            baseRotationZ = -Math.PI / 2; 
        }

        let swimDirection = (Math.random() > 0.5) ? 1 : -1;

        fishMesh.position.z = (Math.random() * 150) - 50; 
        const dynamicSpawnX = getScreenBoundaryX(fishMesh.position.z);
        
        fishMesh.position.x = (swimDirection === 1) ? -dynamicSpawnX : dynamicSpawnX;
        fishMesh.position.y = (Math.random() * 160) - 80; 
        
        fishMesh.scale.set(baseScaleX * swimDirection, 1, 1);
        fishMesh.rotation.z = baseRotationZ;

        fishMesh.userData = {
            swimDirection: swimDirection,
            baseScaleX: baseScaleX,
            baseRotationZ: baseRotationZ,
            baseSpeed: Math.random() * 0.5 + 0.3,
            burstStrength: Math.random() * 2.0 + 1.0,
            swimRhythm: Math.random() * 0.05 + 0.02,
            wanderSpeed: Math.random() * 0.02 + 0.01,
            time: Math.random() * 100,
            wanderTime: Math.random() * 100
        };

        scene.add(fishMesh);
        fishesArray.push(fishMesh);
    });
}


function animate() {
    requestAnimationFrame(animate);

    fishesArray.forEach(fish => {
        const data = fish.userData;
        data.time += data.swimRhythm;
        data.wanderTime += data.wanderSpeed;

        // 1. Kecepatan Melesat (Burst and Coast)
        const speedBoost = Math.max(0, Math.sin(data.time)) * data.burstStrength;
        const currentSpeed = data.baseSpeed + speedBoost;
        fish.position.x += currentSpeed * data.swimDirection;

        const yMovement = (Math.sin(data.wanderTime) * 0.5) + (Math.cos(data.wanderTime * 0.5) * 0.3);
        fish.position.y += yMovement;

        const targetRotationZ = data.baseRotationZ + (yMovement * 0.1 * data.swimDirection);
        fish.rotation.z += (targetRotationZ - fish.rotation.z) * 0.1;

        const flapSpeed = data.time * 4; 
        const positions = fish.geometry.attributes.position;
        const tailFactors = fish.geometry.attributes.tailFactor;
        
        for (let i = 0; i < positions.count; i++) {
            const factor = tailFactors.getX(i);
            
            const zWave = Math.sin(flapSpeed - factor * 3.0) * (factor * 12.0); 
            positions.setZ(i, zWave);
        }
        positions.needsUpdate = true; 

        const currentBoundaryX = getScreenBoundaryX(fish.position.z);

        if ((data.swimDirection === 1 && fish.position.x > currentBoundaryX) || 
            (data.swimDirection === -1 && fish.position.x < -currentBoundaryX)) {
            
            data.swimDirection = (Math.random() > 0.5) ? 1 : -1;
            fish.position.z = (Math.random() * 150) - 50; 
            fish.position.y = (Math.random() * 160) - 80;
            
            const newSpawnX = getScreenBoundaryX(fish.position.z);
            fish.position.x = (data.swimDirection === 1) ? -newSpawnX : newSpawnX;
            
            fish.scale.x = data.baseScaleX * data.swimDirection;
            data.time = Math.random() * 100;
        }
    });

    renderer.render(scene, camera);
}

animate(); 

const socket = io(BACKEND_URL);

socket.on('new_fish_ready', (data) => {
    console.log("Ikan baru datang!", data);
    addFishToAquarium(data.image_url, data.creator_name, data.facing_direction);
    document.getElementById('status-message').innerText = `Ikan milik ${data.creator_name} telah masuk ke akuarium!`;
});

async function loadExistingFishes() {
    try {
        const response = await fetch(`${BACKEND_URL}/api/fishes`);
        const result = await response.json();

        if (response.ok && result.data) {
            console.log(`Menemukan ${result.data.length} ikan di database.`);
            result.data.forEach(fish => {
                if (fish.processed_image) {
                    addFishToAquarium(fish.processed_image, fish.creator_name, fish.facing_direction);
                }
            });
        }
    } catch (error) {
        console.error("Gagal memuat ikan terdahulu:", error);
    }
}

loadExistingFishes();

const uploadForm = document.getElementById('upload-form');
const statusMessage = document.getElementById('status-message');
const submitBtn = document.getElementById('submit-btn');

uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault(); 

    const creatorName = document.getElementById('creator_name').value;
    const facingDirection = document.getElementById('facing_direction').value; 
    const fileInput = document.getElementById('fish_image');
    
    if (fileInput.files.length === 0) return;

    const formData = new FormData();
    formData.append('creator_name', creatorName);
    formData.append('facing_direction', facingDirection);
    formData.append('fish_image', fileInput.files[0]);

    statusMessage.innerText = "Sedang mengunggah dan memotong latar belakang...";
    submitBtn.disabled = true;

    try {
        const response = await fetch(`${BACKEND_URL}/api/fishes/upload`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            statusMessage.innerText = "Berhasil dikirim! Menunggu AI memproses gambar...";
            uploadForm.reset(); 
        } else {
            statusMessage.innerText = "Gagal: " + result.error;
        }
    } catch (error) {
        console.error("Error saat mengunggah:", error);
        statusMessage.innerText = "Terjadi kesalahan pada jaringan.";
    } finally {
        submitBtn.disabled = false;
    }
});

const toggleBtn = document.getElementById('toggle-ui-btn');
const uiContainer = document.getElementById('ui-container');

toggleBtn.addEventListener('click', () => {
    uiContainer.classList.toggle('hidden');
    
    if (uiContainer.classList.contains('hidden')) {
        toggleBtn.innerText = 'Buka Form';
        toggleBtn.style.backgroundColor = '#2ed573'; 
    } else {
        toggleBtn.innerText = 'Tutup Form';
        toggleBtn.style.backgroundColor = '#ff4757'; 
    }
});