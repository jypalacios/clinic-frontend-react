import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'

export function ManagementPage() {
  const { hasPermission } = useAuth()
  const links = [
    hasPermission('antecedents.view') && {
      to: '/admin/antecedentes',
      icon: '☷',
      title: 'Antecedentes',
      text: 'Administra los subantecedentes por especialidad.',
    },
    hasPermission('analysis.view') && {
      to: '/admin/analisis',
      icon: '☷',
      title: 'Análisis',
      text: 'Asocia detalles de historia clínica con tipos de cita.',
    },
    hasPermission('revision_systems.view') && {
      to: '/admin/revision-sistemas',
      icon: '☷',
      title: 'Revisión por sistemas',
      text: 'Administra los ítems disponibles para la revisión por sistemas.',
    },
    hasPermission('entities.view') && {
      to: '/assistant/entities',
      icon: '▣',
      title: 'Entidades',
      text: 'Consulta y administra entidades, EPS y convenios.',
    },
    hasPermission('diagnoses.view') && {
      to: '/admin/diagnoses',
      icon: '✎',
      title: 'Diagnósticos',
      text: 'Accede al catálogo de diagnósticos clínicos.',
    },
    hasPermission('cups.view') && {
      to: '/admin/cups',
      icon: '☰',
      title: 'CUPS',
      text: 'Consulta y administra procedimientos y órdenes.',
    },
    (hasPermission('allergy_types.view') || hasPermission('allergies.view')) && {
      to: '/assistant/allergies',
      icon: '✱',
      title: 'Alergias',
      text: 'Consulta y administra los tipos de alergia y las alergias de pacientes.',
    },
    (hasPermission('doctors.view') || hasPermission('specialties.view')) && {
      to: '/admin/doctors',
      icon: '✚',
      title: 'Médicos y profesionales',
      text: 'Gestiona el equipo clínico y sus especialidades.',
    },
    hasPermission('doctors.link_user') && {
      to: '/admin/doctors',
      icon: '♙',
      title: 'Vincular cuentas de usuarios',
      text: 'Asocia una cuenta activa con rol Médico a su perfil profesional.',
    },
    hasPermission('users.view') && {
      to: '/admin/users',
      icon: '♙',
      title: 'Usuarios',
      text: 'Consulta y administra los usuarios de la clínica.',
    },
    hasPermission('roles.manage') && {
      to: '/admin/roles',
      icon: '⚿',
      title: 'Roles y permisos',
      text: 'Configura los roles y sus permisos de acceso.',
    },
    hasPermission('audit.view') && {
      to: '/admin/auditoria',
      icon: '◷',
      title: 'Auditoría',
      text: 'Consulta la actividad y los cambios realizados en el sistema.',
    },
  ].filter((link) => link !== false)

  return (
    <section>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ADMINISTRACIÓN</span>
          <h1>Management</h1>
          <p>Accede a los catálogos y herramientas de administración de la clínica.</p>
        </div>
      </div>
      <div className="management-links">
        {links.map((link) => (
          <Link className="management-link panel" key={link.to} to={link.to}>
            <span className="quick-link-icon" aria-hidden="true">{link.icon}</span>
            <span className="management-link-copy">
              <strong>{link.title}</strong>
              <small>{link.text}</small>
            </span>
            <span className="quick-arrow" aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
