import { ChangeDetectionStrategy, Component, OnInit, inject, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { errorDetail } from '../../../core/api/api-error';
import { Catalogo } from '../../../shared/models/api.models';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { SolicitudFiltros } from '../models/solicitud.models';
import { SolicitudesService } from '../services/solicitudes.service';

interface Opcion {
  label: string;
  value: number;
}

/** Convierte catálogos de la API (`descipcion`) en opciones de `p-select`. */
const toOpciones = (items: Catalogo[] | undefined | null): Opcion[] =>
  items?.map((e) => ({ label: e.descipcion, value: e.id })) ?? [];

@Component({
  selector: 'app-solicitudes-filter-box',
  imports: [ReactiveFormsModule, ButtonModule, InputTextModule, DatePickerModule, SelectModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solicitudes-filter-box.component.html',
  styleUrl: './solicitudes-filter-box.component.scss',
})
export class SolicitudesFilterBoxComponent implements OnInit {
  private readonly solicitudes = inject(SolicitudesService);
  private readonly notifications = inject(NotificationService);

  /** Emite los filtros no vacíos al pulsar "Buscar". */
  readonly aplicarFiltros = output<SolicitudFiltros>();
  /** Se emite al pulsar "Limpiar". */
  readonly limpiarFiltros = output<void>();

  protected readonly estados = signal<Opcion[]>([]);
  protected readonly entidades = signal<Opcion[]>([]);

  protected readonly form = new FormGroup({
    solicitudId: new FormControl('', { nonNullable: true }),
    identificacion: new FormControl('', { nonNullable: true }),
    rangoFechas: new FormControl<Array<Date | null> | null>(null),
    estadoId: new FormControl<number | null>(null),
    entidadId: new FormControl<number | null>(null),
  });

  ngOnInit(): void {
    this.solicitudes.getEstados().subscribe({
      next: (resp) => this.estados.set(toOpciones(resp?.datos)),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar los estados')),
    });
    this.solicitudes.getEntidades().subscribe({
      next: (resp) => this.entidades.set(toOpciones(resp?.datos)),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar las entidades')),
    });
  }

  aplicar(): void {
    this.aplicarFiltros.emit(this.construirFiltros());
  }

  limpiar(): void {
    this.form.reset();
    this.limpiarFiltros.emit();
  }

  /** Construye los filtros omitiendo valores nulos o cadenas vacías. */
  private construirFiltros(): SolicitudFiltros {
    const { solicitudId, identificacion, rangoFechas, estadoId, entidadId } =
      this.form.getRawValue();
    const filtros: SolicitudFiltros = {};

    if (identificacion.trim()) filtros.identificacion = identificacion;
    if (solicitudId.trim()) filtros.solicitudId = solicitudId;
    if (estadoId !== null) filtros.estadoId = estadoId;
    if (entidadId !== null) filtros.entidadId = entidadId;

    if (rangoFechas?.length === 2) {
      const [inicio, fin] = rangoFechas;
      if (inicio) filtros.fechaInicio = inicio.toISOString();
      if (fin) filtros.fechaFin = fin.toISOString();
    }
    return filtros;
  }
}
