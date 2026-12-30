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

app.get('/api/test', (req, res) => {
  res.json({ status: 'ok', message: 'API routes are working' });
});

const sequelize = require('./models/index');

const allowedOrigins = CLIENT_ORIGIN
  ? CLIENT_ORIGIN.split(',').map(s => s.trim())
  : ['https://council-application-permit-management.onrender.com'];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Import all models
const Applicant = require('./models/Applicant');
const Site = require('./models/Site');
const Application = require('./models/Application');
const Permit = require('./models/Permit');
const Document = require('./models/Document');
const FeeSchedule = require('./models/FeeSchedule');
const Inspection = require('./models/Inspection');
const Stage = require('./models/Stage');
const CaseNote = require('./models/CaseNote');
const AuditLog = require('./models/AuditLog');
const Committee = require('./models/Committee');
const ClerkChecklist = require('./models/ClerkChecklist');
const { Op, fn, col, literal } = require('sequelize');

// Associations
Applicant.hasMany(Application, { foreignKey: 'createdBy', as: 'applications' });
Application.belongsTo(Applicant, { foreignKey: 'createdBy', as: 'applicant' });

Site.hasMany(Application, { foreignKey: 'siteId', as: 'applications' });
Application.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });

Application.hasMany(Document, { foreignKey: 'relatedId', constraints: false, scope: { relatedTo: 'application' }, as: 'documents' });
Document.belongsTo(Application, { foreignKey: 'relatedId', constraints: false, scope: { relatedTo: 'application' } });

Permit.hasMany(Document, { foreignKey: 'relatedId', constraints: false, scope: { relatedTo: 'permit' } });
Document.belongsTo(Permit, { foreignKey: 'relatedId', constraints: false, scope: { relatedTo: 'permit' } });

Site.hasMany(Permit, { foreignKey: 'siteId', as: 'permits' });
Permit.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });

Permit.belongsTo(Application, { foreignKey: 'applicationId', as: 'application' });
Application.hasMany(Permit, { foreignKey: 'applicationId', as: 'permits' });

Inspection.belongsTo(Site, { foreignKey: 'siteId' });
Site.hasMany(Inspection, { foreignKey: 'siteId' });
Inspection.belongsTo(Applicant, { foreignKey: 'inspectorId', as: 'inspector' });
Applicant.hasMany(Inspection, { foreignKey: 'inspectorId', as: 'inspections' });

Inspection.belongsTo(Application, { foreignKey: 'applicationId' });
Application.hasMany(Inspection, { foreignKey: 'applicationId', as: 'inspections' });

Application.hasMany(Stage, { foreignKey: 'applicationId' });
Stage.belongsTo(Application, { foreignKey: 'applicationId' });

CaseNote.belongsTo(Application, { foreignKey: 'applicationId' });
Application.hasMany(CaseNote, { foreignKey: 'applicationId', as: 'caseNotes' });
CaseNote.belongsTo(Applicant, { foreignKey: 'applicantId', as: 'author' });

Permit.belongsTo(Applicant, { foreignKey: 'signedBy', as: 'signer' });

Application.hasMany(ClerkChecklist, { foreignKey: 'applicationId', as: 'clerkChecklists' });
ClerkChecklist.belongsTo(Application, { foreignKey: 'applicationId' });
Applicant.hasMany(ClerkChecklist, { foreignKey: 'clerkId' });
ClerkChecklist.belongsTo(Applicant, { foreignKey: 'clerkId' });

// Middleware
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

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !req.user.role) {
    return res.status(403).json({ error: 'Access denied. No role assigned.' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied.', required: roles.join(' or '), current: req.user.role });
  }
  next();
};

// Scope: applicant sees own; clerk sees clerk_review inbox; planner sees assigned/planning_review;
// director sees all except applications still at clerk stage
const DIRECTOR_DECISION_STAGES = ['committee', 'director_decision'];

const scopeToOwn = (req, res, next) => {
  const { role, id } = req.user;
  if (role === 'applicant') {
    req._appScope = { createdBy: id };
    req._appScopeAll = false;
  } else if (role === 'clerk') {
    req._appScope = { stage: 'clerk_review' };
    req._appScopeAll = false;
  } else if (role === 'planner') {
    req._appScope = { [Op.or]: [{ plannerId: id }, { stage: 'planning_review' }] };
    req._appScopeAll = false;
  } else {
    // director: only applications forwarded for decision (committee / director_decision)
    req._appScope = { stage: { [Op.in]: DIRECTOR_DECISION_STAGES } };
    req._appScopeAll = false;
  }
  next();
};

// Build an access check for a single application by ID
const canViewApplication = (user, application) => {
  const { role, id } = user;
  if (!application) return false;
  if (role === 'applicant') return application.createdBy === id;
  if (role === 'clerk') return application.stage === 'clerk_review';
  if (role === 'planner') return application.plannerId === id || application.stage === 'planning_review';
  if (role === 'director') return DIRECTOR_DECISION_STAGES.includes(application.stage);
  return false;
};

// Generate reference number: LCC/PACE/2026/00124
const generateReferenceNumber = async () => {
  const year = new Date().getFullYear();
  const count = await Application.count() + 1;
  return `LCC/PACE/${year}/${String(count).padStart(5, '0')}`;
};

// Generate permit number: PMT/2026/00124
const generatePermitNumber = async () => {
  const year = new Date().getFullYear();
  const count = await Permit.count() + 1;
  return `PMT/${year}/${String(count).padStart(5, '0')}`;
};

// Valid stage flow: clerk_review -> planning_review -> site_inspection -> committee -> director_decision -> completed
const STAGE_FLOW = {
  clerk_review: 'planning_review',
  planning_review: 'site_inspection',
  site_inspection: 'committee',
  committee: 'director_decision',
  director_decision: 'completed',
};

// Status mapping per stage (distinct, user-visible statuses)
// Submitted > Under Review > Site Inspection > Committee > Decision Pending > Approved/Rejected
const STAGE_STATUS = {
  clerk_review: 'submitted',
  planning_review: 'under_review',
  site_inspection: 'site_inspection',
  committee: 'committee',
  director_decision: 'director_decision',
};

// Check if user can advance application to next stage
const canAdvanceStage = (userRole, currentStage) => {
  if (userRole === 'clerk') return currentStage === 'clerk_review';
  if (userRole === 'planner') return currentStage === 'planning_review' || currentStage === 'site_inspection';
  if (userRole === 'director') return currentStage === 'director_decision';
  return false;
};

// Sync and start
sequelize.sync().then(async () => {
  console.log('Database synced successfully');

  // Seed default users if none exist
  const count = await Applicant.count();
  if (count === 0) {
    const bcrypt = require('bcrypt');
    const salt = await bcrypt.genSalt(10);
    const hashedPw = await bcrypt.hash('password123', salt);
    const defaults = [
      { applicantType: 'individual', fullName: 'System Director', nrcOrPassportNumber: 'NRC123456', phoneNumber: '+260970000001', email: 'director@council.gov.zm', password: hashedPw, role: 'director', status: 'active' },
      { applicantType: 'individual', fullName: 'Council Clerk', nrcOrPassportNumber: 'NRC789012', phoneNumber: '+260970000002', email: 'clerk@council.gov.zm', password: hashedPw, role: 'clerk', status: 'active' },
      { applicantType: 'individual', fullName: 'Town Planner', nrcOrPassportNumber: 'NRC345678', phoneNumber: '+260970000003', email: 'planner@council.gov.zm', password: hashedPw, role: 'planner', status: 'active' },
      { applicantType: 'individual', fullName: 'Jane Resident', nrcOrPassportNumber: 'NRC901234', phoneNumber: '+260970000004', email: 'applicant@council.gov.zm', password: hashedPw, role: 'applicant', status: 'active' },
      { applicantType: 'agent', fullName: 'Lusaka Consultants Ltd', nrcOrPassportNumber: 'PACRA56789', phoneNumber: '+260970000005', email: 'agent@council.gov.zm', password: hashedPw, role: 'applicant', status: 'active' },
    ];
    await Applicant.bulkCreate(defaults);
    console.log('Default users seeded (password: password123)');
  }

  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}).catch(err => { console.error('Database sync error:', err); process.exit(1); });

// ============ API ROUTES ============

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// --- Auth ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { applicantType, fullName, nrcOrPassportNumber, phoneNumber, email, password } = req.body;
    if (!applicantType || !fullName || !nrcOrPassportNumber || !phoneNumber || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    // Only 'applicant' role can self-register; clerk/planner/director are created by super admin
    const hashedPassword = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    const applicant = await Applicant.create({
      applicantType, fullName, nrcOrPassportNumber, phoneNumber, email, password: hashedPassword, role: 'applicant'
    });
    const token = jwt.sign({ id: applicant.id, role: applicant.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ id: applicant.id, fullName: applicant.fullName, email: applicant.email, role: applicant.role, applicantType: applicant.applicantType, phoneNumber: applicant.phoneNumber, nrcOrPassportNumber: applicant.nrcOrPassportNumber, token });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ error: 'Email already registered' });
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const applicant = await Applicant.findOne({ where: { email } });
    if (!applicant || !(await applicant.matchPassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: applicant.id, role: applicant.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ id: applicant.id, fullName: applicant.fullName, email: applicant.email, role: applicant.role, applicantType: applicant.applicantType, phoneNumber: applicant.phoneNumber, nrcOrPassportNumber: applicant.nrcOrPassportNumber, token });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Applications ---

// Get applications - role-scoped
app.get('/api/applications', authenticateToken, scopeToOwn, async (req, res) => {
  try {
    const applications = await Application.findAll({
      where: req._appScope,
      include: [{ model: Site, as: 'site' }, { model: ClerkChecklist, as: 'clerkChecklists' }],
      order: [['createdAt', 'DESC']]
    });
    res.json(applications);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Create application - applicant submits, goes to clerk_review
app.post('/api/applications', authenticateToken, requireRole('applicant', 'clerk'), async (req, res) => {
  try {
    const { permitType, category, plotNumber, ward, township, description, size, purpose, siteId } = req.body;
    if (!permitType || !description) {
      return res.status(400).json({ error: 'Permit type and description are required' });
    }
    const referenceNumber = await generateReferenceNumber();
    const application = await Application.create({
      referenceNumber,
      permitType,
      category,
      plotNumber,
      ward,
      township,
      description,
      size,
      purpose,
      status: 'submitted',
      stage: 'clerk_review',
      isPaid: true,
      paymentStatus: 'paid',
      createdBy: req.user.id,
      siteId
    });
    // Create empty clerk checklist
    await ClerkChecklist.create({ applicationId: application.id });
    res.status(201).json(application);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Get application by ID
app.get('/api/applications/:id', authenticateToken, scopeToOwn, async (req, res) => {
  try {
    const application = await Application.findOne({
      where: { id: req.params.id },
      include: [
        { model: Site, as: 'site' },
        { model: ClerkChecklist, as: 'clerkChecklists' },
        { model: Document, as: 'documents', scope: { relatedTo: 'application' } },
        { model: Inspection, as: 'inspections' },
        { model: CaseNote, as: 'caseNotes' },
      ]
    });
    if (!application) return res.status(404).json({ error: 'Application not found' });

    // Role-based access to a single application
    if (!canViewApplication(req.user, application)) {
      return res.status(403).json({ error: 'You cannot view this application.' });
    }

    // Applicant can't see internal notes
    if (req.user.role === 'applicant') {
      application.caseNotes = application.caseNotes.filter(n => !n.isInternal);
    }

    // Planner/Director: history of previous applications on the same plot
    let previousApplications = [];
    if (['planner', 'director'].includes(req.user.role) && application.plotNumber) {
      previousApplications = await Application.findAll({
        where: {
          plotNumber: application.plotNumber,
          id: { [Op.ne]: application.id }
        },
        attributes: ['id', 'referenceNumber', 'permitType', 'category', 'status', 'stage', 'createdAt'],
        order: [['createdAt', 'DESC']],
        limit: 10
      });
    }

    const payload = application.toJSON ? application.toJSON() : application;
    payload.previousApplications = previousApplications;
    res.json(payload);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Clerk: Accept application - generates reference number (already has one), sets checklist, forwards to planner
app.patch('/api/applications/:id/clerk-action', authenticateToken, requireRole('clerk'), async (req, res) => {
  try {
    const { action, clerkNotes } = req.body;
    const application = await Application.findOne({ where: { id: req.params.id } });
    if (!application) return res.status(404).json({ error: 'Application not found' });
    if (application.stage !== 'clerk_review') {
      return res.status(400).json({ error: 'Application is not at clerk review stage' });
    }

    if (action === 'accept') {
      const checklist = await ClerkChecklist.findOne({ where: { applicationId: req.params.id } });
      if (!checklist || checklist.documentsComplete !== true) {
        return res.status(400).json({ error: 'Documents must be marked complete before accepting' });
      }
      await Application.update({
        clerkId: req.user.id,
        stage: 'planning_review',
        status: 'under_review'
      }, { where: { id: req.params.id } });
      await CaseNote.create({
        applicationId: req.params.id,
        applicantId: req.user.id,
        note: clerkNotes || 'Documents complete, forwarded to Planning.',
        isInternal: true,
        stage: 'clerk_review'
      });
    } else if (action === 'return') {
      if (!clerkNotes) {
        return res.status(400).json({ error: 'Reason for return is required' });
      }
      await Application.update({
        stage: 'clerk_review',
        status: 'submitted'
      }, { where: { id: req.params.id } });
      await CaseNote.create({
        applicationId: req.params.id,
        applicantId: req.user.id,
        note: `RETURNED TO APPLICANT: ${clerkNotes}`,
        isInternal: false,
        stage: 'clerk_review'
      });
    } else {
      return res.status(400).json({ error: 'Invalid action. Use accept or return.' });
    }

    await ClerkChecklist.update({
      documentsComplete: action === 'accept' ? true : false,
      clerkNotes,
      clerkId: req.user.id
    }, { where: { applicationId: req.params.id } });

    res.json({ ok: true, action, stage: action === 'accept' ? 'planning_review' : 'clerk_review' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Clerk: Update checklist
app.patch('/api/applications/:id/clerk-checklist', authenticateToken, requireRole('clerk'), async (req, res) => {
  try {
    const checklist = await ClerkChecklist.findOne({ where: { applicationId: req.params.id } });
    if (!checklist) return res.status(404).json({ error: 'Checklist not found' });

    const boolFields = ['nrcAttached', 'titleDeedAttached', 'sitePlanAttached', 'pacraAttached', 'applicantDetailsVerified'];
    const merged = {};
    for (const field of boolFields) {
      if (req.body[field] !== undefined) {
        merged[field] = req.body[field] === true || req.body[field] === 'true' || req.body[field] === 1;
      }
    }
    if (req.body.clerkNotes !== undefined) merged.clerkNotes = req.body.clerkNotes;

    // Merge with the stored row so partial updates (single checkbox) don't wipe other flags,
    // then recompute the authoritative documentsComplete from the merged state.
    const updateObj = { clerkId: req.user.id };
    for (const field of boolFields) {
      if (merged[field] !== undefined) updateObj[field] = merged[field];
    }
    if (req.body.clerkNotes !== undefined) updateObj.clerkNotes = req.body.clerkNotes;
    updateObj.documentsComplete = boolFields.every((f) => (merged[f] !== undefined ? merged[f] : checklist[f]) === true);

    await ClerkChecklist.update(updateObj, { where: { applicationId: req.params.id } });
    res.json({ ok: true, documentsComplete: updateObj.documentsComplete });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Planner: Review application - technical review, recommendation
app.patch('/api/applications/:id/planner-action', authenticateToken, requireRole('planner'), async (req, res) => {
  try {
    const { action, recommendation, findings, notes, forwardToDirector, returnToClerk } = req.body;
    const application = await Application.findOne({ where: { id: req.params.id } });
    if (!application) return res.status(404).json({ error: 'Application not found' });
    if (application.stage !== 'planning_review' && application.stage !== 'site_inspection') {
      return res.status(400).json({ error: 'Application is not at planning review stage' });
    }
    // Cherry-picking block: a planner cannot take over an application assigned to another planner
    if (application.plannerId && application.plannerId !== req.user.id) {
      return res.status(403).json({ error: 'This application is assigned to another planner. You cannot act on it.' });
    }

    const plannerUpdate = {};
    if (!application.plannerId) plannerUpdate.plannerId = req.user.id;

    if (forwardToDirector) {
      await Application.update({
        ...plannerUpdate,
        stage: 'committee',
        status: STAGE_STATUS.committee
      }, { where: { id: req.params.id } });
      await CaseNote.create({
        applicationId: req.params.id,
        applicantId: req.user.id,
        note: notes || `Planner recommendation: ${recommendation}. Forwarded to Director for decision.`,
        isInternal: true,
        stage: 'planning_review'
      });
    } else if (returnToClerk) {
      await Application.update({
        ...plannerUpdate,
        stage: 'clerk_review',
        status: STAGE_STATUS.clerk_review
      }, { where: { id: req.params.id } });
      await CaseNote.create({
        applicationId: req.params.id,
        applicantId: req.user.id,
        note: `RETURNED TO CLERK: ${notes || 'Technical issues found.'}`,
        isInternal: false,
        stage: 'planning_review'
      });
    } else {
      await Application.update({ ...plannerUpdate }, { where: { id: req.params.id } });
      await CaseNote.create({
        applicationId: req.params.id,
        applicantId: req.user.id,
        note: notes || `Planner review: ${recommendation || 'No recommendation yet.'}`,
        isInternal: true,
        stage: 'planning_review'
      });
    }

    const newStage = forwardToDirector ? 'committee' : returnToClerk ? 'clerk_review' : application.stage;
    res.json({ ok: true, action, stage: newStage, status: STAGE_STATUS[newStage] || application.status });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Director: Decision - approve/reject/return
app.patch('/api/applications/:id/director-action', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const { action, decisionReason, notes } = req.body;
    const application = await Application.findOne({ where: { id: req.params.id } });
    if (!application) return res.status(404).json({ error: 'Application not found' });
    if (application.stage !== 'director_decision' && application.stage !== 'committee') {
      return res.status(400).json({ error: 'Application is not at director decision stage' });
    }
    if (action === 'approve' && application.paymentStatus !== 'paid' && !application.isPaid) {
      return res.status(400).json({ error: 'Cannot approve: payment not received' });
    }

    if (action === 'approve') {
      // Stage-gating already ensured the app passed Clerk and Planner.
      // Auto-generate the signed permit with a QR code on approval.
      const permitNumber = await generatePermitNumber();
      const issueDate = new Date();
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      const baseUrl = process.env.CLIENT_ORIGIN
        ? process.env.CLIENT_ORIGIN.split(',')[0].trim()
        : `${req.protocol}://${req.get('host')}`;
      const qrCodeUrl = `${baseUrl}/permits/number/${permitNumber}`;

      const permit = await Permit.create({
        permitNumber,
        status: 'active',
        issueDate,
        expiryDate,
        signedBy: req.user.id,
        signedAt: new Date(),
        siteId: application.siteId,
        applicantId: application.createdBy,
        applicationId: application.id,
        type: application.permitType,
        category: application.category
      });

      await Application.update({
        directorId: req.user.id,
        stage: 'completed',
        status: 'approved'
      }, { where: { id: req.params.id } });
      await CaseNote.create({
        applicationId: req.params.id,
        applicantId: req.user.id,
        note: `APPROVED: ${decisionReason || 'Application approved by Director.'} Permit ${permitNumber} generated and digitally signed.`,
        isInternal: false,
        stage: 'director_decision'
      });
      return res.json({ ok: true, action, status: 'approved', permit: { permitNumber, qrCodeUrl, issueDate, expiryDate, signedAt: permit.signedAt } });
    } else if (action === 'reject') {
      if (!decisionReason) return res.status(400).json({ error: 'Rejection reason is required' });
      await Application.update({
        directorId: req.user.id,
        stage: 'completed',
        status: 'rejected'
      }, { where: { id: req.params.id } });
      await CaseNote.create({
        applicationId: req.params.id,
        applicantId: req.user.id,
        note: `REJECTED: ${decisionReason}`,
        isInternal: false,
        stage: 'director_decision'
      });
    } else if (action === 'return') {
      if (!notes) return res.status(400).json({ error: 'Return reason is required' });
      await Application.update({
        stage: 'planning_review',
        status: 'under_review'
      }, { where: { id: req.params.id } });
      await CaseNote.create({
        applicationId: req.params.id,
        applicantId: req.user.id,
        note: `RETURNED TO PLANNER: ${notes}`,
        isInternal: true,
        stage: 'director_decision'
      });
    } else {
      return res.status(400).json({ error: 'Invalid action. Use approve, reject, or return.' });
    }

    res.json({ ok: true, action, status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'under_review' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Director: Re-assign planner
app.patch('/api/applications/:id/reassign-planner', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const { plannerId } = req.body;
    if (!plannerId) return res.status(400).json({ error: 'plannerId is required' });
    await Application.update({ plannerId }, { where: { id: req.params.id } });
    res.json({ ok: true, plannerId });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Director: Dashboard stats
app.get('/api/dashboard/stats', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const pendingStages = ['clerk_review', 'planning_review', 'site_inspection', 'committee', 'director_decision'];
    const decisionStages = ['committee', 'director_decision'];

    const total = await Application.count({ where: { stage: { [Op.in]: decisionStages } } });
    const pending = await Application.count({ where: { stage: { [Op.in]: decisionStages } } });
    const approvedTotal = await Application.count({ where: { status: 'approved' } });
    const approvedThisMonth = await Application.count({
      where: { status: 'approved', updatedAt: { [Op.gte]: monthStart } }
    });
    const rejected = await Application.count({ where: { status: 'rejected' } });
    const delayedOver14Days = await Application.count({
      where: { stage: pendingStages, createdAt: { [Op.lte]: fourteenDaysAgo } }
    });

    const byWardRows = await Application.findAll({
      attributes: ['ward', [fn('COUNT', col('id')), 'count']],
      group: ['ward'],
      where: { ward: { [Op.ne]: null } },
      order: [[literal('count'), 'DESC']],
      raw: true
    });
    const byWard = byWardRows.map(r => ({ ward: r.ward, count: Number(r.count) }));

    // Average days from submission to decision (approved/rejected)
    const decided = await Application.findAll({
      attributes: ['id', 'createdAt', 'updatedAt', 'status'],
      where: { status: { [Op.in]: ['approved', 'rejected'] } },
      raw: true
    });
    const avgDaysToDecision = decided.length
      ? (decided.reduce((sum, a) => sum + (new Date(a.updatedAt) - new Date(a.createdAt)), 0) / decided.length) / (1000 * 60 * 60 * 24)
      : 0;

    res.json({
      total,
      pending,
      approved: approvedTotal,
      approvedThisMonth,
      rejected,
      delayedOver14Days,
      avgDaysToDecision: Math.round(avgDaysToDecision * 10) / 10,
      byWard
    });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Get application by reference number (public)
app.get('/api/applications/reference/:referenceNumber', async (req, res) => {
  try {
    const application = await Application.findOne({ where: { referenceNumber: req.params.referenceNumber } });
    if (!application) return res.status(404).json({ error: 'Application not found' });
    res.json(application);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Search applications by reference / NRC / plot number
app.get('/api/applications/search', authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json([]);
    const { role, id } = req.user;
    const where = { [Op.or]: [
      { referenceNumber: { [Op.iLike]: `%${q}%` } },
      { plotNumber: { [Op.iLike]: `%${q}%` } },
      { '$applicant.nrcOrPassportNumber$': { [Op.iLike]: `%${q}%` } },
    ]};
    const include = [{ model: Applicant, as: 'applicant', attributes: ['fullName', 'nrcOrPassportNumber'] }];

    if (role === 'applicant') {
      where.createdBy = id;
    } else if (role === 'planner') {
      where[Op.or].push({ plannerId: id }, { stage: 'planning_review' });
    } else if (role === 'director') {
      where.stage = { [Op.in]: DIRECTOR_DECISION_STAGES };
    }
    // clerk: walk-in search across all applications (no extra restriction)

    const applications = await Application.findAll({ where, include, order: [['createdAt', 'DESC']] });
    res.json(applications);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Permits ---

app.get('/api/permits', authenticateToken, async (req, res) => {
  try {
    const where = req.user.role === 'applicant' ? { applicantId: req.user.id } : {};
    const permits = await Permit.findAll({
      where,
      include: [{ model: Application, as: 'application' }, { model: Site, as: 'site' }],
      order: [['createdAt', 'DESC']]
    });
    res.json(permits);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// Director creates permit after approval
app.post('/api/permits', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const { permitNumber, status, expiryDate, issueDate, siteId, applicantId, applicationId, type, category } = req.body;
    const application = await Application.findByPk(applicationId);
    if (!application) return res.status(404).json({ error: 'Application not found' });
    if (application.status !== 'approved') {
      return res.status(400).json({ error: 'Cannot create permit: application not approved' });
    }
    const permitNumberVal = permitNumber || await generatePermitNumber();
    const permit = await Permit.create({
      permitNumber: permitNumberVal,
      status: status || 'active',
      expiryDate,
      issueDate: issueDate || new Date(),
      signedBy: req.user.id,
      signedAt: new Date(),
      siteId,
      applicantId,
      applicationId,
      type,
      category
    });
    await Application.update({ stage: 'completed' }, { where: { id: applicationId } });
    res.status(201).json(permit);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/api/permits/number/:permitNumber', async (req, res) => {
  try {
    const permit = await Permit.findOne({ where: { permitNumber: req.params.permitNumber } });
    if (!permit) return res.status(404).json({ error: 'Permit not found' });
    res.json(permit);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Documents ---

app.get('/api/documents', authenticateToken, async (req, res) => {
  try {
    const where = req.user.role === 'applicant' ? { uploadedBy: req.user.id } : {};
    const documents = await Document.findAll({ where });
    res.json(documents);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/documents', authenticateToken, requireRole('applicant', 'clerk', 'planner', 'director'), async (req, res) => {
  try {
    const { name, originalName, type, url, relatedTo, relatedId } = req.body;
    const document = await Document.create({ name, originalName, type, url, relatedTo, relatedId, uploadedBy: req.user.id });
    res.status(201).json(document);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Fee Schedules ---
app.get('/api/fee-schedules', authenticateToken, async (req, res) => {
  try {
    const feeSchedules = await FeeSchedule.findAll({ where: { isActive: true } });
    res.json(feeSchedules);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/fee-schedules', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const { applicationType, category, feeAmount, currency, description } = req.body;
    const feeSchedule = await FeeSchedule.create({ applicationType, category, feeAmount, currency: currency || 'kwacha', description, isActive: true });
    res.status(201).json(feeSchedule);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Sites ---
app.get('/api/sites', authenticateToken, scopeToOwn, async (req, res) => {
  try {
    const where = req._scopeAll ? {} : {};
    const sites = await Site.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(sites);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/sites', authenticateToken, requireRole('clerk', 'director'), async (req, res) => {
  try {
    const { name, type, locationGPS, boundaryGeojson, description, ward, township, plotNumber } = req.body;
    const site = await Site.create({ name, type, locationGPS, boundaryGeojson, description, ward, township, plotNumber });
    res.status(201).json(site);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Inspections ---
app.get('/api/inspections', authenticateToken, requireRole('clerk', 'planner', 'director'), async (req, res) => {
  try {
    const inspections = await Inspection.findAll({ order: [['createdAt', 'DESC']] });
    res.json(inspections);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/inspections', authenticateToken, requireRole('clerk', 'planner', 'director'), async (req, res) => {
  try {
    const { applicationId, siteId, inspectionDate, gpsCoordinates, photographs, boundarySketch, findings, recommendation, conditions, validityPeriod } = req.body;
    const inspection = await Inspection.create({
      applicationId, siteId, inspectorId: req.user.id, inspectionDate, gpsCoordinates,
      photographs: photographs || [], boundarySketch, findings, recommendation, conditions, validityPeriod, status: 'planned'
    });
    res.status(201).json(inspection);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.patch('/api/inspections/:id/status', authenticateToken, requireRole('clerk', 'planner', 'director'), async (req, res) => {
  try {
    await Inspection.update({ status: req.body.status }, { where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Stages ---
app.get('/api/stages', authenticateToken, requireRole('clerk', 'planner', 'director'), async (req, res) => {
  try {
    const where = {};
    if (req.query.applicationId) where.applicationId = req.query.applicationId;
    const stages = await Stage.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(stages);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/stages', authenticateToken, requireRole('clerk', 'planner', 'director'), async (req, res) => {
  try {
    const { applicationId, name, description, targetDays, assignedTo } = req.body;
    const stage = await Stage.create({ applicationId, name, description, targetDays, assignedTo: assignedTo || req.user.id, status: 'pending' });
    res.status(201).json(stage);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Case Notes ---
app.get('/api/case-notes', authenticateToken, async (req, res) => {
  try {
    const where = {};
    if (req.query.applicationId) where.applicationId = req.query.applicationId;
    const { role, id } = req.user;

    if (role === 'applicant') {
      where.isInternal = false;
      const applications = await Application.findAll({ where: { createdBy: id } });
      const appIds = applications.map(a => a.id);
      if (appIds.length === 0) return res.json([]);
      where.applicationId = { [Op.in]: appIds };
    } else if (role === 'clerk') {
      const apps = await Application.findAll({
        where: { [Op.or]: [{ stage: 'clerk_review' }, { clerkId: id }] },
        attributes: ['id']
      });
      const appIds = apps.map(a => a.id);
      if (req.query.applicationId) {
        if (!appIds.includes(req.query.applicationId)) return res.json([]);
      } else {
        where.applicationId = { [Op.in]: appIds };
      }
      where[Op.and] = [{ [Op.or]: [{ isInternal: false }, { applicantId: id }] }];
    } else if (role === 'planner') {
      const apps = await Application.findAll({
        where: { [Op.or]: [{ plannerId: id }, { stage: 'planning_review' }, { stage: 'site_inspection' }, { stage: 'committee' }] },
        attributes: ['id']
      });
      const appIds = apps.map(a => a.id);
      if (req.query.applicationId) {
        if (!appIds.includes(req.query.applicationId)) return res.json([]);
      } else {
        where.applicationId = { [Op.in]: appIds };
      }
      where[Op.and] = [{ [Op.or]: [{ isInternal: false }, { applicantId: id }] }];
    }
    // director: sees all case notes

    const caseNotes = await CaseNote.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(caseNotes);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/case-notes', authenticateToken, requireRole('clerk', 'planner', 'director'), async (req, res) => {
  try {
    const { applicationId, note, isInternal } = req.body;
    const caseNote = await CaseNote.create({ applicationId, applicantId: req.user.id, note, isInternal: isInternal !== false });
    res.status(201).json(caseNote);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Committees ---
app.get('/api/committees', authenticateToken, requireRole('clerk', 'planner', 'director'), async (req, res) => {
  try {
    const committees = await Committee.findAll({ order: [['createdAt', 'DESC']] });
    res.json(committees);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/committees', authenticateToken, requireRole('clerk', 'director'), async (req, res) => {
  try {
    const { name, type, quorumRequired, meetingDate, agenda } = req.body;
    const committee = await Committee.create({ name, type, quorumRequired, meetingDate, agenda, status: 'scheduled' });
    res.status(201).json(committee);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Audit Logs ---
app.get('/api/audit-logs', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const auditLogs = await AuditLog.findAll({ order: [['createdAt', 'DESC']] });
    res.json(auditLogs);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/audit-logs', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const { action, entity, entityId, details, ipAddress } = req.body;
    const auditLog = await AuditLog.create({ applicantId: req.user.id, action, entity, entityId, details, ipAddress });
    res.status(201).json(auditLog);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Applicants (staff directory, no passwords) ---
app.get('/api/applicants', authenticateToken, requireRole('clerk', 'planner', 'director'), async (req, res) => {
  try {
    const applicants = await Applicant.findAll({
      attributes: ['id', 'applicantType', 'fullName', 'nrcOrPassportNumber', 'phoneNumber', 'email', 'role', 'status'],
      order: [['fullName', 'ASC']]
    });
    res.json(applicants);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Current user profile ---
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const applicant = await Applicant.findByPk(req.user.id, {
      attributes: ['id', 'applicantType', 'fullName', 'nrcOrPassportNumber', 'phoneNumber', 'email', 'role', 'status']
    });
    if (!applicant) return res.status(404).json({ error: 'Profile not found' });
    res.json(applicant);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.put('/api/profile', authenticateToken, async (req, res) => {
  try {
    const { fullName, nrcOrPassportNumber, phoneNumber, email } = req.body;
    const applicant = await Applicant.findByPk(req.user.id);
    if (!applicant) return res.status(404).json({ error: 'Profile not found' });
    await applicant.update({ fullName, nrcOrPassportNumber, phoneNumber, email });
    res.json({ id: applicant.id, applicantType: applicant.applicantType, fullName: applicant.fullName, nrcOrPassportNumber: applicant.nrcOrPassportNumber, phoneNumber: applicant.phoneNumber, email: applicant.email, role: applicant.role, status: applicant.status });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// --- Management / Town Clerk reports ---
app.get('/api/reports/summary', authenticateToken, requireRole('director'), async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);

    const total = await Application.count();
    const byStatus = await Application.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true
    });
    const byStage = await Application.findAll({
      attributes: ['stage', [fn('COUNT', col('id')), 'count']],
      group: ['stage'],
      raw: true
    });
    const byPermitType = await Application.findAll({
      attributes: ['permitType', [fn('COUNT', col('id')), 'count']],
      group: ['permitType'],
      raw: true
    });
    const byWard = await Application.findAll({
      attributes: ['ward', [fn('COUNT', col('id')), 'count']],
      group: ['ward'],
      where: { ward: { [Op.ne]: null } },
      raw: true
    });
    const approvedThisMonth = await Application.count({ where: { status: 'approved', updatedAt: { [Op.gte]: monthStart } } });
    const approvedThisQuarter = await Application.count({ where: { status: 'approved', updatedAt: { [Op.gte]: quarterStart } } });
    const byRole = await Applicant.findAll({
      attributes: ['role', [fn('COUNT', col('id')), 'count']],
      group: ['role'],
      raw: true
    });

    res.json({
      generatedAt: now,
      total,
      byStatus: byStatus.map(r => ({ status: r.status, count: Number(r.count) })),
      byStage: byStage.map(r => ({ stage: r.stage, count: Number(r.count) })),
      byPermitType: byPermitType.map(r => ({ permitType: r.permitType, count: Number(r.count) })),
      byWard: byWard.map(r => ({ ward: r.ward, count: Number(r.count) })),
      approvedThisMonth,
      approvedThisQuarter,
      byRole: byRole.map(r => ({ role: r.role, count: Number(r.count) }))
    });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 404
app.use('/api/*', (req, res) => res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` }));

// Global error handler
app.use((err, req, res, next) => {
  console.error('[GLOBAL ERROR]', err.message, err.stack);
  if (!res.headersSent) res.status(500).json({ error: err.message || 'Internal server error' });
});

// Serve frontend
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  const fs = require('fs');
  if (fs.existsSync(frontendDist) && fs.existsSync(path.join(frontendDist, 'index.html'))) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api/')) res.sendFile(path.join(frontendDist, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => res.json({ status: 'ok', note: 'frontend dist not built' }));
  }
}

console.log(`Server initialized with PACE workflow (clerk_review → planning_review → site_inspection → committee → director_decision)`);

module.exports = app;
