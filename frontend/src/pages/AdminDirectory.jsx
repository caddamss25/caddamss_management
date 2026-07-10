import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { toast } from 'react-toastify';
import html2canvas from 'html2canvas';
import pptxgen from 'pptxgenjs';

export default function AdminDirectory() {
  const [staffList, setStaffList] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('weekly'); // 'weekly' or 'monthly'

  // Search/dropdown states
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Review records for the selected staff member
  const [weeklyReviews, setWeeklyReviews] = useState([]);
  const [monthlyReviews, setMonthlyReviews] = useState([]);

  // The currently selected record to view in the detailed card layout
  const [activeWeeklyRecord, setActiveWeeklyRecord] = useState(null);
  const [activeMonthlyRecord, setActiveMonthlyRecord] = useState(null);

  // Edit / Override / Create state
  const [editingReview, setEditingReview] = useState(null); // { type: 'week'|'month', data: {...} }
  const [newReview, setNewReview] = useState(null); // { type: 'week'|'month', data: {...} }
  const [fetchingReviews, setFetchingReviews] = useState(false);

  // Stats (actual achievements)
  const [selectedStaffStats, setSelectedStaffStats] = useState({ yourAdmissions: 0, totalAdmissions: 0 });

  // Load staff list
  const fetchStaff = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/api/admin/users');
      setStaffList(data);
      if (data.length > 0) {
        selectStaff(data[0]);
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

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch reviews for selected staff member
  const selectStaff = async (staff) => {
    setSelectedStaff(staff);
    setSearchQuery(staff.name || '');
    setDropdownOpen(false);
    setEditingReview(null);
    setNewReview(null);
    try {
      setFetchingReviews(true);
      const weeklyRes = await api.get(`/api/reviews/weekly/${staff.id}`);
      const monthlyRes = await api.get(`/api/reviews/monthly/${staff.id}`);
      const statsRes = await api.get(`/api/reviews/stats/${staff.id}`);

      setWeeklyReviews(weeklyRes.data);
      setMonthlyReviews(monthlyRes.data);
      setSelectedStaffStats(statsRes.data);

      // Auto-select latest record to view in dashboard card layout
      if (weeklyRes.data && weeklyRes.data.length > 0) {
        setActiveWeeklyRecord(weeklyRes.data[0]);
      } else {
        setActiveWeeklyRecord(null);
      }

      if (monthlyRes.data && monthlyRes.data.length > 0) {
        setActiveMonthlyRecord(monthlyRes.data[0]);
      } else {
        setActiveMonthlyRecord(null);
      }
    } catch (err) {
      toast.error('Failed to fetch staff reviews');
    } finally {
      setFetchingReviews(false);
    }
  };

  // Malpractice/Review overrides
  const handleEditReviewClick = (type, review) => {
    setEditingReview({ type, data: { ...review } });
  };

  const handleUpdateReview = async (e) => {
    e.preventDefault();
    const { type, data } = editingReview;
    try {
      if (type === 'week') {
        await api.post(`/api/reviews/weekly/${selectedStaff.id}`, data);
        toast.success('Weekly review corrected successfully');

        // Refresh reviews & stats
        const res = await api.get(`/api/reviews/weekly/${selectedStaff.id}`);
        setWeeklyReviews(res.data);
        const statsRes = await api.get(`/api/reviews/stats/${selectedStaff.id}`);
        setSelectedStaffStats(statsRes.data);

        // Update active record display
        const updatedRecord = res.data.find(r => r.id === data.id);
        if (updatedRecord) setActiveWeeklyRecord(updatedRecord);
      } else {
        await api.post(`/api/reviews/monthly/${selectedStaff.id}`, data);
        toast.success('Monthly review corrected successfully');

        // Refresh reviews & stats
        const res = await api.get(`/api/reviews/monthly/${selectedStaff.id}`);
        setMonthlyReviews(res.data);
        const statsRes = await api.get(`/api/reviews/stats/${selectedStaff.id}`);
        setSelectedStaffStats(statsRes.data);

        // Update active record display
        const updatedRecord = res.data.find(r => r.id === data.id);
        if (updatedRecord) setActiveMonthlyRecord(updatedRecord);
      }
      setEditingReview(null);
    } catch (err) {
      toast.error('Failed to update review metrics');
    }
  };

  const handleCreateReview = async (e) => {
    e.preventDefault();
    const { type, data } = newReview;
    try {
      if (type === 'week') {
        if (!data.weekStartDate || !data.weekEndDate) return toast.error("Start and end dates are required");
        await api.post(`/api/reviews/weekly/${selectedStaff.id}`, data);
        toast.success('Weekly review record added successfully');
      } else {
        if (!data.month) return toast.error("Month string is required");
        await api.post(`/api/reviews/monthly/${selectedStaff.id}`, data);
        toast.success('Monthly review record added successfully');
      }

      // Refresh reviews & stats
      const weeklyRes = await api.get(`/api/reviews/weekly/${selectedStaff.id}`);
      setWeeklyReviews(weeklyRes.data);
      const monthlyRes = await api.get(`/api/reviews/monthly/${selectedStaff.id}`);
      setMonthlyReviews(monthlyRes.data);
      const statsRes = await api.get(`/api/reviews/stats/${selectedStaff.id}`);
      setSelectedStaffStats(statsRes.data);

      setNewReview(null);
    } catch (err) {
      toast.error('Failed to create review record');
    }
  };

  const downloadAsPPT = async () => {
    const node = document.getElementById('dashboard-ppt-container');
    if (!node) return;
    
    try {
      const canvas = await html2canvas(node, {
        scale: 2, 
        useCORS: true,
        backgroundColor: '#82c91e'
      });
      
      const imgData = canvas.toDataURL('image/png');
      
      let pptx = new pptxgen();
      let slide = pptx.addSlide();
      
      // Calculate aspect ratio so it fills nicely. The image is rectangular and wide.
      slide.addImage({ data: imgData, x: 0, y: 0, w: '100%', h: '100%', sizing: { type: 'contain' } });
      
      pptx.writeFile({ fileName: `Staff_Performance_${selectedStaff.name || 'Dashboard'}.pptx` });
      toast.success('Downloaded as PPTX successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PPT');
    }
  };

  // Filter staff list based on query
  const filteredStaff = staffList.filter(s =>
    s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.employeeId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

  // Styling tokens specifically matching the mockup
  const mockupContainerStyle = {
    background: 'linear-gradient(135deg, #a8e063, #56ab2f)',
    borderRadius: '16px',
    padding: '30px',
    color: '#000',
    fontFamily: '"Outfit", "Segoe UI", sans-serif',
    boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
    border: '1px solid #4a9426',
    position: 'relative'
  };

  const profileCardStyle = {
    background: '#ffffff',
    borderRadius: '16px',
    padding: '24px 16px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
    textAlign: 'center',
    height: '100%',
    color: '#333'
  };

  const officeUseStyle = {
    background: 'linear-gradient(to right, #d4d4d4, #ffffff, #d4d4d4)',
    borderRadius: '8px',
    padding: '12px 20px',
    boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.1)',
    marginTop: '24px',
    border: '1px solid #b5b5b5'
  };

  const tableHeaderStyle = {
    color: '#000000',
    fontSize: '1.45rem',
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: '12px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  };

  const cellLabelStyle = {
    background: '#85d93d',
    border: '2px solid #000000',
    padding: '12px 16px',
    fontWeight: '800',
    fontSize: '0.95rem',
    color: '#000000'
  };

  const cellValueStyle = {
    background: '#85d93d',
    border: '2px solid #000000',
    padding: '12px 16px',
    fontWeight: '900',
    fontSize: '1.15rem',
    color: '#000000',
    textAlign: 'center'
  };

  return (
    <div className="container-fluid py-4" style={{ minHeight: '90vh', background: 'var(--rms-bg)', color: 'var(--rms-text)' }}>

      {/* Title Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontWeight: 800, color: 'var(--rms-text)', fontSize: '1.35rem', marginBottom: '0' }}>
            Staff Performance Board
          </h1>
          <p style={{ color: 'var(--rms-text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Analyze staff records in the dashboard structure and perform corrections.
          </p>
        </div>

        {/* Top Search Dropdown Selector */}
        <div ref={dropdownRef} style={{ position: 'relative', width: '320px' }}>
          <div style={{ position: 'relative' }}>
            <i className="bi bi-search" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--rms-text-muted)' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Search staff name or employee ID..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px', paddingLeft: '36px' }}
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(''); setDropdownOpen(true); }}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--rms-text-muted)', padding: 0 }}
              >
                <i className="bi bi-x-circle-fill" />
              </button>
            )}
          </div>

          {/* Matches List Dropdown */}
          {dropdownOpen && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 5px)', left: 0, right: 0,
              background: 'var(--rms-surface-solid)', border: '1px solid var(--rms-border)',
              borderRadius: '8px', boxShadow: 'var(--rms-shadow)', zIndex: 1050,
              maxHeight: '260px', overflowY: 'auto', padding: '6px 0'
            }}>
              {loading ? (
                <div className="text-center py-3">
                  <div className="spinner-border spinner-border-sm text-primary" role="status" />
                </div>
              ) : filteredStaff.length === 0 ? (
                <div style={{ padding: '12px 16px', color: 'var(--rms-text-muted)', fontSize: '0.85rem' }}>No staff members match.</div>
              ) : (
                filteredStaff.map((staff) => (
                  <div
                    key={staff.id}
                    onClick={() => selectStaff(staff)}
                    style={{
                      padding: '10px 16px', cursor: 'pointer',
                      background: selectedStaff?.id === staff.id ? 'var(--rms-surface-2)' : 'transparent',
                      color: 'var(--rms-text)', display: 'flex', alignItems: 'center', gap: '10px'
                    }}
                    className="hover-bg-surface-2"
                  >
                    <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--rms-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 'bold', overflow: 'hidden' }}>
                      {staff.photoUrl ? (
                        <img src={staff.photoUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        staff.name?.[0]?.toUpperCase()
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{staff.name}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--rms-text-muted)' }}>{staff.employeeId || 'No ID'} • {staff.department}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Layout Display */}
      {selectedStaff ? (
        <div className="d-flex flex-column gap-4">

          {/* Tab Switcher - Weekly / Monthly */}
          <div className="d-flex justify-content-between align-items-center">
            <div /> {/* spacer */}
            <div className="glass-tab-container p-1 rounded-pill d-flex" style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)' }}>
              <button
                className={`btn rounded-pill px-4 py-2 font-outfit ${activeTab === 'weekly' ? 'btn-primary-glass text-white' : 'border-0 text-decoration-none'}`}
                style={{ color: activeTab === 'weekly' ? '#ffffff' : 'rgba(255, 255, 255, 0.65)', fontWeight: '600' }}
                onClick={() => setActiveTab('weekly')}
              >
                Weekly Review
              </button>
              <button
                className={`btn rounded-pill px-4 py-2 font-outfit ${activeTab === 'monthly' ? 'btn-primary-glass text-white' : 'border-0 text-decoration-none'}`}
                style={{ color: activeTab === 'monthly' ? '#ffffff' : 'rgba(255, 255, 255, 0.65)', fontWeight: '600' }}
                onClick={() => setActiveTab('monthly')}
              >
                Monthly Review
              </button>
            </div>
            
            <button 
              onClick={downloadAsPPT} 
              className="btn btn-sm" 
              style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', fontWeight: 600, padding: '8px 16px', borderRadius: '8px' }}
              title="Download Dashboard as PowerPoint"
            >
              <i className="bi bi-file-earmark-slides text-primary me-2" /> Download PPT
            </button>
          </div>

          {/* THE MOCKUP DASHBOARD CARD VIEW */}
          <div id="dashboard-ppt-container" style={{ ...mockupContainerStyle, overflow: 'hidden' }}>
            {fetchingReviews && (
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(8, 11, 17, 0.45)', backdropFilter: 'blur(5px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 100, borderRadius: '16px'
              }}>
                <div className="spinner-border text-light-green" role="status" style={{ width: '3rem', height: '3rem', color: '#4a9426' }}>
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            )}
            <div className="row g-4 align-items-stretch">

              {/* Left Profile Card (White Card) */}
              <div className="col-12 col-md-4 col-lg-3 mb-4 mb-md-0">
                <div style={profileCardStyle}>
                  <div style={{
                    width: '120px',
                    height: '120px',
                    overflow: 'hidden',
                    borderRadius: '50%',
                    border: '3px solid #56ab2f',
                    margin: '0 auto 16px auto',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                  }}>
                    {selectedStaff.photoUrl ? (
                      <img src={selectedStaff.photoUrl} alt={selectedStaff.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{
                        width: '100%', height: '100%', background: '#56ab2f', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', fontWeight: 'bold'
                      }}>
                        {selectedStaff.name?.[0]?.toUpperCase()}
                      </div>
                    )}
                  </div>
                  <h4 style={{ fontWeight: '800', fontSize: '1.2rem', marginBottom: '18px', color: '#000' }}>{selectedStaff.name}</h4>

                  <div style={{ textAlign: 'left', padding: '0 8px', fontSize: '0.85rem' }}>
                    <div className="mb-2">
                      <span style={{ fontSize: '0.68rem', color: '#999', display: 'block', fontWeight: '700', textTransform: 'uppercase' }}>Employee ID</span>
                      <strong style={{ color: '#111' }}>{selectedStaff.employeeId || 'N/A'}</strong>
                    </div>
                    <div className="mb-2">
                      <span style={{ fontSize: '0.68rem', color: '#999', display: 'block', fontWeight: '700', textTransform: 'uppercase' }}>Department</span>
                      <strong style={{ color: '#111' }}>{selectedStaff.department || 'N/A'}</strong>
                    </div>
                    <div className="mb-2">
                      <span style={{ fontSize: '0.68rem', color: '#999', display: 'block', fontWeight: '700', textTransform: 'uppercase' }}>Branch / Designation</span>
                      <strong style={{ color: '#111' }}>{selectedStaff.designation || 'N/A'}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.68rem', color: '#999', display: 'block', fontWeight: '700', textTransform: 'uppercase' }}>Staff Category</span>
                      <span style={{
                        fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase',
                        padding: '3px 10px', borderRadius: '4px', display: 'inline-block', marginTop: '2px',
                        background: selectedStaff.staffCategory === 'student_speak' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(34, 197, 94, 0.15)',
                        color: selectedStaff.staffCategory === 'student_speak' ? '#3b82f6' : '#22c55e'
                      }}>
                        {selectedStaff.staffCategory === 'student_speak' ? ' Student Speak' : ' Checklist'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side Review Columns */}
              <div className="col-12 col-md-8 col-lg-9 d-flex flex-column justify-content-between">

                {/* Selector Header inside the card */}
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#000' }}>Staff Performance Dashboard</span>
                  {activeTab === 'weekly' ? (
                    weeklyReviews.length > 0 && (
                      <select
                        className="form-select form-select-sm w-auto mockup-select"
                        value={activeWeeklyRecord?.id || ''}
                        onChange={(e) => {
                          const rec = weeklyReviews.find(r => r.id === e.target.value);
                          if (rec) setActiveWeeklyRecord(rec);
                        }}
                      >
                        {weeklyReviews.map(w => (
                          <option key={w.id} value={w.id}>{w.weekStartDate} to {w.weekEndDate}</option>
                        ))}
                      </select>
                    )
                  ) : (
                    monthlyReviews.length > 0 && (
                      <select
                        className="form-select form-select-sm w-auto mockup-select"
                        value={activeMonthlyRecord?.id || ''}
                        onChange={(e) => {
                          const rec = monthlyReviews.find(r => r.id === e.target.value);
                          if (rec) setActiveMonthlyRecord(rec);
                        }}
                      >
                        {monthlyReviews.map(m => (
                          <option key={m.id} value={m.id}>{m.month}</option>
                        ))}
                      </select>
                    )
                  )}
                </div>

                {/* Main Tables Grid */}
                {activeTab === 'weekly' ? (
                  activeWeeklyRecord ? (
                    <div className="row g-4 align-items-center position-relative">

                      {/* Left Column: Weekly Review */}
                      <div className="col-12 col-md-6 position-relative mb-4 mb-md-0" style={{ zIndex: 2 }}>
                        <h4 style={tableHeaderStyle}>Weekly Review</h4>
                        <div className="d-flex justify-content-center gap-4 mb-3 text-white fw-bold">
                          <div>From: <span style={{ textDecoration: 'underline' }}>{activeWeeklyRecord.weekStartDate}</span></div>
                          <div>To: <span style={{ textDecoration: 'underline' }}>{activeWeeklyRecord.weekEndDate}</span></div>
                        </div>

                        <div className="d-flex flex-column" style={{ borderRadius: '8px', overflow: 'hidden' }}>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>{selectedStaff.staffCategory === 'student_speak' ? 'Student speaked' : "Total Check List's"}</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>{activeWeeklyRecord.thisWeekChecklist}</div>
                          </div>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>Admissions Confirmed</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>{activeWeeklyRecord.thisWeekAdmissions}</div>
                          </div>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>This week Collection's</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>₹{activeWeeklyRecord.thisWeekCollection?.toLocaleString('en-IN')}</div>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Next Week Review */}
                      <div className="col-12 col-md-6 position-relative" style={{ zIndex: 2 }}>
                        <h4 style={tableHeaderStyle}>Next Week Review</h4>
                        <div className="d-flex justify-content-center gap-4 mb-3 text-white fw-bold">
                          {/* Placeholder alignment */}
                          <div style={{ opacity: 0 }}>From: 00/00/0000</div>
                        </div>

                        <div className="d-flex flex-column" style={{ borderRadius: '8px', overflow: 'hidden' }}>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>{selectedStaff.staffCategory === 'student_speak' ? 'Expected' : 'Expected Check List'}</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>{activeWeeklyRecord.nextWeekChecklist}</div>
                          </div>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>Admissions Target</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>{activeWeeklyRecord.nextWeekAdmissions}</div>
                          </div>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>Next Week Collection's</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>₹{activeWeeklyRecord.nextWeekCollection?.toLocaleString('en-IN')}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-5 text-white fw-bold">No weekly review data submitted yet for {selectedStaff.name}.</div>
                  )
                ) : (
                  activeMonthlyRecord ? (
                    <div className="row g-4 align-items-center position-relative">

                      {/* Left Column: Monthly Review */}
                      <div className="col-12 col-md-6 position-relative mb-4 mb-md-0" style={{ zIndex: 2 }}>
                        <h4 style={tableHeaderStyle}>Monthly Review</h4>
                        <div className="d-flex justify-content-center gap-4 mb-3 text-white fw-bold">
                          <div>Month: <span style={{ textDecoration: 'underline' }}>{activeMonthlyRecord.month}</span></div>
                        </div>

                        <div className="d-flex flex-column" style={{ borderRadius: '8px', overflow: 'hidden' }}>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>{selectedStaff.staffCategory === 'student_speak' ? 'Student speaked' : "Total Check List's"}</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>{activeMonthlyRecord.thisMonthChecklist}</div>
                          </div>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>Admissions Confirmed</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>{activeMonthlyRecord.thisMonthAdmissions}</div>
                          </div>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>This month Collection's</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>₹{activeMonthlyRecord.thisMonthCollection?.toLocaleString('en-IN')}</div>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Next Month Review */}
                      <div className="col-12 col-md-6 position-relative" style={{ zIndex: 2 }}>
                        <h4 style={tableHeaderStyle}>Next Month Review</h4>
                        <div className="d-flex justify-content-center gap-4 mb-3 text-white fw-bold">
                          <div style={{ opacity: 0 }}>Placeholder</div>
                        </div>

                        <div className="d-flex flex-column" style={{ borderRadius: '8px', overflow: 'hidden' }}>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>{selectedStaff.staffCategory === 'student_speak' ? 'Expected' : 'Expected Check List'}</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>{activeMonthlyRecord.nextMonthChecklist}</div>
                          </div>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>Admissions Target</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>{activeMonthlyRecord.nextMonthAdmissions}</div>
                          </div>
                          <div className="d-flex">
                            <div className="flex-grow-1" style={cellLabelStyle}>Next Month Collection's</div>
                            <div style={{ ...cellValueStyle, width: '180px' }}>₹{activeMonthlyRecord.nextMonthCollection?.toLocaleString('en-IN')}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-5 text-white fw-bold">No monthly review data submitted yet for {selectedStaff.name}.</div>
                  )
                )}

                {/* 3. Office Use Only status bar */}
                <div style={officeUseStyle}>
                  <div className="position-relative text-center">
                    <span style={{
                      position: 'absolute', top: '-24px', left: '50%', transform: 'translateX(-50%)',
                      background: '#ffffff', border: '1px solid #b5b5b5', borderRadius: '12px',
                      padding: '2px 14px', fontSize: '0.75rem', fontWeight: '800', fontStyle: 'italic', color: '#333'
                    }}>
                      Office Use Only
                    </span>
                    <div className="row g-2 align-items-center pt-2">
                      <div className="col-md-3 col-6 text-start text-md-center">
                        <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#555', textTransform: 'uppercase' }}>Company Target:</span>
                        <strong style={{ color: '#d60000', fontSize: '1.05rem', marginLeft: '6px' }}>₹{selectedStaff.companyTarget?.toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="col-md-3 col-6 text-start text-md-center">
                        <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#555', textTransform: 'uppercase' }}>Staff Target:</span>
                        <strong style={{ color: '#000000', fontSize: '1.05rem', marginLeft: '6px' }}>₹{selectedStaff.personalTarget?.toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="col-md-3 col-6 text-start text-md-center">
                        <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#555', textTransform: 'uppercase' }}>Total Admission:</span>
                        <strong style={{ color: '#000000', fontSize: '1.05rem', marginLeft: '6px' }}>{selectedStaff.totalAdmissions}</strong>
                      </div>
                      <div className="col-md-3 col-6 text-start text-md-center">
                        <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#555', textTransform: 'uppercase' }}>Staff Admission:</span>
                        <strong style={{ color: '#000000', fontSize: '1.05rem', marginLeft: '6px' }}>{selectedStaffStats.yourAdmissions}</strong>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* 4. Performance Override Logs Table Area (with edit buttons) */}
          <div style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', borderRadius: '10px', padding: '24px' }}>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h3 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontWeight: 800, color: 'var(--rms-text)', fontSize: '1.1rem', marginBottom: 0 }}>
                  Performance Records Log Table: {selectedStaff.name}
                </h3>
                <small style={{ color: 'var(--rms-text-muted)', fontSize: '0.78rem' }}>Direct override controls enabled for malpractice correction</small>
              </div>
              <div className="d-flex gap-2">
                <button 
                  onClick={() => {
                    setEditingReview(null);
                    setNewReview({ type: 'week', data: {
                      weekStartDate: '', weekEndDate: '', 
                      thisWeekChecklist: 0, thisWeekAdmissions: 0, thisWeekCollection: 0,
                      nextWeekChecklist: 0, nextWeekAdmissions: 0, nextWeekCollection: 0
                    }});
                  }}
                  className="btn btn-sm btn-primary d-flex align-items-center gap-1"
                >
                  <i className="bi bi-plus-circle" /> Add Weekly Record
                </button>
                <button 
                  onClick={() => {
                    setEditingReview(null);
                    setNewReview({ type: 'month', data: {
                      month: '',
                      thisMonthChecklist: 0, thisMonthAdmissions: 0, thisMonthCollection: 0,
                      nextMonthChecklist: 0, nextMonthAdmissions: 0, nextMonthCollection: 0
                    }});
                  }}
                  className="btn btn-sm btn-secondary d-flex align-items-center gap-1"
                >
                  <i className="bi bi-plus-circle" /> Add Monthly Record
                </button>
              </div>
            </div>

            {/* Creating metric form */}
            {newReview && (
              <div style={{
                background: 'var(--rms-surface-2)',
                border: '1px solid var(--rms-primary)',
                borderRadius: '8px',
                padding: '20px',
                marginBottom: '24px'
              }}>
                <h5 className="text-primary font-outfit mb-3" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                  <i className="bi bi-plus-circle me-2" />
                  Create New {newReview.type === 'week' ? 'Weekly' : 'Monthly'} Review Record
                </h5>
                <form onSubmit={handleCreateReview} className="row g-3">
                  
                  {newReview.type === 'week' ? (
                    <>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Week Start Date</label>
                        <input type="date" required className="form-control" style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} value={newReview.data.weekStartDate} onChange={e => setNewReview({ ...newReview, data: { ...newReview.data, weekStartDate: e.target.value } })} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Week End Date</label>
                        <input type="date" required className="form-control" style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} value={newReview.data.weekEndDate} onChange={e => setNewReview({ ...newReview, data: { ...newReview.data, weekEndDate: e.target.value } })} />
                      </div>
                    </>
                  ) : (
                    <div className="col-md-12">
                      <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Month String (e.g. July 2026)</label>
                      <input type="text" required className="form-control" style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }} placeholder="August 2026" value={newReview.data.month} onChange={e => setNewReview({ ...newReview, data: { ...newReview.data, month: e.target.value } })} />
                    </div>
                  )}

                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>
                      {selectedStaff.staffCategory === 'student_speak' ? 'Student Speaked' : 'Checklist Done'}
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={newReview.type === 'week' ? newReview.data.thisWeekChecklist : newReview.data.thisMonthChecklist}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNewReview({
                          ...newReview,
                          data: newReview.type === 'week' ? { ...newReview.data, thisWeekChecklist: val } : { ...newReview.data, thisMonthChecklist: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Confirmed Admissions</label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={newReview.type === 'week' ? newReview.data.thisWeekAdmissions : newReview.data.thisMonthAdmissions}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNewReview({
                          ...newReview,
                          data: newReview.type === 'week' ? { ...newReview.data, thisWeekAdmissions: val } : { ...newReview.data, thisMonthAdmissions: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Collections Made (₹)</label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={newReview.type === 'week' ? newReview.data.thisWeekCollection : newReview.data.thisMonthCollection}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNewReview({
                          ...newReview,
                          data: newReview.type === 'week' ? { ...newReview.data, thisWeekCollection: val } : { ...newReview.data, thisMonthCollection: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>
                      {selectedStaff.staffCategory === 'student_speak' ? 'Expected' : 'Expected Checklist'}
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={newReview.type === 'week' ? newReview.data.nextWeekChecklist : newReview.data.nextMonthChecklist}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNewReview({
                          ...newReview,
                          data: newReview.type === 'week' ? { ...newReview.data, nextWeekChecklist: val } : { ...newReview.data, nextMonthChecklist: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Expected Admissions</label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={newReview.type === 'week' ? newReview.data.nextWeekAdmissions : newReview.data.nextMonthAdmissions}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNewReview({
                          ...newReview,
                          data: newReview.type === 'week' ? { ...newReview.data, nextWeekAdmissions: val } : { ...newReview.data, nextMonthAdmissions: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Expected Collection (₹)</label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={newReview.type === 'week' ? newReview.data.nextWeekCollection : newReview.data.nextMonthCollection}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNewReview({
                          ...newReview,
                          data: newReview.type === 'week' ? { ...newReview.data, nextWeekCollection: val } : { ...newReview.data, nextMonthCollection: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-12 d-flex justify-content-end gap-2 mt-3">
                    <button type="button" style={outlineButtonStyle} className="btn-sm" onClick={() => setNewReview(null)}>Cancel</button>
                    <button type="submit" style={{ ...buttonStyle, background: 'var(--rms-primary)', color: '#fff' }} className="btn-sm">Save New Record</button>
                  </div>
                </form>
              </div>
            )}

            {/* Editing metric form */}
            {editingReview && (
              <div style={{
                background: 'var(--rms-surface-2)',
                border: '1px solid var(--rms-warning)',
                borderRadius: '8px',
                padding: '20px',
                marginBottom: '24px'
              }}>
                <h5 className="text-warning font-outfit mb-3" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                  <i className="bi bi-shield-exclamation me-2" />
                  Correcting Review Data ({editingReview.type === 'week' ? `Week of ${editingReview.data.weekStartDate}` : `Month: ${editingReview.data.month}`})
                </h5>
                <form onSubmit={handleUpdateReview} className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>
                      {selectedStaff.staffCategory === 'student_speak' ? 'Student Speaked' : 'Checklist Done'}
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={editingReview.type === 'week' ? editingReview.data.thisWeekChecklist : editingReview.data.thisMonthChecklist}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditingReview({
                          ...editingReview,
                          data: editingReview.type === 'week'
                            ? { ...editingReview.data, thisWeekChecklist: val }
                            : { ...editingReview.data, thisMonthChecklist: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Confirmed Admissions</label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={editingReview.type === 'week' ? editingReview.data.thisWeekAdmissions : editingReview.data.thisMonthAdmissions}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditingReview({
                          ...editingReview,
                          data: editingReview.type === 'week'
                            ? { ...editingReview.data, thisWeekAdmissions: val }
                            : { ...editingReview.data, thisMonthAdmissions: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Collections Made (₹)</label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={editingReview.type === 'week' ? editingReview.data.thisWeekCollection : editingReview.data.thisMonthCollection}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditingReview({
                          ...editingReview,
                          data: editingReview.type === 'week'
                            ? { ...editingReview.data, thisWeekCollection: val }
                            : { ...editingReview.data, thisMonthCollection: val }
                        });
                      }}
                    />
                  </div>

                  {/* Expected metric targets for next cycle */}
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>
                      {selectedStaff.staffCategory === 'student_speak' ? 'Expected' : 'Expected Checklist'}
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={editingReview.type === 'week' ? editingReview.data.nextWeekChecklist : editingReview.data.nextMonthChecklist}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditingReview({
                          ...editingReview,
                          data: editingReview.type === 'week'
                            ? { ...editingReview.data, nextWeekChecklist: val }
                            : { ...editingReview.data, nextMonthChecklist: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Expected Admissions</label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={editingReview.type === 'week' ? editingReview.data.nextWeekAdmissions : editingReview.data.nextMonthAdmissions}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditingReview({
                          ...editingReview,
                          data: editingReview.type === 'week'
                            ? { ...editingReview.data, nextWeekAdmissions: val }
                            : { ...editingReview.data, nextMonthAdmissions: val }
                        });
                      }}
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-uppercase" style={{ color: 'var(--rms-text-muted)', letterSpacing: '0.05em' }}>Expected Collection (₹)</label>
                    <input
                      type="number"
                      className="form-control"
                      style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', color: 'var(--rms-text)', borderRadius: '8px' }}
                      value={editingReview.type === 'week' ? editingReview.data.nextWeekCollection : editingReview.data.nextMonthCollection}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditingReview({
                          ...editingReview,
                          data: editingReview.type === 'week'
                            ? { ...editingReview.data, nextWeekCollection: val }
                            : { ...editingReview.data, nextMonthCollection: val }
                        });
                      }}
                    />
                  </div>

                  <div className="col-12 d-flex justify-content-end gap-2">
                    <button type="button" style={outlineButtonStyle} className="btn-sm" onClick={() => setEditingReview(null)}>Cancel Override</button>
                    <button type="submit" style={{ ...buttonStyle, background: 'var(--rms-warning)', color: '#000' }} className="btn-sm">Confirm Correction</button>
                  </div>
                </form>
              </div>
            )}

            {/* Weekly Records list */}
            {activeTab === 'weekly' && (
              <>
                <h5 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontWeight: 700, fontSize: '0.9rem', marginBottom: '12px', color: 'var(--rms-text)' }}>Weekly Records List</h5>
                <div className="table-responsive" style={{ borderRadius: '8px', border: '1px solid var(--rms-border)', overflow: 'hidden' }}>
                  <table className="table table-hover align-middle mb-0" style={{ background: 'var(--rms-surface)', color: 'var(--rms-text)' }}>
                    <thead>
                      <tr style={{ background: 'var(--rms-surface-2)', borderBottom: '1px solid var(--rms-border)' }}>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px' }}>Week Span</th>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px' }}>Checklist Done / Target</th>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px' }}>Admissions Done / Target</th>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px' }}>Collections Done / Target</th>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weeklyReviews.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center" style={{ color: 'var(--rms-text-muted)', padding: '24px' }}>No weekly data submitted yet.</td>
                        </tr>
                      ) : (
                        weeklyReviews.map((w) => (
                          <tr
                            key={w.id}
                            style={{
                              borderBottom: '1px solid var(--rms-border)',
                              cursor: 'pointer',
                              background: activeWeeklyRecord?.id === w.id ? 'var(--rms-surface-2)' : 'transparent'
                            }}
                            onClick={() => setActiveWeeklyRecord(w)}
                          >
                            <td style={{ padding: '12px 16px', fontWeight: 600 }}>{w.weekStartDate} to {w.weekEndDate}</td>
                            <td style={{ padding: '12px 16px' }}>{w.thisWeekChecklist} / <span style={{ color: 'var(--rms-text-muted)' }}>{w.nextWeekChecklist}</span></td>
                            <td style={{ padding: '12px 16px' }}>{w.thisWeekAdmissions} / <span style={{ color: 'var(--rms-text-muted)' }}>{w.nextWeekAdmissions || selectedStaff.personalAdmissionTarget}</span></td>
                            <td style={{ padding: '12px 16px' }}>₹{w.thisWeekCollection?.toLocaleString('en-IN')} / <span style={{ color: 'var(--rms-text-muted)' }}>₹{(w.nextWeekCollection || selectedStaff.personalTarget)?.toLocaleString('en-IN')}</span></td>
                            <td style={{ padding: '12px 16px', textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                              <button
                                style={{ ...outlineButtonStyle, padding: '4px 8px', fontSize: '0.72rem', color: 'var(--rms-warning)', borderColor: 'var(--rms-warning)' }}
                                onClick={() => handleEditReviewClick('week', w)}
                              >
                                <i className="bi bi-shield-exclamation me-1" /> Edit
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* Monthly Records list */}
            {activeTab === 'monthly' && (
              <>
                <h5 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontWeight: 700, fontSize: '0.9rem', marginBottom: '12px', color: 'var(--rms-text)' }}>Monthly Records List</h5>
                <div className="table-responsive" style={{ borderRadius: '8px', border: '1px solid var(--rms-border)', overflow: 'hidden' }}>
                  <table className="table table-hover align-middle mb-0" style={{ background: 'var(--rms-surface)', color: 'var(--rms-text)' }}>
                    <thead>
                      <tr style={{ background: 'var(--rms-surface-2)', borderBottom: '1px solid var(--rms-border)' }}>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px' }}>Month</th>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px' }}>Checklist Done / Target</th>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px' }}>Admissions Done / Target</th>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px' }}>Collections Done / Target</th>
                        <th style={{ color: 'var(--rms-text-muted)', fontSize: '0.72rem', padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyReviews.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center" style={{ color: 'var(--rms-text-muted)', padding: '24px' }}>No monthly data submitted yet.</td>
                        </tr>
                      ) : (
                        monthlyReviews.map((m) => (
                          <tr
                            key={m.id}
                            style={{
                              borderBottom: '1px solid var(--rms-border)',
                              cursor: 'pointer',
                              background: activeMonthlyRecord?.id === m.id ? 'var(--rms-surface-2)' : 'transparent'
                            }}
                            onClick={() => setActiveMonthlyRecord(m)}
                          >
                            <td style={{ padding: '12px 16px', fontWeight: 600 }}>{m.month}</td>
                            <td style={{ padding: '12px 16px' }}>{m.thisMonthChecklist} / <span style={{ color: 'var(--rms-text-muted)' }}>{m.nextMonthChecklist}</span></td>
                            <td style={{ padding: '12px 16px' }}>{m.thisMonthAdmissions} / <span style={{ color: 'var(--rms-text-muted)' }}>{m.nextMonthAdmissions || selectedStaff.personalAdmissionTarget}</span></td>
                            <td style={{ padding: '12px 16px' }}>₹{m.thisMonthCollection?.toLocaleString('en-IN')} / <span style={{ color: 'var(--rms-text-muted)' }}>₹{(m.nextMonthCollection || selectedStaff.personalTarget)?.toLocaleString('en-IN')}</span></td>
                            <td style={{ padding: '12px 16px', textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                              <button
                                style={{ ...outlineButtonStyle, padding: '4px 8px', fontSize: '0.72rem', color: 'var(--rms-warning)', borderColor: 'var(--rms-warning)' }}
                                onClick={() => handleEditReviewClick('month', m)}
                              >
                                <i className="bi bi-shield-exclamation me-1" /> Edit
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

          </div>

        </div>
      ) : (
        <div style={{ background: 'var(--rms-surface)', border: '1px solid var(--rms-border)', borderRadius: '10px', padding: '24px' }} className="text-center py-5">
          <p style={{ color: 'var(--rms-text-muted)' }}>Select a staff member from the search bar at the top to display records.</p>
        </div>
      )}
    </div>
  );
}
