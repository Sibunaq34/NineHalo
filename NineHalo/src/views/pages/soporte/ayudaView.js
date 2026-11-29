import '../../../assets/css/soporteView.css'

const faqs = [
  {
    question: '¿Qué es NineHalo?',
    answer: 'NineHalo es una solución orientada a ayudar a los jugadores a consultar información relacionada con el sistema antitrampas y las estadísticas disponibles en la plataforma.',
  },
  {
    question: '¿Cómo puedo adquirir una licencia?',
    answer: 'Puedes consultar las licencias disponibles desde la sección Inicio y seleccionar la opción que mejor se adapte a tus necesidades.',
  },
  {
    question: '¿Cómo puedo consultar mis estadísticas?',
    answer: 'Accede a la opción Estadísticas desde el menú de navegación. La disponibilidad de esta función depende de que tengas una licencia activa.',
  },
  {
    question: '¿Cómo puedo modificar mis datos personales?',
    answer: 'Ingresa a Perfil y utiliza la opción para editar tus datos personales.',
  },
  {
    question: '¿Cómo puedo contactar al soporte técnico?',
    answer: 'Puedes utilizar la opción para crear un ticket de soporte desde este centro de ayuda.',
  },
  {
    question: '¿Qué hago si mi problema no aparece en las preguntas frecuentes?',
    answer: 'Crea un ticket de soporte y describe el problema para que pueda ser revisado.',
  },
]

export function renderAyudaView() {
  return `
    <main class="container soporte-screen py-4 py-md-5">
      <a class="button-icon login-back" href="/" data-link aria-label="Volver al inicio">
        <i class="bi bi-arrow-left" aria-hidden="true"></i>
      </a>
      <header class="soporte-heading">
        <div class="soporte-heading__icon" aria-hidden="true"><i class="bi bi-patch-question"></i></div>
        <div>
          <h1>Centro de ayuda</h1>
          <p>Consulta las preguntas frecuentes o contacta al equipo de soporte.</p>
        </div>
      </header>

      <section class="soporte-section" aria-labelledby="faq-title">
        <h2 id="faq-title">Preguntas frecuentes</h2>
        <div class="accordion soporte-faq" id="help-faq">
          ${faqs.map(({ question, answer }, index) => `
            <div class="accordion-item">
              <h3 class="accordion-header" id="faq-heading-${index}">
                <button class="accordion-button ${index === 0 ? '' : 'collapsed'}" type="button"
                  data-bs-toggle="collapse" data-bs-target="#faq-answer-${index}"
                  aria-expanded="${index === 0}" aria-controls="faq-answer-${index}">
                  ${question}
                </button>
              </h3>
              <div id="faq-answer-${index}" class="accordion-collapse collapse ${index === 0 ? 'show' : ''}"
                aria-labelledby="faq-heading-${index}" data-bs-parent="#help-faq">
                <div class="accordion-body">${answer}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="soporte-section" aria-labelledby="support-options-title">
        <h2 id="support-options-title">¿Necesitas más ayuda?</h2>
        <div class="row g-3">
          <div class="col-12 col-md-6">
            <article class="card soporte-action-card h-100">
              <div class="card-body">
                <i class="bi bi-chat-square-text soporte-action-card__icon" aria-hidden="true"></i>
                <h3>Crear un ticket</h3>
                <p>Comunica un problema o solicita asistencia al equipo de soporte.</p>
                <a class="btn btn-primary btn-primary-action mt-auto" href="/crear-ticket" data-link>Crear ticket</a>
              </div>
            </article>
          </div>
          <div class="col-12 col-md-6">
            <article class="card soporte-action-card h-100">
              <div class="card-body">
                <i class="bi bi-inbox soporte-action-card__icon" aria-hidden="true"></i>
                <h3>Mis tickets</h3>
                <p>Consulta los tickets de soporte asociados a tu cuenta.</p>
                <a class="btn btn-outline-primary mt-auto" href="/tickets" data-link>Ver mis tickets</a>
              </div>
            </article>
          </div>
        </div>
      </section>
    </main>
  `
}