const { DataTypes } = require('sequelize');
const sequelize = require('../models/index');

const Document = sequelize.define('Document', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  originalName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('pdf', 'photo', 'drawing', 'other'),
    allowNull: false,
  },
  url: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  relatedTo: {
    type: DataTypes.ENUM('applicant', 'application', 'site', 'permit'),
    allowNull: false,
  },
  relatedId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  uploadedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  timestamps: false,
});

module.exports = Document;