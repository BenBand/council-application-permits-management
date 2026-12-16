const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const User = require('./User');
const Applicant = require('./Applicant');
const Application = require('./Application');
const Document = require('./Document');
const Site = require('./Site');
const Permit = require('./Permit');
const Inspection = require('./Inspection');
const CaseNote = require('./CaseNote');
const FeeSchedule = require('./FeeSchedule');
const Payment = require('./Payment');
const Stage = require('./Stage');
const Committee = require('./Committee');
const AuditLog = require('./AuditLog');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '..', '..', 'database', 'council.db'),
  logging: false,
});

// Initialize models
User.init(sequelize);
Applicant.init(sequelize);
Application.init(sequelize);
Document.init(sequelize);
Site.init(sequelize);
Permit.init(sequelize);
Inspection.init(sequelize);
CaseNote.init(sequelize);
FeeSchedule.init(sequelize);
Payment.init(sequelize);
Stage.init(sequelize);
Committee.init(sequelize);
AuditLog.init(sequelize);

// Set up associations
User.hasMany(Application, { foreignKey: 'createdBy' });
Application.belongsTo(User, { foreignKey: 'createdBy' });

Applicant.hasMany(Application, { foreignKey: 'applicantId' });
Application.belongsTo(Applicant, { foreignKey: 'applicantId' });

Application.hasMany(Document, { foreignKey: 'relatedId', onDelete: 'CASCADE' });
Document.belongsTo(Application, { foreignKey: 'relatedId' });

Application.hasMany(Stage, { foreignKey: 'applicationId', onDelete: 'CASCADE' });
Stage.belongsTo(Application, { foreignKey: 'applicationId' });

Application.hasMany(Payment, { foreignKey: 'applicationId', onDelete: 'CASCADE' });
Payment.belongsTo(Application, { foreignKey: 'applicationId' });

Site.hasMany(Application, { foreignKey: 'siteId' });
Application.belongsTo(Site, { foreignKey: 'siteId' });

Site.hasMany(Permit, { foreignKey: 'siteId', onDelete: 'CASCADE' });
Permit.belongsTo(Site, { foreignKey: 'siteId' });

Application.hasMany(Permit, { foreignKey: 'applicationId' });
Permit.belongsTo(Application, { foreignKey: 'applicationId' });

Permit.hasMany(Payment, { foreignKey: 'permitId', onDelete: 'CASCADE' });
Payment.belongsTo(Permit, { foreignKey: 'permitId' });

Site.hasMany(Inspection, { foreignKey: 'siteId', onDelete: 'CASCADE' });
Inspection.belongsTo(Site, { foreignKey: 'siteId' });

Inspection.belongsTo(User, { foreignKey: 'inspectorId', as: 'inspector' });
User.hasMany(Inspection, { foreignKey: 'inspectorId', as: 'inspections' });

Application.hasMany(CaseNote, { foreignKey: 'applicationId', onDelete: 'CASCADE' });
CaseNote.belongsTo(Application, { foreignKey: 'applicationId' });

Committee.hasMany(Application, { foreignKey: 'committeeId' });
Application.belongsTo(Committee, { foreignKey: 'committeeId' });

AuditLog.belongsTo(User, { foreignKey: 'userId' });

module.exports = sequelize;