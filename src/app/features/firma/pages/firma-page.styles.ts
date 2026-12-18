import { ViewEncapsulation } from '@angular/core';

/**
 * Tokens y estilos base de la página de firma (propios; no dependen del tema del portal). Van sin encapsulación para
 * que los componentes hijos reutilicen `.btn`, `.alerta` y las variables `--firma-*` definidas en `.firma`.
 * Contraste: texto #0f172a sobre #fff 17:1; acento #3730a3 con texto blanco 9,3:1; errores #b91c1c sobre #fef2f2 5,9:1.
 */
export const FirmaPageStyles = {
  encapsulation: ViewEncapsulation.None,
  css: `
.firma { --firma-fondo:#f8fafc; --firma-card:#fff; --firma-texto:#0f172a; --firma-suave:#475569; --firma-borde:#e2e8f0; --firma-borde-fuerte:#94a3b8;
  --firma-acento:#3730a3; --firma-acento-hover:#312e81; --firma-ok:#166534; --firma-ok-fondo:#dcfce7; --firma-error:#b91c1c; --firma-error-fondo:#fef2f2;
  --firma-error-borde:#fecaca; --firma-aviso-fondo:#fef3c7; --firma-aviso-texto:#92400e; --firma-radio:.9rem; --firma-foco:#1d4ed8;
  min-height:100vh; background:var(--firma-fondo); color:var(--firma-texto); font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif; line-height:1.5; }
.firma *, .firma *::before, .firma *::after { box-sizing:border-box; }
.firma__barra { background:var(--firma-card); border-bottom:1px solid var(--firma-borde); padding:.8rem 1rem; display:flex; align-items:center; gap:.6rem; font-weight:600; }
.firma__barra svg { width:1.3rem; height:1.3rem; color:var(--firma-acento); }
.firma__contenido { max-width:46rem; margin:0 auto; padding:1rem 1rem 7rem; display:grid; gap:1.1rem; }
.firma__paso { margin:.4rem 0 0; font-size:1.05rem; }
.firma__pie { max-width:46rem; margin:0 auto; padding:0 1rem 2rem; font-size:.85rem; color:var(--firma-suave); text-align:center; }
.firma :focus-visible { outline:3px solid var(--firma-foco); outline-offset:2px; }
.firma .btn { font:inherit; font-weight:600; border-radius:.7rem; padding:.7rem 1.1rem; min-height:2.9rem; border:1px solid transparent; cursor:pointer; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:.5rem; }
.firma .btn:disabled { opacity:.55; cursor:not-allowed; }
.firma .btn--primario { background:var(--firma-acento); color:#fff; }
.firma .btn--primario:hover:not(:disabled) { background:var(--firma-acento-hover); }
.firma .btn--secundario { background:#fff; color:var(--firma-texto); border-color:var(--firma-borde-fuerte); }
.firma .btn--peligro { background:var(--firma-error); color:#fff; }
.firma .btn--texto { background:transparent; color:var(--firma-error); text-decoration:underline; min-height:2.5rem; }
.firma .btn--bloque { width:100%; }
.firma .alerta { border:1px solid var(--firma-error-borde); background:var(--firma-error-fondo); color:#7f1d1d; border-radius:.7rem; padding:.75rem .9rem; display:flex; flex-wrap:wrap; gap:.6rem; align-items:center; justify-content:space-between; }
.firma .alerta p { margin:0; }
.firma .confirmar { display:flex; gap:.7rem; align-items:flex-start; background:var(--firma-card); border:1px solid var(--firma-borde); border-radius:var(--firma-radio); padding:.9rem 1rem; cursor:pointer; }
.firma .confirmar input { width:1.35rem; height:1.35rem; margin-top:.15rem; flex:none; accent-color:var(--firma-acento); }
.firma .acciones { display:grid; gap:.5rem; }
.firma .ayuda { margin:0; font-size:.88rem; color:var(--firma-suave); }
.firma .esqueleto { height:5rem; border-radius:var(--firma-radio); background:linear-gradient(90deg,#e2e8f0,#f1f5f9,#e2e8f0); background-size:200% 100%; animation:firma-brillo 1.4s ease infinite; }
.firma .solo-lector { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
@keyframes firma-brillo { to { background-position:-200% 0; } }
@media (min-width:640px) { .firma .btn--bloque { width:auto; min-width:14rem; } .firma .acciones { grid-auto-flow:column; justify-content:start; align-items:center; } .firma__contenido { padding-bottom:3rem; } }
@media (max-width:639px) { .firma .acciones--fija { position:sticky; bottom:0; background:linear-gradient(transparent,var(--firma-fondo) 30%); padding:1.2rem 0 .8rem; } }
@media (prefers-reduced-motion:reduce) { .firma .esqueleto { animation:none; } }
`,
};
