import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NativeApiClient } from '../../../core/api/api-client';
import { CrearSolicitudPeticion, CrearSolicitudRespuesta } from '../models/nueva-solicitud.models';

/** Creación de solicitudes de firma (`POST /api/equisigner/solicitud`). */
@Injectable({ providedIn: 'root' })
export class NuevaSolicitudService {
  private readonly api = inject(NativeApiClient);

  crear(peticion: CrearSolicitudPeticion): Observable<CrearSolicitudRespuesta> {
    return this.api.post<CrearSolicitudRespuesta>('solicitud', peticion);
  }
}

/** Lee un archivo y devuelve su contenido en Base64 (sin el prefijo `data:`). */
export function archivoABase64(archivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(String(lector.result).split(',', 2)[1] ?? '');
    lector.onerror = () => reject(lector.error);
    lector.readAsDataURL(archivo);
  });
}
