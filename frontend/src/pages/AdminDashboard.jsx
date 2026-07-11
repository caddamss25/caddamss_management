import { useState, useEffect } from 'react';
import api from '../api/axios';
import { toast } from 'react-toastify';

export default function AdminDashboard() {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states for creating/editing staff
  const [isEditingStaff, setIsEditingStaff] = useState(false);
  const [staffId, setStaffId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('HR_RECRUITER');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('CAD');
  const [designation, setDesignation] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [staffCategory, setStaffCategory] = useState('checklist');

  // Personal targets only for individual staff members
  const [personalTarget, setPersonalTarget] = useState(100000);
  const [personalAdmissionTarget, setPersonalAdmissionTarget] = useState(20);

  // Global company-wide targets (managed separately)
  const [globalCompanyTarget, setGlobalCompanyTarget] = useState(700000);
  const [globalCompanyAdmissions, setGlobalCompanyAdmissions] = useState(50);
  const [savingGlobal, setSavingGlobal] = useState(false);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // File upload state
  const [uploadingImage, setUploadingImage] = useState(false);

  // Tabs & Audit Log states
  const [activeTab, setActiveTab] = useState('staff');
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logsSearchQuery, setLogsSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  // Load staff list
  const fetchStaff = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/api/admin/users');
      setStaffList(data);
      if (data.length > 0) {
        // Load company targets from first user since they are identical
        setGlobalCompanyTarget(data[0].companyTarget || 700000);
        setGlobalCompanyAdmissions(data[0].totalAdmissions || 50);
      }
    } catch (err) {
      toast.error('Failed to load staff list');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      setLoadingLogs(true);
      const { data } = await api.get('/api/admin/audit-logs');
      setAuditLogs(data);
    } catch (err) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchStaff();
    fetchAuditLogs();
  }, []);

  // Filter audit logs
  const filteredAuditLogs = auditLogs.filter(log => {
    const matchesSearch = 
      log.userEmail?.toLowerCase().includes(logsSearchQuery.toLowerCase()) ||
      log.action?.toLowerCase().includes(logsSearchQuery.toLowerCase()) ||
      log.details?.toLowerCase().includes(logsSearchQuery.toLowerCase());
    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  const getActionBadgeColor = (action) => {
    switch (action) {
      case 'USER_LOGIN': return { bg: 'rgba(34, 197, 94, 0.15)', color: '#22c55e' };
      case 'USER_REGISTER': return { bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' };
      case 'CHANGE_PASSWORD': return { bg: 'rgba(234, 179, 8, 0.15)', color: '#eab308' };
      case 'UPDATE_PROFILE': return { bg: 'rgba(168, 85, 247, 0.15)', color: '#a855f7' };
      case 'CREATE_STAFF': return { bg: 'rgba(34, 197, 94, 0.2)', color: '#10b981' };
      case 'UPDATE_STAFF': return { bg: 'rgba(59, 130, 246, 0.2)', color: '#2563eb' };
      case 'DELETE_STAFF': return { bg: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' };
      case 'UPDATE_GLOBAL_TARGETS': return { bg: 'rgba(249, 115, 22, 0.15)', color: '#f97316' };
      case 'CREATE_CANDIDATE': return { bg: 'rgba(16, 185, 129, 0.15)', color: '#10b981' };
      case 'UPDATE_CANDIDATE': return { bg: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' };
      case 'DELETE_CANDIDATE': return { bg: 'rgba(239, 68, 68, 0.2)', color: '#dc2626' };
      case 'UPDATE_RECRUITMENT_STATUS': return { bg: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' };
      case 'SAVE_WEEKLY_REVIEW': return { bg: 'rgba(14, 165, 233, 0.15)', color: '#0ea5e9' };
      case 'SAVE_MONTHLY_REVIEW': return { bg: 'rgba(79, 70, 229, 0.15)', color: '#4f46e5' };
      default: return { bg: 'var(--rms-surface-2)', color: 'var(--rms-text-muted)' };
    }
  };

  // Filter staff list
  const filteredStaffList = staffList.filter(staff =>
    staff.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    staff.employeeId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Image Upload handler
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploadingImage(true);
    try {
      const { data } = await api.post('/api/admin/upload-photo', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setPhotoUrl(data.url);
      toast.success('Image uploaded successfully to Cloudinary!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  // Create/Edit Staff Form Handlers
  const handleSaveStaff = async (e) => {
    e.preventDefault();
    const payload = {
      name, email, role,
      employeeId, department, designation, photoUrl,
      personalTarget: Number(personalTarget),
      personalAdmissionTarget: Number(personalAdmissionTarget),
      // Automatically pass down the global values so the backend is populated
      companyTarget: Number(globalCompanyTarget),
      totalAdmissions: Number(globalCompanyAdmissions),
      staffCategory
    };
    if (password) {
      payload.password = password;
    }

    try {
      if (isEditingStaff) {
        await api.put(`/api/admin/users/${staffId}`, payload);
        toast.success('Staff details updated successfully');
      } else {
        if (!password) {
          toast.error('Password is required for new staff');
          return;
        }
        await api.post('/api/admin/users', payload);
        toast.success('Staff member registered successfully');
      }
      resetStaffForm();
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save staff details');
    }
  };

  // Save Company-wide Global Targets Separately
  const handleSaveGlobalTargets = async (e) => {
    e.preventDefault();
    setSavingGlobal(true);
    try {
      await api.put('/api/admin/global-targets', {
        companyTarget: Number(globalCompanyTarget),
        totalAdmissions: Number(globalCompanyAdmissions)
      });
      toast.success('Company-wide targets updated successfully for everyone!');
      fetchStaff();
    } catch (err) {
      toast.error('Failed to update global company targets');
    } finally {
      setSavingGlobal(false);
    }
  };

  const handleEditStaffClick = (staff) => {
    setIsEditingStaff(true);
    setStaffId(staff.id);
    setName(staff.name || '');
    setEmail(staff.email || '');
    setPassword('');
    setRole(staff.role || 'HR_RECRUITER');
    setEmployeeId(staff.employeeId || '');
    setDepartment(staff.department || 'CAD');
    setDesignation(staff.designation || '');
    setPhotoUrl(staff.photoUrl || '');
    setPersonalTarget(staff.personalTarget || 0);
    setPersonalAdmissionTarget(staff.personalAdmissionTarget || 0);
    setStaffCategory(staff.staffCategory || 'checklist');
  };

  const handleDeleteStaff = async (id) => {
    if (!window.confirm('Are you sure you want to delete this staff member?')) return;
    try {
      await api.delete(`/api/auth/users/${id}`);
      toast.success('Staff member deleted successfully');
      fetchStaff();
    } catch (err) {
      toast.error('Failed to delete staff member');
    }
  };

  const resetStaffForm = () => {
    setIsEditingStaff(false);
    setStaffId('');
    setName('');
    setEmail('');
    setPassword('');
    setRole('HR_RECRUITER');
    setEmployeeId('');
    setDepartment('CAD');
    setDesignation('');
    setPhotoUrl('');
    setPersonalTarget(100000);
    setPersonalAdmissionTarget(20);
    setStaffCategory('checklist');
  };

  // Solid inline styles for modern FLAT UI (No gradients)
  const cardStyle = {
    background: 'var(--rms-surface)',
    border: '1px solid var(--rms-border)',
    borderRadius: '10px',
    padding: '24px',
    boxShadow: 'none',
    color: 'var(--rms-text)'
  };

  const headerStyle = {
    fontFamily: 'Plus Jakarta Sans, sans-serif',
    fontWeight: 800,
    color: 'var(--rms-text)',
    fontSize: '1.35rem',
    marginBottom: '0'
  };

  const buttonStyle = {
    background: 'var(--rms-primary)',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '8px 16px',
    fontWeight: '600',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'opacity 0.2s'
  };

  const outlineButtonStyle = {
    background: 'transparent',
    color: 'var(--rms-text)',
    border: '1px solid var(--rms-border)',
    borderRadius: '6px',
    padding: '8px 16px',
    fontWeight: '600',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'background 0.2s'
  };

  return (
    <div className="container-fluid py-4" style={{ minHeight: '90vh', background: 'var(--rms-bg)', color: 'var(--rms-text)' }}>

      {/* Title Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 style={headerStyle}>Admin Console</h1>
          <p style={{ color: 'var(--rms-text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Register new staff members or modify settings, targets, and roles.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="d-flex gap-3 mb-4" style={{ borderBottom: '1px solid var(--rms-border)', paddingBottom: '10px' }}>
        <button
          onClick={() => setActiveTab('staff')}
          style={{
            background: 'none',
            border: 'none',
            color: activeTab === 'staff' ? 'var(--rms-primary)' : 'var(--rms-text-muted)',
            fontWeight: '600',
            fontSize: '0.95rem',
            padding: '4px 12px',
            borderBottom: activeTab === 'staff' ? '2px solid var(--rms-primary)' : 'none',
            borderRadius: '0',
            cursor: 'pointer',
            outline: 'none'
          }}
        >
          <i className="bi bi-people-fill me-2" />Staff Management
        </button>
        <button
          onClick={() => {
            setActiveTab('audit');
            fetchAuditLogs();
          }}
          style={{
            background: 'none',
            border: 'none',
            color: activeTab === 'audit' ? 'var(--rms-primary)' : 'var(--rms-text-muted)',
            fontWeight: '600',
            fontSize: '0.95rem',
            padding: '4px 12px',
            borderBottom: activeTab === 'audit' ? '2px solid var(--rms-primary)' : 'none',
            borderRadius: '0',
            cursor: 'pointer',
            outline: 'none'
          }}
        >
          <i className="bi bi-shield-lock-fill me-2" />System Audit Logs
        </button>
      </div>

      {activeTab === 'staff' ? (
        <div className="row g-4">

        {/* Left Column: Staff Configuration & Global Targets */}
        <div className="col-lg-4 col-md-5 d-flex flex-column gap-4">

          {/* Card 1: Staff Configuration List */}
          <div style={cardStyle}>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h2 style={{ ...headerStyle, fontSize: '1.05rem' }}>Staff Configuration</h2>
              <button
                style={buttonStyle}
                onClick={resetStaffForm}
                onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
              >
                <i className="bi bi-person-plus-fill me-1" /> New Staff
              </button>
            </div>

            <div className="mb-3" style={{ position: 'relative' }}>
              <i className="bi bi-search" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--rms-text-muted)' }} />
              <input
                type="text"
                className="form-control"
                placeholder="Search by name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px', paddingLeft: '36px' }}
              />
            </div>

            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status" />
              </div>
            ) : filteredStaffList.length === 0 ? (
              <p style={{ color: 'var(--rms-text-muted)', textAlign: 'center', padding: '32px 0' }}>No staff members found.</p>
            ) : (
              <div className="d-flex flex-column gap-2" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                {filteredStaffList.map((staff) => (
                  <div
                    key={staff.id}
                    style={{
                      padding: '12px 16px',
                      borderRadius: '8px',
                      background: staffId === staff.id ? 'var(--rms-surface-2)' : 'transparent',
                      border: `1px solid ${staffId === staff.id ? 'var(--rms-primary)' : 'var(--rms-border)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'background 0.2s, border-color 0.2s'
                    }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '8px',
                          background: 'var(--rms-surface-2)',
                          border: '1px solid var(--rms-border)',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {staff.photoUrl ? (
                          <img src={staff.photoUrl} alt={staff.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span style={{ color: 'var(--rms-primary)', fontWeight: 700 }}>{staff.name?.[0]?.toUpperCase()}</span>
                        )}
                      </div>
                      <div>
                        <h6 style={{ margin: 0, fontWeight: 700, fontSize: '0.875rem', color: 'var(--rms-text)' }}>{staff.name}</h6>
                        <small style={{ color: 'var(--rms-text-muted)', fontSize: '0.75rem' }}>
                          {staff.employeeId || 'No ID'} • {staff.designation || 'Staff'} ({staff.department})
                        </small>
                        <div>
                          <span style={{
                            fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                            padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginTop: '2px',
                            background: staff.staffCategory === 'student_speak' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(34, 197, 94, 0.15)',
                            color: staff.staffCategory === 'student_speak' ? '#3b82f6' : '#22c55e'
                          }}>
                            {staff.staffCategory === 'student_speak' ? ' Student Speak' : ' Checklist'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="d-flex gap-1">
                      <button
                        className="btn btn-sm"
                        style={{ background: 'none', border: 'none', padding: '4px' }}
                        onClick={() => handleEditStaffClick(staff)}
                        title="Edit details"
                      >
                        <i className="bi bi-pencil" style={{ color: 'var(--rms-text-muted)', fontSize: '0.85rem' }} />
                      </button>
                      <button
                        className="btn btn-sm"
                        style={{ background: 'none', border: 'none', padding: '4px' }}
                        onClick={() => handleDeleteStaff(staff.id)}
                        title="Delete staff"
                      >
                        <i className="bi bi-trash" style={{ color: 'var(--rms-danger)', fontSize: '0.85rem' }} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: Separate Global Company Targets */}
          <div style={cardStyle}>
            <h2 style={{ ...headerStyle, fontSize: '1.05rem', marginBottom: '16px' }}>Global Company Targets</h2>
            <form onSubmit={handleSaveGlobalTargets} className="row g-3">
              <div className="col-12">
                <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Company Target (₹)</label>
                <input
                  type="number"
                  className="form-control"
                  style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                  value={globalCompanyTarget}
                  onChange={(e) => setGlobalCompanyTarget(e.target.value)}
                  required
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Company Admissions Target</label>
                <input
                  type="number"
                  className="form-control"
                  style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                  value={globalCompanyAdmissions}
                  onChange={(e) => setGlobalCompanyAdmissions(e.target.value)}
                  required
                />
              </div>
              <div className="col-12 d-flex justify-content-end mt-3">
                <button type="submit" style={buttonStyle} disabled={savingGlobal}>
                  {savingGlobal ? 'Saving...' : 'Save Global Targets'}
                </button>
              </div>
            </form>
          </div>

        </div>

        {/* Right Column: Register/Edit Form */}
        <div className="col-lg-8 col-md-7">

          {/* Staff Form: Create / Edit */}
          <div style={cardStyle} className="mb-4">
            <h2 style={{ ...headerStyle, fontSize: '1.1rem', marginBottom: '20px' }}>
              {isEditingStaff ? `Modify Details: ${name}` : 'Register New Staff Member'}
            </h2>
            {!isEditingStaff && (
              <div className="alert alert-info py-2 px-3 mb-3" style={{ fontSize: '0.78rem', background: 'rgba(99, 102, 241, 0.08)', border: '1px solid rgba(99, 102, 241, 0.15)', color: 'var(--rms-text)', borderRadius: '8px' }}>
                <i className="bi bi-info-circle me-1" />
                Only basic fields are needed. Staff will complete their profile (name, photo, department, etc.) after first login via Settings.
              </div>
            )}
            <form onSubmit={handleSaveStaff} className="row g-3">

              {/* Always visible: Email */}
              <div className={isEditingStaff ? 'col-md-6' : 'col-md-6'}>
                <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Email / Username</label>
                <input type="email" className="form-control" style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>

              {/* Always visible: Password */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Password {isEditingStaff && '(Leave blank to keep current)'}</label>
                <input type="password" className="form-control" style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} value={password} onChange={(e) => setPassword(e.target.value)} required={!isEditingStaff} />
              </div>

              {/* Always visible: Employee ID */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Employee ID</label>
                <input type="text" className="form-control" style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} placeholder="EMP-XXXX" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} />
              </div>

              {/* Always visible: Role */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Role</label>
                <select
                  className="form-select"
                  style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="HR_RECRUITER">Staff Member</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>

              {/* Always visible: Staff Category */}
              <div className="col-md-6">
                <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Staff Category</label>
                <select
                  className="form-select"
                  style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                  value={staffCategory}
                  onChange={(e) => setStaffCategory(e.target.value)}
                >
                  <option value="checklist">Check list follow up's</option>
                  <option value="student_speak">Internal speak to the students</option>
                </select>
              </div>

              {/* Only show these fields when EDITING an existing staff member */}
              {isEditingStaff && (
                <>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Full Name</label>
                    <input type="text" className="form-control" style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Department</label>
                    <select
                      className="form-select"
                      style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                    >
                      <option value="CAD">CAD</option>
                      <option value="IT">IT</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Designation / Branch</label>
                    <input type="text" className="form-control" style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} placeholder="e.g. Design Engineer" value={designation} onChange={(e) => setDesignation(e.target.value)} />
                  </div>

                  {/* Profile Photo Uploader */}
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Profile Photo</label>
                    <div className="d-flex align-items-center gap-3">
                      <input
                        type="file"
                        accept="image/*"
                        className="form-control"
                        style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                        onChange={handleImageUpload}
                        disabled={uploadingImage}
                      />
                      {uploadingImage && (
                        <div className="spinner-border spinner-border-sm text-primary" role="status" />
                      )}
                      {photoUrl && !uploadingImage && (
                        <div style={{ width: '40px', height: '40px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--rms-border)', flexShrink: 0 }}>
                          <img src={photoUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Target configurations */}
                  <div className="col-12 mt-4">
                    <h5 style={{ ...headerStyle, fontSize: '0.95rem', borderBottom: '1px solid var(--rms-border)', paddingBottom: '8px', marginBottom: '16px' }}>
                      Target Settings (Personal)
                    </h5>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Personal Target (₹)</label>
                    <input type="number" className="form-control" style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} value={personalTarget} onChange={(e) => setPersonalTarget(e.target.value)} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Personal Admissions Target</label>
                    <input type="number" className="form-control" style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} value={personalAdmissionTarget} onChange={(e) => setPersonalAdmissionTarget(e.target.value)} />
                  </div>
                </>
              )}

              <div className="col-12 d-flex justify-content-end gap-2 mt-4">
                {isEditingStaff && (
                  <button type="button" style={outlineButtonStyle} onClick={resetStaffForm}>Cancel</button>
                )}
                <button type="submit" style={buttonStyle}>
                  {isEditingStaff ? 'Update Staff Member' : 'Register Staff Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      ) : (
        /* Audit Logs View */
        <div style={cardStyle}>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
            <div>
              <h2 style={{ ...headerStyle, fontSize: '1.2rem' }}>System Audit Logs</h2>
              <p style={{ color: 'var(--rms-text-muted)', fontSize: '0.8rem', margin: 0 }}>
                Chronological history of security, recruitment, and configuration changes.
              </p>
            </div>
            <button
              style={outlineButtonStyle}
              onClick={fetchAuditLogs}
              disabled={loadingLogs}
            >
              {loadingLogs ? (
                <span className="spinner-border spinner-border-sm me-1" role="status" />
              ) : (
                <i className="bi bi-arrow-clockwise me-1" />
              )}
              Refresh Logs
            </button>
          </div>

          {/* Filters Bar */}
          <div className="row g-3 mb-4">
            <div className="col-md-6 col-lg-8">
              <div style={{ position: 'relative' }}>
                <i className="bi bi-search" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--rms-text-muted)' }} />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search logs by email, action, details..."
                  value={logsSearchQuery}
                  onChange={(e) => setLogsSearchQuery(e.target.value)}
                  style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px', paddingLeft: '36px' }}
                />
              </div>
            </div>
            <div className="col-md-6 col-lg-4">
              <select
                className="form-select"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
              >
                <option value="ALL">All Action Types</option>
                {Array.from(new Set(auditLogs.map(l => l.action))).map(act => (
                  <option key={act} value={act}>{act}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Audit Logs Table */}
          {loadingLogs && auditLogs.length === 0 ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" />
              <p className="mt-2" style={{ color: 'var(--rms-text-muted)' }}>Loading system logs...</p>
            </div>
          ) : filteredAuditLogs.length === 0 ? (
            <p style={{ color: 'var(--rms-text-muted)', textAlign: 'center', padding: '48px 0' }}>
              No audit logs found matching the filters.
            </p>
          ) : (
            <div className="table-responsive" style={{ maxHeight: '600px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle" style={{ color: 'var(--rms-text)', borderColor: 'var(--rms-border)' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--rms-border)', color: 'var(--rms-text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    <th style={{ padding: '12px 16px' }}>Timestamp</th>
                    <th style={{ padding: '12px 16px' }}>User Email</th>
                    <th style={{ padding: '12px 16px' }}>Action</th>
                    <th style={{ padding: '12px 16px' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAuditLogs.map((log) => {
                    const badge = getActionBadgeColor(log.action);
                    return (
                      <tr key={log.id} style={{ borderBottom: '1px solid var(--rms-border)' }}>
                        <td style={{ padding: '12px 16px', fontSize: '0.85rem', whiteSpace: 'nowrap', color: 'var(--rms-text-muted)' }}>
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '0.85rem', fontWeight: 600 }}>
                          {log.userEmail}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '4px 8px',
                            borderRadius: '6px',
                            textTransform: 'uppercase',
                            background: badge.bg,
                            color: badge.color
                          }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '0.85rem', color: 'var(--rms-text-muted)', maxWidth: '400px', wordBreak: 'break-word' }}>
                          {log.details}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
