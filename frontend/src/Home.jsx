import { useCallback, useRef, useState } from 'react'
import MiniHeart from './MiniHeart.jsx'
import PatientForm from './PatientForm.jsx'
import Results from './Results.jsx'
import { explainRisk, findChanges, predictRisk } from './api.js'
import './Home.css'

export default function Home({ token, user, onLogout }) {
  const [run, setRun] = useState(null) // { id, patient, result }
  const [options, setOptions] = useState(null)
  const [busy, setBusy] = useState(false)
  const [optionsBusy, setOptionsBusy] = useState(false)
  const [error, setError] = useState('')
  const latestRun = useRef(0)

  const fail = useCallback(
    (err) => {
      if (err.status === 401) {
        onLogout() // the saved login has expired
        return
      }
      setError(err.message)
    },
    [onLogout],
  )

  const analyse = async (patient) => {
    const id = Date.now()
    latestRun.current = id
    setError('')
    setRun(null)
    setOptions(null)
    setBusy(true)

    try {
      const [risk, explanation] = await Promise.all([
        predictRisk(token, patient),
        explainRisk(token, patient),
      ])
      if (latestRun.current !== id) return
      setRun({ id, patient, result: { risk, explanation } })
    } catch (err) {
      if (latestRun.current === id) fail(err)
      setBusy(false)
      return
    }
    setBusy(false)

    // The what-if suggestions take a little longer, so they arrive after the rest
    setOptionsBusy(true)
    try {
      const found = await findChanges(token, patient)
      if (latestRun.current === id) setOptions(found)
    } catch (err) {
      if (latestRun.current === id) fail(err)
    } finally {
      setOptionsBusy(false)
    }
  }

  return (
    <div className="home">
      <header className="home-header">
        <div className="home-brand">
          <div className="home-heart">
            <MiniHeart />
          </div>
          <h1>Cardiovascular Digital Twin</h1>
        </div>
        <div className="home-user">
          <span>{user.name}</span>
          <button type="button" className="ghost-button" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      <main className="home-grid">
        <section className="panel">
          <PatientForm onSubmit={analyse} busy={busy} />
        </section>

        <section className="panel">
          <h2>Results</h2>
          {busy && <p className="muted">Calculating...</p>}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {!run && !busy && !error && (
            <p className="muted">
              Enter the patient's details (or use the sample patient) and click
              Calculate risk.
            </p>
          )}
          {run && (
            <Results
              key={run.id}
              token={token}
              patient={run.patient}
              result={run.result}
              options={options}
              optionsBusy={optionsBusy}
              onError={fail}
            />
          )}
        </section>
      </main>
    </div>
  )
}
