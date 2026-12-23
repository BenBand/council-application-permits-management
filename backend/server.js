const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || process.env.CORS_ORIGIN;

// Diagnostic route - works independently of database sync
app.get('/api/test', (req, res) => {
  console.log('[TEST] hit /api/test');
  res.json({ status: 'ok', message: 'API routes are working' });
});

const sequelize = require('./models/index');

const allowedOrigins = CLIENT_ORIGIN 
  ? CLIENT_ORIGIN.split(',').map(s => s.trim())
  : ['https://council-application-permit-management.onrender.com'];
  
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logger for debugging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  const oldSend = res.send;
  res.send = function (body) {
    console.log(`[RESPONSE] ${req.method} ${req.path} ${res.statusCode} bodyLen=${body ? body.length : 0}`);
    return oldSend.call(this, body);
  };
  next();
});

// Import all models from backend/models/ - each creates its own sequelize instance
const User = require('./models/User');
const Application = require('./models/Application');
const Permit = require('./models/Permit');
const Applicant = require('./models/Applicant');
const Document = require('./models/Document');
const FeeSchedule = require('./models/FeeSchedule');
const Inspection = require('./models/Inspection');
const Site = require('./models/Site');
const Stage = require('./models/Stage');
const CaseNote = require('./models/CaseNote');
const AuditLog = require('./models/AuditLog');
const Committee = require('./models/Committee');

// Setup model associations
// User has many Applications and many Permits
User.hasMany(Application, { foreignKey: 'userId' });
Application.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Permit, { foreignKey: 'userId' });
Permit.belongsTo(User, { foreignKey: 'userId' });

// Application belongs to one Applicant (optional - applicantId on applications)
Application.belongsTo(Applicant, { foreignKey: 'applicantId', as: 'applicant' });
Applicant.hasMany(Application, { foreignKey: 'applicantId', as: 'applications' });

// Application has many Documents (through relatedTo/relatedId)
Application.hasMany(Document, { 
  foreignKey: 'relatedId', 
  constraints: false,
  scope: { relatedTo: 'application' }
});
Document.belongsTo(Application, { 
  foreignKey: 'relatedId', 
  constraints: false,
  scope: { relatedTo: 'application' }
});

// Permit has many Documents
Permit.hasMany(Document, { 
  foreignKey: 'relatedId', 
  constraints: false,
  scope: { relatedTo: 'permit' }
});
Document.belongsTo(Permit, { 
  foreignKey: 'relatedId', 
  constraints: false,
  scope: { relatedTo: 'permit' }
});

// Site has many Applications
Site.hasMany(Application, { foreignKey: 'siteId', as: 'applications' });
Application.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });

// Permit belongs to Site and Applicant
Permit.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });
Site.hasMany(Permit, { foreignKey: 'siteId', as: 'permits' });

// Permit belongs to one Application (when issued from an application)
Permit.belongsTo(Application, { foreignKey: 'applicationId', as: 'application' });
Application.hasMany(Permit, { foreignKey: 'applicationId', as: 'permits' });

// Inspection belongs to Site and User (inspector)
Inspection.belongsTo(Site, { foreignKey: 'siteId' });
Site.hasMany(Inspection, { foreignKey: 'siteId' });
Inspection.belongsTo(User, { foreignKey: 'inspectorId' });
User.hasMany(Inspection, { foreignKey: 'inspectorId' });

// Stage belongs to Application
Application.hasMany(Stage, { foreignKey: 'applicationId' });
Stage.belongsTo(Application, { foreignKey: 'applicationId' });

// CaseNote belongs to Application and User
CaseNote.belongsTo(Application, { foreignKey: 'applicationId' });
Application.hasMany(CaseNote, { foreignKey: 'applicationId' });
CaseNote.belongsTo(User, { foreignKey: 'userId' });

// Committee has many? (no direct FK in schema, but we can set up for completeness)

// Sync database and start server
sequelize.sync().then(() => {
  console.log('Database synced successfully');
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Database sync error:', err);
  process.exit(1);
});

// ===== API ROUTES =====

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// --- Authentication Routes ---

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    const hashedPassword = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    const user = await User.create({ name, email, password: hashedPassword, role: role || 'clerk' });
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role, token });
  } catch (error) {
    // Handle duplicate email
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('[LOGIN] start email=', email);
    const user = await User.findOne({ where: { email } });
    console.log('[LOGIN] user found=', !!user, 'id=', user ? user.id : null);
    if (!user || !(await user.matchPassword(password))) {
      console.log('[LOGIN] invalid credentials');
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    console.log('[LOGIN] signing token, JWT_SECRET present=', !!process.env.JWT_SECRET);
    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    console.log('[LOGIN] token signed, sending response');
    const payload = { id: user.id, name: user.name, email: user.email, role: user.role, token };
    console.log('[LOGIN] payload keys=', Object.keys(payload));
    res.json(payload);
    console.log('[LOGIN] response sent');
  } catch (error) {
    console.error('[LOGIN] error:', error.message, error.stack);
    res.status(500).json({ error: error.message });
  }
});

// Middleware for auth
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = user;
    next();
  });
};

// Role-based access control middleware
// Usage: requireRole('clerk', 'director') — user must have at least one of the listed roles
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !req.user.role) {
    return res.status(403).json({ error: 'Access denied. No role assigned.' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      error: 'Access denied.',
      required: roles.join(' or '),
      current: req.user.role,
    });
  }
  next();
};

// Director and auditor can see everything; otherwise restrict to own records unless role allows all
const scopeToOwn = (req, res, next) => {
  const role = req.user && req.user.role;
  const allRoles = ['director', 'auditor'];
  req._scopeAll = allRoles.includes(role);
  next();
};

// --- Applicant Routes ---

app.get('/api/applicants', authenticateToken, scopeToOwn, async (req, res) => {
  try {
    const where = req._scopeAll ? {} : { userId: req.user.id };
    const applicants = await Applicant.findAll({ where, order: [['dateCreated', 'DESC']] });
    res.json(applicants);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applicants', authenticateToken, requireRole('clerk', 'director'), async (req, res) => {
  try {
    const { applicantType, fullName, NRCOrPassportNumber, dateOfBirth, gender, phoneNumber, email, postalAddress, physicalAddress } = req.body;
    const applicant = await Applicant.create({
      applicantType, fullName, NRCOrPassportNumber, dateOfBirth, gender, phoneNumber, email,
      postalAddress, physicalAddress, userId: req.user.id, createdAt: new Date(), updatedAt: new Date()
    });
    res.status(201).json(applicant);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Application Routes ---

app.get('/api/applications', authenticateToken, scopeToOwn, async (req, res) => {
  try {
    const where = req._scopeAll ? {} : { userId: req.user.id };
    const applications = await Application.findAll({
      where,
      include: [{ model: Applicant, as: 'applicant' }, { model: Site, as: 'site' }],
      order: [['createdAt', 'DESC']]
    });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applications', authenticateToken, requireRole('clerk', 'director'), async (req, res) => {
  try {
    const { referenceNumber, category, type, description, status, siteId, applicantId } = req.body;
    const application = await Application.create({
      referenceNumber, category, type, description, status: status || 'submitted',
      userId: req.user.id, siteId, applicantId
    });
    res.status(201).json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get application by reference number (public, no auth)
app.get('/api/applications/reference/:referenceNumber', async (req, res) => {
  try {
    const application = await Application.findOne({ where: { referenceNumber: req.params.referenceNumber } });
    if (!application) return res.status(404).json({ error: 'Application not found' });
    res.json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Permit Routes ---

app.get('/api/permits', authenticateToken, scopeToOwn, async (req, res) => {
  try {
    const where = req._scopeAll ? {} : { userId: req.user.id };
    const permits = await Permit.findAll({
      where,
      include: [{ model: Application, as: 'application' }, { model: Site, as: 'site' }],
      order: [['createdAt', 'DESC']]
    });
    res.json(permits);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/permits', authenticateToken, requireRole('clerk', 'director'), async (req, res) => {
  try {
    const { permitNumber, status, expiryDate, issueDate, siteId, applicantId, applicationId, type, category } = req.body;
    const permit = await Permit.create({
      permitNumber, status: status || 'active', expiryDate, issueDate: issueDate || new Date(), userId: req.user.id, siteId, applicantId, applicationId, type, category
    });
    res.status(201).json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/permits/:id/status', authenticateToken, requireRole('clerk', 'director'), async (req, res) => {
  try {
    const where = req._scopeAll ? { id: req.params.id } : { id: req.params.id, userId: req.user.id };
    await Permit.update({ status: req.body.status }, { where });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get permit by permit number (public, no auth)
app.get('/api/permits/number/:permitNumber', async (req, res) => {
  try {
    const permit = await Permit.findOne({ where: { permitNumber: req.params.permitNumber } });
    if (!permit) return res.status(404).json({ error: 'Permit not found' });
    res.json(permit);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Document Routes ---

app.get('/api/documents', authenticateToken, scopeToOwn, async (req, res) => {
  try {
    const where = req._scopeAll ? {} : { userId: req.user.id };
    const documents = await Document.findAll({ where });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/documents', authenticateToken, requireRole('clerk', 'director'), async (req, res) => {
  try {
    const { name, originalName, type, url, relatedTo, relatedId } = req.body;
    const document = await Document.create({ name, originalName, type, url, relatedTo, relatedId, userId: req.user.id });
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Fee Schedule Routes ---

app.get('/api/fee-schedules', authenticateToken, async (req, res) => {
  try {
    const feeSchedules = await FeeSchedule.findAll({ where: { isActive: true } });
    res.json(feeSchedules);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/fee-schedules', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const { applicationType, category, feeAmount, currency, description } = req.body;
    const feeSchedule = await FeeSchedule.create({ applicationType, category, feeAmount, currency, description, isActive: true });
    res.status(201).json(feeSchedule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Payment Routes (disabled - not implemented) ---

// --- Site Routes ---

app.get('/api/sites', authenticateToken, scopeToOwn, async (req, res) => {
  try {
    const where = req._scopeAll ? {} : { userId: req.user.id };
    const sites = await Site.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(sites);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/sites', authenticateToken, requireRole('surveyor', 'director'), async (req, res) => {
  try {
    const { name, type, locationGPS, boundaryGeojson, description, ward, township } = req.body;
    const site = await Site.create({ name, type, locationGPS, boundaryGeojson, description, ward, township, userId: req.user.id });
    res.status(201).json(site);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Inspection Routes ---

app.get('/api/inspections', authenticateToken, requireRole('inspector', 'surveyor', 'director', 'auditor'), async (req, res) => {
  try {
    const where = req._scopeAll ? {} : { inspectorId: req.user.id };
    const inspections = await Inspection.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(inspections);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/inspections', authenticateToken, requireRole('inspector', 'surveyor', 'director'), async (req, res) => {
  try {
    const { siteId, inspectorId, inspectionDate, gpsCoordinates, photographs, boundarySketch, findings, recommendation, conditions, validityPeriod } = req.body;
    const inspection = await Inspection.create({
      siteId, inspectorId: req.user.id, inspectionDate, gpsCoordinates, photographs: photographs || [], boundarySketch, findings, recommendation, conditions, validityPeriod, status: 'planned'
    });
    res.status(201).json(inspection);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/inspections/:id/status', authenticateToken, requireRole('inspector', 'director'), async (req, res) => {
  try {
    const where = req._scopeAll ? { id: req.params.id } : { id: req.params.id, inspectorId: req.user.id };
    await Inspection.update({ status: req.body.status }, { where });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Stage Routes ---

app.get('/api/stages', authenticateToken, requireRole('planner', 'director', 'auditor'), async (req, res) => {
  try {
    const where = {};
    if (req.query.applicationId) where.applicationId = req.query.applicationId;
    if (!req._scopeAll) where.assignedTo = req.user.id;
    const stages = await Stage.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(stages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/stages', authenticateToken, requireRole('planner', 'director'), async (req, res) => {
  try {
    const { applicationId, name, description, targetDays, assignedTo } = req.body;
    const stage = await Stage.create({ applicationId, name, description, targetDays, assignedTo: assignedTo || req.user.id, status: 'pending' });
    res.status(201).json(stage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Case Note Routes ---

app.get('/api/case-notes', authenticateToken, requireRole('committee_secretary', 'planner', 'director', 'auditor'), async (req, res) => {
  try {
    const where = {};
    if (req.query.applicationId) where.applicationId = req.query.applicationId;
    const caseNotes = await CaseNote.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(caseNotes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/case-notes', authenticateToken, requireRole('committee_secretary', 'planner', 'director'), async (req, res) => {
  try {
    const { applicationId, note } = req.body;
    const caseNote = await CaseNote.create({ applicationId, userId: req.user.id, note });
    res.status(201).json(caseNote);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Committee Routes ---

app.get('/api/committees', authenticateToken, requireRole('committee_secretary', 'director', 'auditor'), async (req, res) => {
  try {
    const committees = await Committee.findAll({ order: [['createdAt', 'DESC']] });
    res.json(committees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/committees', authenticateToken, requireRole('committee_secretary', 'director'), async (req, res) => {
  try {
    const { name, type, quorumRequired, meetingDate, agenda } = req.body;
    const committee = await Committee.create({ name, type, quorumRequired, meetingDate, agenda, status: 'scheduled' });
    res.status(201).json(committee);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- Audit Log Routes (admin only) ---

app.get('/api/audit-logs', authenticateToken, requireRole('director', 'auditor'), async (req, res) => {
  try {
    const auditLogs = await AuditLog.findAll({ order: [['createdAt', 'DESC']] });
    res.json(auditLogs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/audit-logs', authenticateToken, requireRole('director', 'auditor'), async (req, res) => {
  try {
    const { action, entity, entityId, details, ipAddress } = req.body;
    const auditLog = await AuditLog.create({ userId: req.user.id, action, entity, entityId, details, ipAddress });
    res.status(201).json(auditLog);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API 404 handler - return JSON for unmatched API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
});

// Global error handler - catch all unhandled errors and return JSON
app.use((err, req, res, next) => {
  console.error('[GLOBAL ERROR]', err.message, err.stack);
  if (!res.headersSent) {
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  const fs = require('fs');
  if (fs.existsSync(frontendDist) && fs.existsSync(path.join(frontendDist, 'index.html'))) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api/')) {
        res.sendFile(path.join(frontendDist, 'index.html'));
      }
    });
  } else {
    console.warn('Frontend dist not found at', frontendDist, '- API only mode');
    app.get('/', (req, res) => res.json({ status: 'ok', note: 'frontend dist not built' }));
  }
}

console.log(`Server initialized with full model support`);

module.exports = app;