// backend/controllers/fishController.js
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');
const Fish = require('../models/Fish');

const uploadFish = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Gambar ikan wajib diunggah!' });
        }

        const creatorName = req.body.creator_name || 'Anonim';
        const facingDirection = req.body.facing_direction || 'right';
        const originalFilePath = req.file.path;
        const originalImageURL = `/uploads/${req.file.filename}`;

        let fishRecord = await Fish.create({
            creator_name: creatorName,
            facing_direction: facingDirection,
            original_image: originalImageURL,
            status: 'pending'
        });

        res.status(201).json({
            message: 'Ikan berhasil diunggah dan sedang diproses di latar belakang!',
            data: fishRecord
        });

        try {
            fishRecord.status = 'processing';
            await fishRecord.save();

            const form = new FormData();
            form.append('file', fs.createReadStream(originalFilePath));

            const pythonMicroserviceURL = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';
            
            const response = await axios.post(`${pythonMicroserviceURL}/remove-bg`, form, {
                headers: { ...form.getHeaders() },
                responseType: 'arraybuffer'
            });

            const processedFilename = `processed-${req.file.filename}.png`;
            const processedFilePath = path.join(__dirname, '../uploads', processedFilename);
            
            await fs.promises.writeFile(processedFilePath, response.data);

            fishRecord.processed_image = `/uploads/${processedFilename}`;
            fishRecord.status = 'completed';
            await fishRecord.save();

            const io = req.app.get('socketio');
            io.emit('new_fish_ready', {
                id: fishRecord.id,
                creator_name: fishRecord.creator_name,
                image_url: fishRecord.processed_image,
                facing_direction: fishRecord.facing_direction
            });

            console.log(`[SUCCESS] Ikan milik ${creatorName} selesai diproses!`);

        } catch (microserviceError) {
            console.error('[ERROR] Microservice Python gagal memproses:', microserviceError.message);
            fishRecord.status = 'failed';
            await fishRecord.save();
        }

    } catch (error) {
        console.error('[FATAL ERROR] Kesalahan pada Controller:', error);
        if (!res.headersSent) {
            res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
        }
    }
};


const getAllFishes = async (req, res) => {
    try {
        const fishes = await Fish.findAll({
            where: { status: 'completed' }
        });
        
        res.status(200).json({ data: fishes });
    } catch (error) {
        console.error('Error saat mengambil data ikan:', error);
        res.status(500).json({ error: 'Gagal mengambil data dari database' });
    }
};

module.exports = {
    uploadFish,
    getAllFishes
};