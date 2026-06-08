// backend/models/Fish.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Fish = sequelize.define('Fish', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
    },
    creator_name: {
        type: DataTypes.STRING(50),
        allowNull: true,
    },
    original_image: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    processed_image: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    facing_direction: {
        type: DataTypes.ENUM('right', 'left', 'up'),
        defaultValue: 'right'
    },
    status: {
        type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed'),
        defaultValue: 'pending',
    }}, {
    tableName: 'fishes',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

module.exports = Fish;