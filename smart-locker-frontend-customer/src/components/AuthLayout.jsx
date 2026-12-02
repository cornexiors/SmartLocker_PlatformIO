import BrandLogo from './BrandLogo.jsx'
import LockerScene from './LockerScene.jsx'

export default function AuthLayout({ children }) {
  return (
    <main className="auth">
      <section className="auth__story" aria-label="Keepeasy">
        <div className="auth__story-inner">
          <BrandLogo />
          <div className="auth__message">
            <p className="eyebrow">Locker &amp; Storage</p>
            <h2>Kelola locker dari satu tempat</h2>
            <p>Atur PIN perangkat, pilih locker, dan kontrol akses dari akun Anda.</p>
          </div>
          <LockerScene />
        </div>
      </section>
      <section className="auth__form-area" aria-label="Form akun">
        {children}
      </section>
    </main>
  )
}
