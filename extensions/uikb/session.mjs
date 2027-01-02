const slot = "uikb-auth-v1"
const expired = () => Error("Session ended. Sign in again.")

// Extension pages share a single rotating refresh token. Serialize token rotation,
// account changes and sign-out so an older tab cannot revive a cleared session.
const lock = (work) => navigator.locks.request(slot, work)
async function storage() {
  const area = chrome.storage.local
  await area.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" })
  return area
}
async function read() {
  return (await (await storage()).get(slot))[slot]
}
export function watchSession(listener) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[slot]) listener(changes[slot].newValue?.id)
  })
}

function validate(project, key) {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(project) || !/^sb_publishable_[\w-]+$/.test(key))
    throw Error("Use a hosted Supabase URL and sb_publishable_ key.")
}
async function send({ project, key, access }, path, method = "GET", data) {
  validate(project, key)
  const headers = { apikey: key }
  if (access) headers.Authorization = "Bearer " + access
  const file = data instanceof Blob
  if (data) headers["Content-Type"] = file ? "image/png" : "application/json"
  return fetch(project + path, {
    method,
    headers,
    redirect: "error",
    cache: "no-store",
    body: file ? data : JSON.stringify(data),
  })
}
function tokens(auth) {
  if (!auth.access_token || !auth.user?.id) throw expired()
  return {
    access: auth.access_token,
    refresh: auth.refresh_token,
    uid: auth.user.id,
    expires: auth.expires_at || Math.floor(Date.now() / 1000) + (auth.expires_in || 3600),
  }
}

export async function authenticate(credentials) {
  let session, remember
  if (credentials) {
    const { project, key, email, password } = credentials
    remember = credentials.remember
    const response = await send({ project, key }, "/auth/v1/token?grant_type=password", "POST", {
      email,
      password,
    })
    if (!response.ok) throw Error("Sign-in failed. Check the project, key and account.")
    session = { project, key, email, id: crypto.randomUUID(), ...tokens(await response.json()) }
  } else {
    session = await read()
    if (!session) return null
    remember = true
  }
  const { uid, id, project, email } = session
  let persisted = remember && !credentials
  credentials = null

  async function forget() {
    if (persisted && (await read())?.id === id) await (await storage()).remove(slot)
    session = null
  }
  async function fresh(rejected) {
    if (!session) throw expired()
    if (persisted) {
      const saved = await read()
      if (saved?.id !== id || saved.uid !== uid || saved.project !== project) throw expired()
      session = saved
    }
    if (session.access !== rejected && session.expires > Date.now() / 1000 + 60) return session
    if (!session.refresh) {
      await forget()
      throw expired()
    }
    const res = await send(
      { project, key: session.key },
      "/auth/v1/token?grant_type=refresh_token",
      "POST",
      { refresh_token: session.refresh }
    )
    if (!res.ok) {
      if ([400, 401, 403].includes(res.status)) {
        await forget()
        throw expired()
      }
      throw Error("Session refresh unavailable. Try again shortly.")
    }
    const next = tokens(await res.json())
    if (next.uid !== uid || !next.refresh) {
      await forget()
      throw expired()
    }
    session = { ...session, ...next }
    if (persisted) await (await storage()).set({ [slot]: session })
    return session
  }
  async function request(...args) {
    let auth = await lock(() => fresh())
    let response = await send(auth, ...args)
    if (response.status === 401) {
      auth = await lock(() => fresh(auth.access))
      response = await send(auth, ...args)
    }
    if (!response.ok) {
      if (response.status === 401) {
        await lock(forget)
        throw expired()
      }
      throw Error(
        response.status === 409
          ? "This version already exists."
          : `Supabase request failed (${response.status}). Check access and project setup.`
      )
    }
    return response
  }
  const member = await (
    await request("/rest/v1/uikb_members?select=user_id&user_id=eq." + uid)
  ).json()
  if (!member.length) {
    await lock(forget)
    throw Error("This account is not a UIKB member.")
  }
  if (remember && !persisted) {
    if (!session.refresh) throw expired()
    await lock(async () => {
      await (await storage()).set({ [slot]: session })
      persisted = true
    })
  }
  async function logout() {
    let auth
    try {
      auth = await lock(() => fresh())
    } finally {
      await lock(forget)
    }
    const res = await send(auth, "/auth/v1/logout?scope=local", "POST")
    if (!res.ok) throw Error("Signed out here. Supabase did not confirm revocation.")
  }
  return { project, email, uid, id, request, logout }
}
