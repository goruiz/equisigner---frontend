/** Convierte una cadena base64 (con o sin prefijo `data:...;base64,`) en un Blob PDF. */
export function base64ToPdfBlob(base64: string): Blob {
  const payload = base64.includes(',') ? base64.split(',')[1] : base64;
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'application/pdf' });
}

/**
 * Descarga en el navegador un PDF recibido en base64.
 * @throws si la cadena no es base64 válido.
 */
export function downloadPdfFromBase64(base64: string, fileName: string): void {
  const url = URL.createObjectURL(base64ToPdfBlob(base64));
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}
