const fs = require('fs');
const path = require('path');

const workflowPath = path.join(
  __dirname,
  'ShramSaathi AI Caseworker for Unorganised Workers in India.json',
);

const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));

const stateOptions = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

function dropdownField(fieldLabel, options, requiredField = false) {
  return {
    fieldLabel,
    fieldType: 'dropdown',
    fieldOptions: {
      values: options.map((option) => ({ option })),
    },
    ...(requiredField ? { requiredField: true } : {}),
  };
}

function textField(fieldLabel, requiredField = false, fieldType) {
  return {
    fieldLabel,
    ...(fieldType ? { fieldType } : {}),
    ...(requiredField ? { requiredField: true } : {}),
  };
}

function findNode(name) {
  const node = workflow.nodes.find((item) => item.name === name);
  if (!node) throw new Error(`Node not found: ${name}`);
  return node;
}

function upsertNode(node) {
  const existingIndex = workflow.nodes.findIndex((item) => item.name === node.name);
  if (existingIndex >= 0) {
    workflow.nodes[existingIndex] = { ...workflow.nodes[existingIndex], ...node };
  } else {
    workflow.nodes.push(node);
  }
}

function setMainConnection(sourceName, outputs) {
  workflow.connections[sourceName] = {
    ...(workflow.connections[sourceName] || {}),
    main: outputs.map((output) => output.map((target) => ({
      node: target.node,
      type: 'main',
      index: target.index ?? 0,
    }))),
  };
}

function setConnection(sourceName, key, outputs) {
  workflow.connections[sourceName] = {
    ...(workflow.connections[sourceName] || {}),
    [key]: outputs.map((output) => output.map((target) => ({
      node: target.node,
      type: key,
      index: target.index ?? 0,
    }))),
  };
}

function setAssignments(nodeName, assignments) {
  const node = findNode(nodeName);
  node.parameters = {
    ...node.parameters,
    assignments: {
      assignments,
    },
    includeOtherFields: true,
    options: {},
  };
}

function parserSchema(schema) {
  return JSON.stringify(schema, null, 2);
}

function trimQuotes(value) {
  return String(value).replace(/'/g, "''");
}

findNode('OpenRouter Chat Model').parameters = {
  model: 'openai/gpt-oss-120b:free',
  options: {
    temperature: 0.2,
  },
};

findNode('Universal Eligibility Form').parameters = {
  formTitle: 'Universal India Eligibility Navigator',
  formDescription:
    'India-only eligibility intake for official scholarships, government schemes, job support, document readiness, and application packet guidance. For live search status during longer runs, open the "Live Search Progress Form" in another tab and use the same mobile number.',
  formFields: {
    values: [
      dropdownField('Applicant Type', ['Student', 'Unorganised Worker', 'Gig Worker', 'Employee', 'Other'], true),
      dropdownField('Wants', ['Scholarship', 'Government Scheme', 'Job/Career Support', 'Documents Readiness', 'Both'], true),
      textField('Full Name', true),
      textField('Mobile Number', true),
      dropdownField('State', stateOptions, true),
      textField('District', true),
      dropdownField('Domicile State', stateOptions, true),
      textField('Age', true, 'number'),
      dropdownField('Gender', ['Male', 'Female', 'Other', 'Prefer not to say']),
      dropdownField('Category / Community', ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority', 'Other', 'Prefer not to say']),
      dropdownField('Religion / Minority Status', ['Non-Minority', 'Muslim', 'Christian', 'Sikh', 'Buddhist', 'Jain', 'Parsi', 'Other', 'Prefer not to say']),
      textField('Annual Family Income', true, 'number'),
      dropdownField('Disability Status', ['No', 'Yes', 'Prefer not to say']),
      dropdownField('Aadhaar Available', ['Yes', 'No', 'Applied'], true),
      dropdownField('Bank Account Available', ['Yes', 'No'], true),
      dropdownField('Residence Proof Available', ['Yes', 'No'], true),
      dropdownField('Domicile Certificate Available', ['Yes', 'No', 'Not Applicable']),
      dropdownField('Income Certificate Available', ['Yes', 'No', 'Not Applicable']),
      dropdownField('Caste Certificate Available', ['Yes', 'No', 'Not Applicable']),
      dropdownField('Disability Certificate Available', ['Yes', 'No', 'Not Applicable']),
      dropdownField('BPL / Ration Card Available', ['Yes', 'No', 'Not Applicable']),
      dropdownField('e-Shram Registered', ['Yes', 'No', "Don't Know"]),
      dropdownField('Labour Card Available', ['Yes', 'No', 'Not Applicable']),
      dropdownField('DigiLocker Available', ['Yes', 'No']),
      dropdownField('Education Level', ['Below 10th', '10th Pass', '12th Pass', 'Diploma', 'Graduate', 'Post-Graduate', 'Doctorate', 'Other']),
      dropdownField('Admission Status', ['Not Yet Applied', 'Applied', 'Admitted', 'Continuing Student', 'Passed Out', 'Not Applicable']),
      dropdownField('Institution Type', ['Government', 'Government-Aided', 'Private', 'ITI / Polytechnic', 'University', 'School', 'Training Centre', 'Other']),
      textField('Institution Name'),
      dropdownField('Course Type', ['School', 'ITI', 'Diploma', 'Undergraduate', 'Postgraduate', 'Doctoral', 'Skill Training', 'Other']),
      textField('Current Class / Course'),
      textField('Current Year / Semester'),
      dropdownField('Student ID / Bonafide Available', ['Yes', 'No', 'Not Applicable']),
      textField('Marks / Percentage'),
      dropdownField('Occupation Type', ['Construction Worker', 'Domestic Worker', 'Street Vendor', 'Agricultural Labourer', 'Gig Worker', 'Migrant Worker', 'Self-Employed', 'Employee', 'Student', 'Other']),
      dropdownField('Employment Type', ['Permanent', 'Contract', 'Daily Wage', 'Self-Employed', 'Part Time', 'Unemployed', 'Other']),
      textField('Employment Sector'),
      textField('Monthly Income'),
      textField('Skills / Job Keywords'),
      textField('Passport Photo Available', false),
      textField('Support Need Details'),
      dropdownField('Preferred Language', ['English', 'Hindi', 'Odia', 'Bengali', 'Telugu', 'Tamil', 'Marathi', 'Gujarati', 'Punjabi', 'Malayalam', 'Kannada', 'Urdu', 'Other'], true),
      dropdownField('Consent to store profile and case history (Yes/No)', ['Yes', 'No'], true),
    ],
  },
  options: {
    appendAttribution: false,
  },
};

setAssignments('Normalize Applicant Profile', [
  { id: 'ua-1', name: 'country_scope', value: '={{ "India" }}', type: 'string' },
  { id: 'ua-2', name: 'full_name', value: "={{ ($json['Full Name'] || '').trim() }}", type: 'string' },
  { id: 'ua-3', name: 'mobile_number', value: "={{ ($json['Mobile Number'] || '').trim() }}", type: 'string' },
  { id: 'ua-4', name: 'applicant_type', value: "={{ $json['Applicant Type'] || 'Other' }}", type: 'string' },
  { id: 'ua-5', name: 'wants', value: "={{ $json['Wants'] || 'Government Scheme' }}", type: 'string' },
  { id: 'ua-6', name: 'state', value: "={{ $json['State'] || '' }}", type: 'string' },
  { id: 'ua-7', name: 'district', value: "={{ $json['District'] || '' }}", type: 'string' },
  { id: 'ua-8', name: 'domicile_state', value: "={{ $json['Domicile State'] || $json['State'] || '' }}", type: 'string' },
  { id: 'ua-9', name: 'age', value: "={{ Number($json['Age'] || 0) || null }}", type: 'number' },
  { id: 'ua-10', name: 'gender', value: "={{ $json['Gender'] || '' }}", type: 'string' },
  { id: 'ua-11', name: 'category', value: "={{ $json['Category / Community'] || '' }}", type: 'string' },
  { id: 'ua-12', name: 'minority_status', value: "={{ $json['Religion / Minority Status'] || '' }}", type: 'string' },
  { id: 'ua-13', name: 'annual_family_income', value: "={{ ($json['Annual Family Income'] || '').toString() }}", type: 'string' },
  { id: 'ua-14', name: 'income_numeric', value: "={{ Number($json['Annual Family Income'] || 0) || null }}", type: 'number' },
  { id: 'ua-15', name: 'disability_status', value: "={{ $json['Disability Status'] || '' }}", type: 'string' },
  { id: 'ua-16', name: 'aadhaar_available', value: "={{ $json['Aadhaar Available'] || '' }}", type: 'string' },
  { id: 'ua-17', name: 'bank_account_available', value: "={{ $json['Bank Account Available'] || '' }}", type: 'string' },
  { id: 'ua-18', name: 'residence_proof_available', value: "={{ $json['Residence Proof Available'] || '' }}", type: 'string' },
  { id: 'ua-19', name: 'domicile_certificate_available', value: "={{ $json['Domicile Certificate Available'] || '' }}", type: 'string' },
  { id: 'ua-20', name: 'income_certificate_available', value: "={{ $json['Income Certificate Available'] || '' }}", type: 'string' },
  { id: 'ua-21', name: 'caste_certificate_available', value: "={{ $json['Caste Certificate Available'] || '' }}", type: 'string' },
  { id: 'ua-22', name: 'disability_certificate_available', value: "={{ $json['Disability Certificate Available'] || '' }}", type: 'string' },
  { id: 'ua-23', name: 'bpl_ration_card_available', value: "={{ $json['BPL / Ration Card Available'] || '' }}", type: 'string' },
  { id: 'ua-24', name: 'eshram_registered', value: "={{ $json['e-Shram Registered'] || '' }}", type: 'string' },
  { id: 'ua-25', name: 'labour_card_available', value: "={{ $json['Labour Card Available'] || '' }}", type: 'string' },
  { id: 'ua-26', name: 'digilocker_available', value: "={{ $json['DigiLocker Available'] || '' }}", type: 'string' },
  { id: 'ua-27', name: 'education_level', value: "={{ $json['Education Level'] || '' }}", type: 'string' },
  { id: 'ua-28', name: 'admission_status', value: "={{ $json['Admission Status'] || '' }}", type: 'string' },
  { id: 'ua-29', name: 'institution_type', value: "={{ $json['Institution Type'] || '' }}", type: 'string' },
  { id: 'ua-30', name: 'current_class_or_course', value: "={{ $json['Current Class / Course'] || '' }}", type: 'string' },
  { id: 'ua-31', name: 'institution_name', value: "={{ $json['Institution Name'] || '' }}", type: 'string' },
  { id: 'ua-32', name: 'course_type', value: "={{ $json['Course Type'] || '' }}", type: 'string' },
  { id: 'ua-33', name: 'course_year_or_semester', value: "={{ $json['Current Year / Semester'] || '' }}", type: 'string' },
  { id: 'ua-34', name: 'student_id_available', value: "={{ $json['Student ID / Bonafide Available'] || '' }}", type: 'string' },
  { id: 'ua-35', name: 'marks_percentage', value: "={{ ($json['Marks / Percentage'] || '').toString() }}", type: 'string' },
  { id: 'ua-36', name: 'marks_numeric', value: "={{ Number(($json['Marks / Percentage'] || '').toString().replace('%', '')) || null }}", type: 'number' },
  { id: 'ua-37', name: 'occupation_type', value: "={{ $json['Occupation Type'] || '' }}", type: 'string' },
  { id: 'ua-38', name: 'employment_type', value: "={{ $json['Employment Type'] || '' }}", type: 'string' },
  { id: 'ua-39', name: 'employment_sector', value: "={{ $json['Employment Sector'] || '' }}", type: 'string' },
  { id: 'ua-40', name: 'monthly_income', value: "={{ ($json['Monthly Income'] || '').toString() }}", type: 'string' },
  { id: 'ua-41', name: 'skills_keywords', value: "={{ ($json['Skills / Job Keywords'] || '').trim() }}", type: 'string' },
  { id: 'ua-42', name: 'passport_photo_available', value: "={{ $json['Passport Photo Available'] || '' }}", type: 'string' },
  { id: 'ua-43', name: 'support_need_details', value: "={{ ($json['Support Need Details'] || '').trim() }}", type: 'string' },
  { id: 'ua-44', name: 'preferred_language', value: "={{ $json['Preferred Language'] || 'English' }}", type: 'string' },
  { id: 'ua-45', name: 'consent_given', value: "={{ $json['Consent to store profile and case history (Yes/No)'] || 'No' }}", type: 'string' },
]);

findNode('Save Applicant Profile').parameters.query = [
  'INSERT INTO applicants (',
  '  full_name, mobile_number, applicant_type, wants, state, district, age, gender, category, annual_family_income, disability_status, aadhaar_available, bank_account_available, eshram_registered, digilocker_available, education_level, current_class_or_course, institution_name, marks_percentage, occupation_type, employment_type, preferred_language, consent_given, income, course, marks, country_scope, domicile_state, minority_status, residence_proof_available, domicile_certificate_available, income_certificate_available, caste_certificate_available, disability_certificate_available, bpl_ration_card_available, labour_card_available, admission_status, institution_type, course_type, course_year_or_semester, student_id_available, employment_sector, monthly_income, skills_keywords, support_need_details, passport_photo_available',
  ') VALUES (',
  "  '{{ ($json.full_name || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.mobile_number || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.applicant_type || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.wants || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.state || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.district || '').replace(/'/g, \"''\") }}',",
  "  {{ $json.age || 'NULL' }},",
  "  '{{ ($json.gender || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.category || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.annual_family_income || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.disability_status || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.aadhaar_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.bank_account_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.eshram_registered || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.digilocker_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.education_level || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.current_class_or_course || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.institution_name || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.marks_percentage || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.occupation_type || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.employment_type || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.preferred_language || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.consent_given || '').replace(/'/g, \"''\") }}',",
  "  {{ $json.income_numeric || 'NULL' }},",
  "  '{{ ($json.current_class_or_course || '').replace(/'/g, \"''\") }}',",
  "  {{ $json.marks_numeric || 'NULL' }},",
  "  '{{ ($json.country_scope || 'India').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.domicile_state || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.minority_status || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.residence_proof_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.domicile_certificate_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.income_certificate_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.caste_certificate_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.disability_certificate_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.bpl_ration_card_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.labour_card_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.admission_status || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.institution_type || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.course_type || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.course_year_or_semester || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.student_id_available || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.employment_sector || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.monthly_income || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.skills_keywords || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.support_need_details || '').replace(/'/g, \"''\") }}',",
  "  '{{ ($json.passport_photo_available || '').replace(/'/g, \"''\") }}'",
  ')',
  'ON CONFLICT (mobile_number) DO UPDATE SET',
  '  full_name = EXCLUDED.full_name, applicant_type = EXCLUDED.applicant_type, wants = EXCLUDED.wants, state = EXCLUDED.state, district = EXCLUDED.district, age = EXCLUDED.age, gender = EXCLUDED.gender, category = EXCLUDED.category, annual_family_income = EXCLUDED.annual_family_income, disability_status = EXCLUDED.disability_status, aadhaar_available = EXCLUDED.aadhaar_available, bank_account_available = EXCLUDED.bank_account_available, eshram_registered = EXCLUDED.eshram_registered, digilocker_available = EXCLUDED.digilocker_available, education_level = EXCLUDED.education_level, current_class_or_course = EXCLUDED.current_class_or_course, institution_name = EXCLUDED.institution_name, marks_percentage = EXCLUDED.marks_percentage, occupation_type = EXCLUDED.occupation_type, employment_type = EXCLUDED.employment_type, preferred_language = EXCLUDED.preferred_language, consent_given = EXCLUDED.consent_given, income = EXCLUDED.income, course = EXCLUDED.course, marks = EXCLUDED.marks, country_scope = EXCLUDED.country_scope, domicile_state = EXCLUDED.domicile_state, minority_status = EXCLUDED.minority_status, residence_proof_available = EXCLUDED.residence_proof_available, domicile_certificate_available = EXCLUDED.domicile_certificate_available, income_certificate_available = EXCLUDED.income_certificate_available, caste_certificate_available = EXCLUDED.caste_certificate_available, disability_certificate_available = EXCLUDED.disability_certificate_available, bpl_ration_card_available = EXCLUDED.bpl_ration_card_available, labour_card_available = EXCLUDED.labour_card_available, admission_status = EXCLUDED.admission_status, institution_type = EXCLUDED.institution_type, course_type = EXCLUDED.course_type, course_year_or_semester = EXCLUDED.course_year_or_semester, student_id_available = EXCLUDED.student_id_available, employment_sector = EXCLUDED.employment_sector, monthly_income = EXCLUDED.monthly_income, skills_keywords = EXCLUDED.skills_keywords, support_need_details = EXCLUDED.support_need_details, passport_photo_available = EXCLUDED.passport_photo_available, updated_at = CURRENT_TIMESTAMP',
  'RETURNING',
  '  id AS applicant_id, full_name, mobile_number, applicant_type, wants, state, district, age, gender, category, annual_family_income, disability_status, aadhaar_available, bank_account_available, eshram_registered, digilocker_available, education_level, current_class_or_course, institution_name, marks_percentage, occupation_type, employment_type, preferred_language, consent_given, country_scope, domicile_state, minority_status, residence_proof_available, domicile_certificate_available, income_certificate_available, caste_certificate_available, disability_certificate_available, bpl_ration_card_available, labour_card_available, admission_status, institution_type, course_type, course_year_or_semester, student_id_available, employment_sector, monthly_income, skills_keywords, support_need_details, passport_photo_available;',
].join(' ');

setAssignments('Prepare Applicant Search Context', [
  { id: 'pasc-1', name: 'case_id', value: "={{ $json.case_id }}", type: 'string' },
  { id: 'pasc-2', name: 'applicant_id', value: "={{ $('Save Applicant Profile').item.json.applicant_id }}", type: 'string' },
  { id: 'pasc-3', name: 'country_scope', value: "={{ $('Normalize Applicant Profile').item.json.country_scope || 'India' }}", type: 'string' },
  { id: 'pasc-4', name: 'full_name', value: "={{ $('Save Applicant Profile').item.json.full_name }}", type: 'string' },
  { id: 'pasc-5', name: 'mobile_number', value: "={{ $('Save Applicant Profile').item.json.mobile_number }}", type: 'string' },
  { id: 'pasc-6', name: 'applicant_type', value: "={{ $('Save Applicant Profile').item.json.applicant_type }}", type: 'string' },
  { id: 'pasc-7', name: 'wants', value: "={{ $('Save Applicant Profile').item.json.wants }}", type: 'string' },
  { id: 'pasc-8', name: 'state', value: "={{ $('Save Applicant Profile').item.json.state }}", type: 'string' },
  { id: 'pasc-9', name: 'district', value: "={{ $('Save Applicant Profile').item.json.district }}", type: 'string' },
  { id: 'pasc-10', name: 'domicile_state', value: "={{ $('Save Applicant Profile').item.json.domicile_state || '' }}", type: 'string' },
  { id: 'pasc-11', name: 'age', value: "={{ $('Save Applicant Profile').item.json.age || null }}", type: 'number' },
  { id: 'pasc-12', name: 'gender', value: "={{ $('Save Applicant Profile').item.json.gender || '' }}", type: 'string' },
  { id: 'pasc-13', name: 'category', value: "={{ $('Save Applicant Profile').item.json.category || '' }}", type: 'string' },
  { id: 'pasc-14', name: 'minority_status', value: "={{ $('Save Applicant Profile').item.json.minority_status || '' }}", type: 'string' },
  { id: 'pasc-15', name: 'annual_family_income', value: "={{ $('Save Applicant Profile').item.json.annual_family_income || '' }}", type: 'string' },
  { id: 'pasc-16', name: 'income_numeric', value: "={{ $('Normalize Applicant Profile').item.json.income_numeric || null }}", type: 'number' },
  { id: 'pasc-17', name: 'disability_status', value: "={{ $('Save Applicant Profile').item.json.disability_status || '' }}", type: 'string' },
  { id: 'pasc-18', name: 'aadhaar_available', value: "={{ $('Save Applicant Profile').item.json.aadhaar_available || '' }}", type: 'string' },
  { id: 'pasc-19', name: 'bank_account_available', value: "={{ $('Save Applicant Profile').item.json.bank_account_available || '' }}", type: 'string' },
  { id: 'pasc-20', name: 'residence_proof_available', value: "={{ $('Save Applicant Profile').item.json.residence_proof_available || '' }}", type: 'string' },
  { id: 'pasc-21', name: 'domicile_certificate_available', value: "={{ $('Save Applicant Profile').item.json.domicile_certificate_available || '' }}", type: 'string' },
  { id: 'pasc-22', name: 'income_certificate_available', value: "={{ $('Save Applicant Profile').item.json.income_certificate_available || '' }}", type: 'string' },
  { id: 'pasc-23', name: 'caste_certificate_available', value: "={{ $('Save Applicant Profile').item.json.caste_certificate_available || '' }}", type: 'string' },
  { id: 'pasc-24', name: 'disability_certificate_available', value: "={{ $('Save Applicant Profile').item.json.disability_certificate_available || '' }}", type: 'string' },
  { id: 'pasc-25', name: 'bpl_ration_card_available', value: "={{ $('Save Applicant Profile').item.json.bpl_ration_card_available || '' }}", type: 'string' },
  { id: 'pasc-26', name: 'eshram_registered', value: "={{ $('Save Applicant Profile').item.json.eshram_registered || '' }}", type: 'string' },
  { id: 'pasc-27', name: 'labour_card_available', value: "={{ $('Save Applicant Profile').item.json.labour_card_available || '' }}", type: 'string' },
  { id: 'pasc-28', name: 'digilocker_available', value: "={{ $('Save Applicant Profile').item.json.digilocker_available || '' }}", type: 'string' },
  { id: 'pasc-29', name: 'education_level', value: "={{ $('Save Applicant Profile').item.json.education_level || '' }}", type: 'string' },
  { id: 'pasc-30', name: 'admission_status', value: "={{ $('Save Applicant Profile').item.json.admission_status || '' }}", type: 'string' },
  { id: 'pasc-31', name: 'institution_type', value: "={{ $('Save Applicant Profile').item.json.institution_type || '' }}", type: 'string' },
  { id: 'pasc-32', name: 'current_class_or_course', value: "={{ $('Save Applicant Profile').item.json.current_class_or_course || '' }}", type: 'string' },
  { id: 'pasc-33', name: 'institution_name', value: "={{ $('Save Applicant Profile').item.json.institution_name || '' }}", type: 'string' },
  { id: 'pasc-34', name: 'course_type', value: "={{ $('Save Applicant Profile').item.json.course_type || '' }}", type: 'string' },
  { id: 'pasc-35', name: 'course_year_or_semester', value: "={{ $('Save Applicant Profile').item.json.course_year_or_semester || '' }}", type: 'string' },
  { id: 'pasc-36', name: 'student_id_available', value: "={{ $('Save Applicant Profile').item.json.student_id_available || '' }}", type: 'string' },
  { id: 'pasc-37', name: 'marks_percentage', value: "={{ $('Save Applicant Profile').item.json.marks_percentage || '' }}", type: 'string' },
  { id: 'pasc-38', name: 'occupation_type', value: "={{ $('Save Applicant Profile').item.json.occupation_type || '' }}", type: 'string' },
  { id: 'pasc-39', name: 'employment_type', value: "={{ $('Save Applicant Profile').item.json.employment_type || '' }}", type: 'string' },
  { id: 'pasc-40', name: 'employment_sector', value: "={{ $('Save Applicant Profile').item.json.employment_sector || '' }}", type: 'string' },
  { id: 'pasc-41', name: 'monthly_income', value: "={{ $('Save Applicant Profile').item.json.monthly_income || '' }}", type: 'string' },
  { id: 'pasc-42', name: 'skills_keywords', value: "={{ $('Save Applicant Profile').item.json.skills_keywords || '' }}", type: 'string' },
  { id: 'pasc-43', name: 'support_need_details', value: "={{ $('Save Applicant Profile').item.json.support_need_details || '' }}", type: 'string' },
  { id: 'pasc-44', name: 'passport_photo_available', value: "={{ $('Save Applicant Profile').item.json.passport_photo_available || '' }}", type: 'string' },
  { id: 'pasc-45', name: 'preferred_language', value: "={{ $('Save Applicant Profile').item.json.preferred_language || 'English' }}", type: 'string' },
  { id: 'pasc-46', name: 'consent_given', value: "={{ $('Save Applicant Profile').item.json.consent_given || 'No' }}", type: 'string' },
]);

findNode('Route by Search Type').parameters.assignments.assignments = [
  { id: 'rs-1', name: 'wants_scholarship', value: "={{ ['Scholarship', 'Both'].includes($json.wants || '') }}", type: 'boolean' },
  { id: 'rs-2', name: 'wants_scheme', value: "={{ ['Government Scheme', 'Both'].includes($json.wants || '') }}", type: 'boolean' },
  { id: 'rs-3', name: 'wants_job_support', value: "={{ ['Job/Career Support'].includes($json.wants || '') || ['Gig Worker', 'Employee'].includes($json.applicant_type || '') }}", type: 'boolean' },
  { id: 'rs-4', name: 'wants_documents_readiness', value: "={{ ['Documents Readiness'].includes($json.wants || '') || ($json.digilocker_available || '') === 'No' }}", type: 'boolean' },
  { id: 'rs-5', name: 'wants_both', value: "={{ ($json.wants || '') === 'Both' }}", type: 'boolean' },
  { id: 'rs-6', name: 'scholarship_query', value: "={{ $json.scholarship_query || '' }}", type: 'string' },
  { id: 'rs-7', name: 'scheme_query', value: "={{ $json.scheme_query || '' }}", type: 'string' },
  { id: 'rs-8', name: 'job_query', value: "={{ $json.job_query || '' }}", type: 'string' },
  { id: 'rs-9', name: 'search_focus_notes', value: "={{ $json.search_focus_notes || '' }}", type: 'string' },
  { id: 'rs-10', name: 'refinement_needed', value: "={{ $json.refinement_needed || false }}", type: 'boolean' },
  { id: 'rs-11', name: 'refinement_prompt', value: "={{ $json.refinement_prompt || '' }}", type: 'string' },
];

findNode('Search Scholarships').parameters = {
  jsCode: `
const input = $input.first().json;
if (!input.wants_scholarship && !input.wants_both) {
  return [{ json: { ...input, search_family: 'scholarship', skip_search: true, source_targets: [] } }];
}

const queryParts = [
  input.scholarship_query,
  input.state,
  input.category,
  input.minority_status && !['Non-Minority', 'Prefer not to say'].includes(input.minority_status) ? input.minority_status : '',
  input.disability_status === 'Yes' ? 'disability scholarship' : '',
  input.education_level,
  input.course_type,
  input.current_class_or_course,
  'India scholarship',
].filter(Boolean);

const officialQuery = queryParts.join(' ').replace(/\\s+/g, ' ').trim();
const searchUrl = 'https://www.education.gov.in/search/node/' + encodeURIComponent(officialQuery || 'India scholarship');

return [{
  json: {
    ...input,
    search_family: 'scholarship',
    planned_query: officialQuery || 'India scholarship',
    source_targets: [
      {
        source_name: 'Ministry of Education',
        source_url: searchUrl,
        apply_link: searchUrl,
        result_type_hint: 'scholarship',
        search_query: officialQuery || 'India scholarship',
        source_hint: 'live official search',
      },
      {
        source_name: 'Ministry of Education',
        source_url: 'https://www.education.gov.in/en/scholarships-education-loan',
        apply_link: 'https://www.education.gov.in/en/scholarships-education-loan',
        result_type_hint: 'scholarship_guidance',
        search_query: 'scholarships education loan',
        source_hint: 'official scholarship guidance',
      },
      {
        source_name: 'National Scholarship Portal',
        source_url: 'https://scholarships.gov.in/',
        apply_link: 'https://scholarships.gov.in/',
        result_type_hint: 'scholarship',
        search_query: officialQuery || 'India scholarship',
        source_hint: 'official scholarship portal',
      },
    ],
  },
}];
`.trim(),
};

findNode('Search Schemes').parameters = {
  jsCode: `
const input = $input.first().json;
const workerLike = ['Unorganised Worker', 'Gig Worker'].includes(input.applicant_type || '') || String(input.occupation_type || '').toLowerCase().includes('worker');
const wantsAnyService = Boolean(input.wants_scheme || input.wants_job_support || input.wants_documents_readiness || input.wants_both || workerLike);

if (!wantsAnyService) {
  return [{ json: { ...input, search_family: 'service', skip_search: true, source_targets: [] } }];
}

const schemeQueryParts = [
  input.scheme_query,
  input.state,
  input.applicant_type,
  input.occupation_type,
  input.category,
  input.disability_status === 'Yes' ? 'disability' : '',
  input.support_need_details,
  'India government scheme',
].filter(Boolean);

const jobQueryParts = [
  input.job_query,
  input.skills_keywords,
  input.employment_sector,
  input.state,
  'India jobs',
].filter(Boolean);

const schemeQuery = schemeQueryParts.join(' ').replace(/\\s+/g, ' ').trim();
const jobQuery = jobQueryParts.join(' ').replace(/\\s+/g, ' ').trim();

const sourceTargets = [
  {
    source_name: 'myScheme',
    source_url: 'https://www.myscheme.gov.in/search?query=' + encodeURIComponent(schemeQuery || 'India government scheme'),
    apply_link: 'https://www.myscheme.gov.in/',
    result_type_hint: 'government_scheme',
    search_query: schemeQuery || 'India government scheme',
    source_hint: 'live official search attempt',
  },
  {
    source_name: 'myScheme',
    source_url: 'https://www.myscheme.gov.in/',
    apply_link: 'https://www.myscheme.gov.in/',
    result_type_hint: 'government_scheme',
    search_query: schemeQuery || 'India government scheme',
    source_hint: 'official scheme discovery homepage',
  },
  {
    source_name: 'UMANG',
    source_url: 'https://web.umang.gov.in/',
    apply_link: 'https://web.umang.gov.in/',
    result_type_hint: 'service_access',
    search_query: schemeQuery || 'India government service',
    source_hint: 'official service companion',
  },
];

if (workerLike || input.eshram_registered !== 'Yes') {
  sourceTargets.push({
    source_name: 'e-Shram',
    source_url: 'https://eshram.gov.in/',
    apply_link: 'https://eshram.gov.in/',
    result_type_hint: 'government_scheme',
    search_query: 'e-Shram registration worker benefits',
    source_hint: 'official worker support source',
  });
}

if (input.wants_job_support || ['Gig Worker', 'Employee', 'Other'].includes(input.applicant_type || '')) {
  sourceTargets.push({
    source_name: 'NCS',
    source_url: 'https://www.ncs.gov.in/pages/search.aspx',
    apply_link: 'https://www.ncs.gov.in/pages/search.aspx',
    result_type_hint: 'job_career_support',
    search_query: jobQuery || 'India jobs career support',
    source_hint: 'official job support source',
  });
}

if (input.wants_documents_readiness || input.digilocker_available !== 'Yes') {
  sourceTargets.push({
    source_name: 'DigiLocker',
    source_url: 'https://www.digilocker.gov.in/',
    apply_link: 'https://www.digilocker.gov.in/',
    result_type_hint: 'document_readiness',
    search_query: 'DigiLocker document readiness',
    source_hint: 'official document readiness source',
  });
}

return [{
  json: {
    ...input,
    search_family: 'service',
    planned_query: schemeQuery || 'India government scheme',
    source_targets: sourceTargets,
  },
}];
`.trim(),
};

const sourceFetchCode = `
const input = $input.first().json;
const targets = Array.isArray(input.source_targets) ? input.source_targets : [];
const nowIso = new Date().toISOString();
const fetchFn = globalThis.fetch;

function stripHtml(html) {
  return String(html || '')
    .replace(/<script[\\s\\S]*?<\\/script>/gi, ' ')
    .replace(/<style[\\s\\S]*?<\\/style>/gi, ' ')
    .replace(/<noscript[\\s\\S]*?<\\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\\s+/g, ' ')
    .trim();
}

if (!targets.length) {
  return [{
    json: {
      ...input,
      source_name: input.search_family === 'scholarship' ? 'Scholarship Search' : 'Official Service Search',
      source_url: '',
      apply_link: '',
      result_type_hint: input.search_family === 'scholarship' ? 'scholarship' : 'government_scheme',
      search_query: input.planned_query || '',
      source_status: input.skip_search ? 'skipped' : 'no_targets',
      http_status: '0',
      extracted_text: '',
      raw_excerpt: input.skip_search ? 'Search family skipped for this applicant request.' : 'No official targets were prepared.',
      fetched_at: nowIso,
    },
  }];
}

if (typeof fetchFn !== 'function') {
  return targets.map((target) => ({
    json: {
      ...input,
      ...target,
      source_status: 'runtime_fetch_unavailable',
      http_status: '0',
      extracted_text: '',
      raw_excerpt: 'Runtime fetch is unavailable in the current n8n environment.',
      fetched_at: nowIso,
    },
  }));
}

const results = [];
for (const target of targets) {
  try {
    const response = await fetchFn(target.source_url, {
      method: 'GET',
      headers: {
        'user-agent': 'ShramSaathi-Navigator/1.0 (+official-source-check)',
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    const html = await response.text();
    const text = stripHtml(html).slice(0, 12000);
    results.push({
      json: {
        ...input,
        ...target,
        source_status: response.ok ? 'fetched' : 'http_' + response.status,
        http_status: String(response.status),
        extracted_text: text,
        raw_excerpt: text.slice(0, 1500),
        fetched_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    results.push({
      json: {
        ...input,
        ...target,
        source_status: 'fetch_failed',
        http_status: '0',
        extracted_text: '',
        raw_excerpt: String(error && error.message ? error.message : error).slice(0, 500),
        fetched_at: new Date().toISOString(),
      },
    });
  }
}

return results;
`.trim();

findNode('Extract Scholarship Results').parameters = { jsCode: sourceFetchCode };
findNode('Extract Scheme Results').parameters = { jsCode: sourceFetchCode };

findNode('Score and Rank Results').parameters = {
  jsCode: `
const inputItems = $input.all().map((item) => item.json);
const applicant = inputItems.find((item) => item.applicant_id) || inputItems[0] || {};
const incomeNumeric = Number(applicant.income_numeric || 0) || 0;

function parseDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function textIncludes(text, fragment) {
  return String(text || '').toLowerCase().includes(String(fragment || '').toLowerCase());
}

const ranked = inputItems
  .filter((item) => !item.skip_result && item.result_name)
  .map((result) => {
    let score = 0;
    const sourceName = (result.source_name || '').toLowerCase();
    const resultType = (result.result_type || '').toLowerCase();
    const endDate = parseDate(result.application_end_date);
    const now = new Date();
    const fillReqs = Array.isArray(result.form_fill_requirements) ? result.form_fill_requirements : [];
    const requiredDocs = Array.isArray(result.required_docs) ? result.required_docs : [];
    const searchableText = [result.result_name, result.eligibility_summary, result.benefits_summary, result.reason_for_match].join(' ');

    if (applicant.wants_scholarship && resultType === 'scholarship') score += 34;
    if (applicant.wants_scheme && resultType === 'government_scheme') score += 32;
    if (applicant.wants_job_support && resultType === 'job_career_support') score += 34;
    if (applicant.wants_documents_readiness && resultType === 'document_readiness') score += 30;
    if (applicant.wants_both && ['scholarship', 'government_scheme', 'service_access'].includes(resultType)) score += 20;

    if ((applicant.applicant_type || '') === 'Student' && resultType === 'scholarship') score += 22;
    if (['Unorganised Worker', 'Gig Worker'].includes(applicant.applicant_type || '') && sourceName === 'e-shram') score += 18;
    if ((applicant.applicant_type || '') === 'Employee' && sourceName === 'ncs') score += 14;
    if ((applicant.occupation_type || '') && ['government_scheme', 'job_career_support'].includes(resultType)) score += 8;
    if ((applicant.education_level || '') && resultType === 'scholarship') score += 12;
    if ((applicant.current_class_or_course || '') && resultType === 'scholarship') score += 8;
    if ((applicant.course_type || '') && resultType === 'scholarship') score += 8;

    if ((applicant.state || '') && textIncludes(searchableText, applicant.state)) score += 8;
    if ((applicant.category || '') && textIncludes(searchableText, applicant.category)) score += 7;
    if ((applicant.minority_status || '') && !['Non-Minority', 'Prefer not to say'].includes(applicant.minority_status) && textIncludes(searchableText, applicant.minority_status)) score += 7;
    if ((applicant.gender || '') && applicant.gender !== 'Prefer not to say' && textIncludes(searchableText, applicant.gender)) score += 4;
    if ((applicant.disability_status || '').toLowerCase() === 'yes' && textIncludes(searchableText, 'disab')) score += 6;

    if (incomeNumeric > 0 && incomeNumeric <= 300000 && ['scholarship', 'government_scheme'].includes(resultType)) score += 8;
    if ((applicant.aadhaar_available || '') === 'Yes') score += 4;
    if ((applicant.bank_account_available || '') === 'Yes') score += 4;
    if ((applicant.eshram_registered || '') === 'Yes' && sourceName === 'e-shram') score += 6;
    if ((applicant.digilocker_available || '') === 'No' && sourceName === 'digilocker') score += 10;
    if ((applicant.digilocker_available || '') === 'Yes' && sourceName === 'digilocker') score += 5;

    if ((result.source_status || '') === 'fetched') score += 8;
    if ((result.source_status || '').includes('failed') || (result.source_status || '').includes('http_')) score -= 8;
    if (result.form_name) score += 5;
    if (fillReqs.length) score += Math.min(fillReqs.length, 4);
    if (requiredDocs.length) score += Math.min(requiredDocs.length, 4);
    if (result.application_start_date || result.application_end_date || result.application_window_text) score += 5;

    if (endDate) {
      const diffDays = Math.ceil((endDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
      if (diffDays >= 0 && diffDays <= 30) score += 8;
      if (diffDays < 0) score -= 15;
    }

    return {
      ...result,
      score,
    };
  })
  .sort((a, b) => b.score - a.score || a.result_name.localeCompare(b.result_name))
  .slice(0, 5)
  .map((result, index) => ({
    ...result,
    option_number: index + 1,
  }));

if (!ranked.length) {
  ranked.push({
    ...applicant,
    option_number: 1,
    result_type: 'government_scheme',
    result_name: 'Official guidance fallback on myScheme',
    source_name: 'myScheme',
    source_url: 'https://www.myscheme.gov.in/',
    apply_link: 'https://www.myscheme.gov.in/',
    eligibility_summary: 'No source-backed result could be safely extracted right now. Use the official myScheme page to continue discovery and confirm eligibility there.',
    benefits_summary: 'Safe official-source fallback while live source extraction is incomplete or unavailable.',
    required_docs: [],
    form_fill_requirements: [],
    application_start_date: '',
    application_end_date: '',
    application_window_text: 'Check the official page for the current cycle.',
    form_name: '',
    source_status: 'fallback',
    last_verified_at: new Date().toISOString(),
    score: 1,
    reason_for_match: 'This is a safe fallback because no stronger official result card was available from the live official search.',
  });
}

return [{
  json: {
    ...applicant,
    all_results: ranked,
    result_count: ranked.length,
    needs_refinement: ranked.every((result) => result.score <= 12),
  },
}];
`.trim(),
};

findNode('Generate Document Checklist for Selection').parameters = {
  jsCode: `
const input = $input.first().json;
const rawRequired = input.required_docs_json ?? input.required_docs;
const requiredDocs = Array.isArray(rawRequired)
  ? rawRequired
  : (typeof rawRequired === 'string' ? JSON.parse(rawRequired || '[]') : []);
const formFillRequirements = Array.isArray(input.form_fill_requirements)
  ? input.form_fill_requirements
  : (typeof input.form_fill_requirements === 'string' ? JSON.parse(input.form_fill_requirements || '[]') : []);

const availableDocs = [];
if (input.aadhaar_available === 'Yes') availableDocs.push('Aadhaar');
if (input.bank_account_available === 'Yes') availableDocs.push('Bank Account');
if (input.eshram_registered === 'Yes') availableDocs.push('e-Shram Registration');
if (input.digilocker_available === 'Yes') availableDocs.push('DigiLocker Ready');
if (input.education_level) availableDocs.push('Education Details');
if (input.current_class_or_course) availableDocs.push('Current Class / Course Details');
if (input.institution_name) availableDocs.push('Institution Details');
if (input.marks_percentage) availableDocs.push('Marks / Percentage Details');
if (input.residence_proof_available === 'Yes') availableDocs.push('Residence Proof');
if (input.domicile_certificate_available === 'Yes') availableDocs.push('Domicile Certificate');
if (input.income_certificate_available === 'Yes') availableDocs.push('Income Certificate');
if (input.caste_certificate_available === 'Yes') availableDocs.push('Caste Certificate');
if (input.disability_certificate_available === 'Yes') availableDocs.push('Disability Certificate');
if (input.student_id_available === 'Yes') availableDocs.push('Student ID / Bonafide');
if (input.labour_card_available === 'Yes') availableDocs.push('Labour Card');
if (input.bpl_ration_card_available === 'Yes') availableDocs.push('BPL / Ration Card');
if (input.passport_photo_available === 'Yes') availableDocs.push('Passport Photo');

const missingDocs = requiredDocs.filter((doc) => {
  const lowerDoc = String(doc).toLowerCase();
  return !availableDocs.some((available) => available.toLowerCase().includes(lowerDoc) || lowerDoc.includes(available.toLowerCase()));
});

const documentNote = requiredDocs.length
  ? 'Missing documents are based only on what was clearly visible on the official source. Confirm the final list on the official page before applying.'
  : 'The official source did not clearly list required documents. Confirm the document list on the official application page.';

return [{
  json: {
    ...input,
    required_docs: requiredDocs,
    form_fill_requirements: formFillRequirements,
    available_docs: availableDocs,
    missing_docs: missingDocs,
    document_note: documentNote,
  },
}];
`.trim(),
};

findNode('Generate Application Packet for Selection').parameters = {
  jsCode: `
const input = $input.first().json;
const requiredDocs = Array.isArray(input.required_docs) ? input.required_docs : (typeof input.required_docs === 'string' ? JSON.parse(input.required_docs || '[]') : []);
const availableDocs = Array.isArray(input.available_docs) ? input.available_docs : (typeof input.available_docs === 'string' ? JSON.parse(input.available_docs || '[]') : []);
const missingDocs = Array.isArray(input.missing_docs) ? input.missing_docs : (typeof input.missing_docs === 'string' ? JSON.parse(input.missing_docs || '[]') : []);
const formFillRequirements = Array.isArray(input.form_fill_requirements) ? input.form_fill_requirements : (typeof input.form_fill_requirements === 'string' ? JSON.parse(input.form_fill_requirements || '[]') : []);

const nextSteps = [];
if (input.form_name) nextSteps.push('Open the official form/page: ' + input.form_name);
if (input.application_window_text) nextSteps.push('Application window: ' + input.application_window_text);
if (missingDocs.length) nextSteps.push('Collect or confirm the missing items: ' + missingDocs.join(', '));
if (formFillRequirements.length) nextSteps.push('Keep these details ready while filling the form: ' + formFillRequirements.join(', '));
if (['Unorganised Worker', 'Gig Worker'].includes(input.applicant_type || '') && input.eshram_registered !== 'Yes') {
  nextSteps.push('Complete e-Shram registration if the selected opportunity expects worker registration.');
}
if (input.digilocker_available !== 'Yes') {
  nextSteps.push('Set up DigiLocker to keep documents ready for submission.');
}
if (!requiredDocs.length) {
  nextSteps.push('Confirm the final document list on the official application page before applying.');
}
nextSteps.push('Review the official source page: ' + input.source_url);
nextSteps.push('Continue from the official apply link: ' + (input.apply_link || input.source_url));

const packetJson = {
  applicant_summary: {
    full_name: input.full_name,
    applicant_type: input.applicant_type,
    state: input.state,
    district: input.district,
    preferred_language: input.preferred_language,
    support_need_details: input.support_need_details,
  },
  selected_opportunity_summary: {
    result_name: input.result_name,
    result_type: input.result_type,
    source_name: input.source_name,
    form_name: input.form_name,
    application_start_date: input.application_start_date,
    application_end_date: input.application_end_date,
    application_window_text: input.application_window_text,
  },
  reason_it_matches: input.reason_for_match,
  eligibility_summary: input.eligibility_summary,
  benefits_summary: input.benefits_summary,
  required_documents: requiredDocs,
  form_fill_requirements: formFillRequirements,
  available_documents: availableDocs,
  missing_documents: missingDocs,
  apply_link: input.apply_link,
  source_url: input.source_url,
  recommended_next_steps: nextSteps,
  document_note: input.document_note,
  source_status: input.source_status,
  last_verified_at: input.last_verified_at,
};

return [{
  json: {
    ...input,
    packet_json: packetJson,
  },
}];
`.trim(),
};

findNode('Create Reminder From Selection').parameters = {
  jsCode: `
const input = $input.first().json;
const packet = typeof input.packet_json === 'string' ? JSON.parse(input.packet_json || '{}') : (input.packet_json || {});
const missingDocs = Array.isArray(packet.missing_documents) ? packet.missing_documents : [];
const endDate = input.application_end_date ? new Date(input.application_end_date) : null;
let reminderType = missingDocs.length ? 'upload missing docs reminder' : 'revisit selected opportunity';
let reminderText = missingDocs.length
  ? 'Collect or confirm these items for ' + input.result_name + ': ' + missingDocs.join(', ')
  : 'Revisit ' + input.result_name + ' on the official source page and continue the next step.';
let dueAt = new Date(Date.now() + (missingDocs.length ? 3 : 7) * 24 * 60 * 60 * 1000);

if (endDate && !Number.isNaN(endDate.getTime()) && endDate.getTime() > Date.now()) {
  const deadlineReminder = new Date(endDate.getTime() - 2 * 24 * 60 * 60 * 1000);
  if (deadlineReminder.getTime() > Date.now()) {
    reminderType = 'application deadline reminder';
    reminderText = 'Application window check for ' + input.result_name + ': deadline shown is ' + input.application_end_date + '.';
    dueAt = deadlineReminder;
  }
}

return [{
  json: {
    ...input,
    reminder_type: reminderType,
    reminder_text: reminderText,
    due_at: dueAt.toISOString(),
    sent_status: 'pending',
    missing_documents: missingDocs,
  },
}];
`.trim(),
};

findNode('Save Selected Opportunity').parameters.query = [
  'WITH inserted AS (',
  '  INSERT INTO selected_opportunities (applicant_id, case_id, result_type, result_name, source_url, apply_link, selected_by_user, source_name, form_name, application_start_date, application_end_date, application_window_text, form_fill_requirements, source_status)',
  '  VALUES (',
  "    '{{ $json.applicant_id }}'::uuid,",
  "    '{{ $json.case_id }}'::uuid,",
  "    '{{ ($json.result_type || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.result_name || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.source_url || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.apply_link || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.selected_by_user || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.source_name || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.form_name || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.application_start_date || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.application_end_date || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.application_window_text || '').replace(/'/g, \"''\") }}',",
  "    $_json_${{ JSON.stringify($json.form_fill_requirements || []).replace(/'/g, \"''\") }}$_json_$::jsonb,",
  "    '{{ ($json.source_status || '').replace(/'/g, \"''\") }}'",
  '  )',
  '  RETURNING id, applicant_id, case_id, result_type, result_name, source_url, apply_link, selected_by_user, source_name, form_name, application_start_date, application_end_date, application_window_text, form_fill_requirements, source_status',
  '), audited AS (',
  '  INSERT INTO audit_events (case_id, applicant_id, event_type, event_summary, source_url)',
  "  SELECT case_id, applicant_id, 'selected_opportunity', 'User selected ' || result_name, source_url FROM inserted",
  '  RETURNING id',
  '), case_update AS (',
  '  UPDATE cases',
  "  SET latest_status = 'selection_saved', latest_search_summary = 'Selected opportunity saved for packet generation.'",
  "  WHERE id = '{{ $json.case_id }}'::uuid",
  '  RETURNING id',
  ')',
  'SELECT inserted.*,',
  "  '{{ ($json.full_name || '').replace(/'/g, \"''\") }}'::text AS full_name,",
  "  '{{ ($json.applicant_type || '').replace(/'/g, \"''\") }}'::text AS applicant_type,",
  "  '{{ ($json.wants || '').replace(/'/g, \"''\") }}'::text AS wants,",
  "  '{{ ($json.state || '').replace(/'/g, \"''\") }}'::text AS state,",
  "  '{{ ($json.district || '').replace(/'/g, \"''\") }}'::text AS district,",
  "  '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language,",
  "  '{{ ($json.reason_for_match || '').replace(/'/g, \"''\") }}'::text AS reason_for_match,",
  "  '{{ ($json.eligibility_summary || '').replace(/'/g, \"''\") }}'::text AS eligibility_summary,",
  "  '{{ ($json.benefits_summary || '').replace(/'/g, \"''\") }}'::text AS benefits_summary,",
  "  '{{ ($json.aadhaar_available || '').replace(/'/g, \"''\") }}'::text AS aadhaar_available,",
  "  '{{ ($json.bank_account_available || '').replace(/'/g, \"''\") }}'::text AS bank_account_available,",
  "  '{{ ($json.eshram_registered || '').replace(/'/g, \"''\") }}'::text AS eshram_registered,",
  "  '{{ ($json.digilocker_available || '').replace(/'/g, \"''\") }}'::text AS digilocker_available,",
  "  '{{ ($json.residence_proof_available || '').replace(/'/g, \"''\") }}'::text AS residence_proof_available,",
  "  '{{ ($json.domicile_certificate_available || '').replace(/'/g, \"''\") }}'::text AS domicile_certificate_available,",
  "  '{{ ($json.income_certificate_available || '').replace(/'/g, \"''\") }}'::text AS income_certificate_available,",
  "  '{{ ($json.caste_certificate_available || '').replace(/'/g, \"''\") }}'::text AS caste_certificate_available,",
  "  '{{ ($json.disability_certificate_available || '').replace(/'/g, \"''\") }}'::text AS disability_certificate_available,",
  "  '{{ ($json.student_id_available || '').replace(/'/g, \"''\") }}'::text AS student_id_available,",
  "  '{{ ($json.labour_card_available || '').replace(/'/g, \"''\") }}'::text AS labour_card_available,",
  "  '{{ ($json.bpl_ration_card_available || '').replace(/'/g, \"''\") }}'::text AS bpl_ration_card_available,",
  "  '{{ ($json.passport_photo_available || '').replace(/'/g, \"''\") }}'::text AS passport_photo_available,",
  "  '{{ ($json.education_level || '').replace(/'/g, \"''\") }}'::text AS education_level,",
  "  '{{ ($json.current_class_or_course || '').replace(/'/g, \"''\") }}'::text AS current_class_or_course,",
  "  '{{ ($json.institution_name || '').replace(/'/g, \"''\") }}'::text AS institution_name,",
  "  '{{ ($json.marks_percentage || '').replace(/'/g, \"''\") }}'::text AS marks_percentage,",
  "  '{{ ($json.support_need_details || '').replace(/'/g, \"''\") }}'::text AS support_need_details,",
  "  $_json_${{ JSON.stringify($json.required_docs || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS required_docs_json",
  'FROM inserted;',
].join(' ');

findNode('Save Opportunity Checklist').parameters.query = [
  'WITH inserted AS (',
  '  INSERT INTO opportunity_document_checklists (applicant_id, case_id, result_name, required_docs, available_docs, missing_docs, source_url, form_name, form_fill_requirements, application_window_text)',
  '  VALUES (',
  "    '{{ $json.applicant_id }}'::uuid,",
  "    '{{ $json.case_id }}'::uuid,",
  "    '{{ ($json.result_name || '').replace(/'/g, \"''\") }}',",
  "    $_json_${{ JSON.stringify($json.required_docs || []).replace(/'/g, \"''\") }}$_json_$::jsonb,",
  "    $_json_${{ JSON.stringify($json.available_docs || []).replace(/'/g, \"''\") }}$_json_$::jsonb,",
  "    $_json_${{ JSON.stringify($json.missing_docs || []).replace(/'/g, \"''\") }}$_json_$::jsonb,",
  "    '{{ ($json.source_url || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.form_name || '').replace(/'/g, \"''\") }}',",
  "    $_json_${{ JSON.stringify($json.form_fill_requirements || []).replace(/'/g, \"''\") }}$_json_$::jsonb,",
  "    '{{ ($json.application_window_text || '').replace(/'/g, \"''\") }}'",
  '  )',
  '  RETURNING id',
  '), audited AS (',
  '  INSERT INTO audit_events (case_id, applicant_id, event_type, event_summary, source_url)',
  "  VALUES ('{{ $json.case_id }}'::uuid, '{{ $json.applicant_id }}'::uuid, 'document_checklist_created', 'Created readiness checklist for {{ ($json.result_name || '').replace(/'/g, \"''\") }}', '{{ ($json.source_url || '').replace(/'/g, \"''\") }}')",
  '  RETURNING id',
  '), case_update AS (',
  '  UPDATE cases',
  "  SET latest_status = 'checklist_ready', latest_search_summary = 'Document checklist prepared for the selected opportunity.'",
  "  WHERE id = '{{ $json.case_id }}'::uuid",
  '  RETURNING id',
  ')',
  'SELECT',
  "  '{{ $json.case_id }}'::uuid AS case_id,",
  "  '{{ $json.applicant_id }}'::uuid AS applicant_id,",
  "  '{{ ($json.result_name || '').replace(/'/g, \"''\") }}'::text AS result_name,",
  "  '{{ ($json.source_name || '').replace(/'/g, \"''\") }}'::text AS source_name,",
  "  '{{ ($json.source_url || '').replace(/'/g, \"''\") }}'::text AS source_url,",
  "  '{{ ($json.apply_link || '').replace(/'/g, \"''\") }}'::text AS apply_link,",
  "  '{{ ($json.reason_for_match || '').replace(/'/g, \"''\") }}'::text AS reason_for_match,",
  "  '{{ ($json.eligibility_summary || '').replace(/'/g, \"''\") }}'::text AS eligibility_summary,",
  "  '{{ ($json.benefits_summary || '').replace(/'/g, \"''\") }}'::text AS benefits_summary,",
  "  '{{ ($json.form_name || '').replace(/'/g, \"''\") }}'::text AS form_name,",
  "  '{{ ($json.application_start_date || '').replace(/'/g, \"''\") }}'::text AS application_start_date,",
  "  '{{ ($json.application_end_date || '').replace(/'/g, \"''\") }}'::text AS application_end_date,",
  "  '{{ ($json.application_window_text || '').replace(/'/g, \"''\") }}'::text AS application_window_text,",
  "  '{{ ($json.full_name || '').replace(/'/g, \"''\") }}'::text AS full_name,",
  "  '{{ ($json.applicant_type || '').replace(/'/g, \"''\") }}'::text AS applicant_type,",
  "  '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language,",
  "  '{{ ($json.document_note || '').replace(/'/g, \"''\") }}'::text AS document_note,",
  "  $_json_${{ JSON.stringify($json.required_docs || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS required_docs,",
  "  $_json_${{ JSON.stringify($json.form_fill_requirements || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS form_fill_requirements,",
  "  $_json_${{ JSON.stringify($json.available_docs || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS available_docs,",
  "  $_json_${{ JSON.stringify($json.missing_docs || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS missing_docs;",
].join(' ');

findNode('Save Universal Application Packet').parameters.query = [
  'WITH inserted AS (',
  '  INSERT INTO application_packets (case_id, applicant_id, result_name, source_name, source_url, apply_link, form_name, application_start_date, application_end_date, application_window_text, form_fill_requirements, live_progress_panel, packet_json)',
  '  VALUES (',
  "    '{{ $json.case_id }}'::uuid,",
  "    '{{ $json.applicant_id }}'::uuid,",
  "    '{{ ($json.result_name || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.source_name || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.source_url || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.apply_link || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.form_name || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.application_start_date || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.application_end_date || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.application_window_text || '').replace(/'/g, \"''\") }}',",
  "    $_json_${{ JSON.stringify($json.form_fill_requirements || []).replace(/'/g, \"''\") }}$_json_$::jsonb,",
  "    '{{ (($json.live_progress_panel || '') + '').replace(/'/g, \"''\") }}',",
  "    $_json_${{ JSON.stringify($json.packet_json || {}).replace(/'/g, \"''\") }}$_json_$::jsonb",
  '  )',
  '  RETURNING id',
  '), audited AS (',
  '  INSERT INTO audit_events (case_id, applicant_id, event_type, event_summary, source_url)',
  "  VALUES ('{{ $json.case_id }}'::uuid, '{{ $json.applicant_id }}'::uuid, 'application_packet_created', 'Created packet for {{ ($json.result_name || '').replace(/'/g, \"''\") }}', '{{ ($json.source_url || '').replace(/'/g, \"''\") }}')",
  '  RETURNING id',
  '), case_update AS (',
  '  UPDATE cases',
  "  SET latest_status = 'packet_ready', latest_search_summary = 'Application packet created for the selected opportunity.'",
  "  WHERE id = '{{ $json.case_id }}'::uuid",
  '  RETURNING id',
  ')',
  'SELECT',
  '  (SELECT id FROM inserted LIMIT 1) AS packet_id,',
  "  '{{ $json.case_id }}'::uuid AS case_id,",
  "  '{{ $json.applicant_id }}'::uuid AS applicant_id,",
  "  '{{ ($json.result_name || '').replace(/'/g, \"''\") }}'::text AS result_name,",
  "  '{{ ($json.source_name || '').replace(/'/g, \"''\") }}'::text AS source_name,",
  "  '{{ ($json.source_url || '').replace(/'/g, \"''\") }}'::text AS source_url,",
  "  '{{ ($json.apply_link || '').replace(/'/g, \"''\") }}'::text AS apply_link,",
  "  '{{ ($json.form_name || '').replace(/'/g, \"''\") }}'::text AS form_name,",
  "  '{{ ($json.application_start_date || '').replace(/'/g, \"''\") }}'::text AS application_start_date,",
  "  '{{ ($json.application_end_date || '').replace(/'/g, \"''\") }}'::text AS application_end_date,",
  "  '{{ ($json.application_window_text || '').replace(/'/g, \"''\") }}'::text AS application_window_text,",
  "  '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language,",
  "  '{{ (($json.live_progress_panel || '') + '').replace(/'/g, \"''\") }}'::text AS live_progress_panel,",
  "  $_json_${{ JSON.stringify($json.form_fill_requirements || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS form_fill_requirements,",
  "  $_json_${{ JSON.stringify($json.packet_json || {}).replace(/'/g, \"''\") }}$_json_$::jsonb AS packet_json;",
].join(' ');

findNode('Save Reminder From Selection').parameters.query = [
  'WITH inserted AS (',
  '  INSERT INTO reminders (applicant_id, case_id, reminder_type, reminder_text, due_at, sent_status)',
  '  VALUES (',
  "    '{{ $json.applicant_id }}'::uuid,",
  "    '{{ $json.case_id }}'::uuid,",
  "    '{{ ($json.reminder_type || '').replace(/'/g, \"''\") }}',",
  "    '{{ ($json.reminder_text || '').replace(/'/g, \"''\") }}',",
  "    '{{ $json.due_at }}'::timestamp,",
  "    '{{ ($json.sent_status || 'pending').replace(/'/g, \"''\") }}'",
  '  )',
  '  RETURNING id, reminder_type, reminder_text, due_at, sent_status',
  '), audited AS (',
  '  INSERT INTO audit_events (case_id, applicant_id, event_type, event_summary, source_url)',
  "  VALUES ('{{ $json.case_id }}'::uuid, '{{ $json.applicant_id }}'::uuid, 'reminder_created', 'Saved reminder for {{ ($json.result_name || '').replace(/'/g, \"''\") }}', '{{ ($json.source_url || '').replace(/'/g, \"''\") }}')",
  '  RETURNING id',
  '), case_update AS (',
  '  UPDATE cases',
  "  SET latest_status = 'reminder_saved', latest_search_summary = 'Reminder created for the selected opportunity.'",
  "  WHERE id = '{{ $json.case_id }}'::uuid",
  '  RETURNING id',
  ')',
  'SELECT inserted.*,',
  "  '{{ ($json.result_name || '').replace(/'/g, \"''\") }}'::text AS result_name,",
  "  '{{ ($json.source_name || '').replace(/'/g, \"''\") }}'::text AS source_name,",
  "  '{{ ($json.source_url || '').replace(/'/g, \"''\") }}'::text AS source_url,",
  "  '{{ ($json.apply_link || '').replace(/'/g, \"''\") }}'::text AS apply_link,",
  "  '{{ ($json.form_name || '').replace(/'/g, \"''\") }}'::text AS form_name,",
  "  '{{ ($json.application_window_text || '').replace(/'/g, \"''\") }}'::text AS application_window_text,",
  "  '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language,",
  "  $_json_${{ JSON.stringify($json.missing_documents || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS missing_documents,",
  "  $_json_${{ JSON.stringify((typeof $json.packet_json === 'string' ? JSON.parse($json.packet_json || '{}') : ($json.packet_json || {}))).replace(/'/g, \"''\") }}$_json_$::jsonb AS packet_json",
  'FROM inserted;',
].join(' ');

findNode('Save Search Results to DB').parameters.query = [
  "UPDATE cases SET latest_status = 'results_ready', latest_search_summary = 'Stored {{ $json.result_count || 0 }} ranked official opportunities.' WHERE id = '{{ $json.case_id }}'::uuid;",
  "DELETE FROM eligibility_search_results WHERE case_id = '{{ $json.case_id }}'::uuid;",
  'INSERT INTO eligibility_search_results (applicant_id, case_id, result_type, result_name, source_url, source_name, eligibility_summary, benefits_summary, required_docs, apply_link, score, reason_for_match, application_start_date, application_end_date, application_window_text, form_name, form_fill_requirements, source_status, last_verified_at)',
  "SELECT '{{ $json.applicant_id }}'::uuid, '{{ $json.case_id }}'::uuid, (result->>'result_type')::text, (result->>'result_name')::text, (result->>'source_url')::text, (result->>'source_name')::text, (result->>'eligibility_summary')::text, (result->>'benefits_summary')::text, COALESCE(result->'required_docs', '[]'::jsonb), (result->>'apply_link')::text, COALESCE((result->>'score')::numeric, 0), COALESCE(result->>'reason_for_match', ''), COALESCE(result->>'application_start_date', ''), COALESCE(result->>'application_end_date', ''), COALESCE(result->>'application_window_text', ''), COALESCE(result->>'form_name', ''), COALESCE(result->'form_fill_requirements', '[]'::jsonb), COALESCE(result->>'source_status', 'unknown'), CASE WHEN COALESCE(result->>'last_verified_at', '') != '' THEN (result->>'last_verified_at')::timestamp ELSE CURRENT_TIMESTAMP END FROM jsonb_array_elements($_json_${{ JSON.stringify($json.all_results || []).replace(/'/g, \"''\") }}$_json_$::jsonb) AS result;",
  "INSERT INTO audit_events (case_id, applicant_id, event_type, event_summary, source_url) VALUES ('{{ $json.case_id }}'::uuid, '{{ $json.applicant_id }}'::uuid, 'awaiting_user_selection', 'Stored {{ $json.result_count || 0 }} ranked official result cards and waiting for user selection.', NULL);",
  "SELECT '{{ $json.applicant_id }}'::uuid AS applicant_id, '{{ $json.case_id }}'::uuid AS case_id, '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language, $_json_${{ JSON.stringify($json.all_results || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS all_results, {{ $json.result_count || 0 }}::int AS stored_results_count, {{ $json.needs_refinement ? 1 : 0 }}::int AS needs_refinement_flag;",
].join(' ');

findNode('Format User Choice Prompt').parameters.assignments.assignments = [
  {
    id: 'fucp-1',
    name: 'top_5_results',
    value: "={{ Array.isArray($json.all_results) ? $json.all_results : (typeof $json.all_results === 'string' ? JSON.parse($json.all_results || '[]') : []) }}",
    type: 'array',
  },
  {
    id: 'fucp-2',
    name: 'response_message',
    value: `={{ (() => {
      const results = Array.isArray($json.all_results) ? $json.all_results : (typeof $json.all_results === 'string' ? JSON.parse($json.all_results || '[]') : []);
      const lang = ($json.preferred_language || 'English').toLowerCase();
      const progressPanel = $('Aggregate Official Source Bundle').item.json.live_progress_panel || '';
      const formatWindow = (result) => {
        if (result.application_start_date || result.application_end_date) {
          return (result.application_start_date || 'Check official page') + ' -> ' + (result.application_end_date || 'Check official page');
        }
        return result.application_window_text || 'Check the official page for the current cycle';
      };
      const formatFormNeeds = (result) => {
        const items = Array.isArray(result.form_fill_requirements) ? result.form_fill_requirements : [];
        return items.length ? items.join(', ') : 'Confirm on the official page';
      };
      const lines = results.map((result) => (
        result.option_number + '. ' + result.result_name +
        '\\nSource: ' + result.source_name +
        '\\nURL: ' + result.source_url +
        '\\nWindow: ' + formatWindow(result) +
        '\\nForm: ' + (result.form_name || 'Check official page') +
        '\\nNeeded to fill: ' + formatFormNeeds(result) +
        '\\nWhy it matches: ' + result.reason_for_match
      )).join('\\n\\n');

      if (lang.includes('hindi')) {
        return 'मैंने आपकी प्रोफ़ाइल के लिए ' + results.length + ' आधिकारिक विकल्प तैयार किए हैं.\\n\\n' +
          lines +
          '\\n\\nलाइव खोज स्थिति:\\n' + progressPanel +
          '\\n\\nअगला कदम: “Universal Opportunity Selection Form” खोलें, वही मोबाइल नंबर डालें, और विकल्प संख्या या सही परिणाम नाम भेजें. खोज की प्रगति देखने के लिए “Live Search Progress Form” का उपयोग करें.';
      }

      return 'I found ' + results.length + ' official India-only options for your profile.\\n\\n' +
        lines +
        '\\n\\nLive search status:\\n' + progressPanel +
        '\\n\\nNext step: open the “Universal Opportunity Selection Form”, enter the same mobile number, and submit either the option number or the exact result name. To watch progress in a small UI, use the “Live Search Progress Form”.';
    })() }}`,
    type: 'string',
  },
];

findNode('Format Selected Opportunity Response').parameters.assignments.assignments = [
  {
    id: 'fsor-1',
    name: 'response_message',
    value: `={{ (() => {
      const lang = ($json.preferred_language || 'English').toLowerCase();
      const packet = typeof $json.packet_json === 'string' ? JSON.parse($json.packet_json || '{}') : ($json.packet_json || {});
      const missing = Array.isArray(packet.missing_documents) ? packet.missing_documents : [];
      const fillRequirements = Array.isArray(packet.form_fill_requirements) ? packet.form_fill_requirements : [];
      if (lang.includes('hindi')) {
        return 'चयन सहेज लिया गया: ' + $json.result_name +
          '\\nस्रोत: ' + $json.source_name + ' - ' + $json.source_url +
          '\\nफॉर्म: ' + ($json.form_name || 'आधिकारिक पेज देखें') +
          '\\nअंतिम तिथि/विंडो: ' + ($json.application_window_text || [$json.application_start_date, $json.application_end_date].filter(Boolean).join(' -> ') || 'आधिकारिक पेज देखें') +
          '\\nफॉर्म भरने के लिए रखें: ' + (fillRequirements.join(', ') || 'आधिकारिक पेज पर पुष्टि करें') +
          '\\nक्यों उपयुक्त: ' + (packet.reason_it_matches || 'पैकेट सारांश देखें') +
          '\\nकमी वाले दस्तावेज़: ' + (missing.join(', ') || 'कोई स्पष्ट कमी नहीं') +
          '\\nरिमाइंडर: ' + $json.reminder_text +
          '\\nअगला कदम: ' + $json.apply_link;
      }
      return 'Selection saved: ' + $json.result_name +
        '\\nSource: ' + $json.source_name + ' - ' + $json.source_url +
        '\\nForm: ' + ($json.form_name || 'Check official page') +
        '\\nApplication window: ' + ($json.application_window_text || [$json.application_start_date, $json.application_end_date].filter(Boolean).join(' -> ') || 'Check official page') +
        '\\nKeep ready for form filling: ' + (fillRequirements.join(', ') || 'Confirm on the official page') +
        '\\nWhy it matches: ' + (packet.reason_it_matches || 'See the packet summary.') +
        '\\nMissing documents: ' + (missing.join(', ') || 'No explicit missing item from the source-backed checklist') +
        '\\nReminder saved: ' + $json.reminder_text +
        '\\nNext step: ' + $json.apply_link;
    })() }}`,
    type: 'string',
  },
];

findNode('Create New Tables for Eligibility Finder').parameters.query = [
  'CREATE TABLE IF NOT EXISTS applicants ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), full_name TEXT, mobile_number TEXT UNIQUE, applicant_type TEXT, wants TEXT, state TEXT, district TEXT, age INTEGER, gender TEXT, category TEXT, annual_family_income TEXT, disability_status TEXT, aadhaar_available TEXT, bank_account_available TEXT, eshram_registered TEXT, digilocker_available TEXT, education_level TEXT, current_class_or_course TEXT, institution_name TEXT, marks_percentage TEXT, occupation_type TEXT, employment_type TEXT, preferred_language TEXT, consent_given TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  "ALTER TABLE applicants ADD COLUMN IF NOT EXISTS income NUMERIC; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS course TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS marks NUMERIC; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS country_scope TEXT DEFAULT 'India'; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS domicile_state TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS minority_status TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS residence_proof_available TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS domicile_certificate_available TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS income_certificate_available TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS caste_certificate_available TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS disability_certificate_available TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS bpl_ration_card_available TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS labour_card_available TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS admission_status TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS institution_type TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS course_type TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS course_year_or_semester TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS student_id_available TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS employment_sector TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS monthly_income TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS skills_keywords TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS support_need_details TEXT; ALTER TABLE applicants ADD COLUMN IF NOT EXISTS passport_photo_available TEXT;",
  'CREATE UNIQUE INDEX IF NOT EXISTS applicants_mobile_number_uq ON applicants (mobile_number);',
  'CREATE TABLE IF NOT EXISTS eligibility_search_results ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), applicant_id UUID, case_id UUID, result_type TEXT, result_name TEXT, source_url TEXT, source_name TEXT, eligibility_summary TEXT, benefits_summary TEXT, required_docs JSONB, apply_link TEXT, score NUMERIC, reason_for_match TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  "ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS application_start_date TEXT; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS application_end_date TEXT; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS application_window_text TEXT; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS form_name TEXT; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS form_fill_requirements JSONB; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS source_status TEXT; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMP; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS case_id UUID; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS source_name TEXT; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS benefits_summary TEXT; ALTER TABLE eligibility_search_results ADD COLUMN IF NOT EXISTS reason_for_match TEXT;",
  "DO $$ BEGIN BEGIN ALTER TABLE eligibility_search_results ALTER COLUMN applicant_id TYPE UUID USING CASE WHEN applicant_id::text ~* '^[0-9a-fA-F-]{36}$' THEN applicant_id::text::uuid ELSE NULL END; EXCEPTION WHEN others THEN NULL; END; END $$; DO $$ BEGIN BEGIN ALTER TABLE eligibility_search_results ALTER COLUMN score TYPE NUMERIC USING score::numeric; EXCEPTION WHEN others THEN NULL; END; END $$;",
  'CREATE TABLE IF NOT EXISTS selected_opportunities ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), applicant_id UUID, case_id UUID, result_type TEXT, result_name TEXT, source_url TEXT, apply_link TEXT, selected_by_user TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  "ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS case_id UUID; ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS selected_by_user TEXT; ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS source_name TEXT; ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS form_name TEXT; ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS application_start_date TEXT; ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS application_end_date TEXT; ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS application_window_text TEXT; ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS form_fill_requirements JSONB; ALTER TABLE selected_opportunities ADD COLUMN IF NOT EXISTS source_status TEXT;",
  "DO $$ BEGIN BEGIN ALTER TABLE selected_opportunities ALTER COLUMN applicant_id TYPE UUID USING CASE WHEN applicant_id::text ~* '^[0-9a-fA-F-]{36}$' THEN applicant_id::text::uuid ELSE NULL END; EXCEPTION WHEN others THEN NULL; END; END $$;",
  'CREATE TABLE IF NOT EXISTS opportunity_document_checklists ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), applicant_id UUID, case_id UUID, result_name TEXT, required_docs JSONB, available_docs JSONB, missing_docs JSONB, source_url TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  "ALTER TABLE opportunity_document_checklists ADD COLUMN IF NOT EXISTS case_id UUID; ALTER TABLE opportunity_document_checklists ADD COLUMN IF NOT EXISTS source_url TEXT; ALTER TABLE opportunity_document_checklists ADD COLUMN IF NOT EXISTS form_name TEXT; ALTER TABLE opportunity_document_checklists ADD COLUMN IF NOT EXISTS form_fill_requirements JSONB; ALTER TABLE opportunity_document_checklists ADD COLUMN IF NOT EXISTS application_window_text TEXT;",
  "DO $$ BEGIN BEGIN ALTER TABLE opportunity_document_checklists ALTER COLUMN applicant_id TYPE UUID USING CASE WHEN applicant_id::text ~* '^[0-9a-fA-F-]{36}$' THEN applicant_id::text::uuid ELSE NULL END; EXCEPTION WHEN others THEN NULL; END; END $$;",
  'CREATE TABLE IF NOT EXISTS reminders ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), applicant_id UUID, case_id UUID, reminder_type TEXT, reminder_text TEXT, due_at TIMESTAMP, sent_status TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  'CREATE TABLE IF NOT EXISTS audit_events ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), case_id UUID, applicant_id UUID, event_type TEXT, event_summary TEXT, source_url TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  'CREATE TABLE IF NOT EXISTS human_handoffs ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), case_id UUID, applicant_id UUID, handoff_reason TEXT, handoff_status TEXT, assigned_to TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  'CREATE TABLE IF NOT EXISTS agent_run_logs ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), case_id UUID, applicant_id UUID, agent_name TEXT, model_name TEXT, stage TEXT, status TEXT, summary TEXT, output_json JSONB, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  'CREATE TABLE IF NOT EXISTS source_fetch_logs ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), case_id UUID, applicant_id UUID, source_name TEXT, source_url TEXT, query_used TEXT, fetch_status TEXT, http_status TEXT, extracted_excerpt TEXT, fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );',
  "ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS applicant_id UUID; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS result_name TEXT; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS source_name TEXT; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS source_url TEXT; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS apply_link TEXT; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS form_name TEXT; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS application_start_date TEXT; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS application_end_date TEXT; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS application_window_text TEXT; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS form_fill_requirements JSONB; ALTER TABLE application_packets ADD COLUMN IF NOT EXISTS live_progress_panel TEXT;",
  "ALTER TABLE cases ADD COLUMN IF NOT EXISTS latest_status TEXT; ALTER TABLE cases ADD COLUMN IF NOT EXISTS latest_search_summary TEXT;",
].join(' ');

const newNodes = [
  {
    id: 'b9f8ac09-73c1-48f5-a116-e7fb46fe9a11',
    name: 'Log Universal Search Started',
    type: 'n8n-nodes-base.postgres',
    typeVersion: 2.6,
    position: [1504, 624],
    alwaysOutputData: true,
    credentials: findNode('Save Applicant Profile').credentials,
    parameters: {
      operation: 'executeQuery',
      query: [
        'WITH logged AS (',
        '  INSERT INTO audit_events (case_id, applicant_id, event_type, event_summary, source_url)',
        "  VALUES ('{{ $json.case_id }}'::uuid, '{{ $json.applicant_id }}'::uuid, 'search_started', 'Started India-only official source search for {{ ($json.full_name || '').replace(/'/g, \"''\") }}', NULL)",
        '  RETURNING id',
        '), case_update AS (',
        '  UPDATE cases',
        "  SET latest_status = 'search_started', latest_search_summary = 'Running official India-only search and agent planning.'",
        "  WHERE id = '{{ $json.case_id }}'::uuid",
        '  RETURNING id',
        ')',
        'SELECT',
        "  '{{ $json.case_id }}'::uuid AS case_id,",
        "  '{{ $json.applicant_id }}'::uuid AS applicant_id,",
        "  '{{ ($json.country_scope || 'India').replace(/'/g, \"''\") }}'::text AS country_scope,",
        "  '{{ ($json.full_name || '').replace(/'/g, \"''\") }}'::text AS full_name,",
        "  '{{ ($json.mobile_number || '').replace(/'/g, \"''\") }}'::text AS mobile_number,",
        "  '{{ ($json.applicant_type || '').replace(/'/g, \"''\") }}'::text AS applicant_type,",
        "  '{{ ($json.wants || '').replace(/'/g, \"''\") }}'::text AS wants,",
        "  '{{ ($json.state || '').replace(/'/g, \"''\") }}'::text AS state,",
        "  '{{ ($json.district || '').replace(/'/g, \"''\") }}'::text AS district,",
        "  '{{ ($json.domicile_state || '').replace(/'/g, \"''\") }}'::text AS domicile_state,",
        "  {{ $json.age || 'NULL' }}::int AS age,",
        "  '{{ ($json.gender || '').replace(/'/g, \"''\") }}'::text AS gender,",
        "  '{{ ($json.category || '').replace(/'/g, \"''\") }}'::text AS category,",
        "  '{{ ($json.minority_status || '').replace(/'/g, \"''\") }}'::text AS minority_status,",
        "  '{{ ($json.annual_family_income || '').replace(/'/g, \"''\") }}'::text AS annual_family_income,",
        "  {{ $json.income_numeric || 'NULL' }}::numeric AS income_numeric,",
        "  '{{ ($json.disability_status || '').replace(/'/g, \"''\") }}'::text AS disability_status,",
        "  '{{ ($json.aadhaar_available || '').replace(/'/g, \"''\") }}'::text AS aadhaar_available,",
        "  '{{ ($json.bank_account_available || '').replace(/'/g, \"''\") }}'::text AS bank_account_available,",
        "  '{{ ($json.residence_proof_available || '').replace(/'/g, \"''\") }}'::text AS residence_proof_available,",
        "  '{{ ($json.domicile_certificate_available || '').replace(/'/g, \"''\") }}'::text AS domicile_certificate_available,",
        "  '{{ ($json.income_certificate_available || '').replace(/'/g, \"''\") }}'::text AS income_certificate_available,",
        "  '{{ ($json.caste_certificate_available || '').replace(/'/g, \"''\") }}'::text AS caste_certificate_available,",
        "  '{{ ($json.disability_certificate_available || '').replace(/'/g, \"''\") }}'::text AS disability_certificate_available,",
        "  '{{ ($json.bpl_ration_card_available || '').replace(/'/g, \"''\") }}'::text AS bpl_ration_card_available,",
        "  '{{ ($json.eshram_registered || '').replace(/'/g, \"''\") }}'::text AS eshram_registered,",
        "  '{{ ($json.labour_card_available || '').replace(/'/g, \"''\") }}'::text AS labour_card_available,",
        "  '{{ ($json.digilocker_available || '').replace(/'/g, \"''\") }}'::text AS digilocker_available,",
        "  '{{ ($json.education_level || '').replace(/'/g, \"''\") }}'::text AS education_level,",
        "  '{{ ($json.admission_status || '').replace(/'/g, \"''\") }}'::text AS admission_status,",
        "  '{{ ($json.institution_type || '').replace(/'/g, \"''\") }}'::text AS institution_type,",
        "  '{{ ($json.current_class_or_course || '').replace(/'/g, \"''\") }}'::text AS current_class_or_course,",
        "  '{{ ($json.institution_name || '').replace(/'/g, \"''\") }}'::text AS institution_name,",
        "  '{{ ($json.course_type || '').replace(/'/g, \"''\") }}'::text AS course_type,",
        "  '{{ ($json.course_year_or_semester || '').replace(/'/g, \"''\") }}'::text AS course_year_or_semester,",
        "  '{{ ($json.student_id_available || '').replace(/'/g, \"''\") }}'::text AS student_id_available,",
        "  '{{ ($json.marks_percentage || '').replace(/'/g, \"''\") }}'::text AS marks_percentage,",
        "  '{{ ($json.occupation_type || '').replace(/'/g, \"''\") }}'::text AS occupation_type,",
        "  '{{ ($json.employment_type || '').replace(/'/g, \"''\") }}'::text AS employment_type,",
        "  '{{ ($json.employment_sector || '').replace(/'/g, \"''\") }}'::text AS employment_sector,",
        "  '{{ ($json.monthly_income || '').replace(/'/g, \"''\") }}'::text AS monthly_income,",
        "  '{{ ($json.skills_keywords || '').replace(/'/g, \"''\") }}'::text AS skills_keywords,",
        "  '{{ ($json.support_need_details || '').replace(/'/g, \"''\") }}'::text AS support_need_details,",
        "  '{{ ($json.passport_photo_available || '').replace(/'/g, \"''\") }}'::text AS passport_photo_available,",
        "  '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language;",
      ].join(' '),
      options: {},
    },
  },
  {
    id: '3b207e8f-e174-4a7e-a91c-b9cff651b939',
    name: 'Universal Search Memory',
    type: '@n8n/n8n-nodes-langchain.memoryPostgresChat',
    typeVersion: 1.3,
    position: [1728, 320],
    parameters: {
      sessionIdType: 'customKey',
      sessionKey: '={{ $json.case_id || $json.applicant_id || $json.mobile_number }}',
    },
    credentials: findNode('Conversation Memory').credentials,
  },
  {
    id: 'dc6516d5-0b3e-44f3-9548-95c5df60aa55',
    name: 'Eligibility Planner Model',
    type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
    typeVersion: 1,
    position: [1920, 192],
    parameters: {
      model: 'qwen/qwen3.6-plus-preview:free',
      options: {
        temperature: 0.1,
      },
    },
    credentials: findNode('OpenRouter Chat Model').credentials,
  },
  {
    id: 'c68d1b55-2d4d-4d2d-a6c2-f4896c5b6ef0',
    name: 'Search Planner Output Parser',
    type: '@n8n/n8n-nodes-langchain.outputParserStructured',
    typeVersion: 1.3,
    position: [2112, 192],
    parameters: {
      schemaType: 'manual',
      inputSchema: parserSchema({
        type: 'object',
        properties: {
          scholarship_query: { type: 'string' },
          scheme_query: { type: 'string' },
          job_query: { type: 'string' },
          search_focus_notes: { type: 'string' },
          refinement_needed: { type: 'boolean' },
          refinement_prompt: { type: 'string' },
          progress_note: { type: 'string' },
        },
        required: ['scholarship_query', 'scheme_query', 'job_query', 'search_focus_notes', 'refinement_needed', 'refinement_prompt', 'progress_note'],
      }),
      autoFix: true,
    },
  },
  {
    id: 'ce3fdcb1-3d12-42ab-85c6-5fd0c5216b87',
    name: 'Official Search Planner Agent',
    type: '@n8n/n8n-nodes-langchain.agent',
    typeVersion: 3.1,
    position: [1920, 624],
    parameters: {
      promptType: 'define',
      text: `={{ (() => {
        return 'Plan an India-only official source search for scholarships, schemes, job support, and document readiness.\\n\\n' +
          'Applicant profile:\\n' +
          'Name: ' + ($json.full_name || '') + '\\n' +
          'Applicant Type: ' + ($json.applicant_type || '') + '\\n' +
          'Wants: ' + ($json.wants || '') + '\\n' +
          'State: ' + ($json.state || '') + '\\n' +
          'District: ' + ($json.district || '') + '\\n' +
          'Domicile State: ' + ($json.domicile_state || '') + '\\n' +
          'Category: ' + ($json.category || '') + '\\n' +
          'Minority Status: ' + ($json.minority_status || '') + '\\n' +
          'Disability Status: ' + ($json.disability_status || '') + '\\n' +
          'Education Level: ' + ($json.education_level || '') + '\\n' +
          'Course Type: ' + ($json.course_type || '') + '\\n' +
          'Current Class/Course: ' + ($json.current_class_or_course || '') + '\\n' +
          'Occupation Type: ' + ($json.occupation_type || '') + '\\n' +
          'Employment Sector: ' + ($json.employment_sector || '') + '\\n' +
          'Skills / Job Keywords: ' + ($json.skills_keywords || '') + '\\n' +
          'Support Need Details: ' + ($json.support_need_details || '') + '\\n\\n' +
          'Rules:\\n' +
          '- India only.\\n' +
          '- Plan official-source queries only.\\n' +
          '- Use the profile fields to build practical search phrases.\\n' +
          '- If details are weak, set refinement_needed true and give one short refinement prompt.\\n' +
          '- Keep progress_note short and user-friendly.\\n' +
          '- Do not invent results, deadlines, or benefits. Return only search planning.';
      })() }}`,
      hasOutputParser: true,
      options: {
        systemMessage:
          'You are the Search Planner Agent for an India-only eligibility navigator. You only plan official-source searches against Indian government portals such as Ministry of Education, myScheme, NCS, e-Shram, DigiLocker, UMANG, and National Scholarship Portal. Keep queries concise and grounded in the provided profile.',
      },
    },
  },
  {
    id: '1ba09acb-35cd-4904-b72f-d0f815620c6f',
    name: 'Save Search Planner Log',
    type: 'n8n-nodes-base.postgres',
    typeVersion: 2.6,
    position: [2144, 624],
    alwaysOutputData: true,
    credentials: findNode('Save Applicant Profile').credentials,
    parameters: {
      operation: 'executeQuery',
      query: [
        'WITH inserted AS (',
        '  INSERT INTO agent_run_logs (case_id, applicant_id, agent_name, model_name, stage, status, summary, output_json)',
        '  VALUES (',
        "    '{{ $('Log Universal Search Started').item.json.case_id }}'::uuid,",
        "    '{{ $('Log Universal Search Started').item.json.applicant_id }}'::uuid,",
        "    'Official Search Planner Agent',",
        "    'qwen/qwen3.6-plus-preview:free',",
        "    'planning',",
        "    'completed',",
        "    '{{ ($json.progress_note || '').replace(/'/g, \"''\") }}',",
        "    $_json_${{ JSON.stringify($json).replace(/'/g, \"''\") }}$_json_$::jsonb",
        '  )',
        '  RETURNING id',
        '), case_update AS (',
        '  UPDATE cases',
        "  SET latest_status = 'planning_queries', latest_search_summary = '{{ ($json.progress_note || '').replace(/'/g, \"''\") }}'",
        "  WHERE id = '{{ $('Log Universal Search Started').item.json.case_id }}'::uuid",
        '  RETURNING id',
        ')',
        'SELECT',
        "  '{{ $('Log Universal Search Started').item.json.case_id }}'::uuid AS case_id,",
        "  '{{ $('Log Universal Search Started').item.json.applicant_id }}'::uuid AS applicant_id,",
        "  '{{ trimQuotes(findNode('Log Universal Search Started').name) }}'::text AS planning_source,",
        "  '{{ $('Log Universal Search Started').item.json.country_scope }}'::text AS country_scope,",
        "  '{{ $('Log Universal Search Started').item.json.full_name }}'::text AS full_name,",
        "  '{{ $('Log Universal Search Started').item.json.mobile_number }}'::text AS mobile_number,",
        "  '{{ $('Log Universal Search Started').item.json.applicant_type }}'::text AS applicant_type,",
        "  '{{ $('Log Universal Search Started').item.json.wants }}'::text AS wants,",
        "  '{{ $('Log Universal Search Started').item.json.state }}'::text AS state,",
        "  '{{ $('Log Universal Search Started').item.json.district }}'::text AS district,",
        "  '{{ $('Log Universal Search Started').item.json.domicile_state }}'::text AS domicile_state,",
        "  {{ $('Log Universal Search Started').item.json.age || 'NULL' }}::int AS age,",
        "  '{{ $('Log Universal Search Started').item.json.gender }}'::text AS gender,",
        "  '{{ $('Log Universal Search Started').item.json.category }}'::text AS category,",
        "  '{{ $('Log Universal Search Started').item.json.minority_status }}'::text AS minority_status,",
        "  '{{ $('Log Universal Search Started').item.json.annual_family_income }}'::text AS annual_family_income,",
        "  {{ $('Log Universal Search Started').item.json.income_numeric || 'NULL' }}::numeric AS income_numeric,",
        "  '{{ $('Log Universal Search Started').item.json.disability_status }}'::text AS disability_status,",
        "  '{{ $('Log Universal Search Started').item.json.aadhaar_available }}'::text AS aadhaar_available,",
        "  '{{ $('Log Universal Search Started').item.json.bank_account_available }}'::text AS bank_account_available,",
        "  '{{ $('Log Universal Search Started').item.json.residence_proof_available }}'::text AS residence_proof_available,",
        "  '{{ $('Log Universal Search Started').item.json.domicile_certificate_available }}'::text AS domicile_certificate_available,",
        "  '{{ $('Log Universal Search Started').item.json.income_certificate_available }}'::text AS income_certificate_available,",
        "  '{{ $('Log Universal Search Started').item.json.caste_certificate_available }}'::text AS caste_certificate_available,",
        "  '{{ $('Log Universal Search Started').item.json.disability_certificate_available }}'::text AS disability_certificate_available,",
        "  '{{ $('Log Universal Search Started').item.json.bpl_ration_card_available }}'::text AS bpl_ration_card_available,",
        "  '{{ $('Log Universal Search Started').item.json.eshram_registered }}'::text AS eshram_registered,",
        "  '{{ $('Log Universal Search Started').item.json.labour_card_available }}'::text AS labour_card_available,",
        "  '{{ $('Log Universal Search Started').item.json.digilocker_available }}'::text AS digilocker_available,",
        "  '{{ $('Log Universal Search Started').item.json.education_level }}'::text AS education_level,",
        "  '{{ $('Log Universal Search Started').item.json.admission_status }}'::text AS admission_status,",
        "  '{{ $('Log Universal Search Started').item.json.institution_type }}'::text AS institution_type,",
        "  '{{ $('Log Universal Search Started').item.json.current_class_or_course }}'::text AS current_class_or_course,",
        "  '{{ $('Log Universal Search Started').item.json.institution_name }}'::text AS institution_name,",
        "  '{{ $('Log Universal Search Started').item.json.course_type }}'::text AS course_type,",
        "  '{{ $('Log Universal Search Started').item.json.course_year_or_semester }}'::text AS course_year_or_semester,",
        "  '{{ $('Log Universal Search Started').item.json.student_id_available }}'::text AS student_id_available,",
        "  '{{ $('Log Universal Search Started').item.json.marks_percentage }}'::text AS marks_percentage,",
        "  '{{ $('Log Universal Search Started').item.json.occupation_type }}'::text AS occupation_type,",
        "  '{{ $('Log Universal Search Started').item.json.employment_type }}'::text AS employment_type,",
        "  '{{ $('Log Universal Search Started').item.json.employment_sector }}'::text AS employment_sector,",
        "  '{{ $('Log Universal Search Started').item.json.monthly_income }}'::text AS monthly_income,",
        "  '{{ $('Log Universal Search Started').item.json.skills_keywords }}'::text AS skills_keywords,",
        "  '{{ $('Log Universal Search Started').item.json.support_need_details }}'::text AS support_need_details,",
        "  '{{ $('Log Universal Search Started').item.json.passport_photo_available }}'::text AS passport_photo_available,",
        "  '{{ $('Log Universal Search Started').item.json.preferred_language }}'::text AS preferred_language,",
        "  '{{ ($json.scholarship_query || '').replace(/'/g, \"''\") }}'::text AS scholarship_query,",
        "  '{{ ($json.scheme_query || '').replace(/'/g, \"''\") }}'::text AS scheme_query,",
        "  '{{ ($json.job_query || '').replace(/'/g, \"''\") }}'::text AS job_query,",
        "  '{{ ($json.search_focus_notes || '').replace(/'/g, \"''\") }}'::text AS search_focus_notes,",
        "  {{ $json.refinement_needed ? 'true' : 'false' }}::boolean AS refinement_needed,",
        "  '{{ ($json.refinement_prompt || '').replace(/'/g, \"''\") }}'::text AS refinement_prompt,",
        "  '{{ ($json.progress_note || '').replace(/'/g, \"''\") }}'::text AS progress_note;",
      ].join(' '),
      options: {},
    },
  },
  {
    id: '6b2dd0c2-7f53-4c82-bfb8-22136f4dc89f',
    name: 'Save Scholarship Source Fetch Log',
    type: 'n8n-nodes-base.postgres',
    typeVersion: 2.6,
    position: [1472, 528],
    alwaysOutputData: true,
    credentials: findNode('Save Applicant Profile').credentials,
    parameters: {
      operation: 'executeQuery',
      query: [
        'WITH inserted AS (',
        '  INSERT INTO source_fetch_logs (case_id, applicant_id, source_name, source_url, query_used, fetch_status, http_status, extracted_excerpt, fetched_at)',
        '  VALUES (',
        "    '{{ $json.case_id }}'::uuid,",
        "    '{{ $json.applicant_id }}'::uuid,",
        "    '{{ ($json.source_name || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.source_url || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.search_query || $json.planned_query || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.source_status || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.http_status || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.raw_excerpt || '').replace(/'/g, \"''\") }}',",
        "    '{{ $json.fetched_at || new Date().toISOString() }}'::timestamp",
        '  )',
        '  RETURNING id',
        ')',
        'SELECT',
        "  '{{ $json.case_id }}'::uuid AS case_id,",
        "  '{{ $json.applicant_id }}'::uuid AS applicant_id,",
        "  '{{ ($json.full_name || '').replace(/'/g, \"''\") }}'::text AS full_name,",
        "  '{{ ($json.mobile_number || '').replace(/'/g, \"''\") }}'::text AS mobile_number,",
        "  '{{ ($json.applicant_type || '').replace(/'/g, \"''\") }}'::text AS applicant_type,",
        "  '{{ ($json.wants || '').replace(/'/g, \"''\") }}'::text AS wants,",
        "  '{{ ($json.state || '').replace(/'/g, \"''\") }}'::text AS state,",
        "  '{{ ($json.district || '').replace(/'/g, \"''\") }}'::text AS district,",
        "  '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language,",
        "  '{{ ($json.source_name || '').replace(/'/g, \"''\") }}'::text AS source_name,",
        "  '{{ ($json.source_url || '').replace(/'/g, \"''\") }}'::text AS source_url,",
        "  '{{ ($json.apply_link || '').replace(/'/g, \"''\") }}'::text AS apply_link,",
        "  '{{ ($json.search_query || $json.planned_query || '').replace(/'/g, \"''\") }}'::text AS search_query,",
        "  '{{ ($json.result_type_hint || '').replace(/'/g, \"''\") }}'::text AS result_type_hint,",
        "  '{{ ($json.source_status || '').replace(/'/g, \"''\") }}'::text AS source_status,",
        "  '{{ ($json.http_status || '').replace(/'/g, \"''\") }}'::text AS http_status,",
        "  '{{ ($json.extracted_text || '').replace(/'/g, \"''\") }}'::text AS extracted_text,",
        "  '{{ ($json.raw_excerpt || '').replace(/'/g, \"''\") }}'::text AS raw_excerpt,",
        "  '{{ $json.fetched_at || new Date().toISOString() }}'::text AS fetched_at;";
      ].join(' '),
      options: {},
    },
  },
  {
    id: '54c6b933-fc7f-4eb2-a1c1-7eca38f58f7f',
    name: 'Save Scheme Source Fetch Log',
    type: 'n8n-nodes-base.postgres',
    typeVersion: 2.6,
    position: [1472, 720],
    alwaysOutputData: true,
    credentials: findNode('Save Applicant Profile').credentials,
    parameters: {
      operation: 'executeQuery',
      query: [
        'WITH inserted AS (',
        '  INSERT INTO source_fetch_logs (case_id, applicant_id, source_name, source_url, query_used, fetch_status, http_status, extracted_excerpt, fetched_at)',
        '  VALUES (',
        "    '{{ $json.case_id }}'::uuid,",
        "    '{{ $json.applicant_id }}'::uuid,",
        "    '{{ ($json.source_name || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.source_url || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.search_query || $json.planned_query || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.source_status || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.http_status || '').replace(/'/g, \"''\") }}',",
        "    '{{ ($json.raw_excerpt || '').replace(/'/g, \"''\") }}',",
        "    '{{ $json.fetched_at || new Date().toISOString() }}'::timestamp",
        '  )',
        '  RETURNING id',
        ')',
        'SELECT',
        "  '{{ $json.case_id }}'::uuid AS case_id,",
        "  '{{ $json.applicant_id }}'::uuid AS applicant_id,",
        "  '{{ ($json.full_name || '').replace(/'/g, \"''\") }}'::text AS full_name,",
        "  '{{ ($json.mobile_number || '').replace(/'/g, \"''\") }}'::text AS mobile_number,",
        "  '{{ ($json.applicant_type || '').replace(/'/g, \"''\") }}'::text AS applicant_type,",
        "  '{{ ($json.wants || '').replace(/'/g, \"''\") }}'::text AS wants,",
        "  '{{ ($json.state || '').replace(/'/g, \"''\") }}'::text AS state,",
        "  '{{ ($json.district || '').replace(/'/g, \"''\") }}'::text AS district,",
        "  '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language,",
        "  '{{ ($json.source_name || '').replace(/'/g, \"''\") }}'::text AS source_name,",
        "  '{{ ($json.source_url || '').replace(/'/g, \"''\") }}'::text AS source_url,",
        "  '{{ ($json.apply_link || '').replace(/'/g, \"''\") }}'::text AS apply_link,",
        "  '{{ ($json.search_query || $json.planned_query || '').replace(/'/g, \"''\") }}'::text AS search_query,",
        "  '{{ ($json.result_type_hint || '').replace(/'/g, \"''\") }}'::text AS result_type_hint,",
        "  '{{ ($json.source_status || '').replace(/'/g, \"''\") }}'::text AS source_status,",
        "  '{{ ($json.http_status || '').replace(/'/g, \"''\") }}'::text AS http_status,",
        "  '{{ ($json.extracted_text || '').replace(/'/g, \"''\") }}'::text AS extracted_text,",
        "  '{{ ($json.raw_excerpt || '').replace(/'/g, \"''\") }}'::text AS raw_excerpt,",
        "  '{{ $json.fetched_at || new Date().toISOString() }}'::text AS fetched_at;";
      ].join(' '),
      options: {},
    },
  },
  {
    id: '0a156caa-fb71-485b-a772-4f213ad0f935',
    name: 'Aggregate Official Source Bundle',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [1792, 624],
    parameters: {
      jsCode: `
const rows = $input.all().map((item) => item.json);
const base = rows[0] || {};
const sections = rows.map((row, index) => {
  const preview = (row.extracted_text || row.raw_excerpt || '').slice(0, 3500);
  return [
    'Source ' + (index + 1) + ': ' + (row.source_name || 'Official Source'),
    'URL: ' + (row.source_url || ''),
    'Search Query: ' + (row.search_query || ''),
    'Status: ' + (row.source_status || ''),
    'HTTP Status: ' + (row.http_status || ''),
    'Text: ' + preview,
  ].join('\\n');
});

return [{
  json: {
    ...base,
    source_rows: rows,
    successful_source_count: rows.filter((row) => row.source_status === 'fetched').length,
    source_bundle: sections.join('\\n\\n---\\n\\n'),
    live_progress_panel: rows.map((row) => '- ' + (row.source_name || 'Source') + ': ' + (row.source_status || 'unknown') + (row.search_query ? ' (' + row.search_query + ')' : '')).join('\\n'),
  },
}];
`.trim(),
    },
  },
  {
    id: '0d2d6df8-9368-4fb2-92e4-18485de85917',
    name: 'Official Result Extractor Model',
    type: '@n8n/n8n-nodes-langchain.lmChatOpenRouter',
    typeVersion: 1,
    position: [2016, 1088],
    parameters: {
      model: 'minimax/minimax-m2.5:free',
      options: {
        temperature: 0.1,
      },
    },
    credentials: findNode('OpenRouter Chat Model').credentials,
  },
  {
    id: '8184a3a0-fbf6-4db6-b1c0-9ec4e6b40828',
    name: 'Official Result Output Parser',
    type: '@n8n/n8n-nodes-langchain.outputParserStructured',
    typeVersion: 1.3,
    position: [2208, 1088],
    parameters: {
      schemaType: 'manual',
      inputSchema: parserSchema({
        type: 'object',
        properties: {
          results: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                result_type: { type: 'string' },
                result_name: { type: 'string' },
                source_name: { type: 'string' },
                source_url: { type: 'string' },
                apply_link: { type: 'string' },
                eligibility_summary: { type: 'string' },
                benefits_summary: { type: 'string' },
                required_docs: { type: 'array', items: { type: 'string' } },
                reason_for_match: { type: 'string' },
                application_start_date: { type: 'string' },
                application_end_date: { type: 'string' },
                application_window_text: { type: 'string' },
                form_name: { type: 'string' },
                form_fill_requirements: { type: 'array', items: { type: 'string' } },
                source_status: { type: 'string' },
                last_verified_at: { type: 'string' },
              },
              required: [
                'result_type',
                'result_name',
                'source_name',
                'source_url',
                'apply_link',
                'eligibility_summary',
                'benefits_summary',
                'required_docs',
                'reason_for_match',
                'application_start_date',
                'application_end_date',
                'application_window_text',
                'form_name',
                'form_fill_requirements',
                'source_status',
                'last_verified_at',
              ],
            },
          },
        },
        required: ['results'],
      }),
      autoFix: true,
    },
  },
  {
    id: 'bc18fc1c-fb73-4fbe-9270-8715c8841f4c',
    name: 'Official Result Extraction Agent',
    type: '@n8n/n8n-nodes-langchain.agent',
    typeVersion: 3.1,
    position: [2016, 624],
    parameters: {
      promptType: 'define',
      text: `={{ (() => {
        return 'You are the official result extraction agent for an India-only eligibility navigator.\\n\\n' +
          'Applicant context:\\n' +
          'Applicant Type: ' + ($json.applicant_type || '') + '\\n' +
          'Wants: ' + ($json.wants || '') + '\\n' +
          'State: ' + ($json.state || '') + '\\n' +
          'District: ' + ($json.district || '') + '\\n' +
          'Category: ' + ($json.category || '') + '\\n' +
          'Minority Status: ' + ($json.minority_status || '') + '\\n' +
          'Disability Status: ' + ($json.disability_status || '') + '\\n' +
          'Education Level: ' + ($json.education_level || '') + '\\n' +
          'Course Type: ' + ($json.course_type || '') + '\\n' +
          'Current Course: ' + ($json.current_class_or_course || '') + '\\n' +
          'Occupation Type: ' + ($json.occupation_type || '') + '\\n' +
          'Support Need Details: ' + ($json.support_need_details || '') + '\\n\\n' +
          'Official source bundle:\\n' + ($json.source_bundle || '') + '\\n\\n' +
          'Strict rules:\\n' +
          '- Use only the provided official-source text.\\n' +
          '- Do not invent benefits, deadlines, documents, or form details.\\n' +
          '- If dates are not clearly visible, leave the date fields blank and set application_window_text to "Check the official page for the current cycle."\\n' +
          '- If required documents are not clearly visible, return an empty array.\\n' +
          '- If form details are not clearly visible, leave form_name blank and form_fill_requirements empty.\\n' +
          '- Prefer clear titles from the official page. If no opportunity title is clear, return a safe guidance card named after the source.\\n' +
          '- Return at most 8 result cards.\\n' +
          '- reason_for_match must explain the match using only the applicant profile.\\n' +
          '- source_status should reflect whether the underlying source was fetched or unavailable.';
      })() }}`,
      hasOutputParser: true,
      options: {
        systemMessage:
          'You extract source-backed opportunity cards from official Indian government pages. You never fabricate deadlines, benefits, or document requirements. Return concise, usable cards.',
      },
    },
  },
  {
    id: 'a73c91df-c77f-4d49-b59f-30b5f81a859f',
    name: 'Save Official Extractor Log',
    type: 'n8n-nodes-base.postgres',
    typeVersion: 2.6,
    position: [2240, 624],
    alwaysOutputData: true,
    credentials: findNode('Save Applicant Profile').credentials,
    parameters: {
      operation: 'executeQuery',
      query: [
        'WITH inserted AS (',
        '  INSERT INTO agent_run_logs (case_id, applicant_id, agent_name, model_name, stage, status, summary, output_json)',
        '  VALUES (',
        "    '{{ $('Aggregate Official Source Bundle').item.json.case_id }}'::uuid,",
        "    '{{ $('Aggregate Official Source Bundle').item.json.applicant_id }}'::uuid,",
        "    'Official Result Extraction Agent',",
        "    'minimax/minimax-m2.5:free',",
        "    'result_extraction',",
        "    'completed',",
        "    'Extracted {{ Array.isArray($json.results) ? $json.results.length : 0 }} source-backed results from {{ $('Aggregate Official Source Bundle').item.json.successful_source_count || 0 }} fetched sources.',",
        "    $_json_${{ JSON.stringify($json).replace(/'/g, \"''\") }}$_json_$::jsonb",
        '  )',
        '  RETURNING id',
        '), case_update AS (',
        '  UPDATE cases',
        "  SET latest_status = 'extracting_results', latest_search_summary = 'Source extraction completed and ranking is starting.'",
        "  WHERE id = '{{ $('Aggregate Official Source Bundle').item.json.case_id }}'::uuid",
        '  RETURNING id',
        ')',
        'SELECT',
        "  '{{ $('Aggregate Official Source Bundle').item.json.case_id }}'::uuid AS case_id,",
        "  '{{ $('Aggregate Official Source Bundle').item.json.applicant_id }}'::uuid AS applicant_id,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.full_name || '').replace(/'/g, \"''\") }}'::text AS full_name,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.mobile_number || '').replace(/'/g, \"''\") }}'::text AS mobile_number,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.applicant_type || '').replace(/'/g, \"''\") }}'::text AS applicant_type,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.wants || '').replace(/'/g, \"''\") }}'::text AS wants,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.state || '').replace(/'/g, \"''\") }}'::text AS state,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.district || '').replace(/'/g, \"''\") }}'::text AS district,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.category || '').replace(/'/g, \"''\") }}'::text AS category,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.minority_status || '').replace(/'/g, \"''\") }}'::text AS minority_status,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.disability_status || '').replace(/'/g, \"''\") }}'::text AS disability_status,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.education_level || '').replace(/'/g, \"''\") }}'::text AS education_level,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.course_type || '').replace(/'/g, \"''\") }}'::text AS course_type,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.current_class_or_course || '').replace(/'/g, \"''\") }}'::text AS current_class_or_course,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.occupation_type || '').replace(/'/g, \"''\") }}'::text AS occupation_type,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.support_need_details || '').replace(/'/g, \"''\") }}'::text AS support_need_details,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.aadhaar_available || '').replace(/'/g, \"''\") }}'::text AS aadhaar_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.bank_account_available || '').replace(/'/g, \"''\") }}'::text AS bank_account_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.eshram_registered || '').replace(/'/g, \"''\") }}'::text AS eshram_registered,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.digilocker_available || '').replace(/'/g, \"''\") }}'::text AS digilocker_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.residence_proof_available || '').replace(/'/g, \"''\") }}'::text AS residence_proof_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.domicile_certificate_available || '').replace(/'/g, \"''\") }}'::text AS domicile_certificate_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.income_certificate_available || '').replace(/'/g, \"''\") }}'::text AS income_certificate_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.caste_certificate_available || '').replace(/'/g, \"''\") }}'::text AS caste_certificate_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.disability_certificate_available || '').replace(/'/g, \"''\") }}'::text AS disability_certificate_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.student_id_available || '').replace(/'/g, \"''\") }}'::text AS student_id_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.labour_card_available || '').replace(/'/g, \"''\") }}'::text AS labour_card_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.bpl_ration_card_available || '').replace(/'/g, \"''\") }}'::text AS bpl_ration_card_available,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.passport_photo_available || '').replace(/'/g, \"''\") }}'::text AS passport_photo_available,",
        "  {{ $('Aggregate Official Source Bundle').item.json.income_numeric || 'NULL' }}::numeric AS income_numeric,",
        "  $_json_${{ JSON.stringify($json.results || []).replace(/'/g, \"''\") }}$_json_$::jsonb AS extracted_results,",
        "  '{{ ($('Aggregate Official Source Bundle').item.json.live_progress_panel || '').replace(/'/g, \"''\") }}'::text AS live_progress_panel;";
      ].join(' '),
      options: {},
    },
  },
  {
    id: 'dd4f4067-78cc-47df-900c-9efb2f16f6ef',
    name: 'Normalize Extracted Official Results',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [2464, 624],
    parameters: {
      jsCode: `
const input = $input.first().json;
const results = Array.isArray(input.extracted_results)
  ? input.extracted_results
  : (typeof input.extracted_results === 'string' ? JSON.parse(input.extracted_results || '[]') : []);

const normalized = results
  .filter((result) => result && result.result_name)
  .map((result) => ({
    ...input,
    result_type: result.result_type || 'government_scheme',
    result_name: result.result_name || result.source_name || 'Official guidance',
    source_name: result.source_name || 'Official Source',
    source_url: result.source_url || '',
    apply_link: result.apply_link || result.source_url || '',
    eligibility_summary: result.eligibility_summary || 'Check the official source page for eligibility details.',
    benefits_summary: result.benefits_summary || 'Official guidance is available on the source page.',
    required_docs: Array.isArray(result.required_docs) ? result.required_docs : [],
    reason_for_match: result.reason_for_match || 'This matches the applicant profile provided in the intake form.',
    application_start_date: result.application_start_date || '',
    application_end_date: result.application_end_date || '',
    application_window_text: result.application_window_text || 'Check the official page for the current cycle.',
    form_name: result.form_name || '',
    form_fill_requirements: Array.isArray(result.form_fill_requirements) ? result.form_fill_requirements : [],
    source_status: result.source_status || 'fetched',
    last_verified_at: result.last_verified_at || new Date().toISOString(),
  }));

if (!normalized.length) {
  return [{
    json: {
      ...input,
      result_type: 'government_scheme',
      result_name: 'Official guidance fallback on myScheme',
      source_name: 'myScheme',
      source_url: 'https://www.myscheme.gov.in/',
      apply_link: 'https://www.myscheme.gov.in/',
      eligibility_summary: 'No source-backed result could be safely extracted from the live official fetch. Continue on the official source and confirm details there.',
      benefits_summary: 'Safe official fallback for continuing discovery.',
      required_docs: [],
      reason_for_match: 'This is a safe fallback because live extraction did not return a reliable opportunity card.',
      application_start_date: '',
      application_end_date: '',
      application_window_text: 'Check the official page for the current cycle.',
      form_name: '',
      form_fill_requirements: [],
      source_status: 'fallback',
      last_verified_at: new Date().toISOString(),
      live_progress_panel: input.live_progress_panel || '',
    },
  }];
}

return normalized.map((result) => ({ json: result }));
`.trim(),
    },
  },
  {
    id: 'c204c127-9b71-4265-b545-a6808b1e69d7',
    name: 'Live Search Progress Form',
    type: 'n8n-nodes-base.formTrigger',
    typeVersion: 2.5,
    position: [256, 1248],
    webhookId: '5a7cf1b3-4d85-49a2-a22b-b96f1b5eae74',
    parameters: {
      formTitle: 'Live Search Progress Form',
      formDescription:
        'Use the same mobile number to view a small live status panel for the latest universal eligibility search. Refresh the form output to see updated agent and source activity.',
      formFields: {
        values: [textField('Mobile Number', true)],
      },
      options: {
        appendAttribution: false,
      },
    },
  },
  {
    id: 'cc46d00f-ed66-40a8-a375-74e283f19ece',
    name: 'Normalize Progress Lookup',
    type: 'n8n-nodes-base.set',
    typeVersion: 3.4,
    position: [480, 1248],
    parameters: {
      assignments: {
        assignments: [
          {
            id: 'npl-1',
            name: 'mobile_number',
            value: "={{ ($json['Mobile Number'] || '').trim() }}",
            type: 'string',
          },
        ],
      },
      includeOtherFields: true,
      options: {},
    },
  },
  {
    id: '3d9593eb-329a-4608-bfe6-571576b7af67',
    name: 'Find Applicant for Progress',
    type: 'n8n-nodes-base.postgres',
    typeVersion: 2.6,
    position: [704, 1248],
    alwaysOutputData: true,
    credentials: findNode('Save Applicant Profile').credentials,
    parameters: {
      operation: 'executeQuery',
      query: "SELECT a.*, c.id AS latest_case_id FROM applicants a LEFT JOIN LATERAL ( SELECT id FROM cases WHERE applicant_id = a.id ORDER BY created_at DESC LIMIT 1 ) c ON TRUE WHERE a.mobile_number = '{{ ($json.mobile_number || '').replace(/'/g, \"''\") }}' ORDER BY a.updated_at DESC NULLS LAST, a.created_at DESC NULLS LAST LIMIT 1",
      options: {},
    },
  },
  {
    id: 'e76db302-c1cd-4e46-a390-69313dd24742',
    name: 'Check Applicant Exists for Progress',
    type: 'n8n-nodes-base.if',
    typeVersion: 2.3,
    position: [928, 1248],
    parameters: {
      conditions: {
        options: {
          caseSensitive: false,
          leftValue: '',
          typeValidation: 'loose',
        },
        conditions: [
          {
            id: 'caep-1',
            leftValue: "={{ $json.id || '' }}",
            rightValue: '',
            operator: {
              type: 'string',
              operation: 'notEmpty',
            },
          },
        ],
        combinator: 'and',
      },
      options: {},
    },
  },
  {
    id: '642c6ec8-27e7-4795-b26b-b40f22111b60',
    name: 'No Applicant Found for Progress',
    type: 'n8n-nodes-base.set',
    typeVersion: 3.4,
    position: [1152, 1376],
    parameters: {
      assignments: {
        assignments: [
          {
            id: 'nafp-1',
            name: 'response_message',
            value: "={{ 'No saved applicant record was found for that mobile number yet. Submit the Universal Eligibility Form first, then use this progress form.' }}",
            type: 'string',
          },
        ],
      },
      includeOtherFields: true,
      options: {},
    },
  },
  {
    id: '6f341831-fb46-4a09-b1ba-e01f40d65529',
    name: 'Load Live Search Progress',
    type: 'n8n-nodes-base.postgres',
    typeVersion: 2.6,
    position: [1152, 1248],
    alwaysOutputData: true,
    credentials: findNode('Save Applicant Profile').credentials,
    parameters: {
      operation: 'executeQuery',
      query: [
        'WITH latest_case AS (',
        "  SELECT '{{ $json.latest_case_id || '' }}'::uuid AS case_id",
        '), progress_rows AS (',
        "  SELECT created_at, 'event'::text AS row_type, event_type AS title, COALESCE(event_summary, '') AS details, COALESCE(source_url, '') AS source_url FROM audit_events WHERE case_id = (SELECT case_id FROM latest_case)",
        '  UNION ALL',
        "  SELECT created_at, 'agent'::text AS row_type, agent_name AS title, COALESCE(summary, '') AS details, '' AS source_url FROM agent_run_logs WHERE case_id = (SELECT case_id FROM latest_case)",
        '  UNION ALL',
        "  SELECT fetched_at AS created_at, 'source'::text AS row_type, source_name || ' [' || fetch_status || ']' AS title, COALESCE(query_used, '') AS details, COALESCE(source_url, '') AS source_url FROM source_fetch_logs WHERE case_id = (SELECT case_id FROM latest_case)",
        '), top_results AS (',
        "  SELECT result_name, source_name, COALESCE(application_window_text, '') AS application_window_text, COALESCE(form_name, '') AS form_name FROM eligibility_search_results WHERE case_id = (SELECT case_id FROM latest_case) ORDER BY score DESC, created_at DESC LIMIT 3",
        ')',
        'SELECT',
        "  '{{ ($json.full_name || '').replace(/'/g, \"''\") }}'::text AS full_name,",
        "  '{{ ($json.mobile_number || '').replace(/'/g, \"''\") }}'::text AS mobile_number,",
        "  '{{ ($json.preferred_language || 'English').replace(/'/g, \"''\") }}'::text AS preferred_language,",
        "  '{{ $json.latest_case_id || '' }}'::text AS latest_case_id,",
        '  COALESCE((SELECT latest_status FROM cases WHERE id = (SELECT case_id FROM latest_case) LIMIT 1), \'\') AS latest_status,',
        '  COALESCE((SELECT latest_search_summary FROM cases WHERE id = (SELECT case_id FROM latest_case) LIMIT 1), \'\') AS latest_search_summary,',
        '  COALESCE((SELECT json_agg(progress_rows ORDER BY created_at DESC) FROM progress_rows), \'[]\'::json) AS progress_rows,',
        '  COALESCE((SELECT json_agg(top_results) FROM top_results), \'[]\'::json) AS top_results;',
      ].join(' '),
      options: {},
    },
  },
  {
    id: '3829107a-a6cf-4daa-813e-66142551782b',
    name: 'Format Live Search Progress Response',
    type: 'n8n-nodes-base.set',
    typeVersion: 3.4,
    position: [1376, 1248],
    parameters: {
      assignments: {
        assignments: [
          {
            id: 'flspr-1',
            name: 'response_message',
            value: `={{ (() => {
              const rows = Array.isArray($json.progress_rows) ? $json.progress_rows : (typeof $json.progress_rows === 'string' ? JSON.parse($json.progress_rows || '[]') : []);
              const results = Array.isArray($json.top_results) ? $json.top_results : (typeof $json.top_results === 'string' ? JSON.parse($json.top_results || '[]') : []);
              const timeline = rows.slice(0, 8).map((row) => '- [' + row.row_type + '] ' + row.title + (row.details ? ': ' + row.details : '')).join('\\n');
              const top = results.length ? results.map((row, index) => (index + 1) + '. ' + row.result_name + ' (' + row.source_name + ')').join('\\n') : 'No ranked results yet.';
              return 'Live Search Status\\nCurrent status: ' + ($json.latest_status || 'waiting') + '\\nSummary: ' + ($json.latest_search_summary || 'No progress recorded yet.') + '\\n\\nWhat the agents are doing\\n' + (timeline || '- No progress rows yet.') + '\\n\\nTop results seen so far\\n' + top;
            })() }}`,
            type: 'string',
          },
        ],
      },
      includeOtherFields: true,
      options: {},
    },
  },
];

for (const node of newNodes) upsertNode(node);

setMainConnection('Create Universal Case Record', [[{ node: 'Prepare Applicant Search Context' }]]);
setMainConnection('Prepare Applicant Search Context', [[{ node: 'Log Universal Search Started' }]]);
setMainConnection('Log Universal Search Started', [[{ node: 'Official Search Planner Agent' }]]);
setMainConnection('Official Search Planner Agent', [[{ node: 'Save Search Planner Log' }]]);
setMainConnection('Save Search Planner Log', [[{ node: 'Route by Search Type' }]]);
setMainConnection('Route by Search Type', [[{ node: 'Search Scholarships' }, { node: 'Search Schemes' }]]);
setMainConnection('Search Scholarships', [[{ node: 'Extract Scholarship Results' }]]);
setMainConnection('Search Schemes', [[{ node: 'Extract Scheme Results' }]]);
setMainConnection('Extract Scholarship Results', [[{ node: 'Save Scholarship Source Fetch Log' }]]);
setMainConnection('Extract Scheme Results', [[{ node: 'Save Scheme Source Fetch Log' }]]);
setMainConnection('Save Scholarship Source Fetch Log', [[{ node: 'Merge Search Results', index: 0 }]]);
setMainConnection('Save Scheme Source Fetch Log', [[{ node: 'Merge Search Results', index: 1 }]]);
setMainConnection('Merge Search Results', [[{ node: 'Aggregate Official Source Bundle' }]]);
setMainConnection('Aggregate Official Source Bundle', [[{ node: 'Official Result Extraction Agent' }]]);
setMainConnection('Official Result Extraction Agent', [[{ node: 'Save Official Extractor Log' }]]);
setMainConnection('Save Official Extractor Log', [[{ node: 'Normalize Extracted Official Results' }]]);
setMainConnection('Normalize Extracted Official Results', [[{ node: 'Score and Rank Results' }]]);

setMainConnection('Live Search Progress Form', [[{ node: 'Normalize Progress Lookup' }]]);
setMainConnection('Normalize Progress Lookup', [[{ node: 'Find Applicant for Progress' }]]);
setMainConnection('Find Applicant for Progress', [[{ node: 'Check Applicant Exists for Progress' }]]);
setMainConnection('Check Applicant Exists for Progress', [[{ node: 'Load Live Search Progress' }], [{ node: 'No Applicant Found for Progress' }]]);
setMainConnection('Load Live Search Progress', [[{ node: 'Format Live Search Progress Response' }]]);

setConnection('Universal Search Memory', 'ai_memory', [[
  { node: 'Official Search Planner Agent' },
  { node: 'Official Result Extraction Agent' },
]]);
setConnection('Eligibility Planner Model', 'ai_languageModel', [[
  { node: 'Search Planner Output Parser' },
  { node: 'Official Search Planner Agent' },
]]);
setConnection('Search Planner Output Parser', 'ai_outputParser', [[
  { node: 'Official Search Planner Agent' },
]]);
setConnection('Official Result Extractor Model', 'ai_languageModel', [[
  { node: 'Official Result Output Parser' },
  { node: 'Official Result Extraction Agent' },
]]);
setConnection('Official Result Output Parser', 'ai_outputParser', [[
  { node: 'Official Result Extraction Agent' },
]]);

fs.writeFileSync(workflowPath, `${JSON.stringify(workflow, null, 2)}\n`);
