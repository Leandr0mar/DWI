import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './hero.css'
import heroBackground1 from '../../../assets/hero/img1.jpg'
import heroBackground2 from '../../../assets/hero/img2.jpg'
import heroBackground3 from '../../../assets/hero/img3.webp'

interface HeroProps {
  variant?: 'home' | 'contact'
}

const heroImages = [
  {
    src: heroBackground1,
    alt: 'Vitrina de helados artesanales',
  },
  {
    src: heroBackground2,
    alt: 'Helado artesanal servido en una copa',
  },
  {
    src: heroBackground3,
    alt: 'Variedad de helados artesanales',
  },
]

export default function Hero({ variant = 'home' }: HeroProps) {
  const isContactPage = variant === 'contact'
  const copy = isContactPage
    ? {
        sectionId: 'contactos-hero',
        titleId: 'contactos-hero-title',
        titleStart: '¿Tienes una consulta?',
        titleHighlight: 'Estamos para ayudarte',
        description: 'Escríbenos por consultas, pedidos especiales o eventos. Nuestro equipo estará encantado de atenderte.',
      }
    : {
        sectionId: 'inicio',
        titleId: 'hero-title',
        titleStart: 'El sabor de lo',
        titleHighlight: 'bien hecho',
        description: 'Helados cremosos preparados para convertir cualquier día en una pequeña celebración. Elaborados con ingredientes naturales y el amor de siempre.',
      }
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveImage((currentImage) => (currentImage + 1) % heroImages.length)
    }, 7000)

    return () => window.clearInterval(intervalId)
  }, [])

  return (
    <section
      id={copy.sectionId}
      className="hero-section"
      aria-labelledby={copy.titleId}
    >
      <div className="hero-bg" aria-live="polite">
        {heroImages.map((image, index) => (
          <img
            key={image.src}
            src={image.src}
            alt={image.alt}
            className={`hero-bg-img ${index === activeImage ? 'is-active' : ''}`}
            loading="eager"
            decoding={index === 0 ? 'sync' : 'async'}
            fetchPriority={index === activeImage ? 'high' : 'low'}
          />
        ))}
        <div className="hero-bg-overlay" />
      </div>

      {/* Círculos decorativos */}
      <div className="hero-circle-yellow" />
      <div className="hero-circle-pink" />

      <div className="hero-container">
          {/* Contenido principal */}
        <div className="hero-content">

          <h1 id={copy.titleId} className="hero-title">
            {copy.titleStart}<br />
            <span className="hero-title-highlight">{copy.titleHighlight}</span>
          </h1>

          <p className="hero-description">{copy.description}</p>

          <div className="hero-buttons">
            {isContactPage ? (
              <>
                <a href="#contacto-form" className="hero-btn-primary">
                  Enviar un mensaje
                </a>
                <a href="#contacto-info" className="hero-btn-secondary">
                  Ver contacto
                </a>
              </>
            ) : (
              <>
                <Link to="/productos" className="hero-btn-primary">
                  Explorar sabores
                </Link>
                <Link to="/nosotros" className="hero-btn-secondary">
                  Nuestra Historia
                </Link>
              </>
            )}
          </div>

        </div>
      </div>

      <div className="hero-slider-controls" aria-label="Selector de imágenes del hero">
        {heroImages.map((image, index) => (
          <button
            key={image.src}
            type="button"
            className={`hero-slider-dot ${index === activeImage ? 'is-active' : ''}`}
            aria-label={`Mostrar imagen ${index + 1}`}
            aria-current={index === activeImage ? 'true' : undefined}
            onClick={() => setActiveImage(index)}
          />
        ))}
      </div>
    </section>
  )
}
