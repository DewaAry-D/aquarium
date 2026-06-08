const BACKEND_URL = 'http://localhost:3000';

const app = new PIXI.Application();

async function setupPixi() {
    await app.init({
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundAlpha: 0,
        resolution: window.devicePixelRatio || 1,
    });

    document.body.appendChild(app.canvas);
}

setupPixi();

window.addEventListener('resize', () => {
    if (app.renderer) {
        app.renderer.resize(window.innerWidth, window.innerHeight);
    }
});


async function addFishToAquarium(imageUrl, creatorName, facingDirection = 'right') {
    try {
        const texture = await PIXI.Assets.load(BACKEND_URL + imageUrl);
        const fish = new PIXI.Sprite(texture);

        fish.anchor.set(0.5);
        fish.scale.set(0.5); 

        let swimDirection = 1; 
        let baseRotation = 0;

        if (facingDirection === 'left') {
            fish.x = window.innerWidth + 200; 
            swimDirection = -1; 
        } else {
            fish.x = -200; 
            swimDirection = 1; 
            if (facingDirection === 'up') {
                baseRotation = Math.PI / 2; 
            }
        }
        
        fish.y = Math.random() * (window.innerHeight - 100) + 50; 

        const baseSpeed = Math.random() * 0.5 + 0.3;
        const burstStrength = Math.random() * 2.5 + 1.5;
        const swimRhythm = Math.random() * 0.05 + 0.02;
        const wanderSpeed = Math.random() * 0.02 + 0.01;

        let time = Math.random() * 100; 
        let wanderTime = Math.random() * 100; 

        app.ticker.add(() => {
            time += swimRhythm;
            wanderTime += wanderSpeed;

            const speedBoost = Math.max(0, Math.sin(time)) * burstStrength;
            const currentSpeed = baseSpeed + speedBoost;
            fish.x += currentSpeed * swimDirection; 
            
            const yMovement = (Math.sin(wanderTime) * 1.5) + (Math.cos(wanderTime * 0.5) * 0.8);
            fish.y += yMovement; 

            const targetRotation = baseRotation + (yMovement * 0.12 * swimDirection); 
            fish.rotation += (targetRotation - fish.rotation) * 0.1;
            
            if (swimDirection === 1 && fish.x > window.innerWidth + 200) {
                fish.x = -200;
                fish.y = Math.random() * (window.innerHeight - 100) + 50;
            } else if (swimDirection === -1 && fish.x < -200) {
                fish.x = window.innerWidth + 200;
                fish.y = Math.random() * (window.innerHeight - 100) + 50;
            }
        });

        app.stage.addChild(fish);
    } catch (error) {
        console.error("Gagal memuat tekstur ikan:", error);
    }
}

const socket = io(BACKEND_URL);

socket.on('new_fish_ready', (data) => {
    console.log("Ikan baru datang!", data);
    addFishToAquarium(data.image_url, data.creator_name, data.facing_direction);
    document.getElementById('status-message').innerText = `Ikan milik ${data.creator_name} telah masuk ke akuarium!`;
});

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

const toggleBtn = document.getElementById('toggle-ui-btn');
const uiContainer = document.getElementById('ui-container');

toggleBtn.addEventListener('click', () => {
    uiContainer.classList.toggle('hidden');

    if (uiContainer.classList.contains('hidden')) {
        toggleBtn.innerText = 'Buka Form 🐟';
        toggleBtn.style.backgroundColor = '#2ed573';
    } else {
        toggleBtn.innerText = 'Tutup Form ❌';
        toggleBtn.style.backgroundColor = '#ff4757';
    }
});