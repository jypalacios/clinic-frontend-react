import { useState, type FormEvent } from 'react'
import { apiRequest } from '../../api/client'
import { useResource } from '../../api/hooks'
import { useAuth } from '../../auth/AuthContext'
import { ResourceTable } from '../../components/ResourceTable'

interface Antecedent {
  id_cli_antecedente: number
  det_cli_antecedente: string
  activo: boolean
  secuencia: number | null
}

interface Specialty {
  id_espect: number
  nom_espect: string
}

interface SubAntecedent {
  id_sub_antecedente: number
  id_cli_antecedente: number
  det_sub_antecedente: string
  id_espect: number
  det_cli_antecedente: string
  nom_espect: string
  activo: boolean
  secuencia: number | null
}

interface SubAntecedentLevel1 {
  id_sub_l1_antecedente: number
  id_sub_antecedente: number
  det_sub_l1_antecedente: string
  det_sub_antecedente: string
  det_cli_antecedente: string
  activo: boolean
  secuencia: number | null
}

const tabs = [
  { id: 'antecedents', label: 'Antecedentes' },
  { id: 'subantecedents', label: 'Subantecedentes' },
  { id: 'level1', label: 'Subantecedentes nivel 1' },
] as const

type AntecedentTab = typeof tabs[number]['id']

function Status(value: unknown) {
  return value === true
    ? <span className="status-pill status-active">Activo</span>
    : <span className="status-pill status-inactive">Inactivo</span>
}

export function AntecedentsPage() {
  const { hasPermission } = useAuth()
  const canManage = hasPermission('antecedents.manage')
  const antecedents = useResource<Antecedent[]>('/antecedents')
  const specialties = useResource<Specialty[]>('/antecedents/specialties')
  const subantecedents = useResource<SubAntecedent[]>('/antecedents/items')
  const level1 = useResource<SubAntecedentLevel1[]>('/antecedents/level1')
  const [tab, setTab] = useState<AntecedentTab>('antecedents')

  const [antecedentDetail, setAntecedentDetail] = useState('')
  const [antecedentActive, setAntecedentActive] = useState(true)
  const [antecedentSequence, setAntecedentSequence] = useState('')
  const [editingAntecedentId, setEditingAntecedentId] = useState<number | null>(null)

  const [subAntecedentId, setSubAntecedentId] = useState('')
  const [specialtyId, setSpecialtyId] = useState('')
  const [subDetail, setSubDetail] = useState('')
  const [subActive, setSubActive] = useState(true)
  const [subSequence, setSubSequence] = useState('')
  const [editingSubId, setEditingSubId] = useState<number | null>(null)

  const [level1SubId, setLevel1SubId] = useState('')
  const [level1Detail, setLevel1Detail] = useState('')
  const [level1Active, setLevel1Active] = useState(true)
  const [level1Sequence, setLevel1Sequence] = useState('')
  const [editingLevel1Id, setEditingLevel1Id] = useState<number | null>(null)

  const [subAntecedentFilter, setSubAntecedentFilter] = useState('')
  const [specialtyFilter, setSpecialtyFilter] = useState('')
  const [level1Filter, setLevel1Filter] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  function sequenceValue(value: string): number | null {
    return value.trim() ? Number(value) : null
  }

  function resetMessages() {
    setError(null)
    setFeedback(null)
  }

  async function submitAntecedent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    resetMessages()
    try {
      await apiRequest(editingAntecedentId === null ? '/antecedents' : `/antecedents/${editingAntecedentId}`, {
        method: editingAntecedentId === null ? 'POST' : 'PUT',
        body: JSON.stringify({
          det_cli_antecedente: antecedentDetail.trim(),
          activo: antecedentActive,
          secuencia: sequenceValue(antecedentSequence),
        }),
      })
      setFeedback(editingAntecedentId === null ? 'Antecedente creado correctamente.' : 'Antecedente actualizado correctamente.')
      setAntecedentDetail('')
      setAntecedentActive(true)
      setAntecedentSequence('')
      setEditingAntecedentId(null)
      antecedents.reload()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible guardar el antecedente.')
    } finally {
      setSubmitting(false)
    }
  }

  async function submitSubAntecedent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    resetMessages()
    try {
      await apiRequest(editingSubId === null ? '/antecedents/items' : `/antecedents/items/${editingSubId}`, {
        method: editingSubId === null ? 'POST' : 'PUT',
        body: JSON.stringify({
          id_cli_antecedente: Number(subAntecedentId),
          id_espect: Number(specialtyId),
          det_sub_antecedente: subDetail.trim(),
          activo: subActive,
          secuencia: sequenceValue(subSequence),
        }),
      })
      setFeedback(editingSubId === null ? 'Subantecedente creado correctamente.' : 'Subantecedente actualizado correctamente.')
      setSubAntecedentId('')
      setSpecialtyId('')
      setSubDetail('')
      setSubActive(true)
      setSubSequence('')
      setEditingSubId(null)
      subantecedents.reload()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible guardar el subantecedente.')
    } finally {
      setSubmitting(false)
    }
  }

  async function submitLevel1(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    resetMessages()
    try {
      await apiRequest(editingLevel1Id === null ? '/antecedents/level1' : `/antecedents/level1/${editingLevel1Id}`, {
        method: editingLevel1Id === null ? 'POST' : 'PUT',
        body: JSON.stringify({
          id_sub_antecedente: Number(level1SubId),
          det_sub_l1_antecedente: level1Detail.trim(),
          activo: level1Active,
          secuencia: sequenceValue(level1Sequence),
        }),
      })
      setFeedback(editingLevel1Id === null ? 'Subantecedente nivel 1 creado correctamente.' : 'Subantecedente nivel 1 actualizado correctamente.')
      setLevel1SubId('')
      setLevel1Detail('')
      setLevel1Active(true)
      setLevel1Sequence('')
      setEditingLevel1Id(null)
      level1.reload()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No fue posible guardar el subantecedente nivel 1.')
    } finally {
      setSubmitting(false)
    }
  }

  const filteredSubantecedents = {
    ...subantecedents,
    data: subantecedents.data?.filter((item) =>
      (!subAntecedentFilter || String(item.id_cli_antecedente) === subAntecedentFilter)
      && (!specialtyFilter || String(item.id_espect) === specialtyFilter),
    ) ?? null,
  }

  const filteredLevel1 = {
    ...level1,
    data: level1.data?.filter((item) =>
      !level1Filter || String(item.id_sub_antecedente) === level1Filter,
    ) ?? null,
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <span className="eyebrow">GESTIÓN CLÍNICA</span>
          <h1>Antecedentes</h1>
          <p>Administra categorías, subantecedentes y niveles adicionales.</p>
        </div>
      </div>

      <div className="patient-tabs" role="tablist" aria-label="Niveles de antecedentes">
        {tabs.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => { setTab(item.id); resetMessages() }}>
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'antecedents' && (
        <>
          {canManage && (
            <div className="panel user-form-panel">
              <h2>{editingAntecedentId === null ? 'Nuevo antecedente' : 'Editar antecedente'}</h2>
              <form className="user-form" onSubmit={submitAntecedent}>
                <div className="field">
                  <label htmlFor="antecedent-detail">Descripción</label>
                  <input id="antecedent-detail" value={antecedentDetail} onChange={(event) => setAntecedentDetail(event.target.value)} maxLength={255} required disabled={submitting} />
                </div>
                <div className="field">
                  <label htmlFor="antecedent-sequence">Secuencia</label>
                  <input id="antecedent-sequence" type="number" min="1" value={antecedentSequence} onChange={(event) => setAntecedentSequence(event.target.value)} disabled={submitting} />
                </div>
                <label className="checkbox-field">
                  <input type="checkbox" checked={antecedentActive} onChange={(event) => setAntecedentActive(event.target.checked)} disabled={submitting} />
                  Antecedente activo
                </label>
                {error && <div className="notice notice-error" role="alert">{error}</div>}
                {feedback && <div className="notice notice-success" role="status">{feedback}</div>}
                <div className="user-form-actions">
                  {editingAntecedentId !== null && <button className="button button-secondary" type="button" disabled={submitting} onClick={() => { setEditingAntecedentId(null); setAntecedentDetail(''); setAntecedentActive(true); setAntecedentSequence(''); resetMessages() }}>Cancelar edición</button>}
                  <button className="button button-primary" type="submit" disabled={submitting || !antecedentDetail.trim()}>{submitting ? 'Guardando…' : editingAntecedentId === null ? 'Crear antecedente' : 'Guardar cambios'}</button>
                </div>
              </form>
            </div>
          )}
          <ResourceTable
            title="Categorías"
            description="Antecedentes disponibles en las historias clínicas."
            resource={antecedents}
            columns={[
              { key: 'det_cli_antecedente', label: 'Descripción' },
              { key: 'secuencia', label: 'Secuencia' },
              { key: 'activo', label: 'Estado', render: Status },
            ]}
            actions={canManage ? (row) => (
              <button className="action-button action-button-edit" type="button" onClick={() => {
                setEditingAntecedentId(Number(row.id_cli_antecedente))
                setAntecedentDetail(String(row.det_cli_antecedente))
                setAntecedentActive(row.activo === true)
                setAntecedentSequence(row.secuencia == null ? '' : String(row.secuencia))
                resetMessages()
              }}>Editar</button>
            ) : undefined}
            pageSize={10}
          />
        </>
      )}

      {tab === 'subantecedents' && (
        <>
          {canManage && (
            <div className="panel user-form-panel">
              <h2>{editingSubId === null ? 'Nuevo subantecedente' : 'Editar subantecedente'}</h2>
              <form className="user-form" onSubmit={submitSubAntecedent}>
                <div className="field">
                  <label htmlFor="sub-antecedent">Antecedente</label>
                  <select id="sub-antecedent" value={subAntecedentId} onChange={(event) => setSubAntecedentId(event.target.value)} required disabled={submitting || antecedents.loading}>
                    <option value="">Selecciona un antecedente</option>
                    {antecedents.data?.filter((item) => item.activo || String(item.id_cli_antecedente) === subAntecedentId).map((item) => <option key={item.id_cli_antecedente} value={item.id_cli_antecedente}>{item.det_cli_antecedente}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="sub-specialty">Especialidad</label>
                  <select id="sub-specialty" value={specialtyId} onChange={(event) => setSpecialtyId(event.target.value)} required disabled={submitting || specialties.loading}>
                    <option value="">Selecciona una especialidad</option>
                    {specialties.data?.map((item) => <option key={item.id_espect} value={item.id_espect}>{item.nom_espect}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="sub-detail">Descripción</label>
                  <input id="sub-detail" value={subDetail} onChange={(event) => setSubDetail(event.target.value)} maxLength={255} required disabled={submitting} />
                </div>
                <div className="field">
                  <label htmlFor="sub-sequence">Secuencia</label>
                  <input id="sub-sequence" type="number" min="1" value={subSequence} onChange={(event) => setSubSequence(event.target.value)} disabled={submitting} />
                </div>
                <label className="checkbox-field">
                  <input type="checkbox" checked={subActive} onChange={(event) => setSubActive(event.target.checked)} disabled={submitting} />
                  Subantecedente activo
                </label>
                {error && <div className="notice notice-error" role="alert">{error}</div>}
                {feedback && <div className="notice notice-success" role="status">{feedback}</div>}
                <div className="user-form-actions">
                  {editingSubId !== null && <button className="button button-secondary" type="button" disabled={submitting} onClick={() => { setEditingSubId(null); setSubAntecedentId(''); setSpecialtyId(''); setSubDetail(''); setSubActive(true); setSubSequence(''); resetMessages() }}>Cancelar edición</button>}
                  <button className="button button-primary" type="submit" disabled={submitting || !subAntecedentId || !specialtyId || !subDetail.trim()}>{submitting ? 'Guardando…' : editingSubId === null ? 'Crear subantecedente' : 'Guardar cambios'}</button>
                </div>
              </form>
            </div>
          )}
          <ResourceTable
            title="Subantecedentes"
            description="Consulta y administra los subantecedentes por categoría y especialidad."
            resource={filteredSubantecedents}
            columns={[
              { key: 'det_cli_antecedente', label: 'Antecedente' },
              { key: 'nom_espect', label: 'Especialidad' },
              { key: 'det_sub_antecedente', label: 'Descripción' },
              { key: 'secuencia', label: 'Secuencia' },
              { key: 'activo', label: 'Estado', render: Status },
            ]}
            filters={<div className="table-filters">
              <div className="field">
                <label htmlFor="sub-filter">Antecedente</label>
                <select id="sub-filter" value={subAntecedentFilter} onChange={(event) => setSubAntecedentFilter(event.target.value)}>
                  <option value="">Todos</option>
                  {antecedents.data?.map((item) => <option key={item.id_cli_antecedente} value={item.id_cli_antecedente}>{item.det_cli_antecedente}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="specialty-filter">Especialidad</label>
                <select id="specialty-filter" value={specialtyFilter} onChange={(event) => setSpecialtyFilter(event.target.value)}>
                  <option value="">Todas</option>
                  {specialties.data?.map((item) => <option key={item.id_espect} value={item.id_espect}>{item.nom_espect}</option>)}
                </select>
              </div>
              <button className="button button-secondary" type="button" onClick={() => { setSubAntecedentFilter(''); setSpecialtyFilter('') }}>Restablecer</button>
            </div>}
            actions={canManage ? (row) => (
              <button className="action-button action-button-edit" type="button" onClick={() => {
                setEditingSubId(Number(row.id_sub_antecedente))
                setSubAntecedentId(String(row.id_cli_antecedente))
                setSpecialtyId(String(row.id_espect))
                setSubDetail(String(row.det_sub_antecedente))
                setSubActive(row.activo === true)
                setSubSequence(row.secuencia == null ? '' : String(row.secuencia))
                resetMessages()
              }}>Editar</button>
            ) : undefined}
            pageSize={10}
          />
        </>
      )}

      {tab === 'level1' && (
        <>
          {canManage && (
            <div className="panel user-form-panel">
              <h2>{editingLevel1Id === null ? 'Nuevo subantecedente nivel 1' : 'Editar subantecedente nivel 1'}</h2>
              <form className="user-form" onSubmit={submitLevel1}>
                <div className="field">
                  <label htmlFor="level1-sub">Subantecedente</label>
                  <select id="level1-sub" value={level1SubId} onChange={(event) => setLevel1SubId(event.target.value)} required disabled={submitting || subantecedents.loading}>
                    <option value="">Selecciona un subantecedente</option>
                    {subantecedents.data?.filter((item) => item.activo || String(item.id_sub_antecedente) === level1SubId).map((item) => <option key={item.id_sub_antecedente} value={item.id_sub_antecedente}>{item.det_cli_antecedente} - {item.det_sub_antecedente}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="level1-detail">Descripción</label>
                  <input id="level1-detail" value={level1Detail} onChange={(event) => setLevel1Detail(event.target.value)} maxLength={255} required disabled={submitting} />
                </div>
                <div className="field">
                  <label htmlFor="level1-sequence">Secuencia</label>
                  <input id="level1-sequence" type="number" min="1" value={level1Sequence} onChange={(event) => setLevel1Sequence(event.target.value)} disabled={submitting} />
                </div>
                <label className="checkbox-field">
                  <input type="checkbox" checked={level1Active} onChange={(event) => setLevel1Active(event.target.checked)} disabled={submitting} />
                  Subantecedente nivel 1 activo
                </label>
                {error && <div className="notice notice-error" role="alert">{error}</div>}
                {feedback && <div className="notice notice-success" role="status">{feedback}</div>}
                <div className="user-form-actions">
                  {editingLevel1Id !== null && <button className="button button-secondary" type="button" disabled={submitting} onClick={() => { setEditingLevel1Id(null); setLevel1SubId(''); setLevel1Detail(''); setLevel1Active(true); setLevel1Sequence(''); resetMessages() }}>Cancelar edición</button>}
                  <button className="button button-primary" type="submit" disabled={submitting || !level1SubId || !level1Detail.trim()}>{submitting ? 'Guardando…' : editingLevel1Id === null ? 'Crear nivel 1' : 'Guardar cambios'}</button>
                </div>
              </form>
            </div>
          )}
          <ResourceTable
            title="Subantecedentes nivel 1"
            description="Detalle adicional asociado a un subantecedente."
            resource={filteredLevel1}
            columns={[
              { key: 'det_cli_antecedente', label: 'Antecedente' },
              { key: 'det_sub_antecedente', label: 'Subantecedente' },
              { key: 'det_sub_l1_antecedente', label: 'Descripción' },
              { key: 'secuencia', label: 'Secuencia' },
              { key: 'activo', label: 'Estado', render: Status },
            ]}
            filters={<div className="table-filters">
              <div className="field">
                <label htmlFor="level1-filter">Subantecedente</label>
                <select id="level1-filter" value={level1Filter} onChange={(event) => setLevel1Filter(event.target.value)}>
                  <option value="">Todos</option>
                  {subantecedents.data?.map((item) => <option key={item.id_sub_antecedente} value={item.id_sub_antecedente}>{item.det_sub_antecedente}</option>)}
                </select>
              </div>
              <button className="button button-secondary" type="button" onClick={() => setLevel1Filter('')}>Restablecer</button>
            </div>}
            actions={canManage ? (row) => (
              <button className="action-button action-button-edit" type="button" onClick={() => {
                setEditingLevel1Id(Number(row.id_sub_l1_antecedente))
                setLevel1SubId(String(row.id_sub_antecedente))
                setLevel1Detail(String(row.det_sub_l1_antecedente))
                setLevel1Active(row.activo === true)
                setLevel1Sequence(row.secuencia == null ? '' : String(row.secuencia))
                resetMessages()
              }}>Editar</button>
            ) : undefined}
            pageSize={10}
          />
        </>
      )}
    </section>
  )
}
