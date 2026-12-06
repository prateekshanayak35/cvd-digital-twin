import { useState } from 'react'
import { EMPTY_FORM, FIELD_GROUPS, SAMPLE_FORM, toPatient } from './fields.js'

export default function PatientForm({ onSubmit, busy }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const patient = toPatient(form)
    if (patient.ap_hi <= patient.ap_lo) {
      setError('Systolic blood pressure must be higher than diastolic.')
      return
    }
    setError('')
    onSubmit(patient)
  }

  return (
    <form className="patient-form" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <h2>Patient details</h2>
        <button
          type="button"
          className="link-button"
          onClick={() => setForm(SAMPLE_FORM)}
        >
          Use sample patient
        </button>
      </div>

      {FIELD_GROUPS.map((group) => (
        <fieldset key={group.title}>
          <legend>{group.title}</legend>
          <div className="form-grid">
            {group.fields.map((field) => (
              <div className="form-field" key={field.name}>
                <label htmlFor={`field-${field.name}`}>{field.label}</label>
                {field.type === 'select' ? (
                  <select
                    id={`field-${field.name}`}
                    name={field.name}
                    value={form[field.name]}
                    onChange={handleChange}
                  >
                    {field.options.map(([value, text]) => (
                      <option key={value} value={value}>
                        {text}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`field-${field.name}`}
                    type="number"
                    step="any"
                    name={field.name}
                    min={field.min}
                    max={field.max}
                    value={form[field.name]}
                    onChange={handleChange}
                    required
                  />
                )}
              </div>
            ))}
          </div>
        </fieldset>
      ))}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="primary-button" disabled={busy}>
        {busy ? 'Calculating...' : 'Calculate risk'}
      </button>
    </form>
  )
}
