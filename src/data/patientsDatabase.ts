export interface LabParameter {
  name: string;
  value: string | number;
  unit: string;
  referenceRange: string;
  flag?: 'normal' | 'high' | 'low' | 'critical';
}

export interface ClinicLabReport {
  id: string;
  title: string;
  date: string;
  laboratoryName: string;
  status: 'completed' | 'sample_collected' | 'pending';
  parameters: LabParameter[];
  summaryNote: string;
}

export interface PrescribedMedicineItem {
  id: string;
  medicineId: string;
  medicineName: string;
  organName: string;
  organIcon: string;
  form: string;
  dosage: string;
  timing: 'Morning' | 'Noon' | 'Evening' | 'Night' | 'SOS';
  exactTime: string; // '08:00 AM'
  foodRelation: 'before_food' | 'with_food' | 'after_food' | 'empty_stomach';
  durationDays: number;
  whyGivenForPatient: string;
  takenToday?: boolean;
  takenTime?: string;
  snoozed?: boolean;
  skipped?: boolean;
  skipReason?: string;
}

export interface DiagnosticTestOrder {
  id: string;
  testName: string;
  orderedByDoctor: string;
  orderDate: string;
  priority: 'Routine' | 'Urgent';
  status: 'Requisitioned' | 'Sample Collected' | 'Report Available';
  instructions: string;
  reportId?: string;
}

export interface PatientRecord {
  mrin: string; // e.g. "MRIN-89210"
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: string;
  phone: string;
  email: string;
  emergencyContact: {
    name: string;
    relation: string;
    phone: string;
  };
  appointmentDate: string; // "2026-11-13"
  appointmentTime: string; // "09:30 AM"
  isToday: boolean;
  vitals: {
    bloodPressure: string; // "146/92 mmHg"
    heartRate: number; // 78 bpm
    spO2: number; // 98%
    bmi: number; // 28.4
    temperature: string; // "98.6 F"
    glucoseRandom?: number; // 188 mg/dL
  };
  chiefComplaints: string[];
  pastMedicalHistory: string[];
  knownDrugAllergies: string[];
  clinicLabReports: ClinicLabReport[];
  activePrescription: {
    prescriptionId: string;
    prescribedDate: string;
    doctorName: string;
    licenseNumber: string;
    clinicName: string;
    diagnosis: string;
    medicines: PrescribedMedicineItem[];
    clinicalAdvice: string[];
  };
  orderedDiagnosticTests: DiagnosticTestOrder[];
}

export const INITIAL_PATIENTS: PatientRecord[] = [
  {
    mrin: 'MRIN-89210',
    fullName: 'Arthur Pendelton',
    age: 58,
    gender: 'Male',
    bloodGroup: 'O+',
    phone: '+1 (555) 234-8901',
    email: 'arthur@vitality.bd',
    emergencyContact: {
      name: 'Eleanor Pendelton',
      relation: 'Spouse',
      phone: '+1 (555) 234-8909'
    },
    appointmentDate: '2026-11-13',
    appointmentTime: '09:30 AM',
    isToday: true,
    vitals: {
      bloodPressure: '148/94 mmHg',
      heartRate: 82,
      spO2: 97,
      bmi: 29.1,
      temperature: '98.4 F',
      glucoseRandom: 196
    },
    chiefComplaints: [
      'Frequent thirst (polydipsia) and nocturnal urination for 3 weeks',
      'Morning dizziness upon rising from bed',
      'Mild ankle swelling in the late evening'
    ],
    pastMedicalHistory: [
      'Type 2 Diabetes Mellitus (Diagnosed 4 years ago)',
      'Essential Hypertension (Grade 1)',
      'Hypercholesterolemia'
    ],
    knownDrugAllergies: ['Penicillin (Hives and facial swelling)'],
    clinicLabReports: [
      {
        id: 'lab-89210-hba1c',
        title: 'Comprehensive Metabolic & Glycemic Profile',
        date: '2026-11-11',
        laboratoryName: 'Apex Central PathLab',
        status: 'completed',
        parameters: [
          { name: 'HbA1c (Glycated Hemoglobin)', value: 8.6, unit: '%', referenceRange: '< 5.7 (Normal), > 7.0 (Uncontrolled)', flag: 'high' },
          { name: 'Fasting Blood Glucose', value: 168, unit: 'mg/dL', referenceRange: '70 - 99 mg/dL', flag: 'high' },
          { name: 'Post-Prandial Glucose (2h)', value: 242, unit: 'mg/dL', referenceRange: '< 140 mg/dL', flag: 'high' },
          { name: 'Serum Creatinine', value: 1.25, unit: 'mg/dL', referenceRange: '0.7 - 1.2 mg/dL', flag: 'high' },
          { name: 'eGFR (Kidney Filtration Rate)', value: 64, unit: 'mL/min/1.73m²', referenceRange: '> 90 mL/min', flag: 'low' },
          { name: 'Serum Potassium (K+)', value: 4.8, unit: 'mEq/L', referenceRange: '3.5 - 5.0 mEq/L', flag: 'normal' }
        ],
        summaryNote: 'Elevated HbA1c indicative of poor recent glycemic control. Mild decline in eGFR indicates early renal strain.'
      },
      {
        id: 'lab-89210-lipid',
        title: 'Fasting Lipid Profile',
        date: '2026-11-11',
        laboratoryName: 'Apex Central PathLab',
        status: 'completed',
        parameters: [
          { name: 'Total Cholesterol', value: 238, unit: 'mg/dL', referenceRange: '< 200 mg/dL', flag: 'high' },
          { name: 'LDL ("Bad") Cholesterol', value: 154, unit: 'mg/dL', referenceRange: '< 100 mg/dL', flag: 'high' },
          { name: 'HDL ("Good") Cholesterol', value: 38, unit: 'mg/dL', referenceRange: '> 40 mg/dL', flag: 'low' },
          { name: 'Triglycerides', value: 215, unit: 'mg/dL', referenceRange: '< 150 mg/dL', flag: 'high' }
        ],
        summaryNote: 'Atherogenic dyslipidemia pattern consistent with metabolic syndrome.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-89210',
      prescribedDate: '2026-11-13',
      doctorName: 'Dr. Marcus Vance, MD, FACP',
      licenseNumber: 'MD-88319-NY',
      clinicName: 'Metropolitan Clinical Endocrinology Institute',
      diagnosis: 'Uncontrolled Type 2 Diabetes Mellitus with Stage 1 Hypertension & Mixed Dyslipidemia',
      medicines: [
        {
          id: 'rxm-1',
          medicineId: 'med-metformin',
          medicineName: 'Metformin HCl 500mg ER',
          organName: 'Endocrine & Metabolism (Pancreas & Liver)',
          organIcon: '🩸',
          form: 'Tablet',
          dosage: '500mg ER - 1 Tablet',
          timing: 'Morning',
          exactTime: '08:00 AM',
          foodRelation: 'with_food',
          durationDays: 30,
          whyGivenForPatient: 'Lowers blood sugar production and improves insulin sensitivity.',
          takenToday: true,
          takenTime: '08:14 AM'
        },
        {
          id: 'rxm-2',
          medicineId: 'med-telmisartan',
          medicineName: 'Telmisartan 40mg',
          organName: 'Cardiovascular & Blood Pressure',
          organIcon: '🫀',
          form: 'Tablet',
          dosage: '40mg - 1 Tablet',
          timing: 'Morning',
          exactTime: '08:30 AM',
          foodRelation: 'after_food',
          durationDays: 30,
          whyGivenForPatient: 'Relaxes blood vessels, stabilizes morning blood pressure, and shields kidneys from diabetic damage.',
          takenToday: true,
          takenTime: '08:35 AM'
        },
        {
          id: 'rxm-3',
          medicineId: 'med-atorvastatin',
          medicineName: 'Atorvastatin 20mg',
          organName: 'Cardiovascular & Blood Lipids',
          organIcon: '🫀',
          form: 'Tablet',
          dosage: '20mg - 1 Tablet',
          timing: 'Night',
          exactTime: '10:00 PM',
          foodRelation: 'after_food',
          durationDays: 30,
          whyGivenForPatient: 'Clears arterial LDL plaque and lowers risk of cardiovascular events.',
          takenToday: false
        },
        {
          id: 'rxm-4',
          medicineId: 'med-insulin-glargine',
          medicineName: 'Insulin Glargine (Lantus Pen)',
          organName: 'Endocrine & Blood Sugar (Pancreas)',
          organIcon: '🩸',
          form: 'Injection / Pen',
          dosage: '14 Units SubQ',
          timing: 'Night',
          exactTime: '10:30 PM',
          foodRelation: 'before_food',
          durationDays: 30,
          whyGivenForPatient: 'Provides 24-hour basal insulin to prevent high fasting glucose overnight.',
          takenToday: false
        }
      ],
      clinicalAdvice: [
        'Maintain low-glycemic dietary intake; strictly limit refined sugars and sodas.',
        'Drink at least 2.5L of water daily to support kidney function.',
        'Log fasting and post-meal glucose readings twice weekly in the app.'
      ]
    },
    orderedDiagnosticTests: [
      {
        id: 'ord-1',
        testName: 'Urine Albumin-to-Creatinine Ratio (uACR)',
        orderedByDoctor: 'Dr. Marcus Vance',
        orderDate: '2026-11-13',
        priority: 'Urgent',
        status: 'Requisitioned',
        instructions: 'First morning clean-catch urine specimen to detect early microalbuminuria.'
      },
      {
        id: 'ord-2',
        testName: 'Follow-up HbA1c & Renal Function Panel',
        orderedByDoctor: 'Dr. Marcus Vance',
        orderDate: '2026-11-13',
        priority: 'Routine',
        status: 'Requisitioned',
        instructions: 'Repeat after 90 days to evaluate insulin titration efficacy.'
      }
    ]
  },
  {
    mrin: 'MRIN-44109',
    fullName: 'Elena Rostova',
    age: 34,
    gender: 'Female',
    bloodGroup: 'A+',
    phone: '+1 (555) 782-1194',
    email: 'elena@vitality.bd',
    emergencyContact: {
      name: 'Dmitri Rostov',
      relation: 'Brother',
      phone: '+1 (555) 782-1190'
    },
    appointmentDate: '2026-11-13',
    appointmentTime: '11:15 AM',
    isToday: true,
    vitals: {
      bloodPressure: '118/76 mmHg',
      heartRate: 74,
      spO2: 99,
      bmi: 22.3,
      temperature: '98.6 F'
    },
    chiefComplaints: [
      'Persistent cystic acne on jawline and cheeks despite OTC washes',
      'Occasional nocturnal wheezing and post-exercise cough'
    ],
    pastMedicalHistory: [
      'Mild Intermittent Bronchial Asthma',
      'Acne Vulgaris (Grade III)'
    ],
    knownDrugAllergies: ['Sulfa drugs (Skin rash)'],
    clinicLabReports: [
      {
        id: 'lab-44109-spiro',
        title: 'Pulmonary Function Spirometry Report',
        date: '2026-11-08',
        laboratoryName: 'Metro Respiratory Diagnostics',
        status: 'completed',
        parameters: [
          { name: 'FEV1 (Forced Expiratory Volume 1s)', value: 81, unit: '% Predicted', referenceRange: '> 80%', flag: 'normal' },
          { name: 'FEV1 / FVC Ratio', value: 74, unit: '%', referenceRange: '> 75%', flag: 'low' },
          { name: 'Peak Expiratory Flow (PEF)', value: 380, unit: 'L/min', referenceRange: '400 - 450 L/min', flag: 'low' }
        ],
        summaryNote: 'Mild reversible obstructive airway pattern responsive to bronchodilator challenge.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-44109',
      prescribedDate: '2026-11-13',
      doctorName: 'Dr. Sarah Lin, MD (Dermatology & Allergy)',
      licenseNumber: 'MD-90124-CA',
      clinicName: 'St. Jude Specialty Dermatology & Allergy Clinic',
      diagnosis: 'Acne Vulgaris (Moderate Inflammatory) & Exercise-Induced Bronchospasm',
      medicines: [
        {
          id: 'rxm-201',
          medicineId: 'med-adapalene',
          medicineName: 'Adapalene 0.1% Gel (Differin)',
          organName: 'Dermatology & Skin Barrier',
          organIcon: '🧬',
          form: 'Gel / Cream',
          dosage: 'Pea-sized amount over face',
          timing: 'Night',
          exactTime: '10:30 PM',
          foodRelation: 'empty_stomach',
          durationDays: 60,
          whyGivenForPatient: 'Unclogs pores and speeds up cellular renewal to clear acne lesions.',
          takenToday: false
        },
        {
          id: 'rxm-202',
          medicineId: 'med-salbutamol',
          medicineName: 'Salbutamol Inhaler (Ventolin)',
          organName: 'Respiratory & Lungs (Airways)',
          organIcon: '🫁',
          form: 'Inhaler',
          dosage: '2 Puffs (200mcg)',
          timing: 'SOS',
          exactTime: 'As Needed',
          foodRelation: 'empty_stomach',
          durationDays: 90,
          whyGivenForPatient: 'Fast-acting bronchodilator to relieve sudden chest tightness or before workouts.',
          takenToday: false
        }
      ],
      clinicalAdvice: [
        'Apply gentle non-comedogenic moisturizer 10 mins before Adapalene gel to minimize peeling.',
        'Use Broad Spectrum SPF 50 sunscreen daily.',
        'Inhale 2 puffs of Salbutamol 15 minutes before aerobic running.'
      ]
    },
    orderedDiagnosticTests: [
      {
        id: 'ord-3',
        testName: 'Hormonal Profile (Free Testosterone, DHEA-S, LH/FSH)',
        orderedByDoctor: 'Dr. Sarah Lin',
        orderDate: '2026-11-13',
        priority: 'Routine',
        status: 'Sample Collected',
        instructions: 'Morning blood draw to evaluate hormonal contributors to jawline acne.'
      }
    ]
  },
  {
    mrin: 'MRIN-77301',
    fullName: 'James MacIntyre',
    age: 72,
    gender: 'Male',
    bloodGroup: 'B+',
    phone: '+1 (555) 901-4433',
    email: 'james@vitality.bd',
    emergencyContact: {
      name: 'Clara MacIntyre',
      relation: 'Daughter',
      phone: '+1 (555) 901-4430'
    },
    appointmentDate: '2026-12-06',
    appointmentTime: '02:00 PM',
    isToday: true,
    vitals: {
      bloodPressure: '134/82 mmHg',
      heartRate: 72,
      spO2: 96,
      bmi: 26.8,
      temperature: '98.2 F'
    },
    chiefComplaints: [
      'Bilateral knee joint pain upon morning walking',
      'Heartburn after heavy dinners'
    ],
    pastMedicalHistory: [
      'Bilateral Knee Osteoarthritis',
      'Gastroesophageal Reflux Disease (GERD)',
      'History of Peptic Ulcer Disease'
    ],
    knownDrugAllergies: ['Aspirin (Severe gastric pain)'],
    clinicLabReports: [
      {
        id: 'lab-77301-esr',
        title: 'Inflammatory Markers & Comprehensive CBC',
        date: '2026-11-09',
        laboratoryName: 'Metropolitan Central PathLab',
        status: 'completed',
        parameters: [
          { name: 'ESR (Erythrocyte Sedimentation Rate)', value: 24, unit: 'mm/hr', referenceRange: '< 20 mm/hr', flag: 'high' },
          { name: 'C-Reactive Protein (CRP)', value: 3.2, unit: 'mg/L', referenceRange: '< 1.0 mg/L', flag: 'high' },
          { name: 'Hemoglobin', value: 14.1, unit: 'g/dL', referenceRange: '13.5 - 17.5 g/dL', flag: 'normal' }
        ],
        summaryNote: 'Mild inflammatory elevation consistent with degenerative osteoarthritis flare.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-77301',
      prescribedDate: '2026-11-10',
      doctorName: 'Dr. Robert Sterling, MD (Rheumatology & Internal Med)',
      licenseNumber: 'MD-55102-IL',
      clinicName: 'Sterling Joint & Digestive Health Center',
      diagnosis: 'Knee Osteoarthritis Flare & Moderate GERD',
      medicines: [
        {
          id: 'rxm-301',
          medicineId: 'med-esomeprazole',
          medicineName: 'Esomeprazole 40mg (Nexium)',
          organName: 'Stomach & Gastrointestinal (Digestive)',
          organIcon: '🍽️',
          form: 'Capsule',
          dosage: '40mg - 1 Capsule',
          timing: 'Morning',
          exactTime: '07:30 AM',
          foodRelation: 'before_food',
          durationDays: 14,
          whyGivenForPatient: 'Suppresses stomach acid to prevent ulcer irritation and allow esophageal healing.',
          takenToday: true,
          takenTime: '07:35 AM'
        },
        {
          id: 'rxm-302',
          medicineId: 'med-ibuprofen',
          medicineName: 'Ibuprofen 400mg',
          organName: 'Musculoskeletal (Joints, Muscles & Bones)',
          organIcon: '🦴',
          form: 'Tablet',
          dosage: '400mg - 1 Tablet',
          timing: 'Noon',
          exactTime: '01:00 PM',
          foodRelation: 'with_food',
          durationDays: 7,
          whyGivenForPatient: 'Relieves joint inflammation and acute knee pain; taken strictly with food.',
          takenToday: false
        }
      ],
      clinicalAdvice: [
        'Take Esomeprazole at least 30 minutes before eating breakfast.',
        'Never take Ibuprofen on an empty stomach due to previous ulcer history.',
        'Avoid bending knees past 90 degrees during acute flare.'
      ]
    },
    orderedDiagnosticTests: [
      {
        id: 'ord-4',
        testName: 'Weight-Bearing Bilateral Knee X-Ray (AP & Lateral)',
        orderedByDoctor: 'Dr. Robert Sterling',
        orderDate: '2026-11-10',
        priority: 'Routine',
        status: 'Report Available',
        instructions: 'Check medial joint space narrowing and osteophyte progression.'
      }
    ]
  },
  {
    mrin: 'MRIN-50101',
    fullName: 'Rafiqul Islam',
    age: 39,
    gender: 'Male',
    bloodGroup: 'B+',
    phone: '+880 1700-000101',
    email: 'rafiqul@vitality.bd',
    emergencyContact: { name: 'Salma Islam', relation: 'Spouse', phone: '+880 1700-000201' },
    appointmentDate: '2026-12-06',
    appointmentTime: '09:45 AM',
    isToday: true,
    vitals: { bloodPressure: '96/64 mmHg', heartRate: 108, spO2: 97, bmi: 23.8, temperature: '102.6 F' },
    chiefComplaints: ['High-grade fever for 4 days with severe retro-orbital pain', 'Generalized myalgia and petechial rash on forearms'],
    pastMedicalHistory: ['No chronic comorbidities'],
    knownDrugAllergies: ['Ibuprofen / NSAIDs (Contraindicated in Dengue hemorrhage risk)'],
    clinicLabReports: [
      {
        id: 'lab-50101-dengue',
        title: 'Dengue NS1 Antigen & Serial CBC Panel',
        date: '2026-12-06',
        laboratoryName: 'DCMCH Hematology & Serology Lab',
        status: 'completed',
        parameters: [
          { name: 'Platelet Count (PLT)', value: '38,000', unit: '/cmm', referenceRange: '150,000 - 450,000 /cmm', flag: 'critical' },
          { name: 'Hematocrit (HCT)', value: '48.2', unit: '%', referenceRange: '40 - 47%', flag: 'high' },
          { name: 'Dengue NS1 Antigen', value: 'Reactive', unit: 'Qualitative', referenceRange: 'Non-Reactive', flag: 'critical' },
          { name: 'WBC Count', value: '3,100', unit: '/cmm', referenceRange: '4,000 - 11,000 /cmm', flag: 'low' }
        ],
        summaryNote: 'CRITICAL THROMBOCYTOPENIA: Severe platelet drop with hemoconcentration indicating Dengue Warning Signs.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50101',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Kazi Anisul Haque (Internal Medicine)',
      licenseNumber: 'BMDC-A-31204',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Acute Dengue Fever with Warning Signs (Thrombocytopenia)',
      medicines: [
        { id: 'rxm-50101-1', medicineId: 'med-paracetamol', medicineName: 'Napa Extend 665mg (Paracetamol)', organName: 'Systemic Antipyretic', organIcon: '🌡️', form: 'Tablet', dosage: '1 Tablet (1+1+1)', timing: 'Morning', exactTime: '08:00 AM', foodRelation: 'after_food', durationDays: 5, whyGivenForPatient: 'Controls dengue fever safely without triggering platelet bleeding.', takenToday: true, takenTime: '08:20 AM' },
        { id: 'rxm-50101-2', medicineId: 'med-ors', medicineName: 'Oral Rehydration Solution (ORS) + Saline', organName: 'Circulatory Hydration', organIcon: '💧', form: 'Sachet', dosage: '250mL every 2 hours', timing: 'Noon', exactTime: '12:00 PM', foodRelation: 'with_food', durationDays: 4, whyGivenForPatient: 'Prevents plasma leakage hypovolemia.', takenToday: false }
      ],
      clinicalAdvice: ['Strictly avoid Aspirin, Ibuprofen, Diclofenac, or Ketorolac.', 'Repeat CBC with Platelet & HCT every 12 hours.', 'Return to ER immediately for gum bleeding or abdominal pain.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50101', testName: '12-Hourly Serial CBC + SGPT/SGOT', orderedByDoctor: 'Dr. Kazi Anisul Haque', orderDate: '2026-12-06', priority: 'Urgent', status: 'Sample Collected', instructions: 'Monitor platelet recovery and hepatic transaminases.' }
    ]
  },
  {
    mrin: 'MRIN-50102',
    fullName: 'Farhana Begum',
    age: 64,
    gender: 'Female',
    bloodGroup: 'A+',
    phone: '+880 1700-000102',
    email: 'farhana@vitality.bd',
    emergencyContact: { name: 'Karim Uddin', relation: 'Son', phone: '+880 1700-000202' },
    appointmentDate: '2026-12-06',
    appointmentTime: '10:00 AM',
    isToday: true,
    vitals: { bloodPressure: '132/84 mmHg', heartRate: 98, spO2: 89, bmi: 21.4, temperature: '99.1 F' },
    chiefComplaints: ['Progressive shortness of breath on minimal exertion', 'Productive cough with purulent sputum for 5 days'],
    pastMedicalHistory: ['COPD Stage III (GOLD Grade C)', 'Biomass smoke exposure history'],
    knownDrugAllergies: ['Beta-blockers (Bronchospasm risk)'],
    clinicLabReports: [
      {
        id: 'lab-50102-abg',
        title: 'Arterial Blood Gas (ABG) & Chest Radiograph',
        date: '2026-12-06',
        laboratoryName: 'DCMCH Pulmonary & Critical Care Lab',
        status: 'completed',
        parameters: [
          { name: 'Arterial pH', value: '7.31', unit: 'pH', referenceRange: '7.35 - 7.45', flag: 'low' },
          { name: 'PaCO2', value: '54', unit: 'mmHg', referenceRange: '35 - 45 mmHg', flag: 'high' },
          { name: 'PaO2 (Room Air)', value: '56', unit: 'mmHg', referenceRange: '75 - 100 mmHg', flag: 'low' },
          { name: 'Serum Bicarbonate (HCO3-)', value: '29', unit: 'mEq/L', referenceRange: '22 - 26 mEq/L', flag: 'high' }
        ],
        summaryNote: 'Compensated Type 2 Respiratory Failure (Hypercapnia + Hypoxemia) with hyperinflated lung fields.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50102',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Zillur Rahman (Pulmonologist)',
      licenseNumber: 'BMDC-A-29811',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Acute Exacerbation of COPD with Hypercapnic Hypoxemia',
      medicines: [
        { id: 'rxm-50102-1', medicineId: 'med-tiotropium', medicineName: 'Tiotropium + Formoterol DPI', organName: 'Respiratory & Lungs', organIcon: '🫁', form: 'Inhaler', dosage: '1 Puff twice daily', timing: 'Morning', exactTime: '08:00 AM', foodRelation: 'before_food', durationDays: 30, whyGivenForPatient: 'Long-acting bronchodilator to open small airways.', takenToday: true, takenTime: '08:05 AM' },
        { id: 'rxm-50102-2', medicineId: 'med-azithro', medicineName: 'Azithromycin 500mg', organName: 'Infection & Bronchi', organIcon: '🦠', form: 'Tablet', dosage: '1 Tablet once daily', timing: 'Noon', exactTime: '01:00 PM', foodRelation: 'after_food', durationDays: 5, whyGivenForPatient: 'Treats acute bacterial bronchitis trigger.', takenToday: false }
      ],
      clinicalAdvice: ['Maintain target SpO2 between 88% and 92% on controlled O2.', 'Use spacer device with rescue inhaler.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50102', testName: 'Sputum Culture & Sensitivity + NT-proBNP', orderedByDoctor: 'Dr. Zillur Rahman', orderDate: '2026-12-06', priority: 'Urgent', status: 'Sample Collected', instructions: 'Rule out concurrent right heart strain.' }
    ]
  },
  {
    mrin: 'MRIN-50103',
    fullName: 'Mahmudul Hasan',
    age: 61,
    gender: 'Male',
    bloodGroup: 'O-',
    phone: '+880 1700-000103',
    email: 'mahmudul@vitality.bd',
    emergencyContact: { name: 'Rina Hasan', relation: 'Spouse', phone: '+880 1700-000203' },
    appointmentDate: '2026-12-06',
    appointmentTime: '10:30 AM',
    isToday: true,
    vitals: { bloodPressure: '164/96 mmHg', heartRate: 78, spO2: 96, bmi: 25.4, temperature: '98.1 F' },
    chiefComplaints: ['Progressive bilateral pedal edema and foamy urine', 'Persistent fatigue and loss of appetite'],
    pastMedicalHistory: ['Chronic Kidney Disease Stage 4', 'Long-standing Hypertension'],
    knownDrugAllergies: ['Metformin / NSAIDs (Contraindicated at eGFR < 30)'],
    clinicLabReports: [
      {
        id: 'lab-50103-kft',
        title: 'Renal Function & Electrolytes Panel',
        date: '2026-12-05',
        laboratoryName: 'DCMCH Nephrology PathLab',
        status: 'completed',
        parameters: [
          { name: 'Serum Creatinine', value: '3.8', unit: 'mg/dL', referenceRange: '0.7 - 1.2 mg/dL', flag: 'critical' },
          { name: 'Estimated GFR (CKD-EPI)', value: '17', unit: 'mL/min/1.73m²', referenceRange: '> 60', flag: 'critical' },
          { name: 'Serum Potassium (K+)', value: '5.7', unit: 'mEq/L', referenceRange: '3.5 - 5.1 mEq/L', flag: 'high' },
          { name: 'Hemoglobin', value: '9.4', unit: 'g/dL', referenceRange: '13.5 - 17.5 g/dL', flag: 'low' }
        ],
        summaryNote: 'CRITICAL RENAL PROFILE: Stage 4 CKD with mild hyperkalemia and anemia of chronic kidney disease.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50103',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Nusrat Jahan (Nephrologist)',
      licenseNumber: 'BMDC-A-62409',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Chronic Kidney Disease Stage 4 with Hyperkalemia & Renal Anemia',
      medicines: [
        { id: 'rxm-50103-1', medicineId: 'med-amlodipine', medicineName: 'Amlodipine 5mg', organName: 'Cardiovascular & Renal BP', organIcon: '🫀', form: 'Tablet', dosage: '1 Tablet morning', timing: 'Morning', exactTime: '08:00 AM', foodRelation: 'after_food', durationDays: 30, whyGivenForPatient: 'Controls blood pressure without raising serum potassium.', takenToday: true, takenTime: '08:10 AM' },
        { id: 'rxm-50103-2', medicineId: 'med-calcium-acetate', medicineName: 'Calcium Acetate 667mg', organName: 'Renal Phosphate Binder', organIcon: '🫘', form: 'Tablet', dosage: '1 Tablet with each meal', timing: 'Noon', exactTime: '01:30 PM', foodRelation: 'with_food', durationDays: 30, whyGivenForPatient: 'Binds dietary phosphate to protect bones and vessels.', takenToday: false }
      ],
      clinicalAdvice: ['Strict low-potassium diet (avoid bananas, coconut water, spinach).', 'Restrict daily fluid intake as advised and monitor urine output.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50103', testName: '12-Lead ECG + PTH & Serum Phosphorus', orderedByDoctor: 'Dr. Nusrat Jahan', orderDate: '2026-12-06', priority: 'Urgent', status: 'Requisitioned', instructions: 'Screen for peaked T-waves from hyperkalemia.' }
    ]
  },
  {
    mrin: 'MRIN-50104',
    fullName: 'Nusrat Chowdhury',
    age: 31,
    gender: 'Female',
    bloodGroup: 'AB+',
    phone: '+880 1700-000104',
    email: 'nusrat@vitality.bd',
    emergencyContact: { name: 'Imran Chowdhury', relation: 'Spouse', phone: '+880 1700-000204' },
    appointmentDate: '2026-12-06',
    appointmentTime: '11:00 AM',
    isToday: true,
    vitals: { bloodPressure: '106/70 mmHg', heartRate: 62, spO2: 99, bmi: 26.2, temperature: '97.9 F' },
    chiefComplaints: ['Extreme daytime lethargy, cold intolerance, and hair thinning', 'Weight gain of 6 kg over 4 months'],
    pastMedicalHistory: ['Post-partum anemia history'],
    knownDrugAllergies: ['None reported'],
    clinicLabReports: [
      {
        id: 'lab-50104-thyroid',
        title: 'Thyroid Function & Iron Deficiency Panel',
        date: '2026-12-05',
        laboratoryName: 'DCMCH Endocrine Lab',
        status: 'completed',
        parameters: [
          { name: 'Serum TSH', value: '18.4', unit: 'uIU/mL', referenceRange: '0.4 - 4.2 uIU/mL', flag: 'high' },
          { name: 'Free T4 (FT4)', value: '0.52', unit: 'ng/dL', referenceRange: '0.8 - 1.8 ng/dL', flag: 'low' },
          { name: 'Hemoglobin', value: '8.4', unit: 'g/dL', referenceRange: '12.0 - 15.5 g/dL', flag: 'low' },
          { name: 'Serum Ferritin', value: '7.2', unit: 'ng/mL', referenceRange: '15 - 150 ng/mL', flag: 'low' }
        ],
        summaryNote: 'Overt primary hypothyroidism combined with moderate microcytic iron-deficiency anemia.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50104',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Tariqul Islam (Endocrinologist)',
      licenseNumber: 'BMDC-A-38702',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Overt Primary Hypothyroidism & Iron-Deficiency Anemia',
      medicines: [
        { id: 'rxm-50104-1', medicineId: 'med-levothyroxine', medicineName: 'Levothyroxine 50mcg (Thyrox)', organName: 'Thyroid & Metabolism', organIcon: '🦋', form: 'Tablet', dosage: '50mcg empty stomach', timing: 'Morning', exactTime: '06:30 AM', foodRelation: 'empty_stomach', durationDays: 60, whyGivenForPatient: 'Restores baseline thyroid hormone metabolism and energy.', takenToday: true, takenTime: '06:35 AM' },
        { id: 'rxm-50104-2', medicineId: 'med-iron', medicineName: 'Ferrous Sulfate + Folic Acid', organName: 'Hematology & Hemoglobin', organIcon: '🩸', form: 'Capsule', dosage: '1 Capsule post-lunch', timing: 'Noon', exactTime: '02:00 PM', foodRelation: 'after_food', durationDays: 60, whyGivenForPatient: 'Rebuilds ferritin and hemoglobin stores; spaced from thyroid pill.', takenToday: false }
      ],
      clinicalAdvice: ['Take Levothyroxine with plain water 45 minutes before tea or breakfast.', 'Never take Iron or Calcium tablets within 4 hours of Levothyroxine.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50104', testName: 'Anti-TPO Antibody & Repeat TSH (6 Weeks)', orderedByDoctor: 'Dr. Tariqul Islam', orderDate: '2026-12-06', priority: 'Routine', status: 'Requisitioned', instructions: 'Evaluate autoimmune Hashimoto etiology.' }
    ]
  },
  {
    mrin: 'MRIN-50105',
    fullName: 'Kamrul Hassan',
    age: 52,
    gender: 'Male',
    bloodGroup: 'A-',
    phone: '+880 1700-000105',
    email: 'kamrul@vitality.bd',
    emergencyContact: { name: 'Shahnaz Hassan', relation: 'Spouse', phone: '+880 1700-000205' },
    appointmentDate: '2026-12-06',
    appointmentTime: '11:30 AM',
    isToday: true,
    vitals: { bloodPressure: '128/82 mmHg', heartRate: 84, spO2: 98, bmi: 25.1, temperature: '99.4 F' },
    chiefComplaints: ['Symmetrical morning stiffness of hands & wrists lasting > 90 mins', 'Swollen painful metacarpophalangeal joints'],
    pastMedicalHistory: ['Seropositive Rheumatoid Arthritis'],
    knownDrugAllergies: ['Sulfasalazine (Rash)'],
    clinicLabReports: [
      {
        id: 'lab-50105-rheum',
        title: 'Autoimmune Rheumatology & Inflammatory Panel',
        date: '2026-12-04',
        laboratoryName: 'DCMCH Immunology Reference Lab',
        status: 'completed',
        parameters: [
          { name: 'Anti-CCP Antibody', value: '142', unit: 'U/mL', referenceRange: '< 20 U/mL', flag: 'high' },
          { name: 'Rheumatoid Factor (RF)', value: '96', unit: 'IU/mL', referenceRange: '< 14 IU/mL', flag: 'high' },
          { name: 'ESR', value: '64', unit: 'mm/hr', referenceRange: '< 15 mm/hr', flag: 'high' },
          { name: 'hs-CRP', value: '38.4', unit: 'mg/L', referenceRange: '< 5.0 mg/L', flag: 'high' }
        ],
        summaryNote: 'Active seropositive Rheumatoid Arthritis flare with high inflammatory markers.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50105',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Mahfuzur Rahman (Rheumatology/Ortho)',
      licenseNumber: 'BMDC-A-41092',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Active Seropositive Rheumatoid Arthritis Flare',
      medicines: [
        { id: 'rxm-50105-1', medicineId: 'med-mtx', medicineName: 'Methotrexate 10mg Weekly', organName: 'Immune & Joints', organIcon: '🦴', form: 'Tablet', dosage: '10mg ONCE a week (Sunday)', timing: 'Night', exactTime: '09:00 PM', foodRelation: 'after_food', durationDays: 60, whyGivenForPatient: 'Disease-modifying antirheumatic therapy to halt joint erosion.', takenToday: false },
        { id: 'rxm-50105-2', medicineId: 'med-folic', medicineName: 'Folic Acid 5mg', organName: 'Cellular Protection', organIcon: '🧬', form: 'Tablet', dosage: '1 Tablet 48h after MTX', timing: 'Morning', exactTime: '09:00 AM', foodRelation: 'after_food', durationDays: 60, whyGivenForPatient: 'Prevents Methotrexate mucosal & liver side effects.', takenToday: true, takenTime: '09:05 AM' }
      ],
      clinicalAdvice: ['Methotrexate MUST ONLY be taken once weekly—never daily.', 'Monitor LFT and CBC every 4 weeks.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50105', testName: 'Hand X-Ray & Baseline Hepatic Panel (SGPT)', orderedByDoctor: 'Dr. Mahfuzur Rahman', orderDate: '2026-12-06', priority: 'Routine', status: 'Report Available', instructions: 'Assess baseline joint erosions and DMARD safety.' }
    ]
  },
  {
    mrin: 'MRIN-50106',
    fullName: 'Taslima Akter',
    age: 49,
    gender: 'Female',
    bloodGroup: 'O+',
    phone: '+880 1700-000106',
    email: 'taslima@vitality.bd',
    emergencyContact: { name: 'Bashir Ahmed', relation: 'Spouse', phone: '+880 1700-000206' },
    appointmentDate: '2026-12-06',
    appointmentTime: '12:00 PM',
    isToday: true,
    vitals: { bloodPressure: '112/72 mmHg', heartRate: 88, spO2: 98, bmi: 22.9, temperature: '98.5 F' },
    chiefComplaints: ['Yellowish sclera (jaundice) and abdominal distension (ascites)', 'Dark tea-colored urine for 2 weeks'],
    pastMedicalHistory: ['Chronic Hepatitis B Carrier'],
    knownDrugAllergies: ['Acetaminophen excess (>2g/day avoided in cirrhosis)'],
    clinicLabReports: [
      {
        id: 'lab-50106-lft',
        title: 'Hepatology LFT, Coagulation & HBV Panel',
        date: '2026-12-05',
        laboratoryName: 'DCMCH Hepatology & Molecular Lab',
        status: 'completed',
        parameters: [
          { name: 'Total Serum Bilirubin', value: '3.9', unit: 'mg/dL', referenceRange: '0.2 - 1.2 mg/dL', flag: 'high' },
          { name: 'ALT (SGPT)', value: '168', unit: 'U/L', referenceRange: '7 - 45 U/L', flag: 'high' },
          { name: 'Serum Albumin', value: '2.7', unit: 'g/dL', referenceRange: '3.5 - 5.0 g/dL', flag: 'low' },
          { name: 'INR (Prothrombin Ratio)', value: '1.65', unit: 'Ratio', referenceRange: '0.8 - 1.2', flag: 'high' }
        ],
        summaryNote: 'Decompensated Hepatitis B cirrhosis with hypoalbuminemia and prolonged INR.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50106',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Shirin Akhtar (Hepatology/Gastro)',
      licenseNumber: 'BMDC-A-39412',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Decompensated Chronic Hepatitis B Cirrhosis with Ascites',
      medicines: [
        { id: 'rxm-50106-1', medicineId: 'med-entecavir', medicineName: 'Entecavir 0.5mg', organName: 'Liver & Antiviral', organIcon: '🫁', form: 'Tablet', dosage: '1 Tablet empty stomach', timing: 'Night', exactTime: '10:00 PM', foodRelation: 'empty_stomach', durationDays: 90, whyGivenForPatient: 'Suppresses Hepatitis B viral replication to stabilize liver.', takenToday: false },
        { id: 'rxm-50106-2', medicineId: 'med-spironolactone', medicineName: 'Spironolactone 50mg', organName: 'Ascites Fluid Control', organIcon: '💧', form: 'Tablet', dosage: '1 Tablet morning', timing: 'Morning', exactTime: '08:30 AM', foodRelation: 'after_food', durationDays: 30, whyGivenForPatient: 'Gradually clears abdominal ascitic fluid accumulation.', takenToday: true, takenTime: '08:40 AM' }
      ],
      clinicalAdvice: ['Strict no-added-salt diet (<2g sodium/day).', 'Seek emergency care if hematemesis or confusion occurs.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50106', testName: 'Whole Abdomen Doppler Ultrasound & Upper GI Endoscopy', orderedByDoctor: 'Dr. Shirin Akhtar', orderDate: '2026-12-06', priority: 'Urgent', status: 'Sample Collected', instructions: 'Assess portal vein patency and esophageal varices.' }
    ]
  },
  {
    mrin: 'MRIN-50107',
    fullName: 'Sadia Afrin',
    age: 28,
    gender: 'Female',
    bloodGroup: 'B+',
    phone: '+880 1700-000107',
    email: 'sadia@vitality.bd',
    emergencyContact: { name: 'Nabil Ahmed', relation: 'Spouse', phone: '+880 1700-000207' },
    appointmentDate: '2026-12-06',
    appointmentTime: '12:30 PM',
    isToday: true,
    vitals: { bloodPressure: '146/92 mmHg', heartRate: 86, spO2: 99, bmi: 27.5, temperature: '98.4 F' },
    chiefComplaints: ['30 Weeks Gestation: Mild occipital headache and ankle swelling', 'Elevated home fasting blood glucose'],
    pastMedicalHistory: ['Primigravida (30 weeks gestational age)'],
    knownDrugAllergies: ['ACE Inhibitors / ARBs (Teratogenic in pregnancy)'],
    clinicLabReports: [
      {
        id: 'lab-50107-obs',
        title: 'Obstetric OGTT & Preeclampsia Screen',
        date: '2026-12-06',
        laboratoryName: 'DCMCH Maternal-Fetal Lab',
        status: 'completed',
        parameters: [
          { name: '2-Hour 75g OGTT Glucose', value: '194', unit: 'mg/dL', referenceRange: '< 153 mg/dL (Pregnancy)', flag: 'high' },
          { name: 'Urine Dipstick Protein', value: '2+', unit: 'Qualitative', referenceRange: 'Negative', flag: 'high' },
          { name: 'Platelet Count', value: '185,000', unit: '/cmm', referenceRange: '150,000 - 450,000', flag: 'normal' },
          { name: 'Uric Acid', value: '6.2', unit: 'mg/dL', referenceRange: '< 5.5 mg/dL', flag: 'high' }
        ],
        summaryNote: 'Gestational Diabetes Mellitus (GDM) with Gestational Hypertension & Proteinuria (Preeclampsia without severe features).'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50107',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Samira Kabir (Obs & Gynecology)',
      licenseNumber: 'BMDC-A-50231',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Gestational Diabetes Mellitus & Preeclampsia Watch (30 Weeks)',
      medicines: [
        { id: 'rxm-50107-1', medicineId: 'med-methyldopa', medicineName: 'Methyldopa 250mg', organName: 'Maternal-Fetal BP Safety', organIcon: '🤰', form: 'Tablet', dosage: '250mg twice daily', timing: 'Morning', exactTime: '08:00 AM', foodRelation: 'after_food', durationDays: 30, whyGivenForPatient: 'Pregnancy-safe blood pressure control preserving uteroplacental flow.', takenToday: true, takenTime: '08:15 AM' },
        { id: 'rxm-50107-2', medicineId: 'med-calcium', medicineName: 'Calcium Carbonate 500mg + Vit D3', organName: 'Fetal Bone & Preeclampsia Shield', organIcon: '🦴', form: 'Tablet', dosage: '1 Tablet after dinner', timing: 'Night', exactTime: '09:30 PM', foodRelation: 'after_food', durationDays: 60, whyGivenForPatient: 'Supports fetal bone development and lowers preeclampsia risk.', takenToday: false }
      ],
      clinicalAdvice: ['Monitor fetal kick counts daily and check BP twice daily.', 'Report blurred vision or epigastric pain immediately to Labor Emergency.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50107', testName: 'Obstetric Biophysical Profile & Umbilical Artery Doppler', orderedByDoctor: 'Dr. Samira Kabir', orderDate: '2026-12-06', priority: 'Urgent', status: 'Requisitioned', instructions: 'Confirm fetal growth trajectory and amniotic fluid index.' }
    ]
  },
  {
    mrin: 'MRIN-50108',
    fullName: 'Tanvir Hossain',
    age: 24,
    gender: 'Male',
    bloodGroup: 'O+',
    phone: '+880 1700-000108',
    email: 'tanvir@vitality.bd',
    emergencyContact: { name: 'Jalal Hossain', relation: 'Father', phone: '+880 1700-000208' },
    appointmentDate: '2026-12-06',
    appointmentTime: '01:15 PM',
    isToday: true,
    vitals: { bloodPressure: '104/68 mmHg', heartRate: 92, spO2: 98, bmi: 21.8, temperature: '103.2 F' },
    chiefComplaints: ['Step-ladder high fever for 7 days', 'Relative bradycardia, abdominal tenderness, and coated tongue'],
    pastMedicalHistory: ['None'],
    knownDrugAllergies: ['None reported'],
    clinicLabReports: [
      {
        id: 'lab-50108-typhoid',
        title: 'Blood Culture (BACTEC) & Serology',
        date: '2026-12-06',
        laboratoryName: 'DCMCH Microbiology Lab',
        status: 'completed',
        parameters: [
          { name: 'Blood Culture Isolate', value: 'Salmonella Typhi', unit: 'Organism', referenceRange: 'No Growth', flag: 'critical' },
          { name: 'Ciprofloxacin Susceptibility', value: 'Resistant', unit: 'Antibiogram', referenceRange: 'Susceptible', flag: 'high' },
          { name: 'Azithromycin / Ceftriaxone', value: 'Susceptible (MIC 0.5)', unit: 'Antibiogram', referenceRange: 'Susceptible', flag: 'normal' },
          { name: 'SGPT (ALT)', value: '62', unit: 'U/L', referenceRange: '7 - 45 U/L', flag: 'high' }
        ],
        summaryNote: 'Fluoroquinolone-resistant Salmonella Typhi bacteremia; sensitive to Azithromycin & Ceftriaxone.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50108',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Kazi Anisul Haque (Internal Medicine)',
      licenseNumber: 'BMDC-A-31204',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Acute Enteric Fever (Typhoid — Fluoroquinolone-Resistant)',
      medicines: [
        { id: 'rxm-50108-1', medicineId: 'med-azithro-500', medicineName: 'Azithromycin 500mg (Zimax)', organName: 'Targeted Antibiogram Therapy', organIcon: '🦠', form: 'Tablet', dosage: '500mg once daily', timing: 'Morning', exactTime: '09:00 AM', foodRelation: 'after_food', durationDays: 7, whyGivenForPatient: 'Matched directly to blood culture susceptibility against resistant S. typhi.', takenToday: true, takenTime: '09:10 AM' },
        { id: 'rxm-50108-2', medicineId: 'med-zinc', medicineName: 'Paracetamol 500mg (Napa)', organName: 'Fever & Symptom Relief', organIcon: '🌡️', form: 'Tablet', dosage: '1 Tablet every 6-8h SOS', timing: 'Evening', exactTime: '05:00 PM', foodRelation: 'after_food', durationDays: 5, whyGivenForPatient: 'Reduces high typhoid fever spikes.', takenToday: false }
      ],
      clinicalAdvice: ['Consume only boiled/filtered water and soft home-cooked diet.', 'Complete full 7-day antibiotic course even after fever resolves.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50108', testName: 'Repeat CBC & Abdominal Ultrasound (Splenomegaly)', orderedByDoctor: 'Dr. Kazi Anisul Haque', orderDate: '2026-12-06', priority: 'Routine', status: 'Report Available', instructions: 'Ensure clearance of bacteremia.' }
    ]
  },
  {
    mrin: 'MRIN-50109',
    fullName: 'Abul Kalam Azad',
    age: 69,
    gender: 'Male',
    bloodGroup: 'A+',
    phone: '+880 1700-000109',
    email: 'azad@vitality.bd',
    emergencyContact: { name: 'Sohel Azad', relation: 'Son', phone: '+880 1700-000209' },
    appointmentDate: '2026-12-06',
    appointmentTime: '02:30 PM',
    isToday: true,
    vitals: { bloodPressure: '138/84 mmHg', heartRate: 76, spO2: 97, bmi: 25.9, temperature: '99.8 F' },
    chiefComplaints: ['Urinary hesitancy, weak stream, and nocturnal frequency (5x/night)', 'Dysuria and burning micturition for 3 days'],
    pastMedicalHistory: ['Benign Prostatic Hyperplasia (BPH)'],
    knownDrugAllergies: ['Penicillins (Mild rash)'],
    clinicLabReports: [
      {
        id: 'lab-50109-uro',
        title: 'PSA Screening & Urine R/M/E Microscopy',
        date: '2026-12-05',
        laboratoryName: 'DCMCH Urology & Clinical Pathology',
        status: 'completed',
        parameters: [
          { name: 'Total Serum PSA', value: '3.6', unit: 'ng/mL', referenceRange: '< 4.5 ng/mL (Age-adjusted)', flag: 'normal' },
          { name: 'Urine Pus Cells (WBC)', value: '32-40', unit: '/HPF', referenceRange: '0 - 5 /HPF', flag: 'high' },
          { name: 'Urine Nitrites', value: 'Positive', unit: 'Qualitative', referenceRange: 'Negative', flag: 'high' },
          { name: 'Post-Void Residual Volume', value: '145', unit: 'mL', referenceRange: '< 50 mL', flag: 'high' }
        ],
        summaryNote: 'Significant post-void urinary retention secondary to BPH complicated by acute UTI.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50109',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Ashraful Karim (Urology & Robotic Surgery)',
      licenseNumber: 'BMDC-A-28510',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Benign Prostatic Hyperplasia (BPH) with Acute Urinary Tract Infection',
      medicines: [
        { id: 'rxm-50109-1', medicineId: 'med-tamsulosin', medicineName: 'Tamsulosin 0.4mg (Uromax)', organName: 'Prostate & Urinary Flow', organIcon: '💧', form: 'Capsule', dosage: '0.4mg once nightly', timing: 'Night', exactTime: '10:00 PM', foodRelation: 'after_food', durationDays: 30, whyGivenForPatient: 'Relaxes prostatic smooth muscle to improve urine flow.', takenToday: false },
        { id: 'rxm-50109-2', medicineId: 'med-nitro', medicineName: 'Nitrofurantoin 100mg SR', organName: 'Urinary Tract Antibacterial', organIcon: '🦠', form: 'Capsule', dosage: '100mg twice daily', timing: 'Morning', exactTime: '08:30 AM', foodRelation: 'with_food', durationDays: 7, whyGivenForPatient: 'Clears bladder bacterial infection.', takenToday: true, takenTime: '08:35 AM' }
      ],
      clinicalAdvice: ['Avoid evening caffeine and antihistamines which worsen urinary retention.', 'Rise slowly from bed to avoid orthostatic dizziness from Tamsulosin.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50109', testName: 'Urine Culture & Uroflowmetry', orderedByDoctor: 'Dr. Ashraful Karim', orderDate: '2026-12-06', priority: 'Routine', status: 'Sample Collected', instructions: 'Assess peak urinary flow rate (Qmax).' }
    ]
  },
  {
    mrin: 'MRIN-50110',
    fullName: 'Ayaan Rahman',
    age: 9,
    gender: 'Male',
    bloodGroup: 'AB-',
    phone: '+880 1700-000110',
    email: 'ayaan@vitality.bd',
    emergencyContact: { name: 'Tania Rahman', relation: 'Mother', phone: '+880 1700-000210' },
    appointmentDate: '2026-12-06',
    appointmentTime: '03:00 PM',
    isToday: true,
    vitals: { bloodPressure: '98/62 mmHg', heartRate: 102, spO2: 95, bmi: 16.8, temperature: '98.7 F' },
    chiefComplaints: ['Nighttime dry coughing and audible expiratory wheeze', 'Dry flexural eczema patches behind knees and elbows'],
    pastMedicalHistory: ['Atopic Triad (Childhood Asthma & Allergic Rhinitis)'],
    knownDrugAllergies: ['Dust mites / Pet dander triggers'],
    clinicLabReports: [
      {
        id: 'lab-50110-ped',
        title: 'Pediatric Allergy IgE & Peak Flow Screen',
        date: '2026-12-05',
        laboratoryName: 'DCMCH Pediatric Pulmonology Lab',
        status: 'completed',
        parameters: [
          { name: 'Total Serum IgE', value: '485', unit: 'IU/mL', referenceRange: '< 90 IU/mL (Age 9)', flag: 'high' },
          { name: 'Absolute Eosinophil Count', value: '720', unit: '/cmm', referenceRange: '40 - 400 /cmm', flag: 'high' },
          { name: 'Peak Expiratory Flow (PEFR)', value: '62', unit: '% Predicted', referenceRange: '> 80%', flag: 'low' }
        ],
        summaryNote: 'Elevated atopic markers with moderate pediatric bronchospasm responding to inhaled bronchodilators.'
      }
    ],
    activePrescription: {
      prescriptionId: 'RX-2026-50110',
      prescribedDate: '2026-12-06',
      doctorName: 'Dr. Rehana Sultana (Pediatrics & Allergy)',
      licenseNumber: 'BMDC-A-54901',
      clinicName: 'Dhaka Central Medical College & Hospital',
      diagnosis: 'Pediatric Persistent Atopic Asthma & Flexural Eczema',
      medicines: [
        { id: 'rxm-50110-1', medicineId: 'med-montelukast', medicineName: 'Montelukast 5mg Chewable', organName: 'Pediatric Airway Anti-Allergic', organIcon: '🫁', form: 'Tablet', dosage: '5mg chewable nightly', timing: 'Night', exactTime: '09:00 PM', foodRelation: 'after_food', durationDays: 30, whyGivenForPatient: 'Blocks nighttime airway allergy inflammation.', takenToday: false },
        { id: 'rxm-50110-2', medicineId: 'med-salbutamol-ped', medicineName: 'Salbutamol MDI via AeroChamber', organName: 'Rescue Bronchodilator', organIcon: '💨', form: 'Inhaler', dosage: '2 Puffs via spacer SOS', timing: 'SOS', exactTime: 'As Needed', foodRelation: 'empty_stomach', durationDays: 90, whyGivenForPatient: 'Immediate relief of wheezing using pediatric spacer mask.', takenToday: false }
      ],
      clinicalAdvice: ['Always use pediatric valved spacer chamber with Salbutamol inhaler.', 'Apply fragrance-free ceramide emollient cream twice daily on eczema patches.']
    },
    orderedDiagnosticTests: [
      { id: 'ord-50110', testName: 'Pediatric Skin Prick Aeroallergen Panel', orderedByDoctor: 'Dr. Rehana Sultana', orderDate: '2026-12-06', priority: 'Routine', status: 'Requisitioned', instructions: 'Identify dust mite vs pollen sensitivities.' }
    ]
  }
];
