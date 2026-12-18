export function PolicyDataPage() {
  return (
    <main className="policy-page">
      <header className="policy-header">
        <div className="policy-brand">
          <span className="policy-brand-mark">G</span>
          <span>Clínica Software</span>
        </div>
        <button className="policy-print-button" type="button" onClick={() => window.print()}>
          Imprimir o guardar PDF
        </button>
      </header>

      <article className="policy-document">
        <header className="policy-title">
          <span className="policy-eyebrow">DOCUMENTO DE TRATAMIENTO DE DATOS</span>
          <h1>POLÍTICA DE TRATAMIENTO DE DATOS PERSONALES DE PACIENTES</h1>
        </header>

        <dl className="policy-facts">
          <div><dt>Responsable</dt><dd>[NOMBRE COMPLETO DEL MÉDICO]</dd></div>
          <div><dt>Documento</dt><dd>[TIPO Y NÚMERO]</dd></div>
          <div><dt>Profesión y especialidad</dt><dd>[PROFESIÓN / ESPECIALIDAD]</dd></div>
          <div><dt>Dirección profesional</dt><dd>[DIRECCIÓN]</dd></div>
          <div><dt>Correo para solicitudes</dt><dd>[CORREO]</dd></div>
          <div><dt>Teléfono</dt><dd>[TELÉFONO]</dd></div>
          <div><dt>Fecha de vigencia</dt><dd>[FECHA]</dd></div>
        </dl>

        <section>
          <h2>1. Responsable del tratamiento</h2>
          <p>[NOMBRE DEL MÉDICO] actúa como responsable del tratamiento de los datos personales de sus pacientes en el desarrollo de su actividad profesional independiente.</p>
        </section>

        <section>
          <h2>2. Datos tratados</h2>
          <p>Podrán recolectarse y tratarse datos de identificación, contacto, información administrativa de citas, antecedentes personales y familiares, diagnósticos, síntomas, tratamientos, medicamentos, resultados, imágenes, documentos y demás información necesaria para la atención en salud.</p>
          <p>La información relativa a la salud constituye dato sensible.</p>
        </section>

        <section>
          <h2>3. Finalidades</h2>
          <p>Los datos se utilizarán para:</p>
          <ol>
            <li>Identificar al paciente y gestionar su registro.</li>
            <li>Programar, confirmar, modificar y cancelar citas.</li>
            <li>Realizar valoración, diagnóstico, tratamiento, seguimiento y demás actividades asistenciales.</li>
            <li>Elaborar, actualizar, conservar y consultar la historia clínica.</li>
            <li>Gestionar remisiones, órdenes, fórmulas, resultados y documentos relacionados con la atención.</li>
            <li>Dar cumplimiento a obligaciones legales y sanitarias.</li>
            <li>Atender solicitudes del paciente, sus representantes o autoridades legitimadas.</li>
            <li>Gestionar facturación y obligaciones administrativas relacionadas con el servicio.</li>
            <li>Garantizar continuidad, calidad y seguridad de la atención.</li>
          </ol>
          <p>No se utilizarán datos clínicos para publicidad o finalidades incompatibles con la atención sin el fundamento jurídico y las autorizaciones que correspondan.</p>
        </section>

        <section>
          <h2>4. Datos sensibles y autorización</h2>
          <p>El paciente será informado de que puede involucrarse el tratamiento de datos sensibles relativos a su salud. La respuesta a preguntas sobre datos sensibles es facultativa, salvo los casos en que exista una obligación o excepción legal aplicable.</p>
          <p>Cuando sea exigible, se solicitará autorización explícita para el tratamiento de datos sensibles. Se dejará evidencia de la autorización o del fundamento legal que permita el tratamiento sin ella.</p>
        </section>

        <section>
          <h2>5. Plataforma tecnológica</h2>
          <p>Para gestionar citas e historias clínicas, el profesional utiliza GCHAPP, una plataforma SaaS operada por [RAZÓN SOCIAL DEL OPERADOR], que actúa como encargado del tratamiento respecto de los datos que procesa por instrucciones del profesional.</p>
          <p>La información se aloja y procesa mediante infraestructura de Amazon Web Services (AWS), de acuerdo con la región y los servicios tecnológicos contratados.</p>
          <p>El profesional mantiene la responsabilidad sobre las finalidades clínicas, el cumplimiento de los deberes asistenciales y la custodia legal de las historias clínicas a su cargo.</p>
        </section>

        <section>
          <h2>6. Aislamiento de la información</h2>
          <p>La cuenta profesional opera de manera independiente. Las historias clínicas y registros de pacientes asociados a este profesional no son compartidos ordinariamente con otros médicos usuarios de GCHAPP.</p>
          <p>El acceso técnico excepcional del proveedor de la plataforma se limita a las necesidades autorizadas de soporte, seguridad, continuidad o cumplimiento legal, sujeto a controles de confidencialidad y trazabilidad.</p>
        </section>

        <section>
          <h2>7. Derechos del titular</h2>
          <p>El paciente podrá:</p>
          <ul>
            <li>Conocer, actualizar y rectificar sus datos personales.</li>
            <li>Solicitar prueba de la autorización otorgada, cuando corresponda.</li>
            <li>Conocer el uso dado a sus datos.</li>
            <li>Presentar quejas ante la Superintendencia de Industria y Comercio, una vez agotado el trámite de consulta o reclamo ante el responsable, cuando sea exigible.</li>
            <li>Revocar la autorización y solicitar la supresión cuando sea procedente, sin perjuicio de los deberes legales de conservación de la historia clínica.</li>
          </ul>
        </section>

        <section>
          <h2>8. Consultas y reclamos</h2>
          <p>Las solicitudes podrán presentarse a través de [CORREO] o en [DIRECCIÓN].</p>
          <p>Se atenderán dentro de los plazos previstos en la Ley 1581 de 2012 y su reglamentación. Las consultas se resolverán, como regla general, en diez (10) días hábiles, prorrogables por cinco (5) días hábiles adicionales cuando se informe oportunamente. Los reclamos se resolverán en quince (15) días hábiles, prorrogables por ocho (8) días hábiles adicionales, conforme a la ley.</p>
        </section>

        <section>
          <h2>9. Conservación de la historia clínica</h2>
          <p>La historia clínica se conservará conforme a las normas sanitarias vigentes. Como regla general, la Resolución 839 de 2017 establece un periodo mínimo de quince (15) años desde la última atención, distribuido en cinco (5) años en archivo de gestión y diez (10) años en archivo central, sin perjuicio de los supuestos especiales de conservación.</p>
          <p>La solicitud de supresión de datos no implica la eliminación de documentos clínicos sujetos a conservación legal.</p>
        </section>

        <section>
          <h2>10. Vigencia y modificaciones</h2>
          <p>Esta política rige a partir de [FECHA]. Sus modificaciones serán informadas por los medios de contacto disponibles.</p>
          <dl className="policy-facts policy-facts-footer">
            <div><dt>Responsable</dt><dd>[NOMBRE DEL MÉDICO]</dd></div>
            <div><dt>Correo</dt><dd>[CORREO]</dd></div>
            <div><dt>Firma o aceptación</dt><dd>[MECANISMO DE ACEPTACIÓN]</dd></div>
          </dl>
        </section>
      </article>
    </main>
  )
}
