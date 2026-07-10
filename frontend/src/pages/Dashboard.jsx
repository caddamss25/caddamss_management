import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import AdminDirectory from './AdminDirectory';

export default function Dashboard() {
  const { user } = useAuth();

  if (user?.role === 'ADMIN') {
    return <AdminDirectory />;
  }

  const [activeTab, setActiveTab] = useState('weekly'); // 'weekly' or 'monthly'
  const [dbUser, setDbUser] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch current user details dynamically
  const fetchCurrentUser = async () => {
    try {
      const { data } = await api.get('/api/auth/me');
      setDbUser(data);
    } catch (err) {
      console.error('Failed to load fresh user targets', err);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchCurrentUser();
    }
  }, [user]);

  // Profile fields (derived from logged in user or fetched dbUser)
  const profileName = dbUser?.name || user?.name || 'Deepak . N.S';
  const profileId = dbUser?.employeeId || user?.employeeId || 'EMP-0123';
  const profileDept = dbUser?.department || user?.department || 'CAD';
  const profileBranch = dbUser?.designation || user?.designation || 'Design Engineer';
  const profilePhoto = dbUser?.photoUrl || user?.photoUrl || '';
  const isStudentSpeak = (dbUser?.staffCategory || 'checklist') === 'student_speak';

  // Weekly review form fields
  const [weekStartDate, setWeekStartDate] = useState('2026-07-06');
  const [weekEndDate, setWeekEndDate] = useState('2026-07-10');
  const [thisWeekChecklist, setThisWeekChecklist] = useState(90);
  const [thisWeekAdmissions, setThisWeekAdmissions] = useState(15);
  const [thisWeekCollection, setThisWeekCollection] = useState(50000);
  const [nextWeekChecklist, setNextWeekChecklist] = useState(60);
  const [nextWeekAdmissions, setNextWeekAdmissions] = useState(25);
  const [nextWeekCollection, setNextWeekCollection] = useState(100000);

  // Monthly review form fields
  const [monthStr, setMonthStr] = useState('2026-07');
  const [thisMonthChecklist, setThisMonthChecklist] = useState(400);
  const [thisMonthAdmissions, setThisMonthAdmissions] = useState(60);
  const [thisMonthCollection, setThisMonthCollection] = useState(250000);
  const [nextMonthChecklist, setNextMonthChecklist] = useState(300);
  const [nextMonthAdmissions, setNextMonthAdmissions] = useState(80);
  const [nextMonthCollection, setNextMonthCollection] = useState(500000);

  // Office Use Only statistics
  const [yourAdmissionTotal, setYourAdmissionTotal] = useState(20);
  const [totalAdmissionGlobal, setTotalAdmissionGlobal] = useState(50);

  // Targets from user record
  const companyTarget = dbUser?.companyTarget ?? user?.companyTarget ?? 700000;
  const yourTarget = dbUser?.personalTarget ?? user?.personalTarget ?? 100000;
  const companyAdmissions = dbUser?.totalAdmissions ?? user?.totalAdmissions ?? 50;
  const personalAdmissions = yourAdmissionTotal;

  // Load reviews for current selections
  const loadWeeklyReview = async (date) => {
    try {
      setLoading(true);
      const { data } = await api.get(`/api/reviews/weekly/${user.id}/search?startDate=${date}`);
      if (data && data.id) {
        setWeekEndDate(data.weekEndDate || '');
        setThisWeekChecklist(data.thisWeekChecklist || 0);
        setThisWeekAdmissions(data.thisWeekAdmissions || 0);
        setThisWeekCollection(data.thisWeekCollection || 0);
        setNextWeekChecklist(data.nextWeekChecklist || 90);
        setNextWeekAdmissions(data.nextWeekAdmissions || dbUser?.personalAdmissionTarget || user?.personalAdmissionTarget || 20);
        setNextWeekCollection(data.nextWeekCollection || dbUser?.personalTarget || user?.personalTarget || 50000);
      } else {
        // clear fields for new entry
        setThisWeekChecklist(0);
        setThisWeekAdmissions(0);
        setThisWeekCollection(0);
        setNextWeekChecklist(90);
        setNextWeekAdmissions(dbUser?.personalAdmissionTarget || user?.personalAdmissionTarget || 20);
        setNextWeekCollection(dbUser?.personalTarget || user?.personalTarget || 50000);
      }
    } catch (err) {
      toast.error('Error loading weekly review');
    } finally {
      setLoading(false);
    }
  };

  const loadMonthlyReview = async (m) => {
    try {
      setLoading(true);
      const { data } = await api.get(`/api/reviews/monthly/${user.id}/search?month=${m}`);
      if (data && data.id) {
        setThisMonthChecklist(data.thisMonthChecklist || 0);
        setThisMonthAdmissions(data.thisMonthAdmissions || 0);
        setThisMonthCollection(data.thisMonthCollection || 0);
        setNextMonthChecklist(data.nextMonthChecklist || 300);
        setNextMonthAdmissions(data.nextMonthAdmissions || dbUser?.personalAdmissionTarget || user?.personalAdmissionTarget || 20);
        setNextMonthCollection(data.nextMonthCollection || dbUser?.personalTarget || user?.personalTarget || 50000);
      } else {
        // clear fields for new entry
        setThisMonthChecklist(0);
        setThisMonthAdmissions(0);
        setThisMonthCollection(0);
        setNextMonthChecklist(300);
        setNextMonthAdmissions(dbUser?.personalAdmissionTarget || user?.personalAdmissionTarget || 20);
        setNextMonthCollection(dbUser?.personalTarget || user?.personalTarget || 50000);
      }
    } catch (err) {
      toast.error('Error loading monthly review');
    } finally {
      setLoading(false);
    }
  };

  const loadGeneralStats = async () => {
    try {
      const { data } = await api.get(`/api/reviews/stats/${user.id}`);
      setYourAdmissionTotal(data.yourAdmissions || 0);
      setTotalAdmissionGlobal(data.totalAdmissions || 0);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user?.id) {
      if (activeTab === 'weekly') {
        loadWeeklyReview(weekStartDate);
      } else {
        loadMonthlyReview(monthStr);
      }
      loadGeneralStats();
    }
  }, [user, activeTab, weekStartDate, monthStr]);

  const handleSaveWeekly = async (e) => {
    e.preventDefault();
    const payload = {
      weekStartDate,
      weekEndDate,
      thisWeekChecklist: Number(thisWeekChecklist),
      thisWeekAdmissions: Number(thisWeekAdmissions),
      thisWeekCollection: Number(thisWeekCollection),
      nextWeekChecklist: Number(nextWeekChecklist),
      nextWeekAdmissions: Number(nextWeekAdmissions),
      nextWeekCollection: Number(nextWeekCollection),
    };
    try {
      await api.post(`/api/reviews/weekly/${user.id}`, payload);
      toast.success('Weekly metrics saved successfully!');
      loadGeneralStats();
    } catch (err) {
      toast.error('Failed to save weekly review');
    }
  };

  const handleSaveMonthly = async (e) => {
    e.preventDefault();
    const payload = {
      month: monthStr,
      thisMonthChecklist: Number(thisMonthChecklist),
      thisMonthAdmissions: Number(thisMonthAdmissions),
      thisMonthCollection: Number(thisMonthCollection),
      nextMonthChecklist: Number(nextMonthChecklist),
      nextMonthAdmissions: Number(nextMonthAdmissions),
      nextMonthCollection: Number(nextMonthCollection),
    };
    try {
      await api.post(`/api/reviews/monthly/${user.id}`, payload);
      toast.success('Monthly metrics saved successfully!');
      loadGeneralStats();
    } catch (err) {
      toast.error('Failed to save monthly review');
    }
  };

  return (
    <div className="container-fluid py-4" style={{ minHeight: '90vh' }}>
      {/* Tab Switcher */}
      <div className="d-flex justify-content-center mb-4">
        <div className="glass-tab-container p-1 rounded-pill d-flex">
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
      </div>

      {/* Main Layout Card (Greenish-yellow mockup look translated into highly-polished glass dashboard) */}
      <div className="performance-dashboard-container glass-card p-4 rounded-4 shadow-lg border border-opacity-10 position-relative overflow-hidden">
        {loading && (
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(8, 11, 17, 0.75)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 100, borderRadius: '16px'
          }}>
            <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        )}
        {/* Decorative Grid Lines */}
        <div className="dashboard-grid-pattern" />

        <div className="row g-4 position-relative">
          
          {/* MIDDLE SECTION: Interactive Reviews Forms (This Week & Next Week Reviews) */}
          <div className="col-12">
            {activeTab === 'weekly' ? (
              <form onSubmit={handleSaveWeekly} className="h-100 d-flex flex-column justify-content-between">
                
                {/* Date Span Selectors */}
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 bg-black bg-opacity-20 p-3 rounded-3 border border-secondary border-opacity-10 gap-3" style={{ background: 'var(--rms-surface-2)', borderColor: 'var(--rms-border)' }}>
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-bold font-outfit" style={{ color: 'var(--rms-primary)' }}>This Week:</span>
                    <input type="date" className="form-control form-control-sm glass-input w-auto" style={{ color: 'var(--rms-text)' }} value={weekStartDate} onChange={(e) => setWeekStartDate(e.target.value)} />
                    <span style={{ color: 'var(--rms-text-muted)' }}>to</span>
                    <input type="date" className="form-control form-control-sm glass-input w-auto" style={{ color: 'var(--rms-text)' }} value={weekEndDate} onChange={(e) => setWeekEndDate(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-sm btn-primary-glass">
                    <i className="bi bi-cloud-arrow-up-fill me-1" /> Save Week Metrics
                  </button>
                </div>

                <div className="row g-4">
                  {/* This Week Review Card */}
                  <div className="col-md-6">
                    <div className="review-box p-4 rounded-3 h-100 shadow-sm border border-opacity-10 bg-opacity-10 bg-success">
                      <h4 className="text-center font-outfit fw-bold mb-4 border-bottom pb-2" style={{ color: 'var(--rms-text)', borderColor: 'var(--rms-border)' }}>
                        This Week Review
                      </h4>

                      <div className="review-field d-flex justify-content-between align-items-center mb-3">
                        <span style={{ color: 'var(--rms-text-muted)' }}>{isStudentSpeak ? 'Student speaked' : "Total Check List's"}</span>
                        <input type="number" min="0" className="form-control glass-input text-end fw-bold fs-5" style={{ width: '160px', color: 'var(--rms-text)' }} value={thisWeekChecklist} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setThisWeekChecklist(e.target.value); }} />
                      </div>

                      <div className="review-field d-flex justify-content-between align-items-center mb-3">
                        <span style={{ color: 'var(--rms-text-muted)' }}>Admissions Confirmed</span>
                        <input type="number" min="0" className="form-control glass-input text-end fw-bold fs-5" style={{ width: '160px', color: 'var(--rms-text)' }} value={thisWeekAdmissions} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setThisWeekAdmissions(e.target.value); }} />
                      </div>

                      <div className="review-field d-flex justify-content-between align-items-center">
                        <span style={{ color: 'var(--rms-text-muted)' }}>This week Collection's</span>
                        <div className="input-group glass-input-group" style={{ width: '220px' }}>
                          <span className="input-group-text bg-transparent border-0" style={{ color: 'var(--rms-text-muted)' }}>₹</span>
                          <input type="number" min="0" className="form-control bg-transparent border-0 text-end fw-bold fs-5 p-0 pe-2" style={{ color: 'var(--rms-text)' }} value={thisWeekCollection} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setThisWeekCollection(e.target.value); }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Next Week Review Card */}
                  <div className="col-md-6">
                    <div className="review-box p-4 rounded-3 h-100 shadow-sm border border-opacity-10 bg-opacity-10 bg-primary">
                      <h4 className="text-center font-outfit fw-bold mb-4 border-bottom pb-2" style={{ color: 'var(--rms-text)', borderColor: 'var(--rms-border)' }}>
                        Next Week Review
                      </h4>

                      <div className="review-field d-flex justify-content-between align-items-center mb-3">
                        <span style={{ color: 'var(--rms-text-muted)' }}>{isStudentSpeak ? 'Expected' : 'Expected Check List'}</span>
                        <input type="number" min="0" className="form-control glass-input text-end fw-bold fs-5" style={{ width: '160px', color: 'var(--rms-text)' }} value={nextWeekChecklist} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setNextWeekChecklist(e.target.value); }} />
                      </div>

                      <div className="review-field d-flex justify-content-between align-items-center mb-3">
                        <span style={{ color: 'var(--rms-text-muted)' }}>Admissions Target</span>
                        <input type="number" min="0" className="form-control glass-input text-end fw-bold fs-5" style={{ width: '160px', color: 'var(--rms-text)' }} value={nextWeekAdmissions} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setNextWeekAdmissions(e.target.value); }} />
                      </div>

                      <div className="review-field d-flex justify-content-between align-items-center">
                        <span style={{ color: 'var(--rms-text-muted)' }}>Next Week Collection's</span>
                        <div className="input-group glass-input-group" style={{ width: '220px' }}>
                          <span className="input-group-text bg-transparent border-0" style={{ color: 'var(--rms-text-muted)' }}>₹</span>
                          <input type="number" min="0" className="form-control bg-transparent border-0 text-end fw-bold fs-5 p-0 pe-2" style={{ color: 'var(--rms-text)' }} value={nextWeekCollection} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setNextWeekCollection(e.target.value); }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </form>
            ) : (
              <form onSubmit={handleSaveMonthly} className="h-100 d-flex flex-column justify-content-between">
                
                {/* Month Selector */}
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 bg-black bg-opacity-20 p-3 rounded-3 border border-secondary border-opacity-10 gap-3" style={{ background: 'var(--rms-surface-2)', borderColor: 'var(--rms-border)' }}>
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-bold font-outfit" style={{ color: 'var(--rms-primary)' }}>Select Month:</span>
                    <input type="month" className="form-control form-control-sm glass-input w-auto" style={{ color: 'var(--rms-text)' }} value={monthStr} onChange={(e) => setMonthStr(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-sm btn-primary-glass">
                    <i className="bi bi-cloud-arrow-up-fill me-1" /> Save Month Metrics
                  </button>
                </div>

                <div className="row g-4">
                  {/* This Month Review Card */}
                  <div className="col-md-6">
                    <div className="review-box p-4 rounded-3 h-100 shadow-sm border border-opacity-10 bg-opacity-10 bg-success">
                      <h4 className="text-center font-outfit fw-bold mb-4 border-bottom pb-2" style={{ color: 'var(--rms-text)', borderColor: 'var(--rms-border)' }}>
                        This Month Review
                      </h4>

                      <div className="review-field d-flex justify-content-between align-items-center mb-3">
                        <span style={{ color: 'var(--rms-text-muted)' }}>{isStudentSpeak ? 'Student speaked' : "Total Check List's"}</span>
                        <input type="number" min="0" className="form-control glass-input text-end fw-bold fs-5" style={{ width: '160px', color: 'var(--rms-text)' }} value={thisMonthChecklist} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setThisMonthChecklist(e.target.value); }} />
                      </div>

                      <div className="review-field d-flex justify-content-between align-items-center mb-3">
                        <span style={{ color: 'var(--rms-text-muted)' }}>Admissions Confirmed</span>
                        <input type="number" min="0" className="form-control glass-input text-end fw-bold fs-5" style={{ width: '160px', color: 'var(--rms-text)' }} value={thisMonthAdmissions} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setThisMonthAdmissions(e.target.value); }} />
                      </div>

                      <div className="review-field d-flex justify-content-between align-items-center">
                        <span style={{ color: 'var(--rms-text-muted)' }}>This Month Collection's</span>
                        <div className="input-group glass-input-group" style={{ width: '220px' }}>
                          <span className="input-group-text bg-transparent border-0" style={{ color: 'var(--rms-text-muted)' }}>₹</span>
                          <input type="number" min="0" className="form-control bg-transparent border-0 text-end fw-bold fs-5 p-0 pe-2" style={{ color: 'var(--rms-text)' }} value={thisMonthCollection} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setThisMonthCollection(e.target.value); }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Next Month Review Card */}
                  <div className="col-md-6">
                    <div className="review-box p-4 rounded-3 h-100 shadow-sm border border-opacity-10 bg-opacity-10 bg-primary">
                      <h4 className="text-center font-outfit fw-bold mb-4 border-bottom pb-2" style={{ color: 'var(--rms-text)', borderColor: 'var(--rms-border)' }}>
                        Next Month Review
                      </h4>

                      <div className="review-field d-flex justify-content-between align-items-center mb-3">
                        <span style={{ color: 'var(--rms-text-muted)' }}>{isStudentSpeak ? 'Expected' : 'Expected Check List'}</span>
                        <input type="number" min="0" className="form-control glass-input text-end fw-bold fs-5" style={{ width: '160px', color: 'var(--rms-text)' }} value={nextMonthChecklist} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setNextMonthChecklist(e.target.value); }} />
                      </div>

                      <div className="review-field d-flex justify-content-between align-items-center mb-3">
                        <span style={{ color: 'var(--rms-text-muted)' }}>Admissions Target</span>
                        <input type="number" min="0" className="form-control glass-input text-end fw-bold fs-5" style={{ width: '160px', color: 'var(--rms-text)' }} value={nextMonthAdmissions} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setNextMonthAdmissions(e.target.value); }} />
                      </div>

                      <div className="review-field d-flex justify-content-between align-items-center">
                        <span style={{ color: 'var(--rms-text-muted)' }}>Next Month Collection's</span>
                        <div className="input-group glass-input-group" style={{ width: '220px' }}>
                          <span className="input-group-text bg-transparent border-0" style={{ color: 'var(--rms-text-muted)' }}>₹</span>
                          <input type="number" min="0" className="form-control bg-transparent border-0 text-end fw-bold fs-5 p-0 pe-2" style={{ color: 'var(--rms-text)' }} value={nextMonthCollection} onChange={(e) => { if (e.target.value === '' || Number(e.target.value) >= 0) setNextMonthCollection(e.target.value); }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </form>
            )}
          </div>

        </div>

        {/* BOTTOM SECTION: Office Use Only */}
        <div className="mt-4 pt-3 border-top" style={{ borderColor: 'var(--rms-border)' }}>
          <div className="rounded-3 p-3 text-center position-relative" style={{ background: 'var(--rms-surface-2)', border: '1px solid var(--rms-border)' }}>
            <span className="position-absolute top-0 start-50 translate-middle px-3 py-1 text-uppercase fw-bold font-outfit" style={{ fontSize: '0.75rem', letterSpacing: '2px', border: '1px solid var(--rms-border)', borderRadius: '20px', background: 'var(--rms-surface-solid)', color: 'var(--rms-text-muted)' }}>
              Office Use Only
            </span>
            <div className="row g-3 mt-1 align-items-center">
              <div className="col-lg-3 col-sm-6 text-start text-sm-center border-lg-end" style={{ borderColor: 'var(--rms-border)' }}>
                <span className="d-block small text-uppercase" style={{ color: 'var(--rms-text-dim)' }}>Company Target</span>
                <span className="fs-5 text-gradient font-outfit fw-bold">₹{companyTarget.toLocaleString('en-IN')}</span>
              </div>
              <div className="col-lg-3 col-sm-6 text-start text-sm-center border-lg-end" style={{ borderColor: 'var(--rms-border)' }}>
                <span className="d-block small text-uppercase" style={{ color: 'var(--rms-text-dim)' }}>Personal Target</span>
                <span className="fs-5 text-gradient font-outfit fw-bold">₹{yourTarget.toLocaleString('en-IN')}</span>
              </div>
              <div className="col-lg-3 col-sm-6 text-start text-sm-center border-lg-end" style={{ borderColor: 'var(--rms-border)' }}>
                <span className="d-block small text-uppercase" style={{ color: 'var(--rms-text-dim)' }}>Company Admissions</span>
                <span className="fs-5 text-success font-outfit fw-bold">{companyAdmissions}</span>
              </div>
              <div className="col-lg-3 col-sm-6 text-start text-sm-center">
                <span className="d-block small text-uppercase" style={{ color: 'var(--rms-text-dim)' }}>Personal Admissions</span>
                <span className="fs-5 text-success font-outfit fw-bold">{personalAdmissions}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
