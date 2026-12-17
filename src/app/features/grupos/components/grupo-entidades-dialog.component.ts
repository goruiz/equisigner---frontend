import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToolbarModule } from 'primeng/toolbar';
import { forkJoin } from 'rxjs';
import { errorDetail } from '../../../core/api/api-error';
import { NotificationService } from '../../../shared/notifications/notification.service';
import { EstadoTagComponent } from '../../../shared/ui/estado-tag.component';
import { ESTADO_OPTIONS } from '../../../shared/utils/table.utils';
import { EntidadOpcionVM, Grupo, GrupoEntidadVM } from '../models/grupo.models';
import { GruposService } from '../services/grupos.service';

/** Diálogo para asignar entidades a un grupo y activar/desactivar su conexión. */
@Component({
  selector: 'app-grupo-entidades-dialog',
  imports: [
    FormsModule,
    DialogModule,
    TableModule,
    SelectModule,
    ButtonModule,
    ToggleSwitchModule,
    ToolbarModule,
    InputTextModule,
    EstadoTagComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grupo-entidades-dialog.component.html',
  styleUrl: './grupo-dialog.shared.scss',
})
export class GrupoEntidadesDialogComponent {
  private readonly service = inject(GruposService);
  private readonly notifications = inject(NotificationService);

  /** Grupo a gestionar; el diálogo está visible mientras no sea `null`. */
  readonly grupo = input<Grupo | null>(null);
  readonly closed = output<void>();

  protected readonly estadoOptions = ESTADO_OPTIONS;
  protected readonly entidades = signal<GrupoEntidadVM[]>([]);
  protected readonly entidadesNoAsignadas = signal<EntidadOpcionVM[]>([]);
  protected readonly entidadSeleccionada = signal<EntidadOpcionVM | null>(null);

  constructor() {
    effect(() => {
      const grupo = this.grupo();
      if (!grupo) return;
      untracked(() => {
        this.entidadSeleccionada.set(null);
        this.cargarTodo(grupo.id);
      });
    });
  }

  protected agregarEntidad(): void {
    const grupo = this.grupo();
    const entidad = this.entidadSeleccionada();
    if (!grupo || !entidad) return;

    this.service.agregarEntidad({ grupoId: grupo.id, entidadId: entidad.id }).subscribe({
      next: () => {
        this.entidadSeleccionada.set(null);
        this.cargarTodo(grupo.id);
      },
      error: (err) => this.fallo(err, 'No se pudo agregar la entidad', grupo.id),
    });
  }

  protected toggleEntidad(item: GrupoEntidadVM, activo: boolean): void {
    const grupo = this.grupo();
    if (!grupo) return;

    const dto = { grupoId: grupo.id, entidadId: item.entidadId };
    const peticion = activo ? this.service.agregarEntidad(dto) : this.service.quitarEntidad(dto);

    peticion.subscribe({
      next: () => this.cargarEntidades(grupo.id),
      error: (err) => this.fallo(err, 'No se pudo actualizar la entidad', grupo.id),
    });
  }

  private cargarTodo(grupoId: number): void {
    forkJoin({
      asignadas: this.service.obtenerEntidadesPorGrupo(grupoId),
      noAsignadas: this.service.buscarEntidadesNoAsignadas(grupoId),
    }).subscribe({
      next: ({ asignadas, noAsignadas }) => {
        this.entidades.set(this.mapAsignadas(asignadas?.datos));
        this.entidadesNoAsignadas.set(this.mapNoAsignadas(noAsignadas?.datos));
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar las entidades')),
    });
  }

  private cargarEntidades(grupoId: number): void {
    this.service.obtenerEntidadesPorGrupo(grupoId).subscribe({
      next: (resp) => this.entidades.set(this.mapAsignadas(resp?.datos)),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar las entidades')),
    });
  }

  /** Tras un fallo se recarga el listado para que los interruptores reflejen el estado real. */
  private fallo(err: unknown, fallback: string, grupoId: number): void {
    this.notifications.error('Error', errorDetail(err, fallback));
    this.cargarTodo(grupoId);
  }

  private mapAsignadas(
    datos:
      | ReadonlyArray<{ entidadId: number; descripcion: string; conexionActiva: boolean }>
      | undefined,
  ): GrupoEntidadVM[] {
    return (datos ?? []).map((e) => ({
      entidadId: e.entidadId,
      descripcion: e.descripcion,
      activo: e.conexionActiva,
      display: `${e.descripcion} - ${e.entidadId}`,
    }));
  }

  private mapNoAsignadas(
    datos: ReadonlyArray<{ id: number; descipcion: string }> | undefined,
  ): EntidadOpcionVM[] {
    return Array.isArray(datos)
      ? datos.map((e) => ({
          ...e,
          descripcion: e.descipcion,
          display: `${e.descipcion} - ${e.id}`,
        }))
      : [];
  }
}
