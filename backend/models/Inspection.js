const { DataTypes } = require('sequelize');
const sequelize = require('../models/index');

const Inspection = sequelize.define('Inspection', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  siteId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  inspectorId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  inspectionDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  gpsCoordinates: {
    type: DataTypes.GEOMETRY('POINT', 4326),
  },
  photographs: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    defaultValue: [],
  },
  boundarySketch: {
    type: DataTypes.STRING,
  },
  findings: {
    type: DataTypes.TEXT,
  },
  recommendation: {
    type: DataTypes.STRING,
  },
  conditions: {
    type: DataTypes.TEXT,
  },
  validityPeriod: {
    type: DataTypes.STRING,
  },
  status: {
    type: DataTypes.ENUM('planned', 'completed', 'expired'),
    defaultValue: 'planned',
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

module.exports = Inspection;