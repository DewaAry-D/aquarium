// backend/routes/fishRoutes.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const fishController = require('../controllers/fishController'); // Import Controller

const router = express.Router();

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('Folder uploads berhasil dibuat secara otomatis!');
}

// 1. Konfigurasi Penyimpanan Multer (Middleware)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // Tempat gambar disimpan sementara
    },
    filename: (req, file, cb) => {
        // Membuat nama file unik: timestamp + ekstensi asli
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// 2. Endpoint POST (Sangat bersih dan mudah dibaca)
router.post('/upload', upload.single('fish_image'), fishController.uploadFish);
router.get('/', fishController.getAllFishes);

module.exports = router;