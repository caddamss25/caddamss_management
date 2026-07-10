import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import CandidateCard from '../components/CandidateCard'
import SearchBar from '../components/SearchBar'
import { useSearch } from '../hooks/useSearch'
import { toast } from 'react-toastify'
import PasswordModal from '../components/PasswordModal'

// ── Main Candidates Page with Folder-Based View ────────────────────────────────
export default function Candidates() {
  const [candidates, setCandidates] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const { query, setQuery } = useSearch()

  // Folder view state
  const [viewMode, setViewMode] = useState('card') // 'card' | 'folder'
  const [allCandidates, setAllCandidates] = useState([])
  const [selectedFolder, setSelectedFolder] = useState(null)
  const [folderLoading, setFolderLoading] = useState(false)
  const [folderPage, setFolderPage] = useState(0)
  const [pwdModalConfig, setPwdModalConfig] = useState({ isOpen: false, targetFolder: null })

  // Reset folder page when selected folder or search query changes
  useEffect(() => {
    setFolderPage(0)
  }, [selectedFolder, query])

  // Fetch paginated candidates for Card View
  const fetchCandidates = useCallback(async (p = 0) => {
    setLoading(true)
    try {
      const res = await api.get(`/api/candidates?page=${p}&size=12`)
      setCandidates(res.data.content)
      setTotalPages(res.data.totalPages)
      setPage(p)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchCandidates(0) }, [fetchCandidates])

  // Fetch all candidates for Folder View
  const fetchAllCandidates = useCallback(async () => {
    setFolderLoading(true)
    try {
      const res = await api.get('/api/search')
      setAllCandidates(res.data)
    } catch (err) {
      console.error('Failed to load all candidates for folder view:', err)
    } finally {
      setFolderLoading(false)
    }
  }, [])

  useEffect(() => {
    if (viewMode === 'folder' && allCandidates.length === 0) {
      fetchAllCandidates()
    }
  }, [viewMode, allCandidates.length, fetchAllCandidates])

  const handleDeleteFolderClick = (e, folderName) => {
    e.stopPropagation()
    setPwdModalConfig({ isOpen: true, targetFolder: folderName })
  }

  const handlePasswordSubmit = async (password) => {
    try {
      await api.delete('/api/resumes/folder', {
        data: {
          folder: pwdModalConfig.targetFolder,
          password: password
        }
      })
      toast.success(`Folder "${pwdModalConfig.targetFolder}" deleted successfully`)
      setPwdModalConfig({ isOpen: false, targetFolder: null })
      await Promise.all([
        fetchCandidates(0),
        fetchAllCandidates()
      ])
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete folder')
      throw err
    }
  }



  // Card View Filtering (local on paginated items)
  const filteredCandidates = query
    ? candidates.filter(c =>
      c.name?.toLowerCase().includes(query.toLowerCase()) ||
      c.email?.toLowerCase().includes(query.toLowerCase()) ||
      c.jobRole?.toLowerCase().includes(query.toLowerCase()) ||
      c.skills?.some(s => s.toLowerCase().includes(query.toLowerCase()))
    )
    : candidates

  // Group all candidates by Target Job Position (unfiltered)
  const allFolders = allCandidates.reduce((acc, c) => {
    const role = c.jobRole?.trim() || 'Unspecified Role';
    if (!acc[role]) acc[role] = [];
    acc[role].push(c);
    return acc;
  }, {})

  // Group of folders shown in the grid (filtered by query)
  const folders = query
    ? Object.keys(allFolders).reduce((acc, roleName) => {
      const list = allFolders[roleName];
      const matchesQuery = roleName.toLowerCase().includes(query.toLowerCase()) ||
        list.some(c =>
          c.name?.toLowerCase().includes(query.toLowerCase()) ||
          c.email?.toLowerCase().includes(query.toLowerCase()) ||
          c.skills?.some(s => s.toLowerCase().includes(query.toLowerCase()))
        );
      if (matchesQuery) {
        // Keep only candidates that match the query
        const filteredList = list.filter(c =>
          c.name?.toLowerCase().includes(query.toLowerCase()) ||
          c.email?.toLowerCase().includes(query.toLowerCase()) ||
          c.skills?.some(s => s.toLowerCase().includes(query.toLowerCase()))
        );
        acc[roleName] = filteredList;
      }
      return acc;
    }, {})
    : allFolders;

  // Filtered candidates inside the selected folder
  const folderCandidates = selectedFolder
    ? (allFolders[selectedFolder] || []).filter(c =>
      !query ||
      c.name?.toLowerCase().includes(query.toLowerCase()) ||
      c.email?.toLowerCase().includes(query.toLowerCase()) ||
      c.skills?.some(s => s.toLowerCase().includes(query.toLowerCase()))
    )
    : []

  const itemsPerPage = 12;
  const totalFolderPages = Math.ceil(folderCandidates.length / itemsPerPage);
  const paginatedFolderCandidates = folderCandidates.slice(
    folderPage * itemsPerPage,
    (folderPage + 1) * itemsPerPage
  );

  return (
    <div className="fade-in">
      <PasswordModal
        isOpen={pwdModalConfig.isOpen}
        onClose={() => setPwdModalConfig({ isOpen: false, targetFolder: null })}
        onSubmit={handlePasswordSubmit}
        title="Confirm Folder Deletion"
        message={`Are you sure you want to delete the folder "${pwdModalConfig.targetFolder}"? This will permanently delete all candidate profiles and resumes belonging to this job role/folder. This action cannot be undone.`}
        confirmText="Yes, Delete Folder"
      />
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="rms-page-title">Candidates</h1>
          <p className="rms-page-subtitle">Browse and manage all candidate profiles</p>
        </div>
        <div className="d-flex align-items-center gap-3">
          {/* View Mode Toggle */}
          <div className="btn-group" style={{ background: 'var(--rms-surface-2)', borderRadius: 10, padding: 3, border: '1px solid var(--rms-border)' }}>
            <button
              onClick={() => { setViewMode('card'); setSelectedFolder(null); }}
              className="btn"
              style={{
                fontSize: '0.8rem', padding: '6px 14px', borderRadius: 8, border: 'none', fontWeight: 700,
                background: viewMode === 'card' ? 'var(--rms-primary)' : 'transparent',
                color: viewMode === 'card' ? '#fff' : 'var(--rms-text-muted)',
                transition: 'all 0.2s',
                boxShadow: viewMode === 'card' ? '0 2px 6px rgba(99, 102, 241, 0.3)' : 'none'
              }}
            >
              <i className="bi bi-grid-fill me-1" /> Card View
            </button>
            <button
              onClick={() => setViewMode('folder')}
              className="btn"
              style={{
                fontSize: '0.8rem', padding: '6px 14px', borderRadius: 8, border: 'none', fontWeight: 700,
                background: viewMode === 'folder' ? 'var(--rms-primary)' : 'transparent',
                color: viewMode === 'folder' ? '#fff' : 'var(--rms-text-muted)',
                transition: 'all 0.2s',
                boxShadow: viewMode === 'folder' ? '0 2px 6px rgba(99, 102, 241, 0.3)' : 'none'
              }}
            >
              <i className="bi bi-folder-fill me-1" /> Folder View
            </button>
          </div>
          <Link to={selectedFolder ? `/upload?jobRole=${encodeURIComponent(selectedFolder)}` : '/upload'} className="btn-rms">
            <i className="bi bi-upload" /> Upload Resume
          </Link>
        </div>
      </div>

      {/* ── Search ── */}
      <div className="mb-4">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={selectedFolder ? `Search inside ${selectedFolder}...` : "Search by name, skill, or role..."}
        />
      </div>

      {/* ── CARD VIEW BRANCH ── */}
      {viewMode === 'card' && (
        <>
          {loading ? (
            <div className="rms-spinner"><div className="spinner-border text-primary" /></div>
          ) : filteredCandidates.length === 0 ? (
            <div className="rms-empty">
              <i className="bi bi-person-x" />
              <p>No candidates found</p>
            </div>
          ) : (
            <>
              <div className="row g-3 mb-4">
                {filteredCandidates.map(c => (
                  <div key={c.id} className="col-md-6 col-lg-4">
                    <CandidateCard candidate={c} />
                  </div>
                ))}
              </div>

              {totalPages > 1 && !query && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                  <button className="btn-rms-outline" onClick={() => fetchCandidates(page - 1)} disabled={page === 0}>
                    <i className="bi bi-chevron-left" /> Prev
                  </button>
                  <span style={{ alignSelf: 'center', color: 'var(--rms-text-muted)', fontSize: '0.9rem' }}>
                    Page {page + 1} of {totalPages}
                  </span>
                  <button className="btn-rms-outline" onClick={() => fetchCandidates(page + 1)} disabled={page >= totalPages - 1}>
                    Next <i className="bi bi-chevron-right" />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ── FOLDER VIEW BRANCH ── */}
      {viewMode === 'folder' && (
        <>
          {folderLoading ? (
            <div className="rms-spinner"><div className="spinner-border text-primary" /></div>
          ) : selectedFolder ? (
            /* Selected Folder Drilldown Listing */
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    className="btn-rms-outline"
                    onClick={() => setSelectedFolder(null)}
                    style={{
                      fontSize: '0.78rem',
                      padding: '6px 12px',
                      borderRadius: 8,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <i className="bi bi-arrow-left" /> Back to Folders
                  </button>
                  <span style={{ color: 'var(--rms-text-muted)', fontSize: '0.85rem' }}>Candidates /</span>
                  <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--rms-text)' }}>{selectedFolder}</span>
                </div>
                <Link
                  to={`/upload?jobRole=${encodeURIComponent(selectedFolder)}`}
                  className="btn-rms-outline"
                  style={{
                    fontSize: '0.78rem',
                    padding: '6px 12px',
                    borderRadius: 8,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    borderColor: 'rgba(99, 102, 241, 0.3)',
                    color: 'var(--rms-primary)',
                    background: 'rgba(99, 102, 241, 0.05)',
                    textDecoration: 'none',
                    fontWeight: 600
                  }}
                >
                  <i className="bi bi-upload" /> Upload here
                </Link>
              </div>

              {folderCandidates.length === 0 ? (
                <div className="rms-empty">
                  <i className="bi bi-person-x" />
                  <p>No candidates match your search in this folder</p>
                </div>
              ) : (
                <>
                  <div className="row g-3 mb-4">
                    {paginatedFolderCandidates.map(c => (
                      <div key={c.id} className="col-md-6 col-lg-4">
                        <CandidateCard candidate={c} />
                      </div>
                    ))}
                  </div>

                  {totalFolderPages > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
                      <button
                        className="btn-rms-outline"
                        onClick={() => setFolderPage(p => Math.max(0, p - 1))}
                        disabled={folderPage === 0}
                      >
                        <i className="bi bi-chevron-left" /> Prev
                      </button>
                      <span style={{ alignSelf: 'center', color: 'var(--rms-text-muted)', fontSize: '0.9rem' }}>
                        Page {folderPage + 1} of {totalFolderPages}
                      </span>
                      <button
                        className="btn-rms-outline"
                        onClick={() => setFolderPage(p => Math.min(totalFolderPages - 1, p + 1))}
                        disabled={folderPage >= totalFolderPages - 1}
                      >
                        Next <i className="bi bi-chevron-right" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : Object.keys(folders).length === 0 ? (
            <div className="rms-empty">
              <i className="bi bi-folder-x" />
              <p>No folders match your search</p>
            </div>
          ) : (
            /* Folder Overview Grid */
            <div className="row g-3 mb-4">
              {Object.entries(folders).map(([roleName, list]) => {
                const dates = list.map(c => c.createdAt).filter(Boolean);
                let latestDateText = '';
                if (dates.length > 0) {
                  const latestDate = new Date(Math.max(...dates.map(d => new Date(d))));
                  if (!isNaN(latestDate.getTime())) {
                    latestDateText = latestDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                  }
                }

                return (
                  <div key={roleName} className="col-sm-6 col-md-4 col-lg-3">
                    <div
                      onClick={() => setSelectedFolder(roleName)}
                      style={{
                        position: 'relative',
                        background: 'var(--rms-surface)',
                        border: '1px solid var(--rms-border)',
                        borderRadius: 14,
                        padding: '24px 20px',
                        cursor: 'pointer',
                        textAlign: 'center',
                        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: 'var(--rms-shadow)',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center'
                      }}
                      className="folder-card"
                      onMouseEnter={e => {
                        e.currentTarget.style.transform = 'translateY(-5px)';
                        e.currentTarget.style.borderColor = 'var(--rms-primary)';
                        e.currentTarget.style.boxShadow = '0 10px 25px rgba(99, 102, 241, 0.18)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.borderColor = 'var(--rms-border)';
                        e.currentTarget.style.boxShadow = 'var(--rms-shadow)';
                      }}
                    >
                      {/* Delete Folder Button */}
                      <button
                        onClick={(e) => handleDeleteFolderClick(e, roleName)}
                        title="Delete Folder"
                        style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--rms-text-muted)',
                          fontSize: '1rem',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          zIndex: 10,
                          transition: 'all 0.2s'
                        }}
                        className="delete-folder-btn"
                        onMouseEnter={e => {
                          e.currentTarget.style.color = '#ef4444';
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.color = 'var(--rms-text-muted)';
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <i className="bi bi-trash" />
                      </button>

                      {/* Folder Icon with pulsing background */}
                      <div style={{
                        width: 56, height: 56, borderRadius: '50%',
                        background: 'rgba(99, 102, 241, 0.08)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 16px', color: 'var(--rms-primary)', fontSize: '1.8rem',
                        transition: 'all 0.25s'
                      }}>
                        <i className="bi bi-folder-fill" />
                      </div>

                      {/* Folder Name */}
                      <h3 style={{
                        fontSize: '0.9rem', fontWeight: 700, color: 'var(--rms-text)',
                        margin: '0 0 6px', width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                      }} title={roleName}>
                        {roleName}
                      </h3>

                      {/* Count Badge */}
                      <span style={{
                        fontSize: '0.72rem', fontWeight: 600, color: 'var(--rms-text-muted)',
                        background: 'var(--rms-surface-2)', padding: '4px 12px', borderRadius: 999,
                        border: '1px solid var(--rms-border)',
                        marginBottom: latestDateText ? 10 : 0
                      }}>
                        {list.length} {list.length === 1 ? 'candidate' : 'candidates'}
                      </span>

                      {/* Latest upload date */}
                      {latestDateText && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--rms-text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
                          <i className="bi bi-clock-history" style={{ color: 'var(--rms-primary)' }} />
                          <span>Updated {latestDateText}</span>
                        </div>
                      )}

                      {/* Quick Upload to this folder */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                        style={{ marginTop: 14 }}
                      >
                        <Link
                          to={`/upload?jobRole=${encodeURIComponent(roleName)}`}
                          className="btn-rms-outline"
                          style={{
                            fontSize: '0.72rem',
                            padding: '4px 12px',
                            borderRadius: 8,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            borderColor: 'rgba(99, 102, 241, 0.3)',
                            color: 'var(--rms-primary)',
                            background: 'rgba(99, 102, 241, 0.03)',
                            fontWeight: 600,
                            textDecoration: 'none',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = 'var(--rms-primary)';
                            e.currentTarget.style.color = '#fff';
                            e.currentTarget.style.borderColor = 'var(--rms-primary)';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = 'rgba(99, 102, 241, 0.03)';
                            e.currentTarget.style.color = 'var(--rms-primary)';
                            e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.3)';
                          }}
                        >
                          <i className="bi bi-upload" /> Upload
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
