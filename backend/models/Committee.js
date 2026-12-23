const { DataTypes } = require('sequelize');
const sequelize = require('../models/index');

const Committee = sequelize.define('Committee', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('lands', 'planning', 'licensing', 'full_council'),
    allowNull: false,
  },
  quorumRequired: {
    type: DataTypes.INTEGER,
  },
  meetingDate: {
    type: DataTypes.DATE,
  },
  minutes: {
    type: DataTypes.TEXT,
  },
  agenda: {
    type: DataTypes.TEXT,
  },
  status: {
    type: DataTypes.ENUM('scheduled', 'in_progress', 'completed'),
    defaultValue: 'scheduled',
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  freezeTableName: true,
  tableName: 'committees',
  timestamps: false,
});

module.exports = Committee;