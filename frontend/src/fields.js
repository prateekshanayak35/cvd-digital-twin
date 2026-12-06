export const EMPTY_FORM = {
  age: '',
  gender: '2',
  height: '',
  weight: '',
  ap_hi: '',
  ap_lo: '',
  cholesterol: '1',
  gluc: '1',
  smoke: '0',
  alco: '0',
  active: '1',
}

// A high-risk example, handy for demos
export const SAMPLE_FORM = {
  age: '55',
  gender: '1',
  height: '165',
  weight: '85',
  ap_hi: '150',
  ap_lo: '95',
  cholesterol: '3',
  gluc: '1',
  smoke: '1',
  alco: '0',
  active: '0',
}

const LEVELS = [
  ['1', 'Normal'],
  ['2', 'Above normal'],
  ['3', 'Well above normal'],
]

const YES_NO = [
  ['0', 'No'],
  ['1', 'Yes'],
]

export const FIELD_GROUPS = [
  {
    title: 'Basics',
    fields: [
      { name: 'age', label: 'Age (years)', type: 'number', min: 1, max: 120 },
      {
        name: 'gender',
        label: 'Gender',
        type: 'select',
        options: [
          ['2', 'Male'],
          ['1', 'Female'],
        ],
      },
      { name: 'height', label: 'Height (cm)', type: 'number', min: 100, max: 220 },
      { name: 'weight', label: 'Weight (kg)', type: 'number', min: 30, max: 200 },
    ],
  },
  {
    title: 'Blood pressure',
    fields: [
      { name: 'ap_hi', label: 'Systolic (mmHg)', type: 'number', min: 70, max: 250 },
      { name: 'ap_lo', label: 'Diastolic (mmHg)', type: 'number', min: 40, max: 150 },
    ],
  },
  {
    title: 'Health and lifestyle',
    fields: [
      { name: 'cholesterol', label: 'Cholesterol', type: 'select', options: LEVELS },
      { name: 'gluc', label: 'Glucose', type: 'select', options: LEVELS },
      { name: 'smoke', label: 'Smoker', type: 'select', options: YES_NO },
      { name: 'alco', label: 'Alcohol intake', type: 'select', options: YES_NO },
      {
        name: 'active',
        label: 'Physically active',
        type: 'select',
        options: [
          ['1', 'Yes'],
          ['0', 'No'],
        ],
      },
    ],
  },
]

// The form keeps everything as text; the API needs numbers
export function toPatient(form) {
  const patient = {}
  for (const key of Object.keys(form)) {
    patient[key] = Number(form[key])
  }
  return patient
}
