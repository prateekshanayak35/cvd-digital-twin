// Turns the model's numbers into plain English.

const LEVELS = { 1: 'normal', 2: 'above normal', 3: 'well above normal' }

function num(value) {
  const n = Number(value)
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export const FEATURE_INFO = {
  age_years: { name: 'Age', show: (v) => `${num(v)} years` },
  gender: { name: 'Gender', show: (v) => (Number(v) === 2 ? 'male' : 'female') },
  height: { name: 'Height', show: (v) => `${num(v)} cm` },
  weight: { name: 'Weight', show: (v) => `${num(v)} kg` },
  ap_hi: { name: 'Systolic blood pressure', show: (v) => `${num(v)} mmHg` },
  ap_lo: { name: 'Diastolic blood pressure', show: (v) => `${num(v)} mmHg` },
  cholesterol: { name: 'Cholesterol', show: (v) => LEVELS[Number(v)] },
  gluc: { name: 'Glucose', show: (v) => LEVELS[Number(v)] },
  smoke: { name: 'Smoking', show: (v) => (Number(v) === 1 ? 'smoker' : 'non-smoker') },
  alco: {
    name: 'Alcohol intake',
    show: (v) => (Number(v) === 1 ? 'drinks alcohol' : 'no alcohol'),
  },
  active: {
    name: 'Physical activity',
    show: (v) => (Number(v) === 1 ? 'active' : 'not active'),
  },
}

// One sentence about one factor, with the number of risk points
export function describeFactor(factor) {
  const info = FEATURE_INFO[factor.feature]
  const size = Math.abs(factor.impact)
  const what = `${info.name} (${info.show(factor.value)})`

  if (size < 0.5) {
    return `${what} has almost no effect on this estimate.`
  }

  const verb = factor.impact > 0 ? 'raises' : 'lowers'
  let text = `${what} ${verb} the estimate by ${size.toFixed(1)} points.`
  if ((factor.feature === 'smoke' || factor.feature === 'alco') && factor.impact < 0) {
    text += ' This data is self-reported, so do not read this as a health benefit.'
  }
  return text
}

// The opening summary above the results
export function headline(risk, explanation) {
  const top = explanation.factors[0]
  const info = FEATURE_INFO[top.feature]
  const verb = top.impact > 0 ? 'raises' : 'lowers'
  return (
    `The model estimates a ${risk.risk_percent.toFixed(1)}% risk score, compared with an average of ` +
    `${explanation.average_risk_percent.toFixed(1)}% across the training data. The biggest factor is ` +
    `${info.name.toLowerCase()} (${info.show(top.value)}), which ${verb} the estimate by ` +
    `${Math.abs(top.impact).toFixed(1)} points.`
  )
}

// One suggested change, as a sentence
export function describeChange(change) {
  const info = FEATURE_INFO[change.feature]
  const from = info.show(change.from)
  const to = info.show(change.to)
  switch (change.feature) {
    case 'ap_hi':
      return `Lower systolic blood pressure from ${from} to ${to}`
    case 'ap_lo':
      return `Lower diastolic blood pressure from ${from} to ${to}`
    case 'weight':
      return `Reduce weight from ${from} to ${to}`
    case 'cholesterol':
      return `Bring cholesterol from ${from} to ${to}`
    case 'gluc':
      return `Bring glucose from ${from} to ${to}`
    case 'smoke':
      return 'Stop smoking'
    case 'alco':
      return 'Stop drinking alcohol'
    case 'active':
      return 'Become physically active'
    default:
      return `${info.name}: ${from} to ${to}`
  }
}

// Turn a suggested option into slider values
export function changesToValues(option) {
  return Object.fromEntries(option.changes.map((c) => [c.feature, c.to]))
}
