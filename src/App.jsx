import { useState, useEffect } from 'react'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function App() {
  const [licenses, setLicenses] = useState([])
  const [stats, setStats] = useState({ total: 0, active: 0, pending: 0, blocked: 0 })
  const [showModal, setShowModal] = useState(false)
  const [newKeyDuration, setNewKeyDuration] = useState(30)
  const [generatedKey, setGeneratedKey] = useState('')
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState('dashboard')

  useEffect(() => {
    fetchLicenses()
  }, [])

  const fetchLicenses = async () => {
    try {
      const response = await fetch(`${API_URL}/licenses`)
      const data = await response.json()
      const licenseList = data.licenses || []
      setLicenses(licenseList)

      const total = licenseList.length
      const active = licenseList.filter(l => l.is_active && !l.is_frozen && l.activated_at).length
      const pending = licenseList.filter(l => !l.activated_at).length
      const blocked = licenseList.filter(l => l.is_frozen).length
      setStats({ total, active, pending, blocked })
      setLoading(false)
    } catch (error) {
      console.error('Error fetching licenses:', error)
      setLoading(false)
    }
  }

  const generateKey = async () => {
    try {
      const response = await fetch(`${API_URL}/generate_key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duration_days: newKeyDuration })
      })
      const data = await response.json()
      if (data.key) {
        setGeneratedKey(data.key)
        fetchLicenses()
      }
    } catch (error) {
      console.error('Error generating key:', error)
    }
  }

  const toggleFreeze = async (key, currentState) => {
    try {
      await fetch(`${API_URL}/freeze_key/${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ freeze: !currentState })
      })
      fetchLicenses()
    } catch (error) {
      console.error('Error toggling freeze:', error)
    }
  }

  const deleteLicense = async (key) => {
    if (confirm('هل أنت متأكد من حذف هذا المفتاح؟')) {
      try {
        await fetch(`${API_URL}/delete_key/${key}`, { method: 'DELETE' })
        fetchLicenses()
      } catch (error) {
        console.error('Error deleting license:', error)
      }
    }
  }

  const resetHWID = async (key) => {
    try {
      await fetch(`${API_URL}/reset_hwid/${key}`, { method: 'POST' })
      fetchLicenses()
    } catch (error) {
      console.error('Error resetting HWID:', error)
    }
  }

  const getStatusBadge = (license) => {
    if (license.is_frozen) return <span className="status-badge pending">معلق</span>
    if (!license.activated_at) return <span className="status-badge pending">غير مفعل</span>
    if (license.expires_at) {
      const expires = new Date(license.expires_at)
      if (expires < new Date()) return <span className="status-badge expired">منتهي</span>
    }
    return <span className="status-badge active">نشط</span>
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '-'
    const date = new Date(dateStr)
    return date.toLocaleDateString('ar-EG')
  }

  // Dashboard Page
  const DashboardPage = () => (
    <>
      <section className="hero-section">
        <div className="hero-content">
          <h1>🚀 لوحة التحكم</h1>
          <p>مرحباً بك في نظام إدارة التراخيص. هنا يمكنك تتبع حالة جميع التراخيص والمستخدمين بكل سهولة.</p>
        </div>
        <button className="hero-btn" onClick={() => setShowModal(true)}>
          + ترخيص جديد
        </button>
      </section>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => setCurrentPage('licenses')}>
          <div className="stat-icon green">✓</div>
          <div className="stat-info">
            <h3>{stats.total}</h3>
            <p>إجمالي التراخيص</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">🔑</div>
          <div className="stat-info">
            <h3>{stats.active}</h3>
            <p>التراخيص النشطة</p>
          </div>
        </div>
        <div className="stat-card" onClick={() => setCurrentPage('activations')}>
          <div className="stat-icon orange">⏳</div>
          <div className="stat-info">
            <h3>{stats.pending}</h3>
            <p>طلبات التفعيل</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red">🚫</div>
          <div className="stat-info">
            <h3>{stats.blocked}</h3>
            <p>تراخيص محظورة</p>
          </div>
        </div>
      </div>

      <div className="section-header">
        <h2 className="section-title">أحدث التراخيص</h2>
        <a className="section-link" onClick={() => setCurrentPage('licenses')}>عرض الكل</a>
      </div>

      <div className="table-container">
        <table className="licenses-table">
          <thead>
            <tr>
              <th>#الرقم</th>
              <th>النوع</th>
              <th>مفتاح الترخيص</th>
              <th>المستخدم</th>
              <th>الحالة</th>
              <th>تاريخ الانتهاء</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" style={{ textAlign: 'center' }}>جاري التحميل...</td></tr>
            ) : licenses.length === 0 ? (
              <tr><td colSpan="7" style={{ textAlign: 'center' }}>لا توجد تراخيص</td></tr>
            ) : (
              licenses.slice(0, 5).map((license, index) => (
                <tr key={license.key}>
                  <td>#{index + 1}</td>
                  <td><span className="type-badge">عادي</span></td>
                  <td className="license-key">{license.key}</td>
                  <td>{license.hwid ? '● متصل' : '○ بدون مستخدم'}</td>
                  <td>{getStatusBadge(license)}</td>
                  <td>{formatDate(license.expires_at)}</td>
                  <td>
                    <div className="action-btns">
                      <button className="action-btn view" title="إعادة تعيين HWID" onClick={() => resetHWID(license.key)}>�</button>
                      <button className="action-btn edit" title={license.is_frozen ? 'إلغاء التعليق' : 'تعليق'} onClick={() => toggleFreeze(license.key, license.is_frozen)}>{license.is_frozen ? '🔓' : '🔒'}</button>
                      <button className="action-btn delete" title="حذف" onClick={() => deleteLicense(license.key)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="bottom-grid">
        <div className="activity-card">
          <h3>📈 الأنشطة الأخيرة</h3>
          <div className="activity-empty">
            <div className="activity-empty-icon">📋</div>
            <p>لا توجد أنشطة مسجلة اليوم</p>
          </div>
        </div>

        <div className="promo-card">
          <div className="promo-icon">�</div>
          <h3>باقة التاجر</h3>
          <p>قم بترقية حسابك الآن للحصول على مزايا التاجر الحصرية.</p>
          <button className="promo-btn" onClick={() => setCurrentPage('packages')}>استكشف الباقات</button>
        </div>
      </div>
    </>
  )

  // Licenses Page
  const LicensesPage = () => (
    <>
      <section className="page-header">
        <h1>🔑 التراخيص</h1>
        <button className="hero-btn" onClick={() => setShowModal(true)}>+ ترخيص جديد</button>
      </section>

      <div className="table-container">
        <div className="table-filters">
          <input type="text" className="search-input" placeholder="🔍 البحث عن ترخيص..." />
          <button className="filter-btn">� بحث</button>
          <button className="filter-btn" onClick={fetchLicenses}>🔄 تحديث</button>
        </div>

        <table className="licenses-table">
          <thead>
            <tr>
              <th>#الرقم</th>
              <th>النوع</th>
              <th>مفتاح الترخيص</th>
              <th>المستخدم</th>
              <th>الحالة</th>
              <th>المدة</th>
              <th>تاريخ الانتهاء</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" style={{ textAlign: 'center' }}>جاري التحميل...</td></tr>
            ) : licenses.length === 0 ? (
              <tr><td colSpan="8" style={{ textAlign: 'center' }}>لا توجد تراخيص</td></tr>
            ) : (
              licenses.map((license, index) => (
                <tr key={license.key}>
                  <td>#{index + 1}</td>
                  <td><span className="type-badge">عادي</span></td>
                  <td className="license-key">{license.key}</td>
                  <td>{license.hwid ? `● ${license.hwid.slice(0, 12)}...` : '○ بدون مستخدم'}</td>
                  <td>{getStatusBadge(license)}</td>
                  <td>{license.duration_days} يوم</td>
                  <td>{formatDate(license.expires_at)}</td>
                  <td>
                    <div className="action-btns">
                      <button className="action-btn view" title="إعادة تعيين HWID" onClick={() => resetHWID(license.key)}>🔄</button>
                      <button className="action-btn edit" title={license.is_frozen ? 'إلغاء التعليق' : 'تعليق'} onClick={() => toggleFreeze(license.key, license.is_frozen)}>{license.is_frozen ? '🔓' : '🔒'}</button>
                      <button className="action-btn delete" title="حذف" onClick={() => deleteLicense(license.key)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  )

  // Activations Page
  const ActivationsPage = () => {
    const pendingLicenses = licenses.filter(l => !l.activated_at)
    return (
      <>
        <section className="page-header">
          <h1>⚙️ التفعيلات</h1>
          <p className="page-subtitle">إدارة طلبات تفعيل التراخيص</p>
        </section>

        <div className="stats-grid" style={{ marginBottom: '30px' }}>
          <div className="stat-card">
            <div className="stat-icon orange">⏳</div>
            <div className="stat-info">
              <h3>{pendingLicenses.length}</h3>
              <p>في انتظار التفعيل</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">✓</div>
            <div className="stat-info">
              <h3>{licenses.filter(l => l.activated_at).length}</h3>
              <p>تم تفعيلها</p>
            </div>
          </div>
        </div>

        <div className="table-container">
          <h3 style={{ marginBottom: '20px' }}>التراخيص في انتظار التفعيل</h3>
          <table className="licenses-table">
            <thead>
              <tr>
                <th>#الرقم</th>
                <th>مفتاح الترخيص</th>
                <th>المدة</th>
                <th>تاريخ الإنشاء</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {pendingLicenses.length === 0 ? (
                <tr><td colSpan="5" style={{ textAlign: 'center' }}>لا توجد تراخيص في انتظار التفعيل</td></tr>
              ) : (
                pendingLicenses.map((license, index) => (
                  <tr key={license.key}>
                    <td>#{index + 1}</td>
                    <td className="license-key">{license.key}</td>
                    <td>{license.duration_days} يوم</td>
                    <td>{formatDate(license.created_at)}</td>
                    <td><span className="status-badge pending">في الانتظار</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  // Users Page
  const UsersPage = () => {
    const activeUsers = licenses.filter(l => l.hwid)
    return (
      <>
        <section className="page-header">
          <h1>� المستخدمين</h1>
          <p className="page-subtitle">إدارة المستخدمين المرتبطين بالتراخيص</p>
        </section>

        <div className="stats-grid" style={{ marginBottom: '30px' }}>
          <div className="stat-card">
            <div className="stat-icon blue">👤</div>
            <div className="stat-info">
              <h3>{activeUsers.length}</h3>
              <p>مستخدم نشط</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">🔗</div>
            <div className="stat-info">
              <h3>{activeUsers.length}</h3>
              <p>جهاز مرتبط</p>
            </div>
          </div>
        </div>

        <div className="table-container">
          <h3 style={{ marginBottom: '20px' }}>المستخدمين المرتبطين</h3>
          <table className="licenses-table">
            <thead>
              <tr>
                <th>#الرقم</th>
                <th>معرف الجهاز (HWID)</th>
                <th>مفتاح الترخيص</th>
                <th>تاريخ التفعيل</th>
                <th>تاريخ الانتهاء</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {activeUsers.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center' }}>لا يوجد مستخدمين مرتبطين</td></tr>
              ) : (
                activeUsers.map((license, index) => (
                  <tr key={license.key}>
                    <td>#{index + 1}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{license.hwid}</td>
                    <td className="license-key">{license.key}</td>
                    <td>{formatDate(license.activated_at)}</td>
                    <td>{formatDate(license.expires_at)}</td>
                    <td>
                      <button className="action-btn view" title="فصل الجهاز" onClick={() => resetHWID(license.key)}>🔄</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  // Packages Page
  const PackagesPage = () => (
    <>
      <section className="page-header">
        <h1>💎 باقة التاجر</h1>
        <p className="page-subtitle">اختر الباقة المناسبة لعملك</p>
      </section>

      <div className="packages-grid">
        <div className="package-card">
          <div className="package-icon">🥉</div>
          <h3>الباقة الأساسية</h3>
          <div className="package-price">$29<span>/شهر</span></div>
          <ul className="package-features">
            <li>✓ 50 ترخيص</li>
            <li>✓ دعم فني أساسي</li>
            <li>✓ لوحة تحكم</li>
          </ul>
          <button className="package-btn">اشترك الآن</button>
        </div>

        <div className="package-card featured">
          <div className="package-badge">الأكثر شعبية</div>
          <div className="package-icon">🥇</div>
          <h3>الباقة المتقدمة</h3>
          <div className="package-price">$79<span>/شهر</span></div>
          <ul className="package-features">
            <li>✓ 200 ترخيص</li>
            <li>✓ دعم فني متقدم 24/7</li>
            <li>✓ لوحة تحكم متقدمة</li>
            <li>✓ API مخصص</li>
          </ul>
          <button className="package-btn primary">اشترك الآن</button>
        </div>

        <div className="package-card">
          <div className="package-icon">💎</div>
          <h3>باقة المؤسسات</h3>
          <div className="package-price">$199<span>/شهر</span></div>
          <ul className="package-features">
            <li>✓ تراخيص غير محدودة</li>
            <li>✓ دعم فني VIP</li>
            <li>✓ White Label</li>
            <li>✓ API + Webhooks</li>
          </ul>
          <button className="package-btn">اشترك الآن</button>
        </div>
      </div>
    </>
  )

  const renderPage = () => {
    switch (currentPage) {
      case 'licenses': return <LicensesPage />
      case 'activations': return <ActivationsPage />
      case 'users': return <UsersPage />
      case 'packages': return <PackagesPage />
      default: return <DashboardPage />
    }
  }

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">L</div>
          <span className="sidebar-title">إدارة التراخيص</span>
        </div>

        <nav className="sidebar-nav">
          <a className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentPage('dashboard')}>
            <span className="nav-item-icon">📊</span>
            لوحة التحكم
          </a>
          <a className={`nav-item ${currentPage === 'licenses' ? 'active' : ''}`} onClick={() => setCurrentPage('licenses')}>
            <span className="nav-item-icon">🔑</span>
            التراخيص
          </a>
          <a className={`nav-item ${currentPage === 'activations' ? 'active' : ''}`} onClick={() => setCurrentPage('activations')}>
            <span className="nav-item-icon">⚙️</span>
            التفعيلات
          </a>
          <a className={`nav-item ${currentPage === 'users' ? 'active' : ''}`} onClick={() => setCurrentPage('users')}>
            <span className="nav-item-icon">👥</span>
            المستخدمين
          </a>
          <a className={`nav-item ${currentPage === 'packages' ? 'active' : ''}`} onClick={() => setCurrentPage('packages')}>
            <span className="nav-item-icon">💎</span>
            باقة التاجر
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">SA</div>
            <div>
              <div className="user-name">سوبر أدمن</div>
              <div className="user-role">مدير النظام</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {renderPage()}
        <footer className="footer">
          © 2025 نظام إدارة التراخيص - جميع الحقوق محفوظة
        </footer>
      </main>

      {/* Generate Key Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setGeneratedKey(''); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>🔑 إنشاء ترخيص جديد</h2>

            {!generatedKey ? (
              <>
                <div className="form-group">
                  <label>مدة الترخيص</label>
                  <select value={newKeyDuration} onChange={e => setNewKeyDuration(Number(e.target.value))}>
                    <option value={1}>يوم واحد</option>
                    <option value={7}>أسبوع</option>
                    <option value={30}>شهر</option>
                    <option value={90}>3 أشهر</option>
                    <option value={365}>سنة</option>
                  </select>
                </div>

                <div className="modal-btns">
                  <button className="btn-primary" onClick={generateKey}>إنشاء المفتاح</button>
                  <button className="btn-secondary" onClick={() => setShowModal(false)}>إلغاء</button>
                </div>
              </>
            ) : (
              <>
                <p style={{ textAlign: 'center', marginBottom: '10px' }}>تم إنشاء المفتاح بنجاح!</p>
                <div className="generated-key">{generatedKey}</div>
                <div className="modal-btns">
                  <button className="btn-primary" onClick={() => navigator.clipboard.writeText(generatedKey)}>نسخ المفتاح</button>
                  <button className="btn-secondary" onClick={() => { setShowModal(false); setGeneratedKey(''); }}>إغلاق</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default App
