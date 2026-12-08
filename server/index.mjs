import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DB_PATH,
  bootstrapInitialCollections,
  getAllPatients,
  getPatientByMrin,
  getPatientPrescriptionHistory,
  getPatientPortalBundle,
  registerPatientAndTriage,
  upsertPatientRecord,
  saveDoctorPrescription,
  deletePatientRecord,
  completeTriageDossier,
  createLabOrder,
  updateLabOrderStatus,
  admitBed,
  dischargeBed,
  recordPharmacyCheckout,
  addStatRequest,
  updateStatRequestStatus,
  addNarcoticsEntry,
  addCashierDeposit,
  addVisitorPass,
  markAllNotificationsRead,
  updatePatientDoseStatus,
  getFullHospitalState,
  createPatientAppointment,
  updateAppointmentStatus,
  addPatientDocument,
  togglePatientDocumentShare,
  upsertPatientDependent,
  savePatientMembership,
  createDoorstepBooking,
  recordPatientBillingTransaction,
  settlePatientTransaction,
  savePatientFaceConsent,
  incrementMemberSavings,
  getPatientLoginAccounts,
  authenticatePatientAccount,
  getWardTelemetry,
  getWardAlerts,
  tickVirtualWardTelemetry,
  triggerWardAnomaly,
  createBedsideRequest,
  resolveWardAlert,
  upsertOtCase,
  upsertClinicalIncident,
  addLabPanicLog,
  issueBloodBankUnit
} from './db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);

// Load .env locally so Gemini key stays on the server side
function loadLocalEnv() {
  const envPath = path.resolve(__dirname, '../.env');
  const vars = {};
  try {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq > 0) {
          const key = trimmed.slice(0, eq).trim();
          const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
          vars[key] = val;
        }
      }
    }
  } catch (err) {
    console.warn('[Server] Could not read .env:', err.message);
  }
  return vars;
}

const fileEnv = loadLocalEnv();
const SERVER_GEMINI_KEY =
  process.env.GEMINI_API_KEY ||
  process.env.VITE_GEMINI_API_KEY ||
  fileEnv.GEMINI_API_KEY ||
  fileEnv.VITE_GEMINI_API_KEY ||
  '';

// Real-time SSE Event Bus
const sseClients = new Set();

function broadcastEvent(type, payload = {}) {
  const event = JSON.stringify({
    type,
    payload,
    timestamp: new Date().toISOString()
  });
  for (const res of sseClients) {
    try {
      res.write(`event: hospital\ndata: ${event}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

setInterval(() => {
  for (const res of sseClients) {
    try {
      res.write(': keepalive\n\n');
    } catch {
      sseClients.delete(res);
    }
  }
}, 25000);

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Vitality-Sector'
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        const err = new Error('Invalid JSON payload');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

async function handleGeminiProxy(body) {
  const apiKey = body.apiKeyOverride || SERVER_GEMINI_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('No Gemini API key configured on local server');
  }
  const models = body.model ? [body.model] : ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-2.0-flash'];
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: body.contents || [{ parts: [{ text: body.prompt || '' }] }],
        generationConfig: body.generationConfig || {
          temperature: 0.1,
          maxOutputTokens: 4096,
          thinkingConfig: { thinkingBudget: 0 }
        }
      })
    });
    if (upstream.ok) {
      const data = await upstream.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const textParts = parts.filter((p) => !p.thought);
      const text = (textParts.length > 0 ? textParts : parts)
        .map((p) => p.text)
        .filter(Boolean)
        .join('\n')
        .trim();
      if (text) return { text, model };
    }
  }
  throw new Error('All Gemini models failed on upstream call');
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Vitality-Sector'
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = parsedUrl.pathname;

  try {
    // Health check
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        service: 'vitality-os-local-core',
        dbPath: DB_PATH,
        connectedTerminals: sseClients.size,
        uptimeSeconds: Math.round(process.uptime())
      });
    }

    // Real-Time Server-Sent Events Stream
    if (req.method === 'GET' && pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*'
      });
      res.write(`event: hospital\ndata: ${JSON.stringify({ type: 'connected', clients: sseClients.size + 1 })}\n\n`);
      sseClients.add(res);
      req.on('close', () => {
        sseClients.delete(res);
      });
      return;
    }

    // Full hospital state snapshot
    if (req.method === 'GET' && pathname === '/api/state') {
      return sendJson(res, 200, getFullHospitalState());
    }

    // Idempotent initial collections seed
    if (req.method === 'POST' && pathname === '/api/bootstrap') {
      const body = await readBody(req);
      const changed = bootstrapInitialCollections(body);
      if (changed) broadcastEvent('state:bootstrapped');
      return sendJson(res, 200, { ok: true, seeded: changed, state: getFullHospitalState() });
    }

    // Patients search + directory (Receptionist / Doctor / Pharmacy)
    if (req.method === 'GET' && pathname === '/api/patients') {
      const q = parsedUrl.searchParams.get('q') || '';
      return sendJson(res, 200, { patients: getAllPatients(q) });
    }

    // Patient single dossier + prescription revisions
    const patientRxMatch = pathname.match(/^\/api\/patients\/([^/]+)\/prescriptions$/);
    if (req.method === 'GET' && patientRxMatch) {
      const mrin = decodeURIComponent(patientRxMatch[1]);
      return sendJson(res, 200, {
        patient: getPatientByMrin(mrin),
        history: getPatientPrescriptionHistory(mrin)
      });
    }

    const patientRxPutMatch = pathname.match(/^\/api\/patients\/([^/]+)\/prescription$/);
    if (req.method === 'PUT' && patientRxPutMatch) {
      const mrin = decodeURIComponent(patientRxPutMatch[1]);
      const body = await readBody(req);
      const updated = saveDoctorPrescription(mrin, body.activePrescription, body.doctorName);
      if (!updated) return sendJson(res, 404, { error: 'Patient not found' });
      broadcastEvent('prescription:updated', { mrin, doctorName: updated.activePrescription.doctorName });
      return sendJson(res, 200, { patient: updated, state: getFullHospitalState() });
    }

    const patientMatch = pathname.match(/^\/api\/patients\/([^/]+)$/);
    if (req.method === 'GET' && patientMatch) {
      const mrin = decodeURIComponent(patientMatch[1]);
      const patient = getPatientByMrin(mrin);
      if (!patient) return sendJson(res, 404, { error: 'Patient not found' });
      return sendJson(res, 200, { patient, prescriptionHistory: getPatientPrescriptionHistory(mrin) });
    }

    if (req.method === 'POST' && pathname === '/api/patients') {
      const body = await readBody(req);
      const result = registerPatientAndTriage(body.patient, body.initialDossier);
      broadcastEvent('patient:created', { mrin: result.patient.mrin });
      return sendJson(res, 201, { ...result, state: getFullHospitalState() });
    }

    if (req.method === 'PUT' && patientMatch) {
      const mrin = decodeURIComponent(patientMatch[1]);
      const body = await readBody(req);
      const updated = upsertPatientRecord({ ...(body.patient || body), mrin });
      broadcastEvent('patient:updated', { mrin });
      return sendJson(res, 200, { patient: updated, state: getFullHospitalState() });
    }

    if (req.method === 'DELETE' && patientMatch) {
      const mrin = decodeURIComponent(patientMatch[1]);
      deletePatientRecord(mrin);
      broadcastEvent('patient:deleted', { mrin });
      return sendJson(res, 200, { ok: true, state: getFullHospitalState() });
    }

    // Triage completion
    const triageMatch = pathname.match(/^\/api\/triage\/([^/]+)$/);
    if (req.method === 'PUT' && triageMatch) {
      const body = await readBody(req);
      const completed = completeTriageDossier(body.dossier || body);
      broadcastEvent('triage:updated', { id: completed.id, mrin: completed.patientMrin });
      return sendJson(res, 200, { dossier: completed, state: getFullHospitalState() });
    }

    // Diagnostic Lab orders
    if (req.method === 'POST' && pathname === '/api/lab-orders') {
      const body = await readBody(req);
      const order = createLabOrder(body.order || body);
      broadcastEvent('lab:updated', { orderId: order.orderId, mrin: order.patientMrin });
      return sendJson(res, 201, { order, state: getFullHospitalState() });
    }

    const labMatch = pathname.match(/^\/api\/lab-orders\/([^/]+)$/);
    if (req.method === 'PUT' && labMatch) {
      const orderId = decodeURIComponent(labMatch[1]);
      const body = await readBody(req);
      const order = updateLabOrderStatus(orderId, body.status, body.results, body.isPanic);
      if (!order) return sendJson(res, 404, { error: 'Lab order not found' });
      broadcastEvent('lab:updated', { orderId, status: order.status, isPanic: Boolean(order.isCriticalPanic) });
      return sendJson(res, 200, { order, state: getFullHospitalState() });
    }

    // Beds Management
    const bedAdmitMatch = pathname.match(/^\/api\/beds\/([^/]+)\/admit$/);
    if (req.method === 'PUT' && bedAdmitMatch) {
      const bedId = decodeURIComponent(bedAdmitMatch[1]);
      const body = await readBody(req);
      const bed = admitBed(bedId, body.patient, body.diagnosis, body.oxygenMode);
      if (!bed) return sendJson(res, 404, { error: 'Bed not found' });
      broadcastEvent('bed:updated', { bedId });
      return sendJson(res, 200, { bed, state: getFullHospitalState() });
    }

    const bedDischargeMatch = pathname.match(/^\/api\/beds\/([^/]+)\/discharge$/);
    if (req.method === 'PUT' && bedDischargeMatch) {
      const bedId = decodeURIComponent(bedDischargeMatch[1]);
      const bed = dischargeBed(bedId);
      if (!bed) return sendJson(res, 404, { error: 'Bed not found' });
      broadcastEvent('bed:updated', { bedId });
      return sendJson(res, 200, { bed, state: getFullHospitalState() });
    }

    // Pharmacy Portal Persistence
    if (req.method === 'POST' && pathname === '/api/pharmacy/checkout') {
      const body = await readBody(req);
      const invoice = recordPharmacyCheckout(body.invoice, body.cartItems || []);
      broadcastEvent('pharmacy:updated', { invoiceId: invoice.invoiceId });
      return sendJson(res, 201, { invoice, state: getFullHospitalState() });
    }

    if (req.method === 'POST' && pathname === '/api/pharmacy/stat') {
      const body = await readBody(req);
      const item = addStatRequest(body.statRequest || body);
      broadcastEvent('pharmacy:updated', { statId: item.id });
      return sendJson(res, 201, { statRequest: item, state: getFullHospitalState() });
    }

    const statMatch = pathname.match(/^\/api\/pharmacy\/stat\/([^/]+)$/);
    if (req.method === 'PUT' && statMatch) {
      const id = decodeURIComponent(statMatch[1]);
      const body = await readBody(req);
      const item = updateStatRequestStatus(id, body.status);
      if (!item) return sendJson(res, 404, { error: 'STAT request not found' });
      broadcastEvent('pharmacy:updated', { statId: id, status: item.status });
      return sendJson(res, 200, { statRequest: item, state: getFullHospitalState() });
    }

    if (req.method === 'POST' && pathname === '/api/pharmacy/narcotics') {
      const body = await readBody(req);
      const entry = addNarcoticsEntry(body.entry || body);
      broadcastEvent('pharmacy:updated', { narcoticsId: entry.id });
      return sendJson(res, 201, { entry, state: getFullHospitalState() });
    }

    // Receptionist Deposits & Visitor Passes
    if (req.method === 'POST' && pathname === '/api/reception/deposits') {
      const body = await readBody(req);
      const deposit = addCashierDeposit(body.deposit || body);
      broadcastEvent('reception:updated', { receiptNo: deposit.receiptNo });
      return sendJson(res, 201, { deposit, state: getFullHospitalState() });
    }

    if (req.method === 'POST' && pathname === '/api/reception/visitors') {
      const body = await readBody(req);
      const pass = addVisitorPass(body.pass || body);
      broadcastEvent('reception:updated', { passId: pass.id });
      return sendJson(res, 201, { pass, state: getFullHospitalState() });
    }

    // Virtual Ward Telemetry & Bedside Requests API
    if (req.method === 'GET' && pathname === '/api/ward/live') {
      return sendJson(res, 200, { telemetry: getWardTelemetry(), alerts: getWardAlerts() });
    }

    if (req.method === 'POST' && pathname === '/api/ward/anomaly') {
      const body = await readBody(req);
      const resData = triggerWardAnomaly(body.bedCode || 'B-102', body.active !== false);
      if (!resData) return sendJson(res, 404, { error: 'Bed not found' });
      broadcastEvent('ward:telemetry', { telemetry: resData.telemetry, alerts: resData.alerts });
      return sendJson(res, 200, { ok: true, ...resData });
    }

    // Ops Operation Theatre & Safety Incident Persistence
    if (req.method === 'POST' && pathname === '/api/ops/ot') {
      const body = await readBody(req);
      const item = upsertOtCase(body.item || body);
      broadcastEvent('ops:updated', { id: item.id });
      return sendJson(res, 200, { item, state: getFullHospitalState() });
    }

    if (req.method === 'POST' && pathname === '/api/ops/incidents') {
      const body = await readBody(req);
      const item = upsertClinicalIncident(body.item || body);
      broadcastEvent('ops:updated', { id: item.id });
      return sendJson(res, 200, { item, state: getFullHospitalState() });
    }

    // Lab Panic Log & Blood Bank Persistence
    if (req.method === 'POST' && pathname === '/api/lab/panic-logs') {
      const body = await readBody(req);
      const log = addLabPanicLog(body.log || body);
      broadcastEvent('lab:meta', { id: log.id });
      return sendJson(res, 201, { log, state: getFullHospitalState() });
    }

    if (req.method === 'PUT' && pathname === '/api/lab/blood-bank/issue') {
      const body = await readBody(req);
      const unit = issueBloodBankUnit(body.bloodGroup);
      if (!unit) return sendJson(res, 404, { error: 'Blood group unit not found' });
      broadcastEvent('lab:meta', { bloodGroup: body.bloodGroup });
      return sendJson(res, 200, { unit, state: getFullHospitalState() });
    }

    if (req.method === 'POST' && pathname === '/api/ward/requests') {
      const body = await readBody(req);
      const alertItem = createBedsideRequest(body);
      broadcastEvent('ward:alert', { id: alertItem.id, bedCode: alertItem.bedCode, mrin: alertItem.patientMrin });
      return sendJson(res, 201, { alert: alertItem, alerts: getWardAlerts() });
    }

    const wardResolveMatch = pathname.match(/^\/api\/ward\/requests\/([^/]+)\/resolve$/);
    if (req.method === 'PUT' && wardResolveMatch) {
      const id = decodeURIComponent(wardResolveMatch[1]);
      const resolved = resolveWardAlert(id);
      if (!resolved) return sendJson(res, 404, { error: 'Alert not found' });
      broadcastEvent('ward:alert', { id, resolved: true });
      return sendJson(res, 200, { alert: resolved, alerts: getWardAlerts(), telemetry: getWardTelemetry() });
    }

    // Notifications Read-All
    if (req.method === 'POST' && pathname === '/api/notifications/read-all') {
      markAllNotificationsRead();
      broadcastEvent('notification:read_all');
      return sendJson(res, 200, { ok: true, state: getFullHospitalState() });
    }

    // =========================================================================
    // STRICTLY ISOLATED PATIENT PORTAL ENDPOINTS (No hospital internal leakage)
    // =========================================================================
    if (req.method === 'GET' && pathname === '/api/patient-portal/accounts') {
      return sendJson(res, 200, { accounts: getPatientLoginAccounts() });
    }

    if (req.method === 'POST' && pathname === '/api/patient-portal/login') {
      const body = await readBody(req);
      const bundle = authenticatePatientAccount(body.identifier, body.password);
      if (!bundle) {
        return sendJson(res, 401, { error: 'Invalid patient email/MRIN or password (use 0000).' });
      }
      return sendJson(res, 200, { ok: true, bundle });
    }

    const ppApptPostMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/appointments$/);
    if (req.method === 'POST' && ppApptPostMatch) {
      const mrin = decodeURIComponent(ppApptPostMatch[1]);
      const body = await readBody(req);
      const appt = createPatientAppointment({ ...body.appointment, patientMrin: mrin });
      if (body.savingsDelta) incrementMemberSavings(mrin, body.savingsDelta);
      broadcastEvent('appointment:updated', { mrin, id: appt.id });
      return sendJson(res, 201, { appointment: appt, bundle: getPatientPortalBundle(mrin) });
    }

    const ppApptPutMatch = pathname.match(/^\/api\/patient-portal\/appointments\/([^/]+)$/);
    if (req.method === 'PUT' && ppApptPutMatch) {
      const id = decodeURIComponent(ppApptPutMatch[1]);
      const body = await readBody(req);
      const appt = updateAppointmentStatus(id, body.status);
      if (!appt) return sendJson(res, 404, { error: 'Appointment not found' });
      broadcastEvent('appointment:updated', { mrin: appt.patientMrin, id });
      return sendJson(res, 200, { appointment: appt, bundle: getPatientPortalBundle(appt.patientMrin) });
    }

    const ppLabBookingMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/lab-bookings$/);
    if (req.method === 'POST' && ppLabBookingMatch) {
      const mrin = decodeURIComponent(ppLabBookingMatch[1]);
      const body = await readBody(req);
      const patient = getPatientByMrin(mrin);
      if (!patient) return sendJson(res, 404, { error: 'Patient not found' });
      const order = createLabOrder({
        orderId: `ORD-${Date.now().toString().slice(-4)}`,
        testId: body.testId || `PKG-${Date.now().toString().slice(-4)}`,
        testCode: body.testCode || 'VTL-PKG',
        testName: body.testName,
        department: body.department || 'Preventive Diagnostics',
        patientMrin: mrin,
        patientName: body.bookedForName || patient.fullName,
        doctorName: body.homeCollection ? 'Home Phlebotomy Dispatch' : 'Self-Booked Patient Portal',
        priority: body.priority || 'routine',
        orderedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: body.homeCollection ? 'sample_collected' : 'ordered',
        priceBDT: body.feeBDT ?? 850,
        homeCollection: Boolean(body.homeCollection),
        collectionAddress: body.collectionAddress || '',
        scheduledSlot: body.scheduledSlot || 'Today'
      });
      recordPatientBillingTransaction(
        {
          id: `TX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          patientMrin: mrin,
          category: body.category || 'lab',
          description: `${body.testName}${body.homeCollection ? ' (Home Sample Pickup)' : ''}`,
          mrpBDT: body.mrpBDT ?? body.feeBDT ?? 850,
          paidBDT: body.paid ? (body.feeBDT ?? 850) : 0,
          dueBDT: body.paid ? 0 : (body.feeBDT ?? 850),
          paymentMethod: body.paid ? (body.paymentMethod || 'Online Pay') : 'Pending',
          status: body.paid ? 'paid' : 'pending',
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        body.savingsDelta || 0
      );
      broadcastEvent('lab:updated', { orderId: order.orderId, mrin });
      return sendJson(res, 201, { order, bundle: getPatientPortalBundle(mrin) });
    }

    const ppDocPostMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/documents$/);
    if (req.method === 'POST' && ppDocPostMatch) {
      const mrin = decodeURIComponent(ppDocPostMatch[1]);
      const body = await readBody(req);
      const doc = addPatientDocument({ ...body.document, patientMrin: mrin });
      broadcastEvent('patient:updated', { mrin });
      return sendJson(res, 201, { document: doc, bundle: getPatientPortalBundle(mrin) });
    }

    const ppDocShareMatch = pathname.match(/^\/api\/patient-portal\/documents\/([^/]+)\/share$/);
    if (req.method === 'PUT' && ppDocShareMatch) {
      const id = decodeURIComponent(ppDocShareMatch[1]);
      const body = await readBody(req);
      const doc = togglePatientDocumentShare(id, body.sharedWithDoctor);
      if (!doc) return sendJson(res, 404, { error: 'Document not found' });
      broadcastEvent('patient:updated', { mrin: doc.patientMrin });
      return sendJson(res, 200, { document: doc, bundle: getPatientPortalBundle(doc.patientMrin) });
    }

    const ppDepPostMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/dependents$/);
    if (req.method === 'POST' && ppDepPostMatch) {
      const mrin = decodeURIComponent(ppDepPostMatch[1]);
      const body = await readBody(req);
      const dep = upsertPatientDependent({ ...body.dependent, ownerMrin: mrin });
      broadcastEvent('patient:updated', { mrin });
      return sendJson(res, 201, { dependent: dep, bundle: getPatientPortalBundle(mrin) });
    }

    const ppMemberMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/membership$/);
    if (req.method === 'PUT' && ppMemberMatch) {
      const mrin = decodeURIComponent(ppMemberMatch[1]);
      const body = await readBody(req);
      const membership = savePatientMembership({ ...body.membership, patientMrin: mrin });
      broadcastEvent('patient:updated', { mrin });
      return sendJson(res, 200, { membership, bundle: getPatientPortalBundle(mrin) });
    }

    const ppDoorstepMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/doorstep$/);
    if (req.method === 'POST' && ppDoorstepMatch) {
      const mrin = decodeURIComponent(ppDoorstepMatch[1]);
      const body = await readBody(req);
      const booking = createDoorstepBooking({ ...body.booking, patientMrin: mrin });
      recordPatientBillingTransaction(
        {
          id: `TX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          patientMrin: mrin,
          category: 'doorstep',
          description: `Doorstep Care: ${booking.serviceLabel || booking.serviceType} (${booking.scheduledDate})`,
          mrpBDT: body.mrpBDT ?? booking.feeBDT,
          paidBDT: body.paid ? booking.feeBDT : 0,
          dueBDT: body.paid ? 0 : booking.feeBDT,
          paymentMethod: body.paid ? (body.paymentMethod || 'AutoPay / Online') : 'Pending',
          status: body.paid ? 'paid' : 'pending',
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        body.savingsDelta || 0
      );
      broadcastEvent('patient:updated', { mrin });
      return sendJson(res, 201, { booking, bundle: getPatientPortalBundle(mrin) });
    }

    const ppPharmaOrderMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/pharmacy-order$/);
    if (req.method === 'POST' && ppPharmaOrderMatch) {
      const mrin = decodeURIComponent(ppPharmaOrderMatch[1]);
      const body = await readBody(req);
      const invoice = recordPharmacyCheckout(body.invoice, body.cartItems || []);
      recordPatientBillingTransaction(
        {
          id: invoice.invoiceId,
          patientMrin: mrin,
          category: 'pharmacy',
          description: `Pharmacy Home Delivery (${invoice.items?.length || 0} meds)`,
          mrpBDT: invoice.subtotal,
          paidBDT: invoice.total,
          dueBDT: 0,
          paymentMethod: invoice.paymentMethod || 'bKash',
          status: 'paid',
          createdAt: invoice.timestamp
        },
        invoice.discount || 0
      );
      broadcastEvent('pharmacy:updated', { invoiceId: invoice.invoiceId, mrin });
      return sendJson(res, 201, { invoice, bundle: getPatientPortalBundle(mrin) });
    }

    const ppTxPostMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/transactions$/);
    if (req.method === 'POST' && ppTxPostMatch) {
      const mrin = decodeURIComponent(ppTxPostMatch[1]);
      const body = await readBody(req);
      const tx = recordPatientBillingTransaction({ ...body.transaction, patientMrin: mrin }, body.savingsDelta || 0);
      broadcastEvent('reception:updated', { mrin, id: tx.id });
      return sendJson(res, 201, { transaction: tx, bundle: getPatientPortalBundle(mrin) });
    }

    const ppTxPayMatch = pathname.match(/^\/api\/patient-portal\/transactions\/([^/]+)\/pay$/);
    if (req.method === 'POST' && ppTxPayMatch) {
      const id = decodeURIComponent(ppTxPayMatch[1]);
      const body = await readBody(req);
      const tx = settlePatientTransaction(id, body.paymentMethod);
      if (!tx) return sendJson(res, 404, { error: 'Transaction not found' });
      broadcastEvent('patient:updated', { mrin: tx.patientMrin });
      return sendJson(res, 200, { transaction: tx, bundle: getPatientPortalBundle(tx.patientMrin) });
    }

    const ppFaceMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/face-consent$/);
    if (req.method === 'PUT' && ppFaceMatch) {
      const mrin = decodeURIComponent(ppFaceMatch[1]);
      const body = await readBody(req);
      const consent = savePatientFaceConsent({ ...body.consent, patientMrin: mrin });
      broadcastEvent('patient:updated', { mrin });
      return sendJson(res, 200, { consent, bundle: getPatientPortalBundle(mrin) });
    }

    // External self-onboarding so new non-registered patients can create a cloud PHR & upload external records
    if (req.method === 'POST' && pathname === '/api/patient-portal/external-register') {
      const body = await readBody(req);
      const newMrin = `EXT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const patient = {
        mrin: newMrin,
        fullName: body.fullName || 'External Guest Patient',
        age: Number(body.age || 32),
        gender: body.gender || 'Male',
        bloodGroup: body.bloodGroup || 'O+',
        phone: body.phone || '+880 1700-000099',
        email: `${(body.fullName || 'guest').toLowerCase().replace(/\s+/g, '')}@external.phr`,
        emergencyContact: { name: 'Family Caregiver', relation: 'Emergency Contact', phone: body.phone || '999' },
        appointmentDate: new Date().toISOString().split('T')[0],
        appointmentTime: 'Walk-in / Self-Registered',
        isToday: false,
        vitals: { bloodPressure: '120/80 mmHg', heartRate: 74, spO2: 98, bmi: 23.5, temperature: '98.4 F' },
        chiefComplaints: ['External PHR Self-Registration'],
        pastMedicalHistory: [],
        knownDrugAllergies: [],
        clinicLabReports: [],
        activePrescription: {
          prescriptionId: `EXT-RX-${Date.now().toString().slice(-4)}`,
          prescribedDate: new Date().toISOString().split('T')[0],
          doctorName: 'External / Self-Managed',
          licenseNumber: 'EXT-PHR',
          clinicName: 'External Care Provider',
          diagnosis: 'External Medical Records Profile',
          medicines: [],
          clinicalAdvice: ['Upload external prescriptions or lab scans for physician review.']
        },
        orderedDiagnosticTests: []
      };
      upsertPatientRecord(patient);
      if (body.initialDocument) {
        addPatientDocument({ ...body.initialDocument, patientMrin: newMrin });
      }
      broadcastEvent('patient:created', { mrin: newMrin });
      return sendJson(res, 201, { bundle: getPatientPortalBundle(newMrin) });
    }

    const ppDoseMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)\/dose$/);
    if (req.method === 'POST' && ppDoseMatch) {
      const mrin = decodeURIComponent(ppDoseMatch[1]);
      const body = await readBody(req);
      const updated = updatePatientDoseStatus(mrin, body.medId, body.action, body.skipReason);
      if (!updated) return sendJson(res, 404, { error: 'Patient not found' });
      broadcastEvent('patient:dose_logged', { mrin, medId: body.medId, action: body.action });
      return sendJson(res, 200, { bundle: getPatientPortalBundle(mrin) });
    }

    const ppBundleMatch = pathname.match(/^\/api\/patient-portal\/([^/]+)$/);
    if (req.method === 'GET' && ppBundleMatch) {
      const mrin = decodeURIComponent(ppBundleMatch[1]);
      const bundle = getPatientPortalBundle(mrin === 'default' ? '' : mrin);
      if (!bundle) return sendJson(res, 404, { error: 'Patient not found' });
      return sendJson(res, 200, bundle);
    }

    if (req.method === 'GET' && pathname === '/api/patient-portal') {
      const bundle = getPatientPortalBundle('');
      return sendJson(res, 200, bundle || { error: 'No patient seeded' });
    }

    // Server-side Gemini AI Proxy
    if (req.method === 'POST' && pathname === '/api/ai/gemini') {
      const body = await readBody(req);
      const result = await handleGeminiProxy(body);
      return sendJson(res, 200, result);
    }

    sendJson(res, 404, { error: `Unknown endpoint: ${pathname}` });
  } catch (err) {
    const statusCode = err?.statusCode || 500;
    if (statusCode >= 500) {
      console.error(`[Server Error] ${req.method} ${pathname}:`, err);
    }
    sendJson(res, statusCode, { error: err.message || 'Internal server error' });
  }
});

// 2-Second Virtual Ward Sensor Loop (pushes realistic baseline/distress vitals over SSE)
setInterval(() => {
  try {
    const telemetry = tickVirtualWardTelemetry();
    if (sseClients.size > 0) {
      broadcastEvent('ward:telemetry', { telemetry, alerts: getWardAlerts() });
    }
  } catch (err) {
    console.error('[Virtual Ward Loop Error]', err);
  }
}, 2000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n[Vitality-OS Local Core] Running at http://0.0.0.0:${PORT}`);
  console.log(`[Vitality-OS SQLite DB]  ${DB_PATH}`);
  console.log(`[Vitality-OS SSE Bus]    http://localhost:${PORT}/api/events\n`);
});
