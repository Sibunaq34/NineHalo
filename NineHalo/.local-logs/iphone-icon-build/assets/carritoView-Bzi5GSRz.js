import{d as e,u as t}from"./index-COCEVr6-.js";var n=e=>e.reduce((e,t)=>e+Math.round(t.precio_unitario*100)*t.cantidad,0)/100;function r(e,n,{login:r=!1,retry:i=!1,empty:a=!1,heading:o=`Mi carrito`,description:s=`Tu próxima licencia, a un paso.`,icon:c=`bi-cart3`,backHref:l=`/`,backLabel:u=`Volver al inicio`}={}){return`<main class="container cart-screen py-4 py-md-5">
            <a class="button-icon login-back" href="${t(l)}" data-link aria-label="${t(u)}">
              <i class="bi bi-arrow-left" aria-hidden="true"></i>
            </a>
            <header class="cart-heading">
               <span class="cart-heading__icon"><i class="bi ${t(c)}" aria-hidden="true"></i></span>
              <div>
                  <h1>${t(o)}</h1><p>${t(s)}</p>
              </div>
            </header>
            <section class="card cart-state">
              <div class="card-body"><i class="bi ${r?`bi-person-lock`:a?`bi-cart`:`bi-info-circle`}" aria-hidden="true"></i>
                  <h2>${t(e)}</h2>
                  <p>${t(n)}</p>${r?`<a class="btn btn-primary btn-primary-action" href="/login" data-link>Iniciar sesión</a><a class="btn btn-link" href="/registrar" data-link>Crear cuenta</a>`:i?`<button class="btn btn-outline-primary" type="button" data-cart-retry>Intentar de nuevo</button><a href="/compra" data-link class="button-icon login-back" aria-label="Volver al formulario de compra"><i class="bi bi-arrow-left" aria-hidden="true"></i></a>`:`<a class="btn btn-primary btn-primary-action" href="/#licencias-catalogo" data-link>Ver licencias</a>`}
              </div>
            </section>
             </main>`}function i(r,i,{pending:a=!1,checkout:o=null}={}){let s=new Map(i.map(e=>[e.id_licencia,e])),c=r.map(e=>({...e,license:s.get(e.id_licencia)})),l=c.every(e=>e.license),u=n(c.filter(e=>e.license).map(e=>({...e,precio_unitario:e.license.precio}))),d=o?.resumen_pedido,f=r.reduce((e,t)=>e+t.cantidad,0);return`
        <main class="container cart-screen py-4 py-md-5" data-cart-screen>
            <a class="button-icon login-back" href="/" data-link aria-label="Volver al inicio">
              <i class="bi bi-arrow-left" aria-hidden="true"></i>
            </a>
            <header class="cart-heading"><span class="cart-heading__icon">
                <i class="bi bi-cart3" aria-hidden="true"></i>
                </span>
                <div>
                    <h1>Mi carrito</h1>
                    <p>${f} ${f===1?`licencia seleccionada`:`licencias seleccionadas`}</p>
                </div>
            </header>
            <div data-cart-feedback role="status" aria-live="polite"></div>
            ${a?`<div class="alert alert-info">Tienes un pedido por confirmar. Consulta su resultado antes de modificar el carrito.</div>`:``}
            <div class="cart-layout">
                <section class="cart-items" aria-label="Licencias en el carrito">${c.map(({license:n,...r})=>`<article class="card cart-item" data-cart-item="${r.id_licencia}">
            <div class="cart-item__icon">
                <i class="bi bi-shield-check" aria-hidden="true"></i>
            </div>
            <div class="cart-item__body">
                  <h2>${t(n?.nombre||`Licencia #${r.id_licencia}`)}</h2>
                  <p>${n?`${e(n.precio)} por unidad`:`Esta licencia ya no está disponible.`}</p>
                  <div class="cart-item__actions">
                      <div class="cart-quantity" role="group" aria-label="Cantidad de ${t(n?.nombre||`licencias`)}">
                          <button type="button" data-cart-minus="${r.id_licencia}" aria-label="Disminuir cantidad de ${t(n?.nombre||`licencias`)}" ${a||r.cantidad<=1?`disabled`:``}>−</button>
                          <label class="visually-hidden" for="cart-quantity-${r.id_licencia}">Cantidad de ${t(n?.nombre||`licencias`)}</label>
                          <input id="cart-quantity-${r.id_licencia}" data-cart-quantity="${r.id_licencia}" type="number" inputmode="numeric" min="1" max="20" value="${r.cantidad}" ${a?`disabled`:``}>
                          <button type="button" data-cart-plus="${r.id_licencia}" aria-label="Aumentar cantidad de ${t(n?.nombre||`licencias`)}" ${a||r.cantidad>=20?`disabled`:``}>+</button>
                      </div>
                          <button class="cart-remove" type="button" data-cart-remove="${r.id_licencia}" ${a?`disabled`:``}>
                          <i class="bi bi-trash3" aria-hidden="true"></i> Quitar</button>
                     </div>
                  </div>
                  <strong class="cart-item__subtotal">${n?e(Math.round(n.precio*100)*r.cantidad/100):`No disponible`}</strong>
                </article>`).join(``)}
                </section><aside class="card cart-summary"><h2>Resumen del pedido</h2>
                    <div>
                        <span>Licencias</span>
                        <strong>${f}</strong>
                    </div>
                    ${d?.descuento>0?`<div><span>Subtotal</span><strong>${e(d?.subtotal??u)}</strong></div>
                    <div><span>Descuento</span><strong>−${e(d.descuento)}</strong></div>`:``}
                    <div class="cart-summary__total">
                        <span>Total</span>
                        <strong>${e(d?.total??u)}</strong>
                    </div>
                <p>Precios en dólares estadounidenses. Podrás revisar el pedido en el siguiente paso.</p>
                <button class="btn btn-primary btn-primary-action" type="button" data-cart-checkout ${!l&&!a?`disabled`:``}>${a?`Consultar pedido`:`Finalizar compra`} <i class="bi bi-arrow-right" aria-hidden="true"></i></button>
                 ${l?``:`<p class="text-danger">Quita las licencias no disponibles para continuar.</p>`}
                 </aside>
            </div>
        </main>`}export{i as n,r,n as t};