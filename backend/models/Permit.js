const { DataTypes } = require('sequelize');
const sequelize = require('../models/index');

const Permit = sequelize.define('Permit', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  permitNumber: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false,
  },
  siteId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  applicantId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  applicationId: {
    type: DataTypes.UUID,
  },
  type: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  category: {
    type: DataTypes.STRING,
  },
  issueDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  expiryDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('active', 'expired', 'suspended', 'revoked'),
    defaultValue: 'active',
  },
  qrCodeUrl: {
    type: DataTypes.STRING,
  },
  signedBy: {
    type: DataTypes.UUID,
    references: { model: 'applicants', key: 'id' },
  },
  signedAt: {
    type: DataTypes.DATE,
  },
  renewedFrom: {
    type: DataTypes.UUID,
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
  tableName: 'permits',
  timestamps: false,
});

module.exports = Permit;