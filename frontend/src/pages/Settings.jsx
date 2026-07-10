import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { toast } from 'react-toastify'
import api from '../api/axios'
import '../index.css'

export default function Settings() {
    const { user, changePassword, fetchFreshUser } = useAuth()
    const [formData, setFormData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    })
    const [loading, setLoading] = useState(false)

    // Profile edit state
    const [profileName, setProfileName] = useState('')
    const [profileDepartment, setProfileDepartment] = useState('CAD')
    const [profileDesignation, setProfileDesignation] = useState('')
    const [profilePhotoUrl, setProfilePhotoUrl] = useState('')
    const [savingProfile, setSavingProfile] = useState(false)
    const [uploadingImage, setUploadingImage] = useState(false)
    const [loadingProfile, setLoadingProfile] = useState(true)

    // Fetch current user profile from DB
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoadingProfile(true)
                const { data } = await api.get('/api/auth/me')
                setProfileName(data.name || '')
                setProfileDepartment(data.department || 'CAD')
                setProfileDesignation(data.designation || '')
                setProfilePhotoUrl(data.photoUrl || '')
            } catch (err) {
                console.error('Failed to load profile', err)
            } finally {
                setLoadingProfile(false)
            }
        }
        fetchProfile()
    }, [])

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (formData.newPassword !== formData.confirmPassword) {
            toast.error('New passwords do not match')
            return
        }

        if (formData.newPassword.length < 6) {
            toast.error('New password must be at least 6 characters')
            return
        }

        setLoading(true)
        try {
            await changePassword(formData.currentPassword, formData.newPassword)
            toast.success('Password updated successfully!')
            setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' })
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update password')
        } finally {
            setLoading(false)
        }
    }

    // Profile photo upload via Cloudinary
    const handleImageUpload = async (e) => {
        const file = e.target.files[0]
        if (!file) return
        setUploadingImage(true)
        try {
            const fd = new FormData()
            fd.append('file', file)
            const { data } = await api.post('/api/auth/upload-photo', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })
            setProfilePhotoUrl(data.url)
            toast.success('Photo uploaded!')
        } catch (err) {
            toast.error('Failed to upload photo')
        } finally {
            setUploadingImage(false)
        }
    }

    // Save profile details
    const handleSaveProfile = async (e) => {
        e.preventDefault()
        setSavingProfile(true)
        try {
            await api.put('/api/auth/profile', {
                name: profileName,
                department: profileDepartment,
                designation: profileDesignation,
                photoUrl: profilePhotoUrl
            })
            await fetchFreshUser()
            toast.success('Profile updated successfully!')
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to update profile')
        } finally {
            setSavingProfile(false)
        }
    }

    const inputStyle = {
        background: 'var(--rms-surface-2)',
        border: '1px solid var(--rms-border)',
        color: 'var(--rms-text)',
        borderRadius: '8px'
    }

    return (
        <div className="rms-container fade-in">
            <div style={{ marginBottom: '2rem' }}>
                <h1 className="rms-page-title">Account Settings</h1>
                <p className="rms-page-subtitle">Manage your profile, security, and account preferences</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                
                {/* Edit Profile Card */}
                <div className="rms-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem', borderBottom: '1px solid var(--rms-border)', paddingBottom: '1rem' }}>
                        <i className="bi bi-person-fill-gear" style={{ fontSize: '1.4rem', color: 'var(--rms-primary)' }}></i>
                        <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Edit Profile</h2>
                    </div>

                    {loadingProfile ? (
                        <div className="text-center py-4">
                            <div className="spinner-border spinner-border-sm text-primary" role="status" />
                            <div className="mt-2 text-muted small">Loading profile...</div>
                        </div>
                    ) : (
                        <form onSubmit={handleSaveProfile}>
                            {/* Photo Preview & Upload */}
                            <div className="text-center mb-4">
                                <div style={{ 
                                    width: '80px', height: '80px', borderRadius: '50%', overflow: 'hidden', 
                                    border: '3px solid var(--rms-primary)', margin: '0 auto 12px', 
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: 'var(--rms-surface-2)'
                                }}>
                                    {profilePhotoUrl ? (
                                        <img src={profilePhotoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        <i className="bi bi-person-fill" style={{ fontSize: '2rem', color: 'var(--rms-text-muted)' }} />
                                    )}
                                </div>
                                <label 
                                    className="btn btn-sm" 
                                    style={{ 
                                        background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', 
                                        color: 'var(--rms-text)', borderRadius: '20px', fontSize: '0.75rem',
                                        cursor: 'pointer', padding: '4px 16px'
                                    }}
                                >
                                    {uploadingImage ? (
                                        <><span className="spinner-border spinner-border-sm" /> Uploading...</>
                                    ) : (
                                        <><i className="bi bi-camera-fill me-1" /> Change Photo</>
                                    )}
                                    <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} hidden />
                                </label>
                            </div>

                            <div className="rms-form-group">
                                <label className="rms-label">Full Name</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    style={inputStyle}
                                    value={profileName}
                                    onChange={(e) => setProfileName(e.target.value)}
                                    placeholder="Enter your full name"
                                />
                            </div>

                            <div className="rms-form-group">
                                <label className="rms-label">Department</label>
                                <select
                                    className="form-select"
                                    style={inputStyle}
                                    value={profileDepartment}
                                    onChange={(e) => setProfileDepartment(e.target.value)}
                                >
                                    <option value="CAD">CAD</option>
                                    <option value="IT">IT</option>
                                </select>
                            </div>

                            <div className="rms-form-group">
                                <label className="rms-label">Designation / Branch</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    style={inputStyle}
                                    value={profileDesignation}
                                    onChange={(e) => setProfileDesignation(e.target.value)}
                                    placeholder="e.g. Design Engineer"
                                />
                            </div>

                            <div style={{ marginTop: '1.5rem' }}>
                                <button 
                                    type="submit" 
                                    className="btn-rms" 
                                    disabled={savingProfile}
                                    style={{ width: '100%' }}
                                >
                                    {savingProfile ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-check-circle-fill"></i>
                                            Save Profile
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                {/* Change Password Card */}
                <div className="rms-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem', borderBottom: '1px solid var(--rms-border)', paddingBottom: '1rem' }}>
                        <i className="bi bi-shield-lock-fill" style={{ fontSize: '1.4rem', color: 'var(--rms-primary)' }}></i>
                        <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Change Password</h2>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="rms-form-group">
                            <label className="rms-label">Current Password</label>
                            <input
                                type="password"
                                name="currentPassword"
                                className="rms-input"
                                value={formData.currentPassword}
                                onChange={handleChange}
                                required
                                placeholder="Enter current password"
                            />
                        </div>

                        <div className="rms-form-group">
                            <label className="rms-label">New Password</label>
                            <input
                                type="password"
                                name="newPassword"
                                className="rms-input"
                                value={formData.newPassword}
                                onChange={handleChange}
                                required
                                placeholder="Enter new password"
                            />
                        </div>

                        <div className="rms-form-group">
                            <label className="rms-label">Confirm New Password</label>
                            <input
                                type="password"
                                name="confirmPassword"
                                className="rms-input"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                required
                                placeholder="Confirm new password"
                            />
                        </div>

                        <div style={{ marginTop: '2rem' }}>
                            <button 
                                type="submit" 
                                className="btn-rms" 
                                disabled={loading}
                                style={{ width: '100%' }}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                        Updating...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-key-fill"></i>
                                        Update Password
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Account Info Card */}
                <div className="rms-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem', borderBottom: '1px solid var(--rms-border)', paddingBottom: '1rem' }}>
                        <i className="bi bi-person-badge-fill" style={{ fontSize: '1.4rem', color: 'var(--rms-primary)' }}></i>
                        <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Account Info</h2>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div>
                            <label className="rms-label">Email Address</label>
                            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--rms-text)' }}>{user?.email}</div>
                        </div>
                        <div>
                            <label className="rms-label">Employee ID</label>
                            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--rms-text)' }}>{user?.employeeId || 'Not Set'}</div>
                        </div>
                        <div>
                            <label className="rms-label">Account Role</label>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', borderRadius: '20px', background: 'rgba(114, 57, 234, 0.1)', color: 'var(--rms-primary)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase' }}>
                                <i className="bi bi-patch-check-fill"></i>
                                {user?.role}
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: '2.5rem', padding: '20px', background: 'var(--rms-surface-2)', borderRadius: 'var(--rms-radius-sm)', border: '1px dashed var(--rms-border)' }}>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <i className="bi bi-info-circle-fill" style={{ color: 'var(--rms-primary)', fontSize: '1.2rem' }}></i>
                            <div>
                                <h4 style={{ fontSize: '0.9rem', marginBottom: '4px', fontWeight: 600 }}>Security Tip</h4>
                                <p style={{ fontSize: '0.85rem', color: 'var(--rms-text-muted)', lineHeight: 1.5 }}>
                                    Use a strong password with a mix of letters, numbers, and symbols to keep your account secure.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
