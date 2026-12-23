const { DataTypes } = require('sequelize');
const sequelize = require('../models/index');

const Site = sequelize.define('Site', {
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
    type: DataTypes.ENUM('land_parcel', 'billboard', 'kiosk', 'market_stall', 'business_premises'),
    allowNull: false,
  },
  locationGPS: {
    type: DataTypes.STRING,
  },
  boundaryGeojson: {
    type: DataTypes.TEXT,
  },
  photos: {
    type: DataTypes.TEXT,
    defaultValue: '[]',
  },
  description: {
    type: DataTypes.TEXT,
  },
  ward: {
    type: DataTypes.STRING,
  },
  township: {
    type: DataTypes.STRING,
  },
  plotNumber: {
    type: DataTypes.STRING(100),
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
  tableName: 'sites',
  timestamps: false,
});

module.exports = Site;