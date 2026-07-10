import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { toast } from 'react-toastify'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemoCredentials = () => {
    setForm({
      email: 'admin@caddam.com',
      password: 'admin123'
    })
    toast.info('Demo credentials pre-filled!')
  }

  return (
    <div className="rms-auth-bg" style={{ position: 'relative' }}>
      {/* Decorative Premium Ambient Glow Spots */}
      <div style={{
        position: 'absolute',
        top: '10%',
        left: '15%',
        width: '350px',
        height: '350px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, transparent 70%)',
        filter: 'blur(50px)',
        pointerEvents: 'none',
        zIndex: 1
      }} />
      <div style={{
        position: 'absolute',
        bottom: '15%',
        right: '10%',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(168, 85, 247, 0.15) 0%, transparent 70%)',
        filter: 'blur(60px)',
        pointerEvents: 'none',
        zIndex: 1
      }} />

      <div className="rms-auth-card fade-in" style={{ zIndex: 10, position: 'relative', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
        
        {/* Top Header */}
        <div className="text-center mb-4">
          <div className="rms-auth-logo mb-3">
            <div style={{
              width: 52, height: 52, borderRadius: 16,
              background: 'linear-gradient(135deg, var(--rms-primary), var(--rms-secondary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
              transition: 'transform 0.3s ease'
            }} className="logo-icon-container">
              <i className="bi bi-shield-lock-fill" style={{ color: '#fff', fontSize: '1.6rem' }} />
            </div>
            <span style={{ letterSpacing: '0.08em', fontWeight: 900, fontSize: '1.7rem' }}>
              CADDAM
            </span>
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff', marginBottom: 6, fontFamily: 'Outfit, sans-serif' }}>
            Enterprise Access
          </h1>
          <p style={{ color: 'var(--rms-text-muted)', fontSize: '0.9rem', fontWeight: 500 }}>
            Sign in to manage your hiring pipeline
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} id="login-form">
          <div className="rms-form-group mb-3">
            <label className="rms-label" htmlFor="login-email">Corporate Email</label>
            <div style={{ position: 'relative' }}>
              <i className="bi bi-envelope" style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--rms-text-dim)',
                fontSize: '1.1rem'
              }} />
              <input
                id="login-email"
                name="email"
                type="email"
                className="rms-input"
                placeholder="admin@caddam.com"
                style={{ paddingLeft: '44px' }}
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="rms-form-group mb-4">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <label className="rms-label" htmlFor="login-password" style={{ marginBottom: 0 }}>Password</label>
            </div>
            <div style={{ position: 'relative' }}>
              <i className="bi bi-key" style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--rms-text-dim)',
                fontSize: '1.1rem'
              }} />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="rms-input"
                placeholder="••••••••"
                style={{ paddingLeft: '44px', paddingRight: '48px' }}
                value={form.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--rms-text-dim)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <i className={showPassword ? "bi bi-eye-slash-fill" : "bi bi-eye-fill"} style={{ fontSize: '1.1rem' }} />
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-rms w-100"
            disabled={loading}
            id="login-submit"
            style={{
              width: '100%',
              padding: '15px',
              fontSize: '1rem',
              justifyContent: 'center',
              borderRadius: '12px',
              marginTop: '8px'
            }}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" /> 
                Authenticating...
              </>
            ) : (
              <>
                <i className="bi bi-box-arrow-in-right me-2" /> 
                Enter Portal
              </>
            )}
          </button>
        </form>


        {/* Footer */}
        <div style={{ marginTop: 32, textAlign: 'center' }}>
          <div style={{ width: 40, height: 1, background: 'var(--rms-border)', margin: '0 auto 16px' }} />
          <p style={{ fontSize: '0.7rem', color: 'var(--rms-text-dim)', textTransform: 'uppercase', letterSpacing: '0.15em', fontWeight: 800 }}>
            <i className="bi bi-shield-check me-1" style={{ color: 'var(--rms-accent)' }} /> Secured Management Portal
          </p>
        </div>
      </div>

      {/* Developer Credit — bottom right */}
      <div style={{
        position: 'fixed',
        bottom: 24,
        right: 28,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 14px',
        background: 'rgba(21, 25, 33, 0.75)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(99, 102, 241, 0.2)',
        borderRadius: 10,
        zIndex: 50,
        boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
      }}>
        <i className="bi bi-code-slash" style={{
          fontSize: '0.85rem',
          color: 'var(--rms-primary)',
        }} />
        <span style={{
          fontSize: '0.72rem',
          fontWeight: 600,
          color: 'var(--rms-text-dim)',
          letterSpacing: '0.03em',
          fontFamily: 'Inter, sans-serif',
        }}>
          Developed by{' '}
          <span style={{
            background: 'linear-gradient(90deg, var(--rms-primary), var(--rms-secondary))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontWeight: 800,
            letterSpacing: '0.01em',
          }}>
            CADDAMSS (VIKRAM R)
          </span>
        </span>
      </div>
    </div>
  )
}
