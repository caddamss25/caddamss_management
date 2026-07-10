import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { toast } from 'react-toastify'
import ResumeViewButton from '../components/ResumeViewButton'
import PasswordModal from '../components/PasswordModal'


const PRESET_LOCATIONS = ['Mumbai', 'Bangalore', 'New York', 'London', 'Singapore', 'San Francisco']

export default function CandidateDetail() {
  const { id } = useParams()
  const { hasRole } = useAuth()
  const navigate = useNavigate()
  const [candidate, setCandidate] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [notes, setNotes] = useState('')
  const [editLocation, setEditLocation] = useState('')
  const [editDepartment, setEditDepartment] = useState('')
  const [editSource, setEditSource] = useState('')
  const [editCurrentCtc, setEditCurrentCtc] = useState('')
  const [editExpectedCtc, setEditExpectedCtc] = useState('')
  const [editTotalExperience, setEditTotalExperience] = useState('')
  const [editRelevantExperience, setEditRelevantExperience] = useState('')
  const [editNoticePeriod, setEditNoticePeriod] = useState('')
  const [experienceType, setExperienceType] = useState('')
  const [editExperienceYears, setEditExperienceYears] = useState('')



  // Password Modal state
  const [pwdModalConfig, setPwdModalConfig] = useState({ isOpen: false, action: null, targetId: null, type: null })

  useEffect(() => {
    api.get(`/api/candidates/${id}`)
      .then(r => {
        setCandidate(r.data)
        setNotes(r.data.summary || '')
        setEditLocation(r.data.location || '')
        setEditDepartment(r.data.department || '')
        setEditSource(r.data.source || '')
        setEditCurrentCtc(r.data.currentCtc || '')
        setEditExpectedCtc(r.data.expectedCtc || '')
        setEditTotalExperience(r.data.totalExperience || '')
        setEditRelevantExperience(r.data.relevantExperience || '')
        setEditNoticePeriod(r.data.noticePeriod || '')
        
        // Handle experience years initialization
        const hasExp = r.data.experienceYears !== null && r.data.experienceYears !== undefined;
        if (hasExp) {
          if (r.data.experienceYears > 0) {
            setExperienceType('experienced')
            setEditExperienceYears(String(r.data.experienceYears))
          } else {
            setExperienceType('fresher')
            setEditExperienceYears('')
          }
        } else {
          setExperienceType('')
          setEditExperienceYears('')
        }
      })
      .catch(() => toast.error('Failed to load candidate'))
      .finally(() => setLoading(false))
  }, [id])

  const handleOpenFirstResume = () => {
    if (candidate?.resumes?.length) {
      const url = candidate.resumes[0].signedUrl;
      if (url) {
        window.open(url, '_blank');
      } else {
        toast.error('Resume URL not available');
      }
    } else {
      toast.error('No resumes to open');
    }
  };

  const handleDeleteClick = () => {
    setPwdModalConfig({ isOpen: true, action: 'DEACTIVATE_CANDIDATE', targetId: id, type: 'candidate' })
  };

  const handleDeleteResumeClick = (resumeId) => {
    setPwdModalConfig({ isOpen: true, action: 'DELETE_RESUME', targetId: resumeId, type: 'resume' })
  }

  const handlePasswordSubmit = async (pwd) => {
    try {
      if (pwdModalConfig.action === 'DEACTIVATE_CANDIDATE') {
        await api.delete(`/api/candidates/${pwdModalConfig.targetId}?password=${encodeURIComponent(pwd)}`)
        toast.success('Candidate deactivated')
        navigate('/candidates')
      } else if (pwdModalConfig.action === 'DELETE_RESUME') {
        await api.delete(`/api/resumes/${pwdModalConfig.targetId}?password=${encodeURIComponent(pwd)}`)
        toast.success('Resume deleted')
        setCandidate(prev => ({
          ...prev,
          resumes: prev.resumes.filter(r => r.id !== pwdModalConfig.targetId)
        }))
      }
      setPwdModalConfig({ isOpen: false, action: null, targetId: null, type: null })
    } catch (err) {
      toast.error(err.response?.data?.error || `Failed to delete ${pwdModalConfig.type}`)
      throw err // Let modal know it failed
    }
  }

  const handleUpdateNotes = async () => {
    setUpdatingStatus(true)
    try {
      await api.put(`/api/candidates/${id}`, { ...candidate, summary: notes })
      setCandidate(prev => ({ ...prev, summary: notes }))
      toast.success('Notes updated')
    } catch { toast.error('Failed to update notes') }
    finally { setUpdatingStatus(false) }
  }

  const handleUpdateDemographics = async () => {
    if (editTotalExperience && editRelevantExperience) {
      const total = parseFloat(editTotalExperience);
      const relevant = parseFloat(editRelevantExperience);
      if (!isNaN(total) && !isNaN(relevant) && relevant > total) {
        toast.error('Relevant experience cannot be greater than total experience');
        return;
      }
    }
    setUpdatingStatus(true)
    try {
      let expVal = null;
      if (experienceType === 'fresher') {
        expVal = 0.0;
      } else if (experienceType === 'experienced' && editExperienceYears) {
        expVal = parseFloat(editExperienceYears);
        if (isNaN(expVal)) expVal = null;
      }

      const payload = {
        ...candidate,
        location: editLocation,
        department: editDepartment,
        source: editSource,
        currentCtc: editCurrentCtc,
        expectedCtc: editExpectedCtc,
        totalExperience: editTotalExperience,
        relevantExperience: editRelevantExperience,
        noticePeriod: editNoticePeriod,
        experienceYears: expVal
      }
      await api.put(`/api/candidates/${id}`, payload)
      setCandidate(prev => ({
        ...prev,
        location: editLocation,
        department: editDepartment,
        source: editSource,
        currentCtc: editCurrentCtc,
        expectedCtc: editExpectedCtc,
        totalExperience: editTotalExperience,
        relevantExperience: editRelevantExperience,
        noticePeriod: editNoticePeriod,
        experienceYears: expVal
      }))
      toast.success('Demographics updated')
    } catch {
      toast.error('Failed to update demographics')
    } finally {
      setUpdatingStatus(false)
    }
  }



  if (loading) return (
    <>
      <div className="rms-spinner"><div className="spinner-border text-primary" /></div>
    </>
  )

  if (!candidate) return (
    <>
      <div className="rms-empty"><i className="bi bi-person-x" /><p>Candidate not found</p></div>
    </>
  )

  return (
    <div className="fade-in">
      <PasswordModal
        isOpen={pwdModalConfig.isOpen}
        onClose={() => setPwdModalConfig({ isOpen: false, action: null, targetId: null, type: null })}
        onSubmit={handlePasswordSubmit}
        title={`Delete ${pwdModalConfig.type === 'candidate' ? 'Candidate' : 'Resume'}`}
        message={`Are you sure you want to delete this ${pwdModalConfig.type}? This action cannot be undone. Please enter your password to confirm.`}
        confirmText="Yes, Delete it"
      />

      {/* Back */}
      <Link to="/candidates" style={{ color: 'var(--rms-text-muted)', fontSize: '0.88rem', textDecoration: 'none', marginBottom: 24, display: 'inline-block' }}>
        <i className="bi bi-arrow-left me-1" /> Back to Candidates
      </Link>

      {/* Profile Header */}
      <div className="rms-card mb-4" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
        {/* Profile Info */}
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--rms-primary), var(--rms-secondary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.8rem', color: '#fff', fontWeight: 700, flexShrink: 0
          }}>
            {candidate.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>{candidate.name}</h1>
            <p style={{ color: 'var(--rms-text-muted)', fontSize: '0.9rem', marginBottom: 8 }}>{candidate.jobRole || 'No role specified'}</p>
            {/* Horizontal Contact Info */}
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--rms-text-muted)', fontWeight: 500 }}>
              {candidate.email && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <i className="bi bi-envelope" style={{ color: 'var(--rms-primary)', fontSize: '1rem' }} />
                  {candidate.email}
                </span>
              )}
              {candidate.phone && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <i className="bi bi-telephone" style={{ color: 'var(--rms-primary)', fontSize: '1rem' }} />
                  {candidate.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 10, flexShrink: 0, alignItems: 'center' }}>
          <button
            onClick={handleOpenFirstResume}
            className="btn-rms"
            id="open-resume-btn"
            style={{ fontSize: '0.85rem' }}
          >
            <i className="bi bi-box-arrow-up-right me-1" /> Open Resume
          </button>
          {hasRole('ADMIN') && (
            <button className="btn-rms-danger" onClick={handleDeleteClick} id="delete-candidate-btn">
              <i className="bi bi-trash" /> Delete
            </button>
          )}
        </div>
      </div>

      {/* Skills Panel - full width below header */}
      {candidate.skills?.length > 0 && (
        <div className="rms-card mb-3">
          <h2 style={{ fontSize: '1rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--rms-text)', marginBottom: 12 }}>
            Skills
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {candidate.skills.map(s => <span key={s} className="skill-tag" style={{ fontSize: '0.8rem', padding: '4px 10px' }}>{s}</span>)}
          </div>
        </div>
      )}

      {/* Bottom Row: Notes + Demographics */}
      <div className="row g-3">
        {/* Left: Candidate Notes */}
        <div className="col-lg-4">
          <div className="rms-card h-100">
            <h2 style={{ fontSize: '1rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--rms-text)', margin: 0, marginBottom: 12 }}>
              Candidate Notes
            </h2>
            <div className="d-flex flex-column" style={{ height: 'calc(100% - 36px)' }}>
              <textarea
                className="rms-input w-100 flex-grow-1"
                rows={6}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any specific notes or summary about this candidate..."
                style={{ fontSize: '0.9rem', marginBottom: 12, resize: 'vertical', minHeight: 120 }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={handleUpdateNotes}
                  className="btn-rms"
                  style={{ fontSize: '0.8rem' }}
                  disabled={updatingStatus}
                >
                  {updatingStatus ? 'Saving...' : 'Save Notes'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Demographics - horizontal grid */}
        <div className="col-lg-8">
          <div className="rms-card">
            <h2 style={{ fontSize: '1rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--rms-text)', margin: 0, marginBottom: 16 }}>
              Candidate Demographics
            </h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
              gap: '12px 16px',
              marginBottom: 16
            }}>
              {/* Notice Period */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>NOTICE PERIOD</label>
                <input
                  type="text"
                  className="rms-input"
                  value={editNoticePeriod}
                  onChange={e => setEditNoticePeriod(e.target.value)}
                  placeholder="e.g. Immediate, 15 Days"
                />
              </div>

              {/* Total Experience */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>TOTAL EXPERIENCE</label>
                <input
                  type="text"
                  className="rms-input"
                  value={editTotalExperience}
                  onChange={e => setEditTotalExperience(e.target.value)}
                  placeholder="e.g. 5 Years"
                />
              </div>

              {/* Relevant Experience */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>RELEVANT EXPERIENCE</label>
                <input
                  type="text"
                  className="rms-input"
                  value={editRelevantExperience}
                  onChange={e => setEditRelevantExperience(e.target.value)}
                  placeholder="e.g. 3 Years"
                />
              </div>

              {/* Experience Status */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>EXPERIENCE STATUS</label>
                <select
                  className="rms-input"
                  value={experienceType}
                  onChange={e => {
                    setExperienceType(e.target.value)
                    if (e.target.value === 'fresher') {
                      setEditExperienceYears('')
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="">Select Status</option>
                  <option value="fresher">Fresher</option>
                  <option value="experienced">Experienced</option>
                </select>
              </div>

              {/* Experience Years */}
              {experienceType === 'experienced' && (
                <div>
                  <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>YEARS OF EXPERIENCE</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    className="rms-input"
                    value={editExperienceYears}
                    onChange={e => setEditExperienceYears(e.target.value)}
                    placeholder="e.g. 5.5"
                  />
                </div>
              )}

              {/* Current CTC */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>CURRENT CTC</label>
                <input
                  type="text"
                  className="rms-input"
                  value={editCurrentCtc}
                  onChange={e => setEditCurrentCtc(e.target.value)}
                  placeholder="e.g. 6 LPA"
                />
              </div>

              {/* Expected CTC */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>EXPECTED CTC</label>
                <input
                  type="text"
                  className="rms-input"
                  value={editExpectedCtc}
                  onChange={e => setEditExpectedCtc(e.target.value)}
                  placeholder="e.g. 8 LPA"
                />
              </div>

              {/* Location */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>LOCATION</label>
                <input
                  type="text"
                  className="rms-input"
                  value={editLocation}
                  onChange={e => setEditLocation(e.target.value)}
                  placeholder="e.g. Bangalore"
                />
              </div>

              {/* Department */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>DEPARTMENT</label>
                <input
                  type="text"
                  className="rms-input"
                  value={editDepartment}
                  onChange={e => setEditDepartment(e.target.value)}
                  placeholder="e.g. Development"
                />
              </div>

              {/* Source */}
              <div>
                <label className="rms-label" style={{ fontSize: '0.72rem', marginBottom: 4, fontWeight: 700, letterSpacing: '0.05em' }}>SOURCE</label>
                <input
                  type="text"
                  className="rms-input"
                  value={editSource}
                  onChange={e => setEditSource(e.target.value)}
                  placeholder="e.g. LinkedIn"
                />
              </div>
            </div>

            <div className="d-flex gap-2 justify-content-end mt-2">
              <button
                onClick={handleUpdateDemographics}
                className="btn-rms"
                style={{ fontSize: '0.8rem' }}
                disabled={updatingStatus}
              >
                {updatingStatus ? 'Saving...' : 'Save Details'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
