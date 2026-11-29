import '../../../assets/css/carritoView.css'
import { escapeHtml, formatDolares } from '../../../utils/licenseUtils.js'
import { MAX_QUANTITY } from '../../../services/carritoService.js'
export const orderTotal = items => items.reduce((sum,item)=>sum+Math.round(item.precio_unitario*100)*item.cantidad,0)/100
export function renderCarritoState(title, message, {
  login = false,
  retry = false,
  empty = false,
  heading = 'Mi carrito',
  description = 'Tu próxima licencia, a un paso.',
  icon = 'bi-cart3',
  backHref = '/',
  backLabel = 'Volver al inicio',
} = {}) {
  return `<main class="container cart-screen py-4 py-md-5">
            <a class="button-icon login-back" href="${escapeHtml(backHref)}" data-link aria-label="${escapeHtml(backLabel)}">
              <i class="bi bi-arrow-left" aria-hidden="true"></i>
            </a>
            <header class="cart-heading">
               <span class="cart-heading__icon"><i class="bi ${escapeHtml(icon)}" aria-hidden="true"></i></span>
              <div>
                  <h1>${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p>
              </div>
            </header>
            <section class="card cart-state">
              <div class="card-body"><i class="bi ${login?'bi-person-lock':empty?'bi-cart':'bi-info-circle'}" aria-hidden="true"></i>
                  <h2>${escapeHtml(title)}</h2>
                  <p>${escapeHtml(message)}</p>${login?'<a class="btn btn-primary btn-primary-action" href="/login" data-link>Iniciar sesión</a><a class="btn btn-link" href="/registrar" data-link>Crear cuenta</a>':retry?'<button class="btn btn-outline-primary" type="button" data-cart-retry>Intentar de nuevo</button><a href="/compra" data-link class="button-icon login-back" aria-label="Volver al formulario de compra"><i class="bi bi-arrow-left" aria-hidden="true"></i></a>':'<a class="btn btn-primary btn-primary-action" href="/" data-link>Ver licencias</a>'}
              </div>
            </section>
             </main>`
}
export function renderCarrito(items,licenses,{pending=false,checkout=null}={}) {

  const catalog=new Map(licenses.map(license=>[license.id_licencia,license]))
  const rows=items.map(item=>({...item,license:catalog.get(item.id_licencia)}))
  const available=rows.every(item=>item.license)
  const total=orderTotal(rows.filter(item=>item.license).map(item=>({...item,precio_unitario:item.license.precio})))
  const summary=checkout?.resumen_pedido||checkout?.previsualizacion
  const units=items.reduce((sum,item)=>sum+item.cantidad,0)
  return `
        <main class="container cart-screen py-4 py-md-5" data-cart-screen>
            <a class="button-icon login-back" href="/" data-link aria-label="Volver al inicio">
              <i class="bi bi-arrow-left" aria-hidden="true"></i>
            </a>
            <header class="cart-heading"><span class="cart-heading__icon">
                <i class="bi bi-cart3" aria-hidden="true"></i>
                </span>
                <div>
                    <h1>Mi carrito</h1>
                    <p>${units} ${units===1?'licencia seleccionada':'licencias seleccionadas'}</p>
                </div>
            </header>
            <div data-cart-feedback role="status" aria-live="polite"></div>
            ${pending?'<div class="alert alert-info">Tienes un pedido por confirmar. Consulta su resultado antes de modificar el carrito.</div>':''}
            <div class="cart-layout">
                <section class="cart-items" aria-label="Licencias en el carrito">${rows.map(({license,...item})=>`<article class="card cart-item" data-cart-item="${item.id_licencia}">
            <div class="cart-item__icon">
                <i class="bi bi-shield-check" aria-hidden="true"></i>
            </div>
            <div class="cart-item__body">
                  <h2>${escapeHtml(license?.nombre||`Licencia #${item.id_licencia}`)}</h2>
                  <p>${license?`${formatDolares(license.precio)} por unidad`:'Esta licencia ya no está disponible.'}</p>
                  <div class="cart-item__actions">
                      <div class="cart-quantity" role="group" aria-label="Cantidad de ${escapeHtml(license?.nombre||'licencias')}">
                          <button type="button" data-cart-minus="${item.id_licencia}" aria-label="Disminuir cantidad de ${escapeHtml(license?.nombre||'licencias')}" ${pending||item.cantidad<=1?'disabled':''}>−</button>
                          <label class="visually-hidden" for="cart-quantity-${item.id_licencia}">Cantidad de ${escapeHtml(license?.nombre||'licencias')}</label>
                          <input id="cart-quantity-${item.id_licencia}" data-cart-quantity="${item.id_licencia}" type="number" inputmode="numeric" min="1" max="${MAX_QUANTITY}" value="${item.cantidad}" ${pending?'disabled':''}>
                          <button type="button" data-cart-plus="${item.id_licencia}" aria-label="Aumentar cantidad de ${escapeHtml(license?.nombre||'licencias')}" ${pending||item.cantidad>=MAX_QUANTITY?'disabled':''}>+</button>
                      </div>
                          <button class="cart-remove" type="button" data-cart-remove="${item.id_licencia}" ${pending?'disabled':''}>
                          <i class="bi bi-trash3" aria-hidden="true"></i> Quitar</button>
                     </div>
                  </div>
                  <strong class="cart-item__subtotal">${license?formatDolares(Math.round(license.precio*100)*item.cantidad/100):'No disponible'}</strong>
                </article>`).join('')}
                </section><aside class="card cart-summary"><h2>Resumen del pedido</h2>
                    <div>
                        <span>Licencias</span>
                        <strong>${units}</strong>
                    </div>
                    <div><span>Subtotal</span><strong>${formatDolares(summary?.subtotal??total)}</strong></div>
                    <div><span>Descuento</span><strong>−${formatDolares(summary?.descuento??0)}</strong></div>
                    <div class="cart-summary__total">
                        <span>Total</span>
                        <strong>${formatDolares(summary?.total??total)}</strong>
                    </div>
                <section class="mt-3" aria-label="Cupón de descuento"><label class="form-label" for="cart-coupon">Código de descuento</label><div class="input-group"><input class="form-control" id="cart-coupon" data-coupon-code maxlength="32" autocomplete="off" autocapitalize="characters" value="${escapeHtml(checkout?.cupon||'')}" ${pending?'disabled':''}><button type="button" class="btn btn-outline-primary" data-coupon-apply ${pending?'disabled':''}>Aplicar</button></div>${checkout?.cupon?`<p class="small mt-2">Cupón ${escapeHtml(checkout.cupon)} aplicado</p><button type="button" class="btn btn-link" data-coupon-remove ${pending?'disabled':''}>Quitar cupón</button>`:''}</section>
                <p>Precios en dólares estadounidenses. Podrás revisar el pedido en el siguiente paso.</p>
                <button class="btn btn-primary btn-primary-action" type="button" data-cart-checkout ${!available&&!pending?'disabled':''}>${pending?'Consultar pedido':'Finalizar compra'} <i class="bi bi-arrow-right" aria-hidden="true"></i></button>
                 ${!available?'<p class="text-danger">Quita las licencias no disponibles para continuar.</p>':''}
                 </aside>
            </div>
        </main>`
}
