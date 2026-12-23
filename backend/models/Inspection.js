const { DataTypes } = require('sequelize');
const sequelize = require('../models/index');

const Inspection = sequelize.define('Inspection', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  applicationId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'applications', key: 'id' },
  },
  siteId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'sites', key: 'id' },
  },
  inspectorId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'applicants', key: 'id' },
  },
  inspectionDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  gpsCoordinates: {
    type: DataTypes.STRING,
  },
  photographs: {
    type: DataTypes.TEXT,
    defaultValue: '[]',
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
}, {
  freezeTableName: true,
  tableName: 'inspections',
  timestamps: false,
});

module.exports = Inspection;
