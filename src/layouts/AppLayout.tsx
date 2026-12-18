import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Brand } from '../components/Brand'

const navigation = [
  { to: '/dashboard', label: 'Resumen', icon: '⌂' },
  { to: '/admin/management', label: 'Management', icon: '⚙', anyPermissions: ['analysis.view', 'antecedents.view', 'revision_systems.view', 'entities.view', 'diagnoses.view', 'cups.view', 'doctors.view', 'doctors.link_user', 'specialties.view', 'users.view', 'roles.manage', 'allergy_types.view', 'allergies.view', 'audit.view'] },
  { to: '/assistant/patients', label: 'Gestión de pacientes', icon: '♧', permission: 'patients.view' },
  { to: '/assistant/appointments', label: 'Citas', icon: '▦', permission: 'appointments.view' },
  { to: '/assistant/ingreso', label: 'Ingreso', icon: '⇥', permission: 'appointments.manage' },
  { to: '/doctor/patients', label: 'Mis pacientes', icon: '♧', permission: 'my_patients.view' },
  { to: '/doctor/history', label: 'Historia clínica', icon: '▤', permission: 'medical_history.view' },
  { to: '/doctor/consult', label: 'Consultas', icon: '☷', permission: 'consultations.view' },
]

const roleLabels: Record<string, string> = {
  admin: 'Administrador',
  assistant: 'Asistente',
  doctor: 'Médico',
  unknown: 'Usuario',
}

export function AppLayout() {
  const { user, role, hasPermission, logout } = useAuth()
  const appVersion = __APP_VERSION__
  const fullName = [user?.nombre, user?.apellido].filter(Boolean).join(' ') || user?.usuario || user?.email || 'Usuario'
  const displayRole = role === 'unknown' ? String(user?.role ?? user?.nom_role ?? 'Usuario') : roleLabels[role]

  const openDataPolicy = () => {
    window.open(
      `${window.location.origin}/admin/politica-datos-personales`,
      '_blank',
      'noopener,noreferrer,width=1100,height=800',
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="sidebar-label">ESPACIO DE TRABAJO</div>
        <nav className="main-nav" aria-label="Navegación principal">
          {navigation.filter((item) => (
            (!item.permission || hasPermission(item.permission))
            && (!item.anyPermissions || item.anyPermissions.some(hasPermission))
          )).map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
              {item.to === '/assistant/appointments' && <span className="nav-dot" />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="help-card" type="button" onClick={openDataPolicy}>
            <span className="help-bubble">?</span>
            <strong>¿Necesitas ayuda?</strong>
            <span>Consulta la política de tratamiento de datos.</span>
          </button>
          <span className="sidebar-version">Clínica Software · v{appVersion}</span>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Clínica Software</span><span>/</span><strong>Panel de gestión</strong></div>
          <div className="topbar-user">
            <div className="user-avatar">{fullName.slice(0, 1).toUpperCase()}</div>
            <div className="user-info"><strong>{fullName}</strong><span>{displayRole}</span></div>
            <button className="logout-button" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión">↪</button>
          </div>
        </header>
        <div className="content-area"><Outlet /></div>
      </main>
    </div>
  )
}
