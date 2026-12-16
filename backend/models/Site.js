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
    type: DataTypes.GEOMETRY('POINT', 4326),
  },
  boundaryGeojson: {
    type: DataTypes.TEXT,
  },
  photos: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: [],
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
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

module.exports = Site;