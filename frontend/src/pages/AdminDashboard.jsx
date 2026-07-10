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

  useEffect(() => {
    fetchStaff();
  }, []);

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
    </div>
  );
}
