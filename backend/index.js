const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');

dotenv.config();

const sequelize = require('./config/database');
const Fish = require('./models/Fish');



const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static('uploads'));

const fishRoutes = require('./routes/fishRouter');
app.use('/api/fishes', fishRoutes);

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", 
    }
});

app.set('socketio', io);

io.on('connection', (socket) => {
    console.log(`Pengguna terhubung: ${socket.id}`);
    socket.on('disconnect', () => {
        console.log(`Pengguna terputus: ${socket.id}`);
    });
});

app.get('/', (req, res) => {
    res.json({ message: "Server Utama Aquarium Berjalan dengan Baik!" });
});

sequelize.sync({ alter: true })
    .then(() => {
        console.log('Database MySQL & ORM Sequelize berhasil terhubung!');
    })
    .catch((err) => {
        console.error('Gagal menghubungkan ke database:', err);
});

server.listen(port, () => {
    console.log(`Server utama berjalan di http://localhost:${port}`);
});