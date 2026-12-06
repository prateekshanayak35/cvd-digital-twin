import { useEffect, useState } from 'react'
import RiskGauge from './RiskGauge.jsx'
import { explainRisk, findChanges, predictRisk } from './api.js'
import {
  changesToValues,
  describeChange,
  describeFactor,
  FEATURE_INFO,
  headline,
} from './explain.js'

// The things a patient could realistically change
const CHANGEABLE = ['ap_hi', 'ap_lo', 'weight', 'cholesterol', 'gluc', 'smoke', 'alco', 'active']

function pickChangeable(patient) {
  const values = {}
  for (const key of CHANGEABLE) {
    values[key] = patient[key]
  }
  return values
}

function Slider({ name, label, min, max, step = 1, values, onChange }) {
  const id = `slider-${name}`
  return (
    <div className="slider">
      <div className="slider-top">
        <label htmlFor={id}>{label}</label>
        <span>{FEATURE_INFO[name].show(values[name])}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={values[name]}
        onChange={(e) => onChange(name, Number(e.target.value))}
      />
    </div>
  )
}

function Toggle({ name, label, values, onChange }) {
  return (
    <label className="toggle">
      <input
        type="checkbox"
        checked={values[name] === 1}
        onChange={(e) => onChange(name, e.target.checked ? 1 : 0)}
      />
      <span>{label}</span>
    </label>
  )
}

function FactorBars({ factors }) {
  const shown = factors.filter((f) => Math.abs(f.impact) >= 0.3).slice(0, 8)
  const biggest = Math.max(...shown.map((f) => Math.abs(f.impact)), 1)

  return (
    <div className="bars">
      {shown.map((f) => {
        const rising = f.impact > 0
        const width = `${(Math.abs(f.impact) / biggest) * 50}%`
        return (
          <div className="bar-row" key={f.feature}>
            <span className="bar-label">{FEATURE_INFO[f.feature].name}</span>
            <div className="bar-track">
              <div
                className={rising ? 'bar up' : 'bar down'}
                style={rising ? { left: '50%', width } : { right: '50%', width }}
              />
            </div>
            <span className="bar-value">
              {rising ? '+' : '-'}
              {Math.abs(f.impact).toFixed(1)}
            </span>
          </div>
        )
      })}
      <div className="bar-legend">
        <span>lowers risk</span>
        <span>raises risk</span>
      </div>
    </div>
  )
}

export default function Results({ token, patient, result, options, optionsBusy, onError }) {
  const [values, setValues] = useState(() => pickChangeable(patient))
  const [scenario, setScenario] = useState(null) // the full results for the slider values

  const changed = CHANGEABLE.some((key) => values[key] !== patient[key])
  const badPressure = values.ap_hi <= values.ap_lo
  const active = changed && !badPressure // the sliders differ from the original patient
  const valuesKey = JSON.stringify(values)

  // A moment after a slider stops moving, work everything out again for the new values:
  // the risk, the explanation and the suggested changes
  useEffect(() => {
    if (!active) return undefined
    let cancelled = false

    const timer = setTimeout(async () => {
      const scenarioPatient = { ...patient, ...values }
      try {
        const [risk, explanation] = await Promise.all([
          predictRisk(token, scenarioPatient),
          explainRisk(token, scenarioPatient),
        ])
        if (cancelled) return
        setScenario({ key: valuesKey, risk, explanation, options: null, optionsBusy: true })

        let found
        try {
          found = await findChanges(token, scenarioPatient)
        } catch (err) {
          if (err.status === 401) throw err
          found = { message: 'Could not search for changes right now.', options: [] }
        }
        if (cancelled) return
        setScenario((current) =>
          current && current.key === valuesKey
            ? { ...current, options: found, optionsBusy: false }
            : current,
        )
      } catch (err) {
        if (!cancelled) onError(err)
      }
    }, 400)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [valuesKey, active, patient, token]) // eslint-disable-line react-hooks/exhaustive-deps

  const update = (name, value) => setValues({ ...values, [name]: value })

  const fresh = active && scenario !== null && scenario.key === valuesKey
  const updating = active && !fresh

  // What is shown below: the slider scenario once it is ready, otherwise the original patient
  const view =
    active && scenario !== null
      ? scenario
      : { risk: result.risk, explanation: result.explanation, options, optionsBusy }

  const delta = view.risk.risk_percent - result.risk.risk_percent
  const topFactors = view.explanation.factors.filter((f) => Math.abs(f.impact) >= 0.5).slice(0, 5)

  return (
    <div className="results">
      <RiskGauge percent={view.risk.risk_percent} level={view.risk.risk_level} />
      <p className="headline">{headline(view.risk, view.explanation)}</p>

      <section className="results-block">
        <div className="panel-heading">
          <h3>What if...</h3>
          <button
            type="button"
            className="link-button"
            onClick={() => setValues(pickChangeable(patient))}
          >
            Reset
          </button>
        </div>
        <p className="muted small">
          Move the sliders. The risk, the explanation and the suggested changes below all update.
        </p>

        <div className="controls">
          <Slider name="ap_hi" label="Systolic BP" min={70} max={250} values={values} onChange={update} />
          <Slider name="ap_lo" label="Diastolic BP" min={40} max={150} values={values} onChange={update} />
          <Slider name="weight" label="Weight" min={30} max={200} step={0.5} values={values} onChange={update} />
          <Slider name="cholesterol" label="Cholesterol" min={1} max={3} values={values} onChange={update} />
          <Slider name="gluc" label="Glucose" min={1} max={3} values={values} onChange={update} />
          <div className="toggles">
            <Toggle name="smoke" label="Smoker" values={values} onChange={update} />
            <Toggle name="alco" label="Alcohol" values={values} onChange={update} />
            <Toggle name="active" label="Physically active" values={values} onChange={update} />
          </div>
        </div>

        {badPressure && (
          <p className="form-error">Systolic pressure must stay higher than diastolic.</p>
        )}
        {!badPressure && !changed && <p className="muted small">Nothing changed yet.</p>}
        {active && (
          <div className="adjusted">
            {updating ? (
              <span>Updating...</span>
            ) : (
              <>
                <span>Original {result.risk.risk_percent.toFixed(1)}% to</span>
                <strong>{view.risk.risk_percent.toFixed(1)}%</strong>
                <span className="chip">{view.risk.risk_level}</span>
                <span className={delta <= 0 ? 'good' : 'bad'}>
                  {delta <= 0 ? '-' : '+'}
                  {Math.abs(delta).toFixed(1)} points
                </span>
              </>
            )}
          </div>
        )}
      </section>

      <div style={{ opacity: updating ? 0.55 : 1, transition: 'opacity 0.2s' }}>
        <section className="results-block">
          <h3>Why this estimate</h3>
          <FactorBars factors={view.explanation.factors} />
          <ul className="plain-list">
            {topFactors.map((f) => (
              <li key={f.feature}>{describeFactor(f)}</li>
            ))}
          </ul>
        </section>

        <section className="results-block">
          <h3>Changes that could lower the risk</h3>
          {view.optionsBusy && (
            <p className="muted small">Searching for realistic changes...</p>
          )}
          {view.options && view.options.message && (
            <p className="muted small">{view.options.message}</p>
          )}
          {view.options &&
            view.options.options.map((option, index) => (
              <article className="option" key={index}>
                <div className="option-top">
                  <strong>Option {index + 1}</strong>
                  <span>
                    {view.risk.risk_percent.toFixed(1)}% to {option.new_risk_percent.toFixed(1)}%
                  </span>
                </div>
                <ul>
                  {option.changes.map((change) => (
                    <li key={change.feature}>{describeChange(change)}</li>
                  ))}
                </ul>
                <div className="option-bottom">
                  <span className="good">-{option.reduction_points.toFixed(1)} points</span>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setValues({ ...values, ...changesToValues(option) })}
                  >
                    Try in sliders
                  </button>
                </div>
              </article>
            ))}
        </section>
      </div>

      <p className="disclaimer">
        Educational prototype. The model was trained on a public dataset of about 69,000 patients
        and is right about 74% of the time on unseen data. It is not a medical device and does not
        replace advice from a doctor.
      </p>
    </div>
  )
}
