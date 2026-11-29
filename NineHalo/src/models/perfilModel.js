const unavailable = 'No disponible'

/** La identificación personal es distinta al identificador interno de cuenta. */
export function createPerfilModel(data = {}) {
  const source = data && typeof data === 'object' ? data : {}
  const user = source.user ?? {}, license = source.license ?? {}
  return {
    cedula: source.identificacion ?? source.cedula ?? user.identificacion ?? user.cedula ?? unavailable,
    nombre: source.nombre ?? user.nombre ?? unavailable,
    apellidos: source.apellidos ?? user.apellidos ?? unavailable,
    telefono: source.telefono ?? user.telefono ?? null,
    correo: source.correo ?? user.correo ?? unavailable,
    tipoLicencia: source.tipo_licencia ?? source.tipo_Licencia ?? license.tipo ?? null,
    fechaVencimiento: source.fecha_caducidad ?? source.fecha_Caducidad ?? license.fechaVencimiento ?? null,
    id_pais: source.id_pais ?? null,
    id_provincia: source.id_provincia ?? null,
    id_canton: source.id_canton ?? null,
    id_distrito: source.id_distrito ?? null,
    pais: source.pais ?? null,
    provincia: source.provincia ?? null,
    canton: source.canton ?? null,
    distrito: source.distrito ?? null,
  }
}
