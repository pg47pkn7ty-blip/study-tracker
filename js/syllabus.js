// syllabus.js: ready-made syllabus lists. Data only.
// Sources: National Medical Commission (India) competency-based postgraduate curricula,
// MCh Pediatric Surgery (08-10-2021) and MS General Surgery. Long sections are split by
// organ, and names are shortened. Edit freely: "# " starts a chapter, other lines are topics.

const PEDIATRIC = `
# Basic sciences
Medical genetics and gene therapy
Antenatal diagnosis and fetal intervention
Developmental and transitional physiology
Assessment of the surgical neonate
Neonatal sepsis
Enteral and parenteral nutrition
Vascular access
Imaging and nuclear medicine
Pharmacology and antibiotic policy
Analgesia and anaesthesia
Critical care and ventilation
Endoscopy and minimal access surgery
Ethics and legal issues
Organisation of a pediatric surgical unit
HIV in children
National health programmes
Telemedicine and telesurgery
# Trauma
Birth trauma
General principles of pediatric trauma
Thoracic trauma
Abdominal trauma
Genitourinary trauma
CNS trauma
Soft tissue injury and envenomation
Musculoskeletal and vascular trauma
Burns
Child abuse
# Oncology
Principles of oncology, chemotherapy and radiotherapy
Wilms tumour
Neuroblastoma
Liver tumours
Rhabdomyosarcoma
Germ cell tumours
Leukemia and lymphoma
Bone tumours
CNS tumours
Retinoblastoma
# Transplantation
Principles of transplantation
Kidney transplantation
Liver transplantation
Other solid organ and bone marrow transplantation
# Head and neck
Craniofacial anomalies
Cleft lip and palate
Upper airway and oral cavity disorders
Salivary gland disorders
Lymph node disorders
Thyroid and parathyroid disorders
Neck cysts and sinuses
Torticollis
# Thorax
Chest wall deformities
Breast disorders
Congenital diaphragmatic hernia and eventration
Mediastinal masses
Upper aerodigestive endoscopy
Congenital tracheal malformations
Congenital bronchopulmonary malformations
Foregut malformations
Empyema and pleuropulmonary infection
# Esophagus
Esophageal atresia and tracheoesophageal fistula
Gastroesophageal reflux disease
Achalasia and motility disorders
Esophageal stricture
Esophageal injury and perforation
Esophageal replacement
# Abdominal wall, groin and scrotum
Umbilical disorders
Exomphalos and gastroschisis
Inguinal hernia and hydrocele
Undescended testis
Testicular torsion
# Stomach and small bowel
Hypertrophic pyloric stenosis
Duodenal atresia and annular pancreas
Jejunoileal atresia and stenosis
Meconium ileus
Malrotation and midgut volvulus
Meckel diverticulum
Intussusception
Necrotising enterocolitis
Short bowel syndrome
Gastrointestinal duplications
Mesenteric and omental cysts
Gastrointestinal bleeding
Gastrointestinal endoscopy and laparoscopy
Intestinal stomas
Primary peritonitis
Ascites
# Colon, rectum and anus
Appendicitis
Hirschsprung disease and neuromuscular disorders
Anorectal malformations
Congenital pouch colon
Colonic atresia and functional obstruction
Inflammatory bowel disease
Polyps
Colorectal tumours
# Liver, biliary tract, pancreas, spleen and adrenal
Biliary atresia
Choledochal cyst
Hepatobiliary infection and inflammation
Benign liver tumours
Portal hypertension
Pancreatic disorders
Splenectomy and post-splenectomy sepsis
Adrenal gland disorders
# Kidney and ureter
Renal agenesis, dysplasia and ectopia
Cystic kidney disease
Pelviureteric junction obstruction
Vesicoureteric reflux
Renal infection and inflammation
Urolithiasis
Congenital ureteric anomalies
# Bladder, urethra and genitalia
Bladder function disorders
Structural bladder disorders
Posterior urethral valves
Prune belly syndrome
Exstrophy-epispadias complex
Hypospadias
External genital anomalies
Differences of sex development
Female genital tract anomalies
Urinary diversion and undiversion
Bladder augmentation
# Neurosurgery and other disorders
Spina bifida
Hydrocephalus
Congenital heart disease
Congenital orthopaedic deformities
Amputation
Bone and joint infection
Conjoined twins
Hemangioma and vascular malformations
`;

const GENERAL = `
# Principles of surgery
Metabolic response to injury
Shock, SIRS and MODS
Wound healing
Blood transfusion and its complications
Surgical infection and antibiotics
Asepsis, sterilisation and universal precautions
Necrotising fasciitis and soft tissue infection
Surgical tuberculosis
Fluids, electrolytes and acid-base balance
Blood gas interpretation
Nutrition
Preoperative assessment and ASA grading
Postoperative complications
Critical care
Diabetic foot and glycaemic control
Sinuses, fistulae and pressure sores
Knots, sutures, drains and dressings
Bites and stings
Laparoscopic and robotic principles
Radiology for surgeons
Gastrointestinal endoscopy
Brain death and organ transplantation
Research methods, statistics and ethics
# Trauma
Initial management of life-threatening trauma
Triage and mass casualties
Gunshot, blast and missile injury
Rhabdomyolysis
Head injury
Spinal injury
Chest trauma
Liver and splenic injury
Pancreaticoduodenal injury
Urinary tract injury
Long bone fractures
# Skin and soft tissue
Lipoma, sebaceous cyst and other swellings
Ulcers
Basal cell carcinoma
Squamous cell carcinoma
Melanoma
Soft tissue sarcoma
Burns
Skin grafts, flaps and reconstruction
# Vascular and lymphatic
Acute limb ischaemia
Chronic limb ischaemia
Vascular injury
Arteriovenous fistula
Amputations
Varicose veins
Deep vein thrombosis and pulmonary embolism
Lymphoedema and filariasis
Lymphoma
# Head, neck and salivary glands
Cleft lip and palate
Leukoplakia and premalignant oral lesions
Oral cancer
Tongue ulcers and retention cysts
Jaw tumours
Salivary gland tumours
Neck swellings
Cervical lymphadenitis
Secondaries in the neck
Thoracic outlet syndrome
# Breast
Breast examination and screening
Nipple discharge
Breast abscess
Fibroadenoma and benign breast disease
Carcinoma breast
# Endocrine
Thyroglossal cyst
Solitary thyroid nodule
Thyrotoxicosis
Thyroid neoplasms
Parathyroid disorders
Adrenal tumours
Multiple endocrine neoplasia
# Chest
Postoperative pulmonary complications
Empyema
Lung abscess
Surgery for tuberculosis
Lung neoplasms
Mediastinal tumours
Principles of cardiac surgery
# Oesophagus and stomach
Dysphagia
Carcinoma oesophagus
Achalasia
Gastro-oesophageal reflux disease
Diaphragmatic hernia
Peptic ulcer and Helicobacter pylori
Ulcer perforation, bleeding and obstruction
Gastric cancer
Gastrointestinal stromal tumour
Upper gastrointestinal bleeding
# Liver and spleen
Liver function and evaluation of jaundice
Amoebic liver abscess
Hydatid cyst
Portal hypertension
Liver neoplasms
Splenomegaly
Splenectomy
# Gallbladder, biliary tract and pancreas
Gallstones and cholecystitis
Laparoscopic cholecystectomy
Obstructive jaundice
Bile duct stones
Carcinoma gallbladder
Choledochal cyst
Acute pancreatitis
Chronic pancreatitis
Pancreatic tumours
# Small bowel and appendix
Acute abdomen
Peritonitis
Intestinal obstruction
Abdominal tuberculosis
Typhoid perforation
Amoebiasis and worm infestation
Small bowel tumours
Appendicitis
Appendicular lump and abscess
# Colon, rectum and anus
Colitis
Ulcerative colitis and Crohn disease
Premalignant conditions of the colon
Carcinoma colon
Colostomy
Lower gastrointestinal bleeding
Rectal prolapse
Carcinoma rectum
Haemorrhoids
Anal fissure
Fistula in ano and perianal abscess
Anal cancer
# Hernia and abdominal wall
Abdominal incisions
Inguinal hernia
Femoral hernia
Umbilical and epigastric hernia
Incisional and ventral hernia
Prosthetic materials
Retroperitoneal tumours
# Urology
Urinary symptoms and investigations
Urolithiasis
Hydronephrosis and pyonephrosis
Pyelonephritis and perinephric abscess
Renal tuberculosis
Renal cell carcinoma
Haematuria
Acute urinary retention
Benign prostatic hyperplasia
Carcinoma prostate
# Penis, testis and scrotum
Phimosis and paraphimosis
Carcinoma penis
Undescended testis
Testicular torsion
Epididymo-orchitis
Genital tuberculosis
Hydrocele, haematocele and pyocele
Varicocele
Testicular tumours
# Pediatric surgery
Hypospadias
Infantile pyloric stenosis
Intussusception
Esophageal atresia
Congenital diaphragmatic hernia
Intestinal atresia
Hirschsprung disease
Anorectal malformations
Neuroblastoma
Wilms tumour
`;

function parse(text) {
  const chapters = [];
  for (const line of text.trim().split('\n')) {
    if (line.startsWith('# ')) chapters.push({ name: line.slice(2), topics: [] });
    else chapters[chapters.length - 1].topics.push(line);
  }
  return chapters;
}

/** One entry per seeded subject. subjectId survives renaming the subject. */
export const SYLLABI = [
  { subjectId: 'subject-pediatric-surgery', subjectName: 'Pediatric Surgery', bookName: 'MCh syllabus (NMC)', chapters: parse(PEDIATRIC) },
  { subjectId: 'subject-general-surgery', subjectName: 'General Surgery', bookName: 'MS syllabus (NMC)', chapters: parse(GENERAL) },
];

export const syllabusFor = (subject) => SYLLABI.find((x) =>
  x.subjectId === subject.id || x.subjectName.toLowerCase() === subject.name.toLowerCase()) || null;
