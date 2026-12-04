import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLayout } from '../../componets/common/layout/Layout'
import type { Producto } from '../../componets/productos/ProductoCard'
import imagenProductoPredeterminada from '../../assets/productos_destacados/pd_1.jpg'
import './productos-detalle.css'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

interface ProductoDetalle {
  id: number
  uuid: string
  sku: string
  nombre: string
  descripcion: string | null
  precioBase: number
  precioFinal?: number
  nombreOferta?: string | null
  porcentajeDescuento?: number | null
  maxSabores: number
  stockDisponible: number
  categoria: string
  saboresIds: number[]
  sabores: string[]
  urlImagen: string | null
  pesoVolumen: string | null
  tipoPresentacion: string | null
}

interface SaborDisponible {
  id: number
  nombre: string
  colorHex?: string | null
}

function validHexColor(value: string | null | undefined): string | undefined {
  const color = value?.trim()
  return color && /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(color) ? color : undefined
}

function getContrastColor(hexColor: string): string {
  const hex = hexColor.slice(1)
  const normalizedHex = hex.length === 3 ? hex.split('').map((digit) => digit + digit).join('') : hex
  const channels = [0, 2, 4].map((index) => parseInt(normalizedHex.slice(index, index + 2), 16) / 255)
  const [red, green, blue] = channels.map((channel) => (
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  ))
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.179 ? '#33261c' : '#ffffff'
}

async function fetchProducto(uuid: string): Promise<ProductoDetalle> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/catalogo/productos/uuid/${encodeURIComponent(uuid)}`,
  )
  if (!response.ok) {
    if (response.status === 404) throw new Error('No encontramos ese producto en el catálogo.')
    throw new Error(`No se pudo cargar el producto (HTTP ${response.status}).`)
  }
  return response.json() as Promise<ProductoDetalle>
}

async function fetchSaboresDisponibles(): Promise<SaborDisponible[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/catalogo/sabores`)
  if (!response.ok) throw new Error(`No se pudieron cargar los sabores (HTTP ${response.status}).`)
  return response.json() as Promise<SaborDisponible[]>
}

export default function ProductosDetalle() {
  const { uuid } = useParams<{ uuid: string }>()
  const { agregarAlCarrito } = useLayout()
  const [cantidad, setCantidad] = useState(1)
  const [seleccionSabores, setSeleccionSabores] = useState<{ productoId: number; ids: number[] } | null>(null)
  const productoQuery = useQuery({
    queryKey: ['producto-catalogo', uuid],
    queryFn: () => fetchProducto(uuid!),
    enabled: Boolean(uuid),
    retry: false,
  })
  const saboresQuery = useQuery({
    queryKey: ['sabores-catalogo'],
    queryFn: fetchSaboresDisponibles,
    enabled: Boolean(productoQuery.data?.saboresIds.length),
    staleTime: 5 * 60_000,
  })

  if (productoQuery.isPending) {
    return <div className="detalle-estado" role="status">Cargando detalles del producto…</div>
  }

  if (productoQuery.isError || !productoQuery.data) {
    return (
      <div className="detalle-estado" role="alert">
        <h1>Producto no disponible</h1>
        <p>{productoQuery.error instanceof Error ? productoQuery.error.message : 'No se pudo cargar el producto.'}</p>
        <Link to="/productos" className="btn-volver-catalogo">Volver al catálogo</Link>
      </div>
    )
  }

  const producto = productoQuery.data
  const precioFinal = producto.precioFinal ?? producto.precioBase
  const imagen = producto.urlImagen?.trim() || imagenProductoPredeterminada
  const saboresDisponibles = (saboresQuery.data ?? [])
    .filter((sabor) => producto.saboresIds.includes(sabor.id))
    .sort((left, right) => left.nombre.localeCompare(right.nombre, 'es'))
  const flavorLimit = Math.min(producto.maxSabores, saboresDisponibles.length)
  const selectedFlavorIds = seleccionSabores?.productoId === producto.id ? seleccionSabores.ids : []
  const saboresSeleccionados = saboresDisponibles.filter((sabor) => selectedFlavorIds.includes(sabor.id))
  const productoDisponible = producto.stockDisponible > 0
  const saboresPendientes = producto.saboresIds.length > 0 && saboresQuery.isPending
  const errorSabores = producto.saboresIds.length > 0 && saboresQuery.isError
  const requiereSabor = saboresDisponibles.length > 0 && flavorLimit > 0

  function agregarProducto() {
    const itemCarrito: Producto = {
      id: producto.id,
      nombre: producto.nombre,
      sabor: saboresSeleccionados.map((sabor) => sabor.nombre).join(', ') || 'Sin sabor',
      ...(saboresSeleccionados.length ? { saboresIds: saboresSeleccionados.map((sabor) => sabor.id) } : {}),
      precio: precioFinal,
      imagen,
      stockDisponible: producto.stockDisponible,
    }

    for (let unidad = 0; unidad < cantidad; unidad += 1) {
      agregarAlCarrito(itemCarrito)
    }
  }

  return (
    <div className="detalle-page">
      <main className="detalle-main-container">
        <Link to="/productos" className="detalle-enlace-volver">← Volver al catálogo</Link>

        <div className="detalle-grid-superior">
          <div className="detalle-col-imagen">
            <div className="detalle-imagen-principal-wrapper">
              <img
                src={imagen}
                alt={producto.nombre}
                className="detalle-imagen-principal"
                onError={(event) => { event.currentTarget.src = imagenProductoPredeterminada }}
              />
              <span className="badge-artesanal">{producto.categoria || 'Catálogo'}</span>
              {producto.porcentajeDescuento != null && <span className="badge-oferta">-{producto.porcentajeDescuento}%</span>}
              <span className="badge-temporada">{productoDisponible ? 'Disponible' : 'Agotado'}</span>
            </div>

          </div>

          <div className="detalle-col-info">
            <div className="detalle-linea-header">
              <span className="detalle-linea-frutal">{producto.categoria || 'Producto'}</span>
              <span className="detalle-sku">SKU: {producto.sku}</span>
            </div>

            <h1 className="detalle-titulo-producto">{producto.nombre}</h1>

            <div className={`detalle-precio-box${producto.porcentajeDescuento != null ? ' detalle-precio-box--oferta' : ''}`}>
              <div className="detalle-precio-valores">
                {producto.porcentajeDescuento != null && <span className="precio-original">S/ {producto.precioBase.toFixed(2)}</span>}
                <span className="precio-actual">S/ {precioFinal.toFixed(2)}</span>
                {producto.porcentajeDescuento != null && <span className="precio-descuento">-{producto.porcentajeDescuento}%</span>}
              </div>
              <div className="detalle-precio-detalles">
                <span className="iva-tag">{producto.porcentajeDescuento != null ? `${producto.nombreOferta || 'Oferta'} · IGV incluido` : 'IGV incluido'}</span>
                {producto.pesoVolumen && <span className="litro-tag">{producto.pesoVolumen}</span>}
              </div>
            </div>

            {producto.descripcion && <p className="detalle-descripcion-texto">{producto.descripcion}</p>}

            {producto.tipoPresentacion && <div className="detalle-presentacion">{producto.tipoPresentacion}</div>}

            {producto.saboresIds.length > 0 && <fieldset className="detalle-sabores">
              <legend>Elige tus sabores</legend>
              {saboresPendientes ? <p role="status">Cargando sabores…</p> : errorSabores ? (
                <p className="detalle-sabores-error" role="alert">No se pudieron cargar los sabores. Inténtalo nuevamente.</p>
              ) : saboresDisponibles.length ? (
                <>
                  <div className="detalle-sabores-encabezado">
                    <span>{flavorLimit === 1 ? 'Selecciona un sabor' : `Selecciona hasta ${flavorLimit} sabores`}</span>
                    <span aria-live="polite">{selectedFlavorIds.length} / {flavorLimit}</span>
                  </div>
                  <div className="detalle-sabores-opciones" role="group" aria-label="Sabores disponibles">
                    {saboresDisponibles.map((sabor) => {
                      const seleccionado = selectedFlavorIds.includes(sabor.id)
                      const limiteAlcanzado = !seleccionado && selectedFlavorIds.length >= flavorLimit
                      const colorHex = validHexColor(sabor.colorHex)
                      return <button
                        key={sabor.id}
                        type="button"
                        className={`detalle-sabor-opcion${seleccionado ? ' is-selected' : ''}`}
                        aria-pressed={seleccionado}
                        disabled={limiteAlcanzado}
                        style={colorHex ? {
                          borderColor: colorHex,
                          ...(seleccionado ? { backgroundColor: colorHex, color: getContrastColor(colorHex) } : {}),
                        } : undefined}
                        onClick={() => setSeleccionSabores((actual) => {
                          const ids = actual?.productoId === producto.id ? actual.ids : []
                          return {
                            productoId: producto.id,
                            ids: seleccionado ? ids.filter((id) => id !== sabor.id) : [...ids, sabor.id],
                          }
                        })}
                      >
                        <span
                          className="detalle-sabor-check"
                          aria-hidden="true"
                          style={colorHex && seleccionado ? { backgroundColor: getContrastColor(colorHex), color: colorHex } : undefined}
                        >{seleccionado ? '✓' : '+'}</span>
                        <span className="detalle-sabor-muestra" aria-hidden="true" style={colorHex ? { backgroundColor: colorHex } : undefined} />
                        {sabor.nombre}
                      </button>
                    })}
                  </div>
                  {requiereSabor && selectedFlavorIds.length === 0 && <small className="detalle-sabores-ayuda">Elige al menos un sabor para añadir el producto.</small>}
                </>
              ) : <p>Este producto no tiene sabores disponibles para seleccionar.</p>}
            </fieldset>}

            <dl className="detalle-datos-modelo">
              <div><dt>Máximo de sabores</dt><dd>{producto.maxSabores}</dd></div>
              <div><dt>Disponibilidad</dt><dd>{productoDisponible ? `Disponible (${producto.stockDisponible})` : 'Agotado'}</dd></div>
            </dl>

            <div className="detalle-acciones-compra">
              <div className="contador-cantidad-box" aria-label="Cantidad">
                <button type="button" className="btn-cont" aria-label="Reducir cantidad" onClick={() => setCantidad((actual) => Math.max(1, actual - 1))}>−</button>
                <span className="num-cont" aria-live="polite">{cantidad}</span>
                <button type="button" className="btn-cont" aria-label="Aumentar cantidad" onClick={() => setCantidad((actual) => Math.min(producto.stockDisponible, actual + 1))} disabled={cantidad >= producto.stockDisponible}>+</button>
              </div>
              <button className="btn-accion-cesta" onClick={agregarProducto} disabled={!productoDisponible || saboresPendientes || errorSabores || (requiereSabor && selectedFlavorIds.length === 0)}>
                {productoDisponible ? '🛒 Añadir al carrito' : 'Producto agotado'}
              </button>
            </div>
          </div>
        </div>

        <section className="relacionados-section">
          <h2>Descubre más productos</h2>
          <p className="relacionados-sub">Explora el catálogo para encontrar tu próximo favorito.</p>
          <div className="relacionados-grid">
            <Link to="/productos" className="rel-card">
              <div className="rel-img-box"><img src={imagenProductoPredeterminada} alt="" /><span className="tag-card-s">Catálogo</span></div>
              <div className="rel-info"><h3>Ver todos los productos</h3><p>Consulta las opciones disponibles en nuestro catálogo.</p><div className="rel-footer-card"><span className="rel-precio">Explorar</span><span className="btn-mini-agregar">Ver catálogo →</span></div></div>
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
