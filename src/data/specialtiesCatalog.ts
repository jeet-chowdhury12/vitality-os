// Comprehensive 42-Specialty Directory, Doctors, Preventive Checkup Packages & Immunization Schedule

export interface SpecialtyItem {
  id: string;
  name: string;
  category: 'Heart & Vascular' | 'Surgery & Oncology' | 'Brain & Spine' | 'Medicine & Organs' | 'Women & Child' | 'Specialized Care';
  symptoms: string[];
}

export const HOSPITAL_SPECIALTIES: SpecialtyItem[] = [
  { id: 'cardiology', name: 'Cardiology', category: 'Heart & Vascular', symptoms: ['chest pain', 'palpitations', 'hypertension', 'shortness of breath'] },
  { id: 'interventional-cardiology', name: 'Interventional Cardiology', category: 'Heart & Vascular', symptoms: ['angina', 'stent', 'coronary artery', 'stemi'] },
  { id: 'cardiac-surgery', name: 'Cardiac & Cardiothoracic Surgery', category: 'Heart & Vascular', symptoms: ['valve', 'bypass', 'cabg', 'aortic'] },
  { id: 'electrophysiology', name: 'Cardiac Electrophysiology', category: 'Heart & Vascular', symptoms: ['arrhythmia', 'afib', 'pacemaker', 'syncope'] },
  { id: 'vascular-surgery', name: 'Vascular & Endovascular Surgery', category: 'Heart & Vascular', symptoms: ['varicose veins', 'dvt', 'claudication', 'aneurysm'] },
  { id: 'robotic-surgery', name: 'Robotic & Minimally Invasive Surgery', category: 'Surgery & Oncology', symptoms: ['laparoscopic', 'gallbladder', 'hernia', 'prostate'] },
  { id: 'bone-marrow-transplant', name: 'Bone Marrow Transplant (BMT)', category: 'Surgery & Oncology', symptoms: ['leukemia', 'lymphoma', 'aplastic anemia', 'thalassemia'] },
  { id: 'medical-oncology', name: 'Medical Oncology', category: 'Surgery & Oncology', symptoms: ['chemotherapy', 'tumor', 'cancer', 'biopsy'] },
  { id: 'surgical-oncology', name: 'Surgical Oncology', category: 'Surgery & Oncology', symptoms: ['mass', 'breast lump', 'colon tumor', 'resection'] },
  { id: 'radiation-oncology', name: 'Radiation Oncology', category: 'Surgery & Oncology', symptoms: ['radiotherapy', 'stereotactic', 'linac'] },
  { id: 'hematology', name: 'Clinical Hematology', category: 'Surgery & Oncology', symptoms: ['anemia', 'platelet drop', 'clotting', 'bleeding'] },
  { id: 'neurology', name: 'Neurology & Stroke Care', category: 'Brain & Spine', symptoms: ['migraine', 'headache', 'seizure', 'numbness', 'vertigo'] },
  { id: 'neurosurgery', name: 'Neurosurgery', category: 'Brain & Spine', symptoms: ['disc prolapse', 'brain tumor', 'aneurysm', 'head trauma'] },
  { id: 'spine-surgery', name: 'Orthopedic Spine Surgery', category: 'Brain & Spine', symptoms: ['sciatica', 'cervical pain', 'slipped disc'] },
  { id: 'psychiatry', name: 'Psychiatry & Behavioral Health', category: 'Brain & Spine', symptoms: ['anxiety', 'insomnia', 'depression', 'panic'] },
  { id: 'sleep-medicine', name: 'Sleep Medicine', category: 'Brain & Spine', symptoms: ['sleep apnea', 'snoring', 'fatigue'] },
  { id: 'pain-medicine', name: 'Interventional Pain Management', category: 'Brain & Spine', symptoms: ['chronic pain', 'neuropathy', 'nerve block'] },
  { id: 'general-medicine', name: 'Internal & General Medicine', category: 'Medicine & Organs', symptoms: ['fever', 'cough', 'weakness', 'body ache', 'dengue', 'typhoid'] },
  { id: 'family-medicine', name: 'Family Medicine', category: 'Medicine & Organs', symptoms: ['checkup', 'cold', 'flu', 'vaccination'] },
  { id: 'endocrinology', name: 'Endocrinology & Diabetology', category: 'Medicine & Organs', symptoms: ['diabetes', 'thyroid', 'hba1c', 'weight gain', 'thirst'] },
  { id: 'nephrology', name: 'Nephrology & Renal Medicine', category: 'Medicine & Organs', symptoms: ['creatinine', 'kidney', 'edema', 'dialysis'] },
  { id: 'urology', name: 'Urology & Andrology', category: 'Medicine & Organs', symptoms: ['kidney stone', 'uti', 'prostate', 'burning urine'] },
  { id: 'gastroenterology', name: 'Gastroenterology', category: 'Medicine & Organs', symptoms: ['acidity', 'gerd', 'ulcer', 'bloating', 'abdominal pain'] },
  { id: 'hepatology', name: 'Hepatology & Liver Transplant', category: 'Medicine & Organs', symptoms: ['jaundice', 'fatty liver', 'hepatitis', 'cirrhosis'] },
  { id: 'pulmonology', name: 'Pulmonology & Respiratory Medicine', category: 'Medicine & Organs', symptoms: ['asthma', 'wheezing', 'copd', 'chronic cough'] },
  { id: 'rheumatology', name: 'Rheumatology & Autoimmune', category: 'Medicine & Organs', symptoms: ['arthritis', 'lupus', 'joint stiffness', 'uric acid'] },
  { id: 'infectious-diseases', name: 'Infectious Diseases & Tropical Med', category: 'Medicine & Organs', symptoms: ['dengue', 'malaria', 'pneumonia', 'sepsis'] },
  { id: 'obstetrics-gynecology', name: 'Obstetrics & Gynecology', category: 'Women & Child', symptoms: ['pregnancy', 'pcos', 'irregular period', 'prenatal'] },
  { id: 'pediatrics', name: 'Pediatrics & Child Health', category: 'Women & Child', symptoms: ['child fever', 'growth', 'vaccination', 'pediatric cough'] },
  { id: 'neonatology', name: 'Neonatology & NICU', category: 'Women & Child', symptoms: ['newborn', 'jaundice', 'preterm'] },
  { id: 'fetal-medicine', name: 'Fetal & Maternal Medicine', category: 'Women & Child', symptoms: ['anomaly scan', 'high risk pregnancy'] },
  { id: 'dermatology', name: 'Dermatology & Cosmetology', category: 'Specialized Care', symptoms: ['rash', 'eczema', 'acne', 'itching', 'hair loss', 'skin allergy'] },
  { id: 'orthopedics', name: 'Orthopedics & Joint Replacement', category: 'Specialized Care', symptoms: ['knee pain', 'fracture', 'ligament', 'back pain'] },
  { id: 'sports-medicine', name: 'Sports Medicine & Arthroscopy', category: 'Specialized Care', symptoms: ['acl tear', 'sprain', 'shoulder dislocation'] },
  { id: 'ent', name: 'ENT (Ear, Nose & Throat)', category: 'Specialized Care', symptoms: ['sinus', 'tonsils', 'ear pain', 'hearing loss', 'vertigo'] },
  { id: 'ophthalmology', name: 'Ophthalmology & Retina Care', category: 'Specialized Care', symptoms: ['blurry vision', 'cataract', 'eye redness', 'glaucoma'] },
  { id: 'dental', name: 'Dental & Maxillofacial Surgery', category: 'Specialized Care', symptoms: ['toothache', 'root canal', 'wisdom tooth'] },
  { id: 'plastic-surgery', name: 'Plastic & Reconstructive Surgery', category: 'Specialized Care', symptoms: ['burn', 'scar', 'reconstruction'] },
  { id: 'bariatric-surgery', name: 'Bariatric & Metabolic Surgery', category: 'Specialized Care', symptoms: ['obesity', 'weight loss surgery'] },
  { id: 'geriatrics', name: 'Geriatrics & Elderly Care', category: 'Specialized Care', symptoms: ['memory loss', 'mobility', 'fall prevention'] },
  { id: 'physical-rehab', name: 'Physical Medicine & Physiotherapy', category: 'Specialized Care', symptoms: ['physio', 'stroke rehab', 'stiff shoulder'] },
  { id: 'nutrition', name: 'Clinical Nutrition & Dietetics', category: 'Specialized Care', symptoms: ['diet plan', 'diabetic diet', 'renal diet'] }
];

export interface DirectoryDoctor {
  id: string;
  name: string;
  specialty: string;
  qualification: string;
  experienceYears: number;
  chamberRoom: string;
  languages: string[];
  hospitalFeeBDT: number;
  videoFeeBDT: number;
  memberHospitalFeeBDT: number;
  memberVideoFeeBDT: number;
  supportsVideo: boolean;
  sameDayAvailable: boolean;
  rating: number;
  slots: string[];
}

export const SPECIALIST_DOCTORS: DirectoryDoctor[] = [
  { id: 'sd-01', name: 'Dr. Marcus Vance', specialty: 'Cardiology', qualification: 'MD, FACC (Interventional Cardiology)', experienceYears: 18, chamberRoom: 'Chamber 304', languages: ['English', 'Bengali'], hospitalFeeBDT: 1200, videoFeeBDT: 900, memberHospitalFeeBDT: 720, memberVideoFeeBDT: 450, supportsVideo: true, sameDayAvailable: true, rating: 4.9, slots: ['10:00 AM', '11:30 AM', '04:00 PM', '06:30 PM'] },
  { id: 'sd-02', name: 'Dr. Farhana Rahman', specialty: 'Interventional Cardiology', qualification: 'FCPS, FSCAI', experienceYears: 14, chamberRoom: 'Chamber 305', languages: ['Bengali', 'English'], hospitalFeeBDT: 1200, videoFeeBDT: 900, memberHospitalFeeBDT: 720, memberVideoFeeBDT: 450, supportsVideo: true, sameDayAvailable: true, rating: 4.9, slots: ['09:30 AM', '01:00 PM', '05:00 PM'] },
  { id: 'sd-03', name: 'Dr. Elena Rostova', specialty: 'Neurology & Stroke Care', qualification: 'MD, DM (Neurology)', experienceYears: 16, chamberRoom: 'Chamber 308', languages: ['English', 'Bengali'], hospitalFeeBDT: 1400, videoFeeBDT: 1000, memberHospitalFeeBDT: 840, memberVideoFeeBDT: 500, supportsVideo: true, sameDayAvailable: true, rating: 4.8, slots: ['10:30 AM', '02:00 PM', '05:30 PM'] },
  { id: 'sd-04', name: 'Dr. Tariqul Islam', specialty: 'Endocrinology & Diabetology', qualification: 'MBBS, DEM, MD (Endocrinology)', experienceYears: 15, chamberRoom: 'Chamber 212', languages: ['Bengali', 'English'], hospitalFeeBDT: 1000, videoFeeBDT: 750, memberHospitalFeeBDT: 600, memberVideoFeeBDT: 375, supportsVideo: true, sameDayAvailable: true, rating: 4.9, slots: ['09:00 AM', '11:00 AM', '03:30 PM', '07:00 PM'] },
  { id: 'sd-05', name: 'Dr. Nusrat Jahan', specialty: 'Nephrology & Renal Medicine', qualification: 'MD, FASN', experienceYears: 13, chamberRoom: 'Chamber 401', languages: ['Bengali', 'English'], hospitalFeeBDT: 1300, videoFeeBDT: 950, memberHospitalFeeBDT: 780, memberVideoFeeBDT: 475, supportsVideo: true, sameDayAvailable: true, rating: 4.8, slots: ['10:00 AM', '12:30 PM', '04:30 PM'] },
  { id: 'sd-06', name: 'Dr. Ashraful Karim', specialty: 'Robotic & Minimally Invasive Surgery', qualification: 'MS, FACS (RoboticGI)', experienceYears: 19, chamberRoom: 'Surgical Block B-104', languages: ['Bengali', 'English'], hospitalFeeBDT: 1600, videoFeeBDT: 1100, memberHospitalFeeBDT: 960, memberVideoFeeBDT: 550, supportsVideo: true, sameDayAvailable: false, rating: 4.9, slots: ['11:00 AM', '03:00 PM'] },
  { id: 'sd-07', name: 'Dr. Sabina Yasmin', specialty: 'Bone Marrow Transplant (BMT)', qualification: 'MD, DM (Clinical Hematology & BMT)', experienceYears: 15, chamberRoom: 'BMT Wing 502', languages: ['Bengali', 'English'], hospitalFeeBDT: 1800, videoFeeBDT: 1200, memberHospitalFeeBDT: 1080, memberVideoFeeBDT: 600, supportsVideo: true, sameDayAvailable: false, rating: 5.0, slots: ['10:00 AM', '01:30 PM'] },
  { id: 'sd-08', name: 'Dr. Nafisa Chowdhury', specialty: 'Dermatology & Cosmetology', qualification: 'DDV, FCPS (Dermatology)', experienceYears: 11, chamberRoom: 'Chamber 118', languages: ['Bengali', 'English'], hospitalFeeBDT: 1000, videoFeeBDT: 700, memberHospitalFeeBDT: 600, memberVideoFeeBDT: 350, supportsVideo: true, sameDayAvailable: true, rating: 4.8, slots: ['10:15 AM', '12:00 PM', '04:00 PM', '06:00 PM'] },
  { id: 'sd-09', name: 'Dr. Kazi Anisul Haque', specialty: 'Internal & General Medicine', qualification: 'FCPS (Medicine), FACP', experienceYears: 20, chamberRoom: 'Chamber 309', languages: ['Bengali', 'English'], hospitalFeeBDT: 900, videoFeeBDT: 600, memberHospitalFeeBDT: 540, memberVideoFeeBDT: 300, supportsVideo: true, sameDayAvailable: true, rating: 4.9, slots: ['09:00 AM', '10:30 AM', '12:00 PM', '04:00 PM', '07:30 PM'] },
  { id: 'sd-10', name: 'Dr. Zillur Rahman', specialty: 'Pulmonology & Respiratory Medicine', qualification: 'MD (Chest), FCCP', experienceYears: 17, chamberRoom: 'Chamber 210', languages: ['Bengali', 'English'], hospitalFeeBDT: 1100, videoFeeBDT: 800, memberHospitalFeeBDT: 660, memberVideoFeeBDT: 400, supportsVideo: true, sameDayAvailable: true, rating: 4.8, slots: ['11:00 AM', '03:30 PM', '06:00 PM'] },
  { id: 'sd-11', name: 'Dr. Mahfuzur Rahman', specialty: 'Orthopedics & Joint Replacement', qualification: 'MS (Ortho), AO Fellow', experienceYears: 16, chamberRoom: 'Chamber 102', languages: ['Bengali', 'English'], hospitalFeeBDT: 1100, videoFeeBDT: 750, memberHospitalFeeBDT: 660, memberVideoFeeBDT: 375, supportsVideo: true, sameDayAvailable: true, rating: 4.8, slots: ['10:00 AM', '01:00 PM', '05:00 PM'] },
  { id: 'sd-12', name: 'Dr. Shirin Akhtar', specialty: 'Gastroenterology', qualification: 'MD (Gastro), FACG', experienceYears: 14, chamberRoom: 'Chamber 204', languages: ['Bengali', 'English'], hospitalFeeBDT: 1200, videoFeeBDT: 850, memberHospitalFeeBDT: 720, memberVideoFeeBDT: 425, supportsVideo: true, sameDayAvailable: true, rating: 4.9, slots: ['09:30 AM', '12:15 PM', '04:45 PM'] },
  { id: 'sd-13', name: 'Dr. Samira Kabir', specialty: 'Obstetrics & Gynecology', qualification: 'FCPS (Obs & Gynae)', experienceYears: 15, chamberRoom: 'Chamber 220', languages: ['Bengali', 'English'], hospitalFeeBDT: 1100, videoFeeBDT: 800, memberHospitalFeeBDT: 660, memberVideoFeeBDT: 400, supportsVideo: true, sameDayAvailable: true, rating: 4.9, slots: ['10:00 AM', '12:30 PM', '05:00 PM'] },
  { id: 'sd-14', name: 'Dr. Rehana Sultana', specialty: 'Pediatrics & Child Health', qualification: 'MD (Pediatrics)', experienceYears: 12, chamberRoom: 'Chamber 114', languages: ['Bengali', 'English'], hospitalFeeBDT: 900, videoFeeBDT: 650, memberHospitalFeeBDT: 540, memberVideoFeeBDT: 325, supportsVideo: true, sameDayAvailable: true, rating: 4.9, slots: ['09:00 AM', '11:30 AM', '04:00 PM', '06:30 PM'] },
  { id: 'sd-15', name: 'Dr. Tanvir Mahmood', specialty: 'Medical Oncology', qualification: 'MD, ESMO Certified', experienceYears: 14, chamberRoom: 'Oncology Suite 410', languages: ['Bengali', 'English'], hospitalFeeBDT: 1500, videoFeeBDT: 1100, memberHospitalFeeBDT: 900, memberVideoFeeBDT: 550, supportsVideo: true, sameDayAvailable: true, rating: 4.9, slots: ['10:00 AM', '02:30 PM'] }
];

export interface HealthCheckupPackage {
  id: string;
  name: string;
  tier: string;
  ageGroup: 'All Ages' | '18-35 Years' | '35-55 Years' | '55+ Senior';
  genderTarget: 'All' | 'Male' | 'Female';
  testCount: number;
  highlights: string[];
  homeSampleEligible: boolean;
  mrpBDT: number;
  memberPriceBDT: number;
  fastingRequired: boolean;
}

export const HEALTH_CHECKUP_PACKAGES: HealthCheckupPackage[] = [
  {
    id: 'pkg-aarogyam-basic',
    name: 'Vitality Aarogyam Preventive Basic',
    tier: 'Essential Screening',
    ageGroup: '18-35 Years',
    genderTarget: 'All',
    testCount: 42,
    highlights: ['CBC & ESR', 'Fasting Glucose & HbA1c', 'Lipid Profile', 'Liver & Kidney Function (LFT/KFT)', 'Thyroid TSH'],
    homeSampleEligible: true,
    mrpBDT: 3200,
    memberPriceBDT: 1850,
    fastingRequired: true
  },
  {
    id: 'pkg-aarogyam-cardiac',
    name: 'Vitality Executive Cardiac & Metabolic',
    tier: 'Heart & Endocrine',
    ageGroup: '35-55 Years',
    genderTarget: 'All',
    testCount: 68,
    highlights: ['hs-CRP & Homocysteine', 'Apolipoprotein A1/B', 'HbA1c + Fasting Insulin', '12-Lead ECG + Echo Screen', 'Electrolytes + Vitamin D/B12'],
    homeSampleEligible: true,
    mrpBDT: 6800,
    memberPriceBDT: 3900,
    fastingRequired: true
  },
  {
    id: 'pkg-womens-vital',
    name: 'Women’s Comprehensive Vitality Shield',
    tier: 'Hormonal & Oncology',
    ageGroup: '35-55 Years',
    genderTarget: 'Female',
    testCount: 61,
    highlights: ['Thyroid Complete (T3, T4, TSH)', 'Iron Studies & Ferritin', 'CA-125 & Cervical Pap Screening', 'Calcium + Vitamin D3', 'PCOS/Hormonal Panel'],
    homeSampleEligible: true,
    mrpBDT: 5800,
    memberPriceBDT: 3400,
    fastingRequired: true
  },
  {
    id: 'pkg-mens-executive',
    name: 'Men’s 40+ Preventive Apex Package',
    tier: 'Cardiac & Prostate',
    ageGroup: '35-55 Years',
    genderTarget: 'Male',
    testCount: 64,
    highlights: ['Total PSA', 'Treadmill Stress / ECG', 'Lipid + HbA1c', 'Liver Fibrosis & Renal Profile', 'Uric Acid + Testosterone Screen'],
    homeSampleEligible: false,
    mrpBDT: 6200,
    memberPriceBDT: 3650,
    fastingRequired: true
  },
  {
    id: 'pkg-senior-platinum',
    name: 'Senior Citizen Longevity Platinum (55+)',
    tier: 'Comprehensive Geriatric',
    ageGroup: '55+ Senior',
    genderTarget: 'All',
    testCount: 84,
    highlights: ['Cardiac NT-proBNP & Lipid', 'eGFR + Microalbuminuria', 'Bone Density / Calcium + Vit D', 'Chest X-Ray + ECG', 'Thyroid + Full Hematology'],
    homeSampleEligible: true,
    mrpBDT: 8500,
    memberPriceBDT: 4950,
    fastingRequired: true
  }
];

export interface VaccineCatalogItem {
  id: string;
  name: string;
  targetGroup: 'Adult' | 'Senior' | 'Women' | 'Pediatric & Travel';
  dosesSchedule: string;
  guidance: string;
  mrpBDT: number;
  memberPriceBDT: number;
}

export const VACCINE_CATALOG: VaccineCatalogItem[] = [
  { id: 'vac-flu', name: 'Quadrivalent Influenza Vaccine (Seasonal Flu)', targetGroup: 'Adult', dosesSchedule: '1 Annual Dose', guidance: 'Recommended yearly for cardiac, diabetic, asthma, and elderly patients before winter peak.', mrpBDT: 1450, memberPriceBDT: 990 },
  { id: 'vac-pneumo', name: 'Pneumococcal Conjugate PCV20 (Prevnar)', targetGroup: 'Senior', dosesSchedule: 'Single Dose (Adults 50+)', guidance: 'Protects against invasive pneumococcal pneumonia and meningitis in seniors & chronic heart/lung disease.', mrpBDT: 5200, memberPriceBDT: 3950 },
  { id: 'vac-hepb', name: 'Hepatitis B Recombinant (Engerix-B)', targetGroup: 'Adult', dosesSchedule: '0, 1, 6 Months (3 Doses)', guidance: 'Essential liver protection for all adults, caregivers, and healthcare family members.', mrpBDT: 950, memberPriceBDT: 650 },
  { id: 'vac-hpv', name: 'HPV Nonavalent (Gardasil-9)', targetGroup: 'Women', dosesSchedule: '2 or 3 Doses (Ages 9–45)', guidance: '90%+ prevention against cervical and HPV-related cancers.', mrpBDT: 8900, memberPriceBDT: 7200 },
  { id: 'vac-tdap', name: 'Tdap Booster (Tetanus, Diphtheria, Pertussis)', targetGroup: 'Adult', dosesSchedule: 'Every 10 Years / Pregnancy', guidance: 'Protects infants via maternal cocooning and prevents tetanus from acute injuries.', mrpBDT: 1800, memberPriceBDT: 1250 },
  { id: 'vac-typhoid', name: 'Typhoid Conjugate Vaccine (TCV)', targetGroup: 'Pediatric & Travel', dosesSchedule: 'Single Dose (Long Immunity)', guidance: 'High-efficacy protection against enteric fever across South Asia.', mrpBDT: 1300, memberPriceBDT: 890 }
];
