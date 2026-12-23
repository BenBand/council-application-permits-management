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
    type: DataTypes.ENUM('nrc', 'title_deed', 'site_plan', 'pacra', 'application_form', 'other', 'pdf', 'photo', 'drawing'),
    allowNull: false,
  },
  url: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  relatedTo: {
    type: DataTypes.ENUM('application', 'permit'),
    allowNull: false,
  },
  relatedId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  uploadedBy: {
    type: DataTypes.UUID,
    references: { model: 'applicants', key: 'id' },
  },
  uploadedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  freezeTableName: true,
  tableName: 'documents',
  timestamps: false,
});

module.exports = Document;
