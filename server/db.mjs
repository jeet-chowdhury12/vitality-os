import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INITIAL_PATIENTS } from '../src/data/patientsDatabase.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = path.join(__dirname, 'hospital.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = OFF;');

// Initialize relational + document schema for all disconnected sectors
db.exec(`
  CREATE TABLE IF NOT EXISTS patients (
    mrin TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    age INTEGER NOT NULL,
    gender TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_patients_name ON patients(full_name);
  CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone);

  CREATE TABLE IF NOT EXISTS prescriptions_history (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    doctor_name TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    prescribed_date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_rx_mrin ON prescriptions_history(patient_mrin);

  CREATE TABLE IF NOT EXISTS triage_queue (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    status TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lab_orders (
    order_id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    status TEXT NOT NULL,
    is_critical_panic INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS beds (
    id TEXT PRIMARY KEY,
    ward_name TEXT NOT NULL,
    status TEXT NOT NULL,
    patient_mrin TEXT,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pharmacy_inventory (
    id TEXT PRIMARY KEY,
    brand_name TEXT NOT NULL,
    stock_units INTEGER NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS stat_requests (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    status TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS narcotics_ledger (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cold_chain_logs (
    refrigerator_id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pharmacy_invoices (
    invoice_id TEXT PRIMARY KEY,
    patient_mrin TEXT,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS visitor_passes (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cashier_deposits (
    receipt_no TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    target_role TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patient_appointments (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    doctor_name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    consultation_mode TEXT NOT NULL,
    appointment_date TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    status TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_appt_mrin ON patient_appointments(patient_mrin);

  CREATE TABLE IF NOT EXISTS patient_documents (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    category TEXT NOT NULL,
    shared_with_doctor INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_doc_mrin ON patient_documents(patient_mrin);

  CREATE TABLE IF NOT EXISTS patient_dependents (
    id TEXT PRIMARY KEY,
    owner_mrin TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patient_memberships (
    patient_mrin TEXT PRIMARY KEY,
    plan_name TEXT NOT NULL,
    autopay_enabled INTEGER NOT NULL DEFAULT 0,
    lifetime_savings_bdt REAL NOT NULL DEFAULT 0,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patient_doorstep_bookings (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    service_type TEXT NOT NULL,
    status TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patient_billing_transactions (
    id TEXT PRIMARY KEY,
    patient_mrin TEXT NOT NULL,
    status TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patient_face_consent (
    patient_mrin TEXT PRIMARY KEY,
    enrolled INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patient_auth (
    mrin TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    password TEXT NOT NULL DEFAULT '0000'
  );

  CREATE TABLE IF NOT EXISTS vitals_telemetry (
    bed_code TEXT PRIMARY KEY,
    ward_name TEXT NOT NULL,
    patient_mrin TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    heart_rate INTEGER NOT NULL,
    spo2 INTEGER NOT NULL,
    bp_systolic INTEGER NOT NULL,
    bp_diastolic INTEGER NOT NULL,
    temp_f REAL NOT NULL,
    resp_rate INTEGER NOT NULL,
    news2_score INTEGER NOT NULL,
    risk_level TEXT NOT NULL,
    anomaly_active INTEGER NOT NULL DEFAULT 0,
    recorded_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS alerts_requests (
    id TEXT PRIMARY KEY,
    bed_code TEXT NOT NULL,
    patient_mrin TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    category TEXT NOT NULL,
    priority TEXT NOT NULL,
    status TEXT NOT NULL,
    note TEXT NOT NULL,
    created_at TEXT NOT NULL,
    created_ms INTEGER NOT NULL,
    resolved_at TEXT,
    response_seconds INTEGER
  );

  CREATE TABLE IF NOT EXISTS ot_cases (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS clinical_incidents (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lab_panic_logs (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS blood_bank_units (
    blood_group TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL,
    data TEXT NOT NULL
  );
`);

function nowIso() {
  return new Date().toISOString();
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function countRows(table) {
  return db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
}

function parseJsonRows(rows) {
  return rows.map((r) => JSON.parse(r.data));
}

function nextSortOrder(table) {
  const row = db.prepare(`SELECT MIN(sort_order) AS min_ord FROM ${table}`).get();
  return row && typeof row.min_ord === 'number' ? row.min_ord - 1 : 0;
}

// Idempotently seed all 13 initial patients + 0000 credentials on boot
export function ensureInitialPatientsSeeded() {
  const insertPatient = db.prepare(`
    INSERT OR IGNORE INTO patients (mrin, full_name, phone, age, gender, blood_group, updated_at, data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertRx = db.prepare(`
    INSERT OR IGNORE INTO prescriptions_history (id, patient_mrin, doctor_name, diagnosis, prescribed_date, created_at, data)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const upsertAuth = db.prepare(`
    INSERT OR REPLACE INTO patient_auth (mrin, email, password)
    VALUES (?, ?, '0000')
  `);

  const ts = nowIso();
  for (const p of INITIAL_PATIENTS) {
    const existing = getPatientByMrin(p.mrin);
    if (!existing) {
      insertPatient.run(p.mrin, p.fullName, p.phone, p.age, p.gender, p.bloodGroup, ts, JSON.stringify(p));
      if (p.activePrescription) {
        insertRx.run(
          `${p.activePrescription.prescriptionId || 'rx'}-init-${p.mrin}`,
          p.mrin,
          p.activePrescription.doctorName || 'Attending Physician',
          p.activePrescription.diagnosis || '',
          p.activePrescription.prescribedDate || '',
          ts,
          JSON.stringify(p.activePrescription)
        );
      }
    } else if (existing.email !== p.email || !existing.isToday) {
      const normalized = { ...existing, email: p.email, isToday: true };
      db.prepare(`UPDATE patients SET data = ? WHERE mrin = ?`).run(JSON.stringify(normalized), p.mrin);
    }
    upsertAuth.run(p.mrin, p.email);
  }

  // Ensure every patient row has a 0000 login entry
  const allRows = db.prepare(`SELECT mrin, data FROM patients`).all();
  for (const r of allRows) {
    const parsed = JSON.parse(r.data);
    upsertAuth.run(r.mrin, parsed.email || `${r.mrin.toLowerCase()}@vitality.bd`);
  }
}

ensureInitialPatientsSeeded();

export function ensureOpsSeeded() {
  if (countRows('ot_cases') === 0) {
    const initialOt = [
      { id: 'OT-101', theatre: 'OT Suite 1 • Cardiac & Vascular', procedure: 'Coronary Angiogram & Stent Placement', surgeon: 'Dr. Marcus Vance', patientName: 'Arthur Pendelton', patientMrin: 'MRIN-89210', scheduledTime: '09:30 AM', stage: 'In Surgery', whoChecklistSigned: true },
      { id: 'OT-102', theatre: 'OT Suite 2 • General & Urology', procedure: 'TURP Endoscopic Prostate Resection', surgeon: 'Dr. Saifur Rahman', patientName: 'Abul Kalam Azad', patientMrin: 'MRIN-50109', scheduledTime: '11:45 AM', stage: 'Preparing', whoChecklistSigned: true },
      { id: 'OT-103', theatre: 'OT Suite 3 • Obstetrics & Emergency', procedure: 'Elective Lower Segment Cesarean Standby', surgeon: 'Dr. Farzana Yasmin', patientName: 'Sadia Afrin', patientMrin: 'MRIN-50107', scheduledTime: '02:00 PM', stage: 'Ready', whoChecklistSigned: false }
    ];
    initialOt.forEach((item, idx) => {
      db.prepare(`INSERT OR IGNORE INTO ot_cases (id, sort_order, data) VALUES (?, ?, ?)`)
        .run(item.id, idx, JSON.stringify(item));
    });
  }
  if (countRows('clinical_incidents') === 0) {
    const initialIncidents = [
      { id: 'INC-204', title: 'Ward 3 bedside rail latch loose on Bed B-14', department: 'General Ward • Nursing', severity: 'Moderate', reportedBy: 'Sr. Nurse Farzana', reportedAt: '08:15 AM', status: 'Investigating', notes: 'Patient moved to adjacent sanitized bed; biomedical carpenter notified.' },
      { id: 'INC-205', title: 'Near-miss lookalike ampoule flagged prior to IV draw', department: 'Emergency Triage', severity: 'High', reportedBy: 'Md. Shahidul (PharmD)', reportedAt: '09:02 AM', status: 'Resolved', notes: 'Tall-man lettering labels applied on crash cart drawer.' }
    ];
    initialIncidents.forEach((item, idx) => {
      db.prepare(`INSERT OR IGNORE INTO clinical_incidents (id, sort_order, data) VALUES (?, ?, ?)`)
        .run(item.id, idx, JSON.stringify(item));
    });
  }
}

ensureOpsSeeded();

export function getPatientLoginAccounts() {
  const rows = db.prepare(`
    SELECT a.mrin, a.email, p.full_name
    FROM patient_auth a
    JOIN patients p ON p.mrin = a.mrin
    ORDER BY p.rowid ASC
  `).all();
  return rows.map((r) => ({
    mrin: r.mrin,
    fullName: r.full_name,
    email: r.email
  }));
}

export function authenticatePatientAccount(identifier, password) {
  const idClean = String(identifier || '').trim().toLowerCase();
  const pwClean = String(password || '').trim();
  if (!idClean || !pwClean) return null;

  const row = db.prepare(`
    SELECT mrin, email, password FROM patient_auth
    WHERE lower(email) = ? OR lower(mrin) = ?
    LIMIT 1
  `).get(idClean, idClean);

  if (!row || row.password !== pwClean) {
    return null;
  }

  return getPatientPortalBundle(row.mrin);
}

// Idempotent table seeding from canonical TS constants when DB starts fresh
export function bootstrapInitialCollections(payload = {}) {
  const seedCollection = (table, keyField, items, extraColsFn) => {
    if (!Array.isArray(items) || items.length === 0 || countRows(table) > 0) return false;
    items.forEach((item, index) => {
      extraColsFn(item, index);
    });
    return true;
  };

  let seededAny = false;

  if (seedCollection('triage_queue', 'id', payload.triageQueue, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO triage_queue (id, patient_mrin, status, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
      .run(item.id, item.patientMrin, item.status || 'waiting_triage', idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('lab_orders', 'orderId', payload.labOrders, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO lab_orders (order_id, patient_mrin, status, is_critical_panic, sort_order, data) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(item.orderId, item.patientMrin, item.status || 'ordered', item.isCriticalPanic ? 1 : 0, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('beds', 'id', payload.beds, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO beds (id, ward_name, status, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?, ?, ?)`)
      .run(item.id, item.wardName, item.status, item.patientMrin || null, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('pharmacy_inventory', 'id', payload.pharmacyInventory, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO pharmacy_inventory (id, brand_name, stock_units, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
      .run(item.id, item.brandName, item.stockUnits ?? 0, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('stat_requests', 'id', payload.statRequests, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO stat_requests (id, patient_mrin, status, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
      .run(item.id, item.patientMrin, item.status || 'pending', idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('narcotics_ledger', 'id', payload.narcoticsLedger, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO narcotics_ledger (id, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
      .run(item.id, item.patientMrin, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('cold_chain_logs', 'refrigeratorId', payload.coldChainLogs, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO cold_chain_logs (refrigerator_id, sort_order, data) VALUES (?, ?, ?)`)
      .run(item.refrigeratorId, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('visitor_passes', 'id', payload.visitorPasses, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO visitor_passes (id, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
      .run(item.id, item.patientMrin, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('cashier_deposits', 'receiptNo', payload.cashierDeposits, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO cashier_deposits (receipt_no, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
      .run(item.receiptNo, item.patientMrin, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('notifications', 'id', payload.notifications, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO notifications (id, target_role, read, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
      .run(item.id, item.targetRole || 'all', item.read ? 1 : 0, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('audit_logs', 'id', payload.auditLogs, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO audit_logs (id, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
      .run(item.id, item.mrin || null, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('ot_cases', 'id', payload.otCases, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO ot_cases (id, sort_order, data) VALUES (?, ?, ?)`)
      .run(item.id, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('clinical_incidents', 'id', payload.incidents, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO clinical_incidents (id, sort_order, data) VALUES (?, ?, ?)`)
      .run(item.id, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('lab_panic_logs', 'id', payload.panicLogs, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO lab_panic_logs (id, sort_order, data) VALUES (?, ?, ?)`)
      .run(item.id, idx, JSON.stringify(item));
  })) seededAny = true;

  if (seedCollection('blood_bank_units', 'bloodGroup', payload.bloodBank, (item, idx) => {
    db.prepare(`INSERT OR IGNORE INTO blood_bank_units (blood_group, sort_order, data) VALUES (?, ?, ?)`)
      .run(item.bloodGroup, idx, JSON.stringify(item));
  })) seededAny = true;

  return seededAny;
}

export function getAllPatients(query = '') {
  const q = query.trim();
  if (!q) {
    return parseJsonRows(db.prepare(`SELECT data FROM patients ORDER BY rowid DESC`).all());
  }
  const like = `%${q}%`;
  return parseJsonRows(
    db.prepare(`
      SELECT data FROM patients
      WHERE lower(full_name) LIKE lower(?)
         OR lower(mrin) LIKE lower(?)
         OR lower(phone) LIKE lower(?)
      ORDER BY rowid DESC
    `).all(like, like, like)
  );
}

export function getPatientByMrin(mrin) {
  const row = db.prepare(`SELECT data FROM patients WHERE mrin = ?`).get(mrin);
  return row ? JSON.parse(row.data) : null;
}

export function getPatientPrescriptionHistory(mrin) {
  return parseJsonRows(
    db.prepare(`SELECT data FROM prescriptions_history WHERE patient_mrin = ? ORDER BY rowid DESC`).all(mrin)
  );
}

// Isolated projection strictly for Patient Mobile App (never leaks hospital staff queues/inventory)
export function getPatientPortalBundle(mrin) {
  const patient = mrin
    ? getPatientByMrin(mrin)
    : (() => {
        const first = db.prepare(`SELECT data FROM patients ORDER BY rowid DESC LIMIT 1`).get();
        return first ? JSON.parse(first.data) : null;
      })();

  if (!patient) return null;

  const availablePatients = db.prepare(`SELECT mrin, full_name FROM patients ORDER BY rowid DESC`).all().map((r) => ({
    mrin: r.mrin,
    fullName: r.full_name
  }));

  const appointments = parseJsonRows(
    db.prepare(`SELECT data FROM patient_appointments WHERE patient_mrin = ? ORDER BY sort_order ASC`).all(patient.mrin)
  );
  const documents = parseJsonRows(
    db.prepare(`SELECT data FROM patient_documents WHERE patient_mrin = ? ORDER BY sort_order ASC`).all(patient.mrin)
  );
  const dependents = parseJsonRows(
    db.prepare(`SELECT data FROM patient_dependents WHERE owner_mrin = ? ORDER BY sort_order ASC`).all(patient.mrin)
  );
  const membershipRow = db.prepare(`SELECT data FROM patient_memberships WHERE patient_mrin = ?`).get(patient.mrin);
  const membership = membershipRow
    ? JSON.parse(membershipRow.data)
    : {
        patientMrin: patient.mrin,
        enrolled: false,
        planId: 'none',
        planName: 'Pay-As-You-Go Standard',
        autopayEnabled: false,
        autopayMethod: 'UPI AutoPay',
        autopayHandle: '',
        lifetimeSavingsBDT: 0,
        memberSince: null,
        renewalDate: null
      };

  const doorstepBookings = parseJsonRows(
    db.prepare(`SELECT data FROM patient_doorstep_bookings WHERE patient_mrin = ? ORDER BY sort_order ASC`).all(patient.mrin)
  );
  const transactions = parseJsonRows(
    db.prepare(`SELECT data FROM patient_billing_transactions WHERE patient_mrin = ? ORDER BY sort_order ASC`).all(patient.mrin)
  );
  const faceRow = db.prepare(`SELECT data FROM patient_face_consent WHERE patient_mrin = ?`).get(patient.mrin);
  const faceConsent = faceRow
    ? JSON.parse(faceRow.data)
    : {
        patientMrin: patient.mrin,
        enrolled: false,
        consentOpdCheckin: true,
        consentEmergencyId: true,
        consentShareAudit: true,
        snapshotDataUrl: null,
        updatedAt: null
      };

  const labOrders = parseJsonRows(
    db.prepare(`SELECT data FROM lab_orders WHERE patient_mrin = ? ORDER BY sort_order ASC`).all(patient.mrin)
  );
  const pharmacyInventory = parseJsonRows(
    db.prepare(`SELECT data FROM pharmacy_inventory ORDER BY sort_order ASC`).all()
  );
  const deposits = parseJsonRows(
    db.prepare(`SELECT data FROM cashier_deposits WHERE patient_mrin = ? ORDER BY sort_order ASC`).all(patient.mrin)
  );

  const bedRow = db.prepare(`SELECT * FROM vitals_telemetry WHERE patient_mrin = ? LIMIT 1`).get(patient.mrin);
  const bedsideTelemetry = bedRow ? mapTelemetryRow(bedRow) : null;
  const bedsideRequests = db
    .prepare(`SELECT * FROM alerts_requests WHERE patient_mrin = ? ORDER BY created_ms DESC LIMIT 8`)
    .all(patient.mrin)
    .map(mapAlertRow);

  const totalConfirmedQueue = db
    .prepare(`SELECT COUNT(*) AS count FROM patient_appointments WHERE status = 'confirmed'`)
    .get().count;
  const queueAheadCount = appointments.some(a => a.status === 'confirmed')
    ? Math.max(1, Math.min(4, totalConfirmedQueue))
    : 0;

  return {
    patient,
    prescriptionHistory: getPatientPrescriptionHistory(patient.mrin),
    patientDirectory: availablePatients,
    appointments,
    documents,
    dependents,
    membership,
    doorstepBookings,
    transactions,
    faceConsent,
    labOrders,
    pharmacyInventory,
    deposits,
    bedsideTelemetry,
    bedsideRequests,
    queueAheadCount
  };
}

export function createPatientAppointment(appt) {
  const ord = nextSortOrder('patient_appointments');
  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT OR REPLACE INTO patient_appointments
      (id, patient_mrin, doctor_name, specialty, consultation_mode, appointment_date, time_slot, status, sort_order, data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      appt.id,
      appt.patientMrin,
      appt.doctorName,
      appt.specialty,
      appt.consultationMode,
      appt.appointmentDate,
      appt.timeSlot,
      appt.status || 'confirmed',
      ord,
      JSON.stringify(appt)
    );

    if (appt.feeBDT > 0) {
      const txOrd = nextSortOrder('patient_billing_transactions');
      const tx = {
        id: `TX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        patientMrin: appt.patientMrin,
        category: appt.category || 'consultation',
        description: `${appt.specialty} (${appt.consultationMode === 'video' ? 'Video Consult' : 'In-Hospital'}) — ${appt.doctorName}`,
        mrpBDT: appt.mrpBDT ?? appt.feeBDT,
        paidBDT: appt.paid ? appt.feeBDT : 0,
        dueBDT: appt.paid ? 0 : appt.feeBDT,
        paymentMethod: appt.paid ? (appt.paymentMethod || 'Online Mandate') : 'Pending',
        status: appt.paid ? 'paid' : 'pending',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      db.prepare(`INSERT OR REPLACE INTO patient_billing_transactions (id, patient_mrin, status, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
        .run(tx.id, tx.patientMrin, tx.status, txOrd, JSON.stringify(tx));
    }

    addNotification({
      id: `notif-appt-${Date.now()}`,
      title: `New Appointment: ${appt.bookedForName || appt.patientMrin}`,
      message: `${appt.consultationMode === 'video' ? 'Video' : 'In-Hospital'} with ${appt.doctorName} on ${appt.appointmentDate} at ${appt.timeSlot}.`,
      type: 'triage',
      timestamp: nowTimeLabel(),
      read: false,
      targetRole: 'doctor'
    });

    addAuditLog({
      id: `aud-appt-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      actor: 'Patient SuperApp',
      role: 'Patient Self-Service',
      action: 'BOOKED_APPOINTMENT',
      details: `${appt.specialty} (${appt.consultationMode}) on ${appt.appointmentDate} ${appt.timeSlot}`,
      mrin: appt.patientMrin
    });
    db.exec('COMMIT');
    return appt;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function updateAppointmentStatus(id, status) {
  const row = db.prepare(`SELECT data FROM patient_appointments WHERE id = ?`).get(id);
  if (!row) return null;
  const appt = { ...JSON.parse(row.data), status };
  db.prepare(`UPDATE patient_appointments SET status = ?, data = ? WHERE id = ?`).run(status, JSON.stringify(appt), id);
  return appt;
}

export function addPatientDocument(doc) {
  const ord = nextSortOrder('patient_documents');
  db.prepare(`
    INSERT OR REPLACE INTO patient_documents (id, patient_mrin, category, shared_with_doctor, sort_order, data)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(doc.id, doc.patientMrin, doc.category, doc.sharedWithDoctor ? 1 : 0, ord, JSON.stringify(doc));
  return doc;
}

export function togglePatientDocumentShare(id, sharedWithDoctor) {
  const row = db.prepare(`SELECT data FROM patient_documents WHERE id = ?`).get(id);
  if (!row) return null;
  const doc = { ...JSON.parse(row.data), sharedWithDoctor: Boolean(sharedWithDoctor) };
  db.prepare(`UPDATE patient_documents SET shared_with_doctor = ?, data = ? WHERE id = ?`)
    .run(sharedWithDoctor ? 1 : 0, JSON.stringify(doc), id);
  return doc;
}

export function upsertPatientDependent(dep) {
  const ord = nextSortOrder('patient_dependents');
  db.prepare(`INSERT OR REPLACE INTO patient_dependents (id, owner_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
    .run(dep.id, dep.ownerMrin, ord, JSON.stringify(dep));
  return dep;
}

export function savePatientMembership(membership) {
  db.prepare(`
    INSERT OR REPLACE INTO patient_memberships (patient_mrin, plan_name, autopay_enabled, lifetime_savings_bdt, data)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    membership.patientMrin,
    membership.planName,
    membership.autopayEnabled ? 1 : 0,
    membership.lifetimeSavingsBDT || 0,
    JSON.stringify(membership)
  );
  return membership;
}

export function incrementMemberSavings(patientMrin, savingsDelta) {
  if (!savingsDelta || savingsDelta <= 0) return;
  const row = db.prepare(`SELECT data FROM patient_memberships WHERE patient_mrin = ?`).get(patientMrin);
  if (!row) return;
  const m = JSON.parse(row.data);
  m.lifetimeSavingsBDT = Number(((m.lifetimeSavingsBDT || 0) + savingsDelta).toFixed(2));
  savePatientMembership(m);
}

export function createDoorstepBooking(booking) {
  const ord = nextSortOrder('patient_doorstep_bookings');
  db.prepare(`INSERT OR REPLACE INTO patient_doorstep_bookings (id, patient_mrin, service_type, status, sort_order, data) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(booking.id, booking.patientMrin, booking.serviceType, booking.status || 'scheduled', ord, JSON.stringify(booking));
  return booking;
}

export function recordPatientBillingTransaction(tx, savingsDelta = 0) {
  db.exec('BEGIN');
  try {
    const ord = nextSortOrder('patient_billing_transactions');
    db.prepare(`INSERT OR REPLACE INTO patient_billing_transactions (id, patient_mrin, status, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
      .run(tx.id, tx.patientMrin, tx.status, ord, JSON.stringify(tx));
    if (savingsDelta > 0) {
      incrementMemberSavings(tx.patientMrin, savingsDelta);
    }
    if (tx.category === 'deposit' && tx.status === 'paid') {
      const p = getPatientByMrin(tx.patientMrin);
      addCashierDeposit({
        receiptNo: tx.id,
        patientMrin: tx.patientMrin,
        patientName: p?.fullName || tx.patientMrin,
        amountBDT: tx.paidBDT,
        purpose: 'IPD Admission Advance',
        paymentMode: tx.paymentMethod || 'bKash',
        cashierStaff: 'Patient SuperApp Online Deposit',
        timestamp: nowTimeLabel(),
        balanceDueBDT: 0
      });
    }
    db.exec('COMMIT');
    return tx;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function settlePatientTransaction(id, paymentMethod) {
  const row = db.prepare(`SELECT data FROM patient_billing_transactions WHERE id = ?`).get(id);
  if (!row) return null;
  const tx = JSON.parse(row.data);
  const updated = {
    ...tx,
    paidBDT: (tx.paidBDT || 0) + (tx.dueBDT || 0),
    dueBDT: 0,
    status: 'paid',
    paymentMethod: paymentMethod || 'Online Pay'
  };
  db.prepare(`UPDATE patient_billing_transactions SET status = 'paid', data = ? WHERE id = ?`)
    .run(JSON.stringify(updated), id);
  return updated;
}

export function savePatientFaceConsent(consent) {
  const ts = nowIso();
  const payload = { ...consent, updatedAt: ts };
  db.prepare(`INSERT OR REPLACE INTO patient_face_consent (patient_mrin, enrolled, updated_at, data) VALUES (?, ?, ?, ?)`)
    .run(consent.patientMrin, consent.enrolled ? 1 : 0, ts, JSON.stringify(payload));
  return payload;
}

export function addNotification(notif) {
  const ord = nextSortOrder('notifications');
  db.prepare(`INSERT OR REPLACE INTO notifications (id, target_role, read, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
    .run(notif.id, notif.targetRole || 'all', notif.read ? 1 : 0, ord, JSON.stringify(notif));
  return notif;
}

export function addAuditLog(log) {
  const ord = nextSortOrder('audit_logs');
  db.prepare(`INSERT OR REPLACE INTO audit_logs (id, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
    .run(log.id, log.mrin || null, ord, JSON.stringify(log));
  return log;
}

export function registerPatientAndTriage(newPatient, initialDossier) {
  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT OR REPLACE INTO patients (mrin, full_name, phone, age, gender, blood_group, updated_at, data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newPatient.mrin,
      newPatient.fullName,
      newPatient.phone,
      newPatient.age,
      newPatient.gender,
      newPatient.bloodGroup,
      nowIso(),
      JSON.stringify(newPatient)
    );

    const tOrd = nextSortOrder('triage_queue');
    db.prepare(`INSERT OR REPLACE INTO triage_queue (id, patient_mrin, status, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
      .run(initialDossier.id, initialDossier.patientMrin, initialDossier.status || 'waiting_triage', tOrd, JSON.stringify(initialDossier));

    db.prepare(`INSERT OR REPLACE INTO patient_auth (mrin, email, password) VALUES (?, ?, '0000')`)
      .run(newPatient.mrin, newPatient.email || `${newPatient.mrin.toLowerCase()}@vitality.bd`);

    const notif = addNotification({
      id: `notif-${Date.now()}`,
      title: `New Patient Registered: ${newPatient.fullName}`,
      message: `Token ${initialDossier.tokenNumber} waiting for vitals intake in Anteroom.`,
      type: 'triage',
      timestamp: nowTimeLabel(),
      read: false,
      targetRole: 'assistant'
    });

    const log = addAuditLog({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      actor: 'Receptionist Desk',
      role: 'Admissions Officer',
      action: 'REGISTERED_NEW_PATIENT',
      details: `Issued token ${initialDossier.tokenNumber} for ${newPatient.fullName}`,
      mrin: newPatient.mrin
    });

    db.exec('COMMIT');
    return { patient: newPatient, dossier: initialDossier, notification: notif, auditLog: log };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function upsertPatientRecord(updated) {
  const existing = getPatientByMrin(updated.mrin);
  const ts = nowIso();
  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT OR REPLACE INTO patients (mrin, full_name, phone, age, gender, blood_group, updated_at, data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(updated.mrin, updated.fullName, updated.phone, updated.age, updated.gender, updated.bloodGroup, ts, JSON.stringify(updated));

    db.prepare(`INSERT OR REPLACE INTO patient_auth (mrin, email, password) VALUES (?, ?, '0000')`)
      .run(updated.mrin, updated.email || `${updated.mrin.toLowerCase()}@vitality.bd`);

    // Automatically log prescription snapshot whenever activePrescription changed
    const prevRxStr = existing ? JSON.stringify(existing.activePrescription) : '';
    const nextRxStr = JSON.stringify(updated.activePrescription);
    if (updated.activePrescription && prevRxStr !== nextRxStr) {
      db.prepare(`
        INSERT INTO prescriptions_history (id, patient_mrin, doctor_name, diagnosis, prescribed_date, created_at, data)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        `rx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        updated.mrin,
        updated.activePrescription.doctorName || 'Doctor Chamber',
        updated.activePrescription.diagnosis || '',
        updated.activePrescription.prescribedDate || '',
        ts,
        nextRxStr
      );
    }
    db.exec('COMMIT');
    return updated;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function saveDoctorPrescription(mrin, activePrescription, doctorName) {
  const patient = getPatientByMrin(mrin);
  if (!patient) return null;

  const ts = nowIso();
  const timeLabel = nowTimeLabel();
  const updatedPatient = {
    ...patient,
    activePrescription: {
      ...activePrescription,
      doctorName: doctorName || activePrescription.doctorName || patient.activePrescription?.doctorName,
      prescribedDate: activePrescription.prescribedDate || new Date().toISOString().split('T')[0]
    }
  };

  db.exec('BEGIN');
  try {
    db.prepare(`
      UPDATE patients SET updated_at = ?, data = ? WHERE mrin = ?
    `).run(ts, JSON.stringify(updatedPatient), mrin);

    const revId = `rx-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    db.prepare(`
      INSERT INTO prescriptions_history (id, patient_mrin, doctor_name, diagnosis, prescribed_date, created_at, data)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      revId,
      mrin,
      updatedPatient.activePrescription.doctorName,
      updatedPatient.activePrescription.diagnosis || '',
      updatedPatient.activePrescription.prescribedDate,
      ts,
      JSON.stringify(updatedPatient.activePrescription)
    );

    addNotification({
      id: `notif-rx-${Date.now()}`,
      title: `Prescription Updated: ${updatedPatient.fullName}`,
      message: `${updatedPatient.activePrescription.doctorName} updated Rx (${updatedPatient.activePrescription.medicines?.length || 0} meds). Live in Reception, Pharmacy & Patient App.`,
      type: 'prescription',
      timestamp: timeLabel,
      read: false,
      targetRole: 'all'
    });

    addAuditLog({
      id: `aud-rx-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      actor: updatedPatient.activePrescription.doctorName,
      role: 'Attending Physician',
      action: 'UPDATED_PRESCRIPTION',
      details: `Updated Rx (${updatedPatient.activePrescription.medicines?.length || 0} meds) for ${updatedPatient.fullName}`,
      mrin
    });

    db.exec('COMMIT');
    return updatedPatient;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function deletePatientRecord(mrin) {
  db.exec('BEGIN');
  try {
    db.prepare(`DELETE FROM patients WHERE mrin = ?`).run(mrin);
    db.prepare(`DELETE FROM triage_queue WHERE patient_mrin = ?`).run(mrin);
    db.prepare(`DELETE FROM lab_orders WHERE patient_mrin = ?`).run(mrin);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function completeTriageDossier(completedDossier) {
  db.exec('BEGIN');
  try {
    db.prepare(`UPDATE triage_queue SET status = ?, data = ? WHERE id = ?`)
      .run(completedDossier.status || 'triage_completed', JSON.stringify(completedDossier), completedDossier.id);

    const p = getPatientByMrin(completedDossier.patientMrin);
    if (p) {
      const updated = {
        ...p,
        vitals: {
          ...p.vitals,
          bloodPressure: `${completedDossier.vitals.bloodPressureSys}/${completedDossier.vitals.bloodPressureDia} mmHg`,
          heartRate: completedDossier.vitals.pulseRate,
          temperature: `${completedDossier.vitals.temperatureF} °F`,
          spO2: completedDossier.vitals.spo2,
          weightKg: completedDossier.vitals.weightKg,
          heightCm: completedDossier.vitals.heightCm,
          bmi: completedDossier.vitals.bmi
        }
      };
      db.prepare(`UPDATE patients SET updated_at = ?, data = ? WHERE mrin = ?`)
        .run(nowIso(), JSON.stringify(updated), p.mrin);
    }

    addNotification({
      id: `notif-tr-${Date.now()}`,
      title: `Triage Dossier Dispatched: ${completedDossier.patientName}`,
      message: `Vitals recorded (BP ${completedDossier.vitals.bloodPressureSys}/${completedDossier.vitals.bloodPressureDia}). Ready for ${completedDossier.assignedDoctorName}.`,
      type: 'triage',
      timestamp: nowTimeLabel(),
      read: false,
      targetRole: 'doctor'
    });

    addAuditLog({
      id: `aud-tr-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      actor: 'Triage Station',
      role: 'Clinical Assistant',
      action: 'COMPLETED_TRIAGE_DOSSIER',
      details: `Vitals synced & routed ${completedDossier.patientName} to ${completedDossier.assignedDoctorName}`,
      mrin: completedDossier.patientMrin
    });

    db.exec('COMMIT');
    return completedDossier;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function createLabOrder(order) {
  const ord = nextSortOrder('lab_orders');
  db.prepare(`INSERT OR REPLACE INTO lab_orders (order_id, patient_mrin, status, is_critical_panic, sort_order, data) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(order.orderId, order.patientMrin, order.status, order.isCriticalPanic ? 1 : 0, ord, JSON.stringify(order));
  return order;
}

export function updateLabOrderStatus(orderId, status, results, isPanic) {
  const row = db.prepare(`SELECT data FROM lab_orders WHERE order_id = ?`).get(orderId);
  if (!row) return null;
  const targetOrder = JSON.parse(row.data);
  const updatedOrder = {
    ...targetOrder,
    status,
    results: results !== undefined ? results : targetOrder.results,
    isCriticalPanic: isPanic ?? targetOrder.isCriticalPanic,
    criticalAlertMessage: isPanic ? `CRITICAL PANIC: Abnormal value detected on ${targetOrder.testName}` : targetOrder.criticalAlertMessage,
    verifiedAt: nowTimeLabel()
  };

  db.exec('BEGIN');
  try {
    db.prepare(`UPDATE lab_orders SET status = ?, is_critical_panic = ?, data = ? WHERE order_id = ?`)
      .run(status, updatedOrder.isCriticalPanic ? 1 : 0, JSON.stringify(updatedOrder), orderId);

    if (status === 'verified') {
      const p = getPatientByMrin(targetOrder.patientMrin);
      if (p) {
        const newReport = {
          id: `rep-${Date.now()}`,
          title: targetOrder.testName,
          date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          laboratoryName: 'Vitality Diagnostic Network • ISO 15189 Certified Reference Lab',
          status: 'completed',
          summaryNote: isPanic ? 'CRITICAL PANIC: Value outside biological reference limits.' : 'Specimen verified. Values within physiological baseline.',
          parameters: results && Array.isArray(results) ? results.map((r) => ({
            name: r.parameter,
            value: r.value,
            unit: r.unit,
            referenceRange: r.normalRange,
            status: r.isFlagged ? 'critical_high' : 'normal'
          })) : [
            { name: 'Primary Index', value: '7.6', unit: 'U/L', referenceRange: 'Normal', status: 'normal' }
          ]
        };
        const updatedPatient = {
          ...p,
          clinicLabReports: [newReport, ...(p.clinicLabReports || [])]
        };
        db.prepare(`UPDATE patients SET updated_at = ?, data = ? WHERE mrin = ?`)
          .run(nowIso(), JSON.stringify(updatedPatient), p.mrin);
      }
    }

    if (isPanic) {
      addNotification({
        id: `notif-pan-${Date.now()}`,
        title: `CRITICAL PANIC VALUE: Order ${orderId}`,
        message: `High risk values flagged on ${targetOrder.testName} (${targetOrder.patientName}). Immediate doctor review required.`,
        type: 'lab_panic',
        timestamp: nowTimeLabel(),
        read: false,
        targetRole: 'doctor'
      });
    }

    db.exec('COMMIT');
    return updatedOrder;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function admitBed(bedId, patient, diagnosis, oxygenMode) {
  const row = db.prepare(`SELECT data FROM beds WHERE id = ?`).get(bedId);
  if (!row) return null;
  const bed = JSON.parse(row.data);
  const updated = {
    ...bed,
    status: 'occupied',
    patientName: patient.fullName,
    patientMrin: patient.mrin,
    diagnosis,
    admittedAt: nowTimeLabel(),
    oxygenMode
  };

  db.exec('BEGIN');
  try {
    db.prepare(`UPDATE beds SET status = ?, patient_mrin = ?, data = ? WHERE id = ?`)
      .run('occupied', patient.mrin, JSON.stringify(updated), bedId);

    addNotification({
      id: `notif-bed-${Date.now()}`,
      title: `Bed Admission: ${bed.bedNumber}`,
      message: `${patient.fullName} admitted with "${diagnosis}". O2: ${oxygenMode}.`,
      type: 'bed',
      timestamp: nowTimeLabel(),
      read: false,
      targetRole: 'maintenance'
    });
    db.exec('COMMIT');
    return updated;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function dischargeBed(bedId) {
  const row = db.prepare(`SELECT data FROM beds WHERE id = ?`).get(bedId);
  if (!row) return null;
  const bed = JSON.parse(row.data);
  const updated = {
    ...bed,
    status: 'available',
    patientName: undefined,
    patientMrin: undefined,
    diagnosis: undefined,
    admittedAt: undefined,
    oxygenMode: 'Room Air'
  };
  db.prepare(`UPDATE beds SET status = ?, patient_mrin = ?, data = ? WHERE id = ?`)
    .run('available', null, JSON.stringify(updated), bedId);
  return updated;
}

export function recordPharmacyCheckout(invoice, cartItems = []) {
  db.exec('BEGIN');
  try {
    const invOrd = nextSortOrder('pharmacy_invoices');
    db.prepare(`INSERT OR REPLACE INTO pharmacy_invoices (invoice_id, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
      .run(invoice.invoiceId, invoice.patientMrin || null, invOrd, JSON.stringify(invoice));

    for (const c of cartItems) {
      const row = db.prepare(`SELECT data, stock_units FROM pharmacy_inventory WHERE id = ?`).get(c.id);
      if (row) {
        const med = JSON.parse(row.data);
        const nextStock = Math.max(0, (med.stockUnits ?? row.stock_units) - (c.quantity || 0));
        med.stockUnits = nextStock;
        db.prepare(`UPDATE pharmacy_inventory SET stock_units = ?, data = ? WHERE id = ?`)
          .run(nextStock, JSON.stringify(med), c.id);
      }
    }

    addAuditLog({
      id: `aud-ph-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      actor: 'Hospital Pharmacy',
      role: 'Dispensary Pharmacist',
      action: 'PHARMACY_INVOICE_ISSUED',
      details: `Invoice ${invoice.invoiceId} (${invoice.items?.length || 0} items, ৳${invoice.total}) for ${invoice.buyerName}`,
      mrin: invoice.patientMrin || undefined
    });

    db.exec('COMMIT');
    return invoice;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function addStatRequest(reqItem) {
  const ord = nextSortOrder('stat_requests');
  db.prepare(`INSERT OR REPLACE INTO stat_requests (id, patient_mrin, status, sort_order, data) VALUES (?, ?, ?, ?, ?)`)
    .run(reqItem.id, reqItem.patientMrin || '', reqItem.status || 'pending', ord, JSON.stringify(reqItem));
  return reqItem;
}

export function updateStatRequestStatus(id, status) {
  const row = db.prepare(`SELECT data FROM stat_requests WHERE id = ?`).get(id);
  if (!row) return null;
  const item = { ...JSON.parse(row.data), status };
  db.prepare(`UPDATE stat_requests SET status = ?, data = ? WHERE id = ?`).run(status, JSON.stringify(item), id);
  return item;
}

export function addNarcoticsEntry(entry) {
  const ord = nextSortOrder('narcotics_ledger');
  db.prepare(`INSERT OR REPLACE INTO narcotics_ledger (id, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
    .run(entry.id, entry.patientMrin, ord, JSON.stringify(entry));
  return entry;
}

export function addCashierDeposit(deposit) {
  const ord = nextSortOrder('cashier_deposits');
  db.prepare(`INSERT OR REPLACE INTO cashier_deposits (receipt_no, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
    .run(deposit.receiptNo, deposit.patientMrin, ord, JSON.stringify(deposit));
  return deposit;
}

export function addVisitorPass(pass) {
  const ord = nextSortOrder('visitor_passes');
  db.prepare(`INSERT OR REPLACE INTO visitor_passes (id, patient_mrin, sort_order, data) VALUES (?, ?, ?, ?)`)
    .run(pass.id, pass.patientMrin, ord, JSON.stringify(pass));
  return pass;
}

export function markAllNotificationsRead() {
  const rows = db.prepare(`SELECT id, data FROM notifications`).all();
  db.exec('BEGIN');
  try {
    const stmt = db.prepare(`UPDATE notifications SET read = 1, data = ? WHERE id = ?`);
    for (const r of rows) {
      const parsed = JSON.parse(r.data);
      parsed.read = true;
      stmt.run(JSON.stringify(parsed), r.id);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function updatePatientDoseStatus(mrin, medId, action, skipReason) {
  const patient = getPatientByMrin(mrin);
  if (!patient) return null;
  const timeStr = nowTimeLabel();
  const updated = {
    ...patient,
    activePrescription: {
      ...patient.activePrescription,
      medicines: (patient.activePrescription?.medicines || []).map((m) => {
        if (m.id !== medId) return m;
        if (action === 'taken') return { ...m, takenToday: true, skipped: false, snoozed: false, takenTime: timeStr };
        if (action === 'snoozed') return { ...m, snoozed: true };
        if (action === 'skipped') return { ...m, skipped: true, takenToday: false, skipReason: skipReason || 'Patient deferred' };
        return m;
      })
    }
  };
  db.prepare(`UPDATE patients SET updated_at = ?, data = ? WHERE mrin = ?`)
    .run(nowIso(), JSON.stringify(updated), mrin);
  return updated;
}

export function upsertOtCase(item) {
  const existing = db.prepare(`SELECT sort_order FROM ot_cases WHERE id = ?`).get(item.id);
  const ord = existing ? existing.sort_order : nextSortOrder('ot_cases');
  db.prepare(`INSERT OR REPLACE INTO ot_cases (id, sort_order, data) VALUES (?, ?, ?)`)
    .run(item.id, ord, JSON.stringify(item));
  return item;
}

export function upsertClinicalIncident(item) {
  const existing = db.prepare(`SELECT sort_order FROM clinical_incidents WHERE id = ?`).get(item.id);
  const ord = existing ? existing.sort_order : nextSortOrder('clinical_incidents');
  db.prepare(`INSERT OR REPLACE INTO clinical_incidents (id, sort_order, data) VALUES (?, ?, ?)`)
    .run(item.id, ord, JSON.stringify(item));
  return item;
}

export function addLabPanicLog(log) {
  const ord = nextSortOrder('lab_panic_logs');
  db.prepare(`INSERT OR REPLACE INTO lab_panic_logs (id, sort_order, data) VALUES (?, ?, ?)`)
    .run(log.id, ord, JSON.stringify(log));
  return log;
}

export function issueBloodBankUnit(bloodGroup) {
  const row = db.prepare(`SELECT sort_order, data FROM blood_bank_units WHERE blood_group = ?`).get(bloodGroup);
  if (!row) return null;
  const parsed = JSON.parse(row.data);
  if ((parsed.prbcUnits ?? 0) <= 0) return parsed;
  const nextUnits = parsed.prbcUnits - 1;
  const updated = {
    ...parsed,
    prbcUnits: nextUnits,
    status: nextUnits <= 2 ? 'Critical Shortage' : 'Optimal'
  };
  db.prepare(`UPDATE blood_bank_units SET data = ? WHERE blood_group = ?`)
    .run(JSON.stringify(updated), bloodGroup);
  return updated;
}

export function getFullHospitalState() {
  return {
    patients: getAllPatients(),
    triageQueue: parseJsonRows(db.prepare(`SELECT data FROM triage_queue ORDER BY sort_order ASC`).all()),
    labOrders: parseJsonRows(db.prepare(`SELECT data FROM lab_orders ORDER BY sort_order ASC`).all()),
    beds: parseJsonRows(db.prepare(`SELECT data FROM beds ORDER BY sort_order ASC`).all()),
    notifications: parseJsonRows(db.prepare(`SELECT data FROM notifications ORDER BY sort_order ASC`).all()),
    auditLogs: parseJsonRows(db.prepare(`SELECT data FROM audit_logs ORDER BY sort_order ASC`).all()),
    pharmacyInventory: parseJsonRows(db.prepare(`SELECT data FROM pharmacy_inventory ORDER BY sort_order ASC`).all()),
    statRequests: parseJsonRows(db.prepare(`SELECT data FROM stat_requests ORDER BY sort_order ASC`).all()),
    narcoticsLedger: parseJsonRows(db.prepare(`SELECT data FROM narcotics_ledger ORDER BY sort_order ASC`).all()),
    coldChainLogs: parseJsonRows(db.prepare(`SELECT data FROM cold_chain_logs ORDER BY sort_order ASC`).all()),
    pharmacyInvoices: parseJsonRows(db.prepare(`SELECT data FROM pharmacy_invoices ORDER BY sort_order ASC`).all()),
    visitorPasses: parseJsonRows(db.prepare(`SELECT data FROM visitor_passes ORDER BY sort_order ASC`).all()),
    cashierDeposits: parseJsonRows(db.prepare(`SELECT data FROM cashier_deposits ORDER BY sort_order ASC`).all()),
    appointments: parseJsonRows(db.prepare(`SELECT data FROM patient_appointments ORDER BY sort_order ASC`).all()),
    sharedDocuments: parseJsonRows(db.prepare(`SELECT data FROM patient_documents WHERE shared_with_doctor = 1 ORDER BY sort_order ASC`).all()),
    wardTelemetry: getWardTelemetry(),
    wardAlerts: getWardAlerts(),
    otCases: parseJsonRows(db.prepare(`SELECT data FROM ot_cases ORDER BY sort_order ASC`).all()),
    incidents: parseJsonRows(db.prepare(`SELECT data FROM clinical_incidents ORDER BY sort_order ASC`).all()),
    panicLogs: parseJsonRows(db.prepare(`SELECT data FROM lab_panic_logs ORDER BY sort_order ASC`).all()),
    bloodBank: parseJsonRows(db.prepare(`SELECT data FROM blood_bank_units ORDER BY sort_order ASC`).all())
  };
}

// =========================================================================
// VIRTUAL WARD TELEMETRY SIMULATOR (NEWS2) & BEDSIDE REQUESTS
// =========================================================================
function computeNews2(hr, spo2, sysBp, tempF, rr) {
  let score = 0;
  if (rr <= 8 || rr >= 25) score += 3;
  else if (rr >= 21) score += 2;
  else if (rr <= 11) score += 1;

  if (spo2 <= 91) score += 3;
  else if (spo2 <= 93) score += 2;
  else if (spo2 <= 95) score += 1;

  if (sysBp <= 90 || sysBp >= 220) score += 3;
  else if (sysBp <= 100) score += 2;
  else if (sysBp <= 110) score += 1;

  if (hr <= 40 || hr >= 131) score += 3;
  else if (hr >= 111) score += 2;
  else if (hr <= 50 || hr >= 91) score += 1;

  const tempC = (tempF - 32) * (5 / 9);
  if (tempC <= 35.0) score += 3;
  else if (tempC >= 39.1) score += 2;
  else if (tempC <= 36.0 || tempC >= 38.1) score += 1;

  const riskLevel = score >= 5 ? 'critical' : score >= 3 ? 'watch' : 'stable';
  return { score, riskLevel };
}

function mapTelemetryRow(r) {
  return {
    bedCode: r.bed_code,
    wardName: r.ward_name,
    patientMrin: r.patient_mrin,
    patientName: r.patient_name,
    heartRate: r.heart_rate,
    spo2: r.spo2,
    bpSystolic: r.bp_systolic,
    bpDiastolic: r.bp_diastolic,
    tempF: Number(r.temp_f),
    respRate: r.resp_rate,
    news2Score: r.news2_score,
    riskLevel: r.risk_level,
    anomalyActive: Boolean(r.anomaly_active),
    recordedAt: r.recorded_at
  };
}

function mapAlertRow(r) {
  return {
    id: r.id,
    bedCode: r.bed_code,
    patientMrin: r.patient_mrin,
    patientName: r.patient_name,
    category: r.category,
    priority: r.priority,
    status: r.status,
    note: r.note,
    createdAt: r.created_at,
    createdMs: r.created_ms,
    resolvedAt: r.resolved_at || undefined,
    responseSeconds: typeof r.response_seconds === 'number' ? r.response_seconds : undefined
  };
}

export function ensureWardTelemetrySeeded() {
  const count = db.prepare(`SELECT COUNT(*) AS count FROM vitals_telemetry`).get().count;
  if (count > 0) return;

  const bedsSeed = [
    { bedCode: 'B-101', wardName: 'ICU', mrin: 'MRIN-89210', name: 'Arthur Pendelton', hr: 74, spo2: 98, sys: 124, dia: 78, temp: 98.4, rr: 16 },
    { bedCode: 'B-102', wardName: 'CCU', mrin: 'MRIN-50101', name: 'Rafiqul Islam', hr: 76, spo2: 98, sys: 126, dia: 80, temp: 98.6, rr: 17 },
    { bedCode: 'B-103', wardName: 'ICU', mrin: 'MRIN-44109', name: 'Elena Rostova', hr: 70, spo2: 99, sys: 118, dia: 76, temp: 98.2, rr: 15 },
    { bedCode: 'B-104', wardName: 'General-A', mrin: 'MRIN-50102', name: 'Farhana Begum', hr: 82, spo2: 96, sys: 130, dia: 82, temp: 98.8, rr: 18 },
    { bedCode: 'B-105', wardName: 'General-A', mrin: 'MRIN-50103', name: 'Mahmudul Hasan', hr: 75, spo2: 97, sys: 132, dia: 84, temp: 98.5, rr: 16 },
    { bedCode: 'B-106', wardName: 'Maternity', mrin: 'MRIN-50107', name: 'Sadia Afrin', hr: 79, spo2: 98, sys: 128, dia: 82, temp: 98.4, rr: 17 }
  ];

  const stmt = db.prepare(`
    INSERT OR IGNORE INTO vitals_telemetry
    (bed_code, ward_name, patient_mrin, patient_name, heart_rate, spo2, bp_systolic, bp_diastolic, temp_f, resp_rate, news2_score, risk_level, anomaly_active, recorded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `);
  const ts = nowTimeLabel();
  for (const b of bedsSeed) {
    const { score, riskLevel } = computeNews2(b.hr, b.spo2, b.sys, b.temp, b.rr);
    stmt.run(b.bedCode, b.wardName, b.mrin, b.name, b.hr, b.spo2, b.sys, b.dia, b.temp, b.rr, score, riskLevel, ts);
  }
}

ensureWardTelemetrySeeded();

export function getWardTelemetry() {
  return db.prepare(`SELECT * FROM vitals_telemetry ORDER BY bed_code ASC`).all().map(mapTelemetryRow);
}

export function getWardAlerts() {
  return db.prepare(`SELECT * FROM alerts_requests ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, created_ms DESC LIMIT 40`).all().map(mapAlertRow);
}

export function tickVirtualWardTelemetry() {
  const rows = db.prepare(`SELECT * FROM vitals_telemetry`).all();
  const ts = nowTimeLabel();
  const upd = db.prepare(`
    UPDATE vitals_telemetry
    SET heart_rate = ?, spo2 = ?, bp_systolic = ?, bp_diastolic = ?, temp_f = ?, resp_rate = ?, news2_score = ?, risk_level = ?, recorded_at = ?
    WHERE bed_code = ?
  `);

  for (const r of rows) {
    const isAnomaly = Boolean(r.anomaly_active);
    const hr = isAnomaly ? 136 + Math.floor(Math.random() * 6) : 70 + Math.floor(Math.random() * 9);
    const spo2 = isAnomaly ? 85 + Math.floor(Math.random() * 3) : 97 + Math.floor(Math.random() * 3);
    const sys = isAnomaly ? 88 + Math.floor(Math.random() * 5) : 118 + Math.floor(Math.random() * 10);
    const dia = isAnomaly ? 56 + Math.floor(Math.random() * 5) : 76 + Math.floor(Math.random() * 7);
    const temp = isAnomaly ? Number((101.8 + Math.random() * 0.6).toFixed(1)) : Number((98.2 + Math.random() * 0.6).toFixed(1));
    const rr = isAnomaly ? 25 + Math.floor(Math.random() * 3) : 15 + Math.floor(Math.random() * 3);
    const { score, riskLevel } = computeNews2(hr, spo2, sys, temp, rr);
    upd.run(hr, spo2, sys, dia, temp, rr, score, riskLevel, ts, r.bed_code);
  }
  return getWardTelemetry();
}

export function triggerWardAnomaly(bedCode = 'B-102', active = true) {
  const target = bedCode === 'ALL' ? null : bedCode;
  const ts = nowTimeLabel();
  const nowMs = Date.now();

  if (!target && !active) {
    db.prepare(`UPDATE vitals_telemetry SET anomaly_active = 0`).run();
    tickVirtualWardTelemetry();
    db.prepare(`UPDATE alerts_requests SET status = 'resolved', resolved_at = ?, response_seconds = COALESCE(response_seconds, 4) WHERE category = 'critical_vital' AND status = 'open'`).run(ts);
    return { telemetry: getWardTelemetry(), alerts: getWardAlerts() };
  }

  const row = db.prepare(`SELECT * FROM vitals_telemetry WHERE bed_code = ?`).get(target || 'B-102');
  if (!row) return null;

  const hr = active ? 138 : 74;
  const spo2 = active ? 86 : 98;
  const sys = active ? 89 : 122;
  const dia = active ? 58 : 78;
  const temp = active ? 102.1 : 98.5;
  const rr = active ? 26 : 16;
  const { score, riskLevel } = computeNews2(hr, spo2, sys, temp, rr);

  db.prepare(`
    UPDATE vitals_telemetry
    SET heart_rate = ?, spo2 = ?, bp_systolic = ?, bp_diastolic = ?, temp_f = ?, resp_rate = ?, news2_score = ?, risk_level = ?, anomaly_active = ?, recorded_at = ?
    WHERE bed_code = ?
  `).run(hr, spo2, sys, dia, temp, rr, score, riskLevel, active ? 1 : 0, ts, row.bed_code);

  if (active) {
    const existingOpen = db.prepare(`SELECT id FROM alerts_requests WHERE bed_code = ? AND category = 'critical_vital' AND status = 'open'`).get(row.bed_code);
    if (!existingOpen) {
      db.prepare(`
        INSERT INTO alerts_requests (id, bed_code, patient_mrin, patient_name, category, priority, status, note, created_at, created_ms)
        VALUES (?, ?, ?, ?, 'critical_vital', 'critical', 'open', ?, ?, ?)
      `).run(
        `ALT-${nowMs}`,
        row.bed_code,
        row.patient_mrin,
        row.patient_name,
        `CRITICAL NEWS2 ${score}: HR ${hr} bpm, SpO2 ${spo2}%, BP ${sys}/${dia}`,
        ts,
        nowMs
      );

      addNotification({
        id: `notif-ward-${nowMs}`,
        title: `CRITICAL VITAL ALERT: ${row.bed_code} (${row.patient_name})`,
        message: `NEWS2 Score ${score} — HR ${hr} bpm, SpO2 ${spo2}%. Immediate clinical review needed.`,
        type: 'lab_panic',
        timestamp: ts,
        read: false,
        targetRole: 'doctor'
      });
    }
  } else {
    db.prepare(`UPDATE alerts_requests SET status = 'resolved', resolved_at = ?, response_seconds = MAX(1, (? - created_ms) / 1000) WHERE bed_code = ? AND category = 'critical_vital' AND status = 'open'`).run(ts, nowMs, row.bed_code);
  }

  return { telemetry: getWardTelemetry(), alerts: getWardAlerts() };
}

export function createBedsideRequest({ bedCode, patientMrin, category, note }) {
  const bed = db.prepare(`SELECT * FROM vitals_telemetry WHERE bed_code = ? OR patient_mrin = ? LIMIT 1`).get(bedCode || '', patientMrin || '');
  const patient = patientMrin ? getPatientByMrin(patientMrin) : null;
  const resolvedBed = bed?.bed_code || bedCode || 'B-102';
  const resolvedMrin = patientMrin || bed?.patient_mrin || 'MRIN-50101';
  const resolvedName = patient?.fullName || bed?.patient_name || 'Inpatient';
  const ts = nowTimeLabel();
  const nowMs = Date.now();
  const id = `REQ-${nowMs}-${Math.floor(Math.random() * 100)}`;

  const labels = {
    nurse_call: 'Requested Nurse Assistance',
    water: 'Requested Drinking Water',
    housekeeping: 'Requested Room Cleaning',
    critical_vital: 'Critical Vital Distress'
  };

  const fullNote = note || `${resolvedBed} ${labels[category] || category}`;
  const priority = category === 'critical_vital' ? 'critical' : category === 'nurse_call' ? 'high' : 'normal';

  db.prepare(`
    INSERT INTO alerts_requests (id, bed_code, patient_mrin, patient_name, category, priority, status, note, created_at, created_ms)
    VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)
  `).run(id, resolvedBed, resolvedMrin, resolvedName, category, priority, fullNote, ts, nowMs);

  return mapAlertRow(db.prepare(`SELECT * FROM alerts_requests WHERE id = ?`).get(id));
}

export function resolveWardAlert(id) {
  const row = db.prepare(`SELECT * FROM alerts_requests WHERE id = ?`).get(id);
  if (!row) return null;
  const ts = nowTimeLabel();
  const nowMs = Date.now();
  const responseSeconds = Math.max(1, Math.round((nowMs - row.created_ms) / 1000));
  db.prepare(`UPDATE alerts_requests SET status = 'resolved', resolved_at = ?, response_seconds = ? WHERE id = ?`)
    .run(ts, responseSeconds, id);
  if (row.category === 'critical_vital') {
    db.prepare(`UPDATE vitals_telemetry SET anomaly_active = 0 WHERE bed_code = ?`).run(row.bed_code);
  }
  return mapAlertRow(db.prepare(`SELECT * FROM alerts_requests WHERE id = ?`).get(id));
}
