import { Link } from 'react-router-dom'

export default function CandidateCard({ candidate, showResumes = false }) {
  return (
    <Link to={`/candidates/${candidate.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>
      <div className="rms-card h-100" style={{ transition: 'transform 0.2s' }}
        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-4px)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>

        {/* Avatar + Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--rms-primary), var(--rms-secondary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: '1rem', flexShrink: 0
          }}>
            {candidate.name?.[0]?.toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontWeight: 700, fontSize: '0.95rem', color: 'var(--rms-text)',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
            }}>
              {candidate.name}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--rms-text-muted)' }}>
              {candidate.jobRole || 'No role'}
            </div>
          </div>
        </div>

        {/* Skills */}
        {candidate.skills?.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            {candidate.skills.slice(0, 4).map(s => (
              <span key={s} className="skill-tag">{s}</span>
            ))}
            {candidate.skills.length > 4 && (
              <span className="skill-tag">+{candidate.skills.length - 4}</span>
            )}
          </div>
        )}

        {/* Meta */}
        <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: 'var(--rms-text-muted)', marginBottom: 16 }}>
          {candidate.experienceYears != null && (
            <span>
              <i className="bi bi-briefcase me-1" />
              {candidate.experienceYears === 0 ? 'Fresher' : `${candidate.experienceYears}y exp`}
            </span>
          )}
          {candidate.email && (
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <i className="bi bi-envelope me-1" />{candidate.email}
            </span>
          )}
        </div>

        {/* Status + Resume count / Open Resume */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            {candidate.status && (
              <span className={`rms-badge badge-${candidate.status.toLowerCase()}`} style={{ fontSize: '0.65rem' }}>
                {candidate.status}
              </span>
            )}
            {candidate.recruitmentStatus && (
              <span style={{ fontSize: '0.65rem', padding: '3px 8px', borderRadius: 999, background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', fontWeight: 600, color: 'var(--rms-text)' }}>
                {candidate.recruitmentStatus.replace(/_/g, ' ')}
              </span>
            )}
          </div>
          {candidate.resumes?.[0]?.signedUrl ? (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.open(candidate.resumes[0].signedUrl, '_blank', 'noopener,noreferrer');
              }}
              className="btn-rms-outline"
              style={{
                fontSize: '0.72rem',
                padding: '4px 10px',
                borderRadius: 6,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                borderColor: 'rgba(99, 102, 241, 0.3)',
                color: 'var(--rms-primary)',
                fontWeight: 600,
                background: 'rgba(99, 102, 241, 0.05)',
                cursor: 'pointer',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'var(--rms-primary)';
                e.currentTarget.style.color = '#fff';
                e.currentTarget.style.borderColor = 'var(--rms-primary)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(99, 102, 241, 0.05)';
                e.currentTarget.style.color = 'var(--rms-primary)';
                e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.3)';
              }}
            >
              <i className="bi bi-file-earmark-pdf-fill" style={{ color: '#ef4444' }} />
              <span>Open Resume</span>
            </button>
          ) : (
            showResumes && candidate.resumes && (
              <div style={{ fontSize: '0.75rem', color: 'var(--rms-text-muted)' }}>
                <i className="bi bi-file-earmark me-1" />
                {candidate.resumes.length}
              </div>
            )
          )}
        </div>

        {/* Experience, CTC & Notice Period Details Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px 12px',
          fontSize: '0.78rem',
          color: 'var(--rms-text-muted)',
          marginBottom: 14,
          padding: '10px 12px',
          borderRadius: 8,
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid var(--rms-border)'
        }}>
          <div>
            <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--rms-text-muted)', display: 'block', marginBottom: 2 }}>Total Exp</span>
            <span style={{ fontWeight: 600, color: 'var(--rms-text)' }}>{candidate.totalExperience || 'N/A'}</span>
          </div>
          <div>
            <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--rms-text-muted)', display: 'block', marginBottom: 2 }}>Relevant Exp</span>
            <span style={{ fontWeight: 600, color: 'var(--rms-text)' }}>{candidate.relevantExperience || 'N/A'}</span>
          </div>
          <div>
            <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--rms-text-muted)', display: 'block', marginBottom: 2 }}>Current CTC</span>
            <span style={{ fontWeight: 600, color: 'var(--rms-text)' }}>{candidate.currentCtc || 'N/A'}</span>
          </div>
          <div>
            <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--rms-text-muted)', display: 'block', marginBottom: 2 }}>Expected CTC</span>
            <span style={{ fontWeight: 600, color: 'var(--rms-text)' }}>{candidate.expectedCtc || 'N/A'}</span>
          </div>
          <div style={{ gridColumn: 'span 2' }}>
            <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--rms-text-muted)', display: 'block', marginBottom: 2 }}>Notice Period</span>
            <span style={{ fontWeight: 600, color: '#38bdf8' }}>
              <i className="bi bi-clock-history me-1" />
              {candidate.noticePeriod || 'N/A'}
            </span>
          </div>
        </div>

        {/* Summary Snippet */}
        {candidate.summary && (
          <div style={{
            fontSize: '0.8rem', color: 'var(--rms-text-muted)', marginBottom: 14,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            overflow: 'hidden', fontStyle: 'italic', lineHeight: 1.4
          }}>
            "{candidate.summary}"
          </div>
        )}


      </div>
    </Link>
  )
}
