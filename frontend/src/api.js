const API_URL = 'http://127.0.0.1:8000'
const TOKEN_KEY = 'cvd_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// Turn the server's error details into one readable sentence
function messageFrom(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0]
    const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : ''
    return field ? `${field}: ${first.msg}` : first.msg
  }
  return 'Something went wrong. Please try again.'
}

export async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(messageFrom(data.detail))
    error.status = response.status
    throw error
  }
  return data
}

export const signup = (name, email, password) =>
  request('/signup', { method: 'POST', body: { name, email, password } })

export const login = (email, password) =>
  request('/login', { method: 'POST', body: { email, password } })

export const fetchMe = (token) => request('/me', { token })

// The three risk tools (they need a logged-in user's token)
export const predictRisk = (token, patient) =>
  request('/predict', { method: 'POST', body: patient, token })

export const explainRisk = (token, patient) =>
  request('/explain', { method: 'POST', body: patient, token })

export const findChanges = (token, patient) =>
  request('/counterfactual', { method: 'POST', body: patient, token })
