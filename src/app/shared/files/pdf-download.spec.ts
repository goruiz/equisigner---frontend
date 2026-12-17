import { base64ToPdfBlob, downloadPdfFromBase64 } from './pdf-download';

describe('pdf-download', () => {
  const PDF_BASE64 = btoa('%PDF-1.4 contenido');

  it('convierte base64 en un Blob application/pdf con los mismos bytes', async () => {
    const blob = base64ToPdfBlob(PDF_BASE64);
    expect(blob.type).toBe('application/pdf');
    expect(await blob.text()).toBe('%PDF-1.4 contenido');
  });

  it('acepta el prefijo data URL', async () => {
    const blob = base64ToPdfBlob(`data:application/pdf;base64,${PDF_BASE64}`);
    expect(await blob.text()).toBe('%PDF-1.4 contenido');
  });

  it('lanza si el contenido no es base64 válido', () => {
    expect(() => base64ToPdfBlob('***no-base64***')).toThrow();
  });

  it('crea un enlace de descarga con el nombre indicado y libera la URL', () => {
    const create = vi.fn().mockReturnValue('blob:test');
    const revoke = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('Solicitud_1.pdf');
      expect(this.href).toBe('blob:test');
    });

    downloadPdfFromBase64(PDF_BASE64, 'Solicitud_1.pdf');

    expect(create).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith('blob:test');
    click.mockRestore();
    vi.unstubAllGlobals();
  });
});
