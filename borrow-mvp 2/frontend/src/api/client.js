const BASE = '/api'

export function getToken() {
  return localStorage.getItem('borrow_token')
}
export function setToken(t) { localStorage.setItem('borrow_token', t) }
export function clearToken() { localStorage.removeItem('borrow_token') }

async function request(method, path, data, isFormData = false) {
  const headers = {}
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (!isFormData && data) headers['Content-Type'] = 'application/json'

  const res = await fetch(BASE + path, {
    method,
    headers,
    body: isFormData ? data : (data ? JSON.stringify(data) : undefined)
  })

  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || `Fehler ${res.status}`)
  return json
}

export const api = {
  get:    (path)       => request('GET',    path),
  post:   (path, data) => request('POST',   path, data),
  patch:  (path, data) => request('PATCH',  path, data),
  delete: (path)       => request('DELETE', path),
  upload: (path, fd)   => request('POST',   path, fd, true),
}
