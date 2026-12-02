import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  claimLocker, clearSession, getCommand, getLockers, getMe, getProfile,
  getTokenExpiry, releaseLocker, extendLocker, finishLocker, sendLockerCommand,
  getForgottenLockers, resolveForgottenLocker, setDeviceCredentials,
  requestRfidRegistrationOtp,
} from '../services/api.js'
import LockerCard from '../components/LockerCard.jsx'
import StatusItem from '../components/StatusItem.jsx'
import BrandLogo from '../components/BrandLogo.jsx'

const REFRESH_MS = 5000        // refresh status locker berkala
const POLL_MS = 1500           // polling status command
const POLL_TIMEOUT_MS = 30000  // batas aman polling
const FINAL_STATUSES = ['ACKNOWLEDGED', 'FAILED', 'TIMED_OUT', 'MANUAL_READY']

const COMMAND_STATUS = {
  PENDING: { text: 'Menunggu konfirmasi perangkat…', tone: 'pending' },
  ACKNOWLEDGED: { text: 'Perangkat sudah mengonfirmasi perintah.', tone: 'ok' },
  FAILED: { text: 'Perangkat menolak perintah.', tone: 'bad' },
  TIMED_OUT: { text: 'Waktu habis, perangkat tidak merespons.', tone: 'bad' },
  MANUAL_READY: { text: 'Perangkat tidak merespons, locker siap dibuka manual.', tone: 'warn' },
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Pesan untuk user biasa: tanpa detail internal backend.
function friendlyError(err) {
  if (err.status === 0) return 'Tidak dapat terhubung ke layanan. Periksa koneksi Anda lalu coba lagi.'
  if (err.status >= 500) return 'Terjadi gangguan pada layanan. Coba lagi beberapa saat lagi.'
  return err.message
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const alive = useRef(true)
  const rfidOtpTimer = useRef(null)
  const [profile, setProfile] = useState(getProfile)
  const [overview, setOverview] = useState(null)
  const [loadError, setLoadError] = useState(null) // { detail, friendly }
  const [updatedAt, setUpdatedAt] = useState(null)
  const [ops, setOps] = useState({}) // { [lockerId]: { busy, result } }
  const [forgotten, setForgotten] = useState([])
  const [devicePin, setDevicePin] = useState('')
  const [credentialBusy, setCredentialBusy] = useState(false)
  const [credentialResult, setCredentialResult] = useState(null)
  const [rfidOtpBusy, setRfidOtpBusy] = useState(false)
  const [rfidOtpResult, setRfidOtpResult] = useState(null)

  const logout = useCallback(() => {
    clearSession()
    navigate('/login', { replace: true })
  }, [navigate])

  const refresh = useCallback(async () => {
    try {
      const data = await getLockers()
      if (!alive.current) return
      setOverview(data)
      setLoadError(null)
      setUpdatedAt(new Date())
    } catch (err) {
      if (!alive.current) return
      if (err.status === 401) return logout()
      setLoadError({ detail: err.message, friendly: friendlyError(err) })
    }
  }, [logout])

  const refreshForgotten = useCallback(async () => {
    if (profile?.role !== 'admin') return
    try {
      const data = await getForgottenLockers()
      if (alive.current) setForgotten(data.lockers ?? [])
    } catch (err) {
      if (err.status === 401) logout()
    }
  }, [profile?.role, logout])

  // Profil (GET /me) + refresh locker awal dan berkala
  useEffect(() => {
    alive.current = true
    getMe()
      .then((me) => alive.current && setProfile(me))
      .catch((err) => {
        if (!alive.current) return
        if (err.status === 401) return logout()
        setLoadError({ detail: err.message, friendly: friendlyError(err) })
      })
    refresh()
    refreshForgotten()
    const id = setInterval(refresh, REFRESH_MS)
    const forgottenId = setInterval(refreshForgotten, REFRESH_MS)
    return () => {
      alive.current = false
      clearInterval(id)
      clearInterval(forgottenId)
    }
  }, [refresh, refreshForgotten, logout])

  // Logout otomatis saat token kedaluwarsa
  useEffect(() => {
    const exp = getTokenExpiry()
    if (!exp) return
    const id = setTimeout(logout, Math.max(exp - Date.now(), 0))
    return () => clearTimeout(id)
  }, [logout])

  useEffect(() => () => clearTimeout(rfidOtpTimer.current), [])

  const patch = (lockerId, values) =>
    setOps((o) => ({ ...o, [lockerId]: { ...o[lockerId], ...values } }))

  /* ---------- Claim ---------- */
  async function handleClaim(locker) {
    const id = locker.locker_id
    if (ops[id]?.busy) return
    if (!profile?.device_credentials_configured) {
      patch(id, { busy: null, result: { title: 'Atur PIN perangkat', text: 'Simpan PIN pada bagian PIN perangkat sebelum memakai locker.', tone: 'warn' } })
      return
    }
    patch(id, { busy: 'CLAIM', result: null })
    try {
      await claimLocker(id)
      if (!alive.current) return
      patch(id, { busy: null, result: { title: 'Pakai locker', text: 'Locker berhasil dipakai. Sekarang Anda bisa mengontrolnya.', tone: 'ok' } })
      await refresh()
    } catch (err) {
      if (!alive.current) return
      if (err.status === 401) return logout()
      const text = err.status === 409 ? 'Locker baru saja dipakai user lain.' : friendlyError(err)
      patch(id, { busy: null, result: { title: 'Pakai locker gagal', text, tone: 'bad' } })
      if (err.status === 409) refresh()
    }
  }

  async function handleCredentialsSubmit(event) {
    event.preventDefault()
    if (credentialBusy) return
    setCredentialBusy(true)
    setCredentialResult(null)
    try {
      const me = await setDeviceCredentials(devicePin)
      if (!alive.current) return
      setProfile(me)
      setDevicePin('')
      setCredentialResult({ tone: 'ok', text: 'PIN perangkat tersimpan.' })
    } catch (err) {
      if (!alive.current) return
      if (err.status === 401) return logout()
      setCredentialResult({ tone: 'bad', text: friendlyError(err) })
    } finally {
      if (alive.current) setCredentialBusy(false)
    }
  }

  async function handleRfidOtpRequest() {
    if (rfidOtpBusy) return
    clearTimeout(rfidOtpTimer.current)
    setRfidOtpBusy(true)
    setRfidOtpResult(null)
    try {
      const result = await requestRfidRegistrationOtp()
      if (!alive.current) return
      if (!/^\d{8}$/.test(result?.otp) || !Number.isFinite(result?.expires_in) || result.expires_in <= 0) {
        throw new Error('Respons OTP tidak valid dari server.')
      }
      setRfidOtpResult({
        tone: 'ok',
        text: 'Masukkan kode ini pada menu D perangkat, lalu tap kartu RFID. Kode hanya ditampilkan di sini dan berlaku 5 menit.',
        otp: result.otp,
      })
      rfidOtpTimer.current = setTimeout(() => {
        setRfidOtpResult({
          tone: 'warn',
          text: 'OTP kedaluwarsa. Minta kode baru jika belum memasukkannya di perangkat.',
        })
      }, result.expires_in * 1000)
    } catch (err) {
      if (!alive.current) return
      if (err.status === 401) return logout()
      const text = err.status === 503
        ? 'Backend belum melihat ESP32 online melalui MQTT. Periksa koneksi Wi-Fi dan MQTT perangkat, lalu coba lagi setelah status perangkat online.'
        : friendlyError(err)
      setRfidOtpResult({ tone: 'bad', text })
    } finally {
      if (alive.current) setRfidOtpBusy(false)
    }
  }

  async function handleProfileRefresh() {
    try {
      const me = await getMe()
      if (alive.current) setProfile(me)
    } catch (err) {
      if (!alive.current) return
      if (err.status === 401) return logout()
      setRfidOtpResult({ tone: 'bad', text: friendlyError(err) })
    }
  }

  /* ---------- Release ---------- */
  async function handleRelease(locker) {
    const id = locker.locker_id
    if (ops[id]?.busy) return
    const who = locker.owner?.username ? ` milik ${locker.owner.username}` : ''
    if (!window.confirm(`Lepas ${id}${who}? Locker akan kembali tersedia untuk user lain.`)) return

    patch(id, { busy: 'RELEASE', result: null })
    try {
      await releaseLocker(id)
      if (!alive.current) return
      patch(id, { busy: null, result: { title: 'Lepas locker', text: 'Locker berhasil dilepas dan kini tersedia.', tone: 'ok' } })
      await refresh()
    } catch (err) {
      if (!alive.current) return
      if (err.status === 401) return logout()
      const text = err.status === 403
        ? 'Anda bukan pemilik locker ini. Hanya pemilik atau admin yang dapat melepasnya.'
        : friendlyError(err)
      patch(id, { busy: null, result: { title: 'Lepas locker gagal', text, tone: 'bad' } })
      refresh()
    }
  }

  async function handleCycleDecision(locker, decision) {
    const id = locker.locker_id
    if (ops[id]?.busy) return

    const action = decision === 'EXTEND' ? extendLocker : finishLocker
    patch(id, { busy: decision, result: null })
    try {
      await action(id)
      if (!alive.current) return
      patch(id, {
        busy: null,
        result: {
          title: decision === 'EXTEND' ? 'Cycle diperpanjang' : 'Sesi selesai',
          text: decision === 'EXTEND'
            ? 'Cycle berikutnya siap. Masukkan barang lalu tekan LOCK.'
            : 'Locker selesai digunakan dan kini tersedia.',
          tone: 'ok',
        },
      })
      await refresh()
    } catch (err) {
      if (!alive.current) return
      if (err.status === 401) return logout()
      patch(id, {
        busy: null,
        result: {
          title: decision === 'EXTEND' ? 'Extend gagal' : 'Finish gagal',
          text: friendlyError(err),
          tone: 'bad',
        },
      })
      refresh()
    }
  }

  async function handleResolve(locker) {
    if (!window.confirm(`Tandai ${locker.locker_id} sudah diperiksa dan lepaskan locker?`)) return
    patch(locker.locker_id, { busy: 'RESOLVE' })
    try {
      await resolveForgottenLocker(locker.locker_id)
      patch(locker.locker_id, { busy: null })
      await Promise.all([refresh(), refreshForgotten()])
    } catch (err) {
      if (err.status === 401) return logout()
      patch(locker.locker_id, { busy: null, result: { title: 'Penyelesaian gagal', text: friendlyError(err), tone: 'bad' } })
    }
  }

  /* ---------- Command ---------- */
  async function pollCommand(lockerId, commandId, action) {
    const startedAt = Date.now()
    while (alive.current) {
      await sleep(POLL_MS)
      if (!alive.current) return
      const cmd = await getCommand(commandId)
      if (!alive.current) return
      const info = COMMAND_STATUS[cmd.status] ?? { text: String(cmd.status), tone: 'pending' }
      const finished = FINAL_STATUSES.includes(cmd.status)
      patch(lockerId, {
        busy: finished ? null : action,
        result: { title: `Perintah ${action}`, text: info.text, tone: info.tone, commandId },
      })
      if (finished) return refresh()
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        patch(lockerId, {
          busy: null,
          result: { title: `Perintah ${action}`, text: 'Belum ada respons dalam 30 detik. Cek status locker.', tone: 'warn', commandId },
        })
        return
      }
    }
  }

  async function handleCommand(lockerId, action) {
    if (ops[lockerId]?.busy) return
    patch(lockerId, { busy: action, result: null })
    let commandId = null
    try {
      const res = await sendLockerCommand(lockerId, action)
      commandId = res.command_id
      if (!alive.current) return
      const info = COMMAND_STATUS[res.status] ?? COMMAND_STATUS.PENDING
      patch(lockerId, { result: { title: `Perintah ${action}`, text: info.text, tone: info.tone, commandId } })
      await pollCommand(lockerId, commandId, action)
    } catch (err) {
      if (!alive.current) return
      if (err.status === 401) return logout()
      const text = err.status === 403 ? 'Anda tidak memiliki akses ke locker ini.' : friendlyError(err)
      // busy selalu dilepas agar tombol tidak stuck
      patch(lockerId, { busy: null, result: { title: `Perintah ${action} gagal`, text, tone: 'bad', commandId } })
      refresh()
    }
  }

  const isAdmin = profile?.role === 'admin'
  const myLockers = overview?.lockers.filter((locker) => locker.owner?.user_id === profile?.user_id) ?? []
  const hasLocker = myLockers.length > 0
  const viewer = { userId: profile?.user_id, isAdmin, hasLocker, serverNow: overview?.serverNow }
  const loading = !overview && !loadError
  const ready = Boolean(overview && profile)
  const availableLockers = overview?.lockers.filter((locker) => locker.availability === 'AVAILABLE') ?? []
  const adminLockers = isAdmin ? overview?.lockers ?? [] : []

  return (
    <div className="app">
      <header className="nav">
        <div className="nav__inner">
          <div className="nav__brand">
            <BrandLogo compact />
          </div>
          <div className="nav__right">
            {profile && (
              <span className="nav__user">
                <span className="avatar" aria-hidden="true">{profile.username.slice(0, 1).toUpperCase()}</span>
                <span className="nav__name">{profile.username}</span>
                {isAdmin && <span className="tag tag--admin">Admin</span>}
              </span>
            )}
            <button className="btn btn--ghost" onClick={logout}>Keluar</button>
          </div>
        </div>
      </header>

      <main className="content">
        <div className="page-head">
          <h1>{isAdmin ? 'Status locker' : 'Kelola locker'}</h1>
          <p>
            {isAdmin
              ? 'Pantau status sistem dan kontrol semua locker.'
              : 'Pilih locker yang tersedia atau kelola locker milik Anda.'}
          </p>
        </div>

        {loadError && (
          <div className="alert alert--error alert--row" role="alert">
            <span>{overview ? 'Gagal memperbarui data: ' : 'Tidak dapat memuat data: '}{isAdmin ? loadError.detail : loadError.friendly}</span>
            <button className="btn btn--small" onClick={refresh}>Coba lagi</button>
          </div>
        )}

        {!isAdmin && (
          <section className="credentials" aria-labelledby="device-credentials-title">
            <div>
              <h2 id="device-credentials-title">PIN perangkat</h2>
              <p>
                PIN diperlukan untuk memakai locker dan disimpan sebagai hash.
                {profile?.device_credentials_configured
                  ? ' PIN sudah diatur.'
                  : ' Atur PIN sebelum mengambil locker.'}
                {' '}RFID {profile?.device_rfid_configured ? 'sudah terdaftar.' : 'belum terdaftar.'}
              </p>
            </div>
            <form onSubmit={handleCredentialsSubmit}>
              <div className="field">
                <label htmlFor="device-pin">PIN baru (4–8 digit)</label>
                <input
                  id="device-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={8}
                  pattern="[0-9]{4,8}"
                  value={devicePin}
                  onChange={(event) => setDevicePin(event.target.value.replace(/\D/g, '').slice(0, 8))}
                  required
                />
              </div>
              <button className="btn btn--primary" disabled={credentialBusy || devicePin.length < 4}>
                {credentialBusy ? 'Menyimpan…' : 'Simpan PIN perangkat'}
              </button>
              {credentialResult && (
                <p className={`credentials__result credentials__result--${credentialResult.tone}`} role="status">
                  {credentialResult.text}
                </p>
              )}
              <button
                type="button"
                className="btn btn--secondary"
                disabled={!profile?.device_credentials_configured || rfidOtpBusy}
                onClick={handleRfidOtpRequest}
              >
                {rfidOtpBusy ? 'Mengirim OTP…' : 'Daftarkan kartu RFID'}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={handleProfileRefresh}
              >
                Perbarui status RFID
              </button>
              {rfidOtpResult && (
                <p className={`credentials__result credentials__result--${rfidOtpResult.tone}`} role="status">
                  {rfidOtpResult.text}
                  {rfidOtpResult.otp && <><br /><strong>Kode OTP: {rfidOtpResult.otp}</strong></>}
                </p>
              )}
            </form>
          </section>
        )}

        {isAdmin && (
          <section className="system" aria-label="Status sistem">
            <StatusItem
              label="Backend"
              value={loading ? 'Memuat…' : loadError ? 'Tidak terjangkau' : 'Terhubung'}
              tone={loading ? 'idle' : loadError ? 'bad' : 'ok'}
            />
            <StatusItem
              label="MQTT"
              value={overview?.mqttConnected === undefined ? '—' : overview.mqttConnected ? 'Terhubung' : 'Terputus'}
              tone={overview?.mqttConnected === undefined ? 'idle' : overview.mqttConnected ? 'ok' : 'bad'}
            />
            <StatusItem
              label="Device ESP32"
              value={overview?.deviceOnline === undefined ? '—' : overview.deviceOnline ? 'Online' : 'Offline'}
              tone={overview?.deviceOnline === undefined ? 'idle' : overview.deviceOnline ? 'ok' : 'bad'}
            />
          </section>
        )}

        {ready && overview.lockers.length === 0 && (
          <p className="empty">Belum ada locker yang tersedia.</p>
        )}

        {!isAdmin && <h2 className="section-title">Locker milik Anda</h2>}
        {!isAdmin && myLockers.length === 0 && ready && <p className="empty empty--compact">Belum ada locker yang Anda gunakan.</p>}
        <section className="grid" aria-label={isAdmin ? 'Daftar locker' : 'Locker milik Anda'}>
          {!ready && !loadError && (
            <>
              <div className="card skeleton" aria-hidden="true" />
              <div className="card skeleton" aria-hidden="true" />
            </>
          )}
          {ready && (isAdmin ? adminLockers : myLockers).map((locker) => (
            <LockerCard
              key={locker.locker_id}
              locker={locker}
              viewer={viewer}
              op={ops[locker.locker_id]}
              onClaim={handleClaim}
              onRelease={handleRelease}
              onCycleDecision={handleCycleDecision}
              onCommand={handleCommand}
            />
          ))}
        </section>
        {!isAdmin && <h2 className="section-title">Locker tersedia</h2>}
        {!isAdmin && <section className="grid" aria-label="Locker tersedia">
          {ready && availableLockers.map((locker) => (
            <LockerCard key={locker.locker_id} locker={locker} viewer={viewer} op={ops[locker.locker_id]} onClaim={handleClaim} onRelease={handleRelease} onCycleDecision={handleCycleDecision} onCommand={handleCommand} />
          ))}
        </section>}
        {isAdmin && <section className="forgotten" aria-label="Forgotten Lockers">
          <div className="section-title-row"><h2 className="section-title">Forgotten Lockers</h2><span className="tag tag--admin">{forgotten.length}</span></div>
          {forgotten.length === 0 ? <p className="empty empty--compact">Tidak ada locker yang menunggu pemeriksaan.</p> : forgotten.map((locker) => (
            <div className="forgotten__item" key={locker.locker_id}>
              <div><strong>{locker.locker_id}</strong><span>{locker.owner?.username} · batas {new Date(locker.owner.deadline_at * 1000).toLocaleString('id-ID')}</span></div>
              <button className="btn btn--primary" disabled={ops[locker.locker_id]?.busy} onClick={() => handleResolve(locker)}>Tandai diperiksa &amp; lepas</button>
            </div>
          ))}
        </section>}
      </main>
    </div>
  )
}
