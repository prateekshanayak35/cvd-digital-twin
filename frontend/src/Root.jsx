import { useCallback, useEffect, useState } from 'react'
import Intro from './Intro.jsx'
import Auth from './Auth.jsx'
import App from './App.jsx'
import { clearToken, fetchMe, getToken, saveToken } from './api.js'
import './Auth.css'

export default function Root() {
  const [introDone, setIntroDone] = useState(false)
  const [session, setSession] = useState(null)
  const [checked, setChecked] = useState(() => !getToken())

  // If the user logged in before, check that the saved login is still valid
  useEffect(() => {
    const token = getToken()
    if (!token) return
    fetchMe(token)
      .then((user) => setSession({ token, user }))
      .catch(() => clearToken())
      .finally(() => setChecked(true))
  }, [])

  const finishIntro = useCallback(() => setIntroDone(true), [])

  const handleLoggedIn = (data) => {
    saveToken(data.access_token)
    setSession({ token: data.access_token, user: data.user })
  }

  const handleLogout = () => {
    clearToken()
    setSession(null)
  }

  if (!introDone) {
    return <Intro onDone={finishIntro} />
  }

  if (!checked) {
    return (
      <div className="auth">
        <p className="auth-loading">Loading...</p>
      </div>
    )
  }

  if (!session) {
    return <Auth onLoggedIn={handleLoggedIn} />
  }

  return (
    <>
      <div className="session-bar">
        <span>Signed in as {session.user.name}</span>
        <button type="button" onClick={handleLogout}>
          Log out
        </button>
      </div>
      <App />
    </>
  )
}