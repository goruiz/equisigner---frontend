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
import { EmptyStateComponent } from '../../../shared/ui/empty-state.component';
import { EstadoTagComponent } from '../../../shared/ui/estado-tag.component';
import { ESTADO_OPTIONS } from '../../../shared/utils/table.utils';
import {
  Grupo,
  GrupoUsuarioVM,
  UsuarioDeGrupo,
  UsuarioNoAsignado,
  UsuarioOpcionVM,
} from '../models/grupo.models';
import { GruposService } from '../services/grupos.service';

/** Diálogo para asignar usuarios a un grupo y activar/desactivar su conexión. */
@Component({
  selector: 'app-grupo-usuarios-dialog',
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
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grupo-usuarios-dialog.component.html',
  styleUrl: './grupo-dialog.shared.scss',
})
export class GrupoUsuariosDialogComponent {
  private readonly service = inject(GruposService);
  private readonly notifications = inject(NotificationService);

  /** Grupo a gestionar; el diálogo está visible mientras no sea `null`. */
  readonly grupo = input<Grupo | null>(null);
  readonly closed = output<void>();

  protected readonly estadoOptions = ESTADO_OPTIONS;
  protected readonly usuarios = signal<GrupoUsuarioVM[]>([]);
  protected readonly usuariosNoAsignados = signal<UsuarioOpcionVM[]>([]);
  protected readonly usuarioSeleccionado = signal<UsuarioOpcionVM | null>(null);

  constructor() {
    effect(() => {
      const grupo = this.grupo();
      if (!grupo) return;
      untracked(() => {
        this.usuarioSeleccionado.set(null);
        this.cargarTodo(grupo.id);
      });
    });
  }

  protected agregarUsuario(): void {
    const grupo = this.grupo();
    const usuario = this.usuarioSeleccionado();
    if (!grupo || !usuario) return;

    this.service.agregarUsuario({ grupoId: grupo.id, entidadUsuarioId: usuario.id }).subscribe({
      next: () => {
        this.usuarioSeleccionado.set(null);
        this.cargarTodo(grupo.id);
      },
      error: (err) => this.fallo(err, 'No se pudo agregar el usuario', grupo.id),
    });
  }

  protected toggleUsuario(item: GrupoUsuarioVM, activo: boolean): void {
    const grupo = this.grupo();
    if (!grupo) return;

    const dto = { grupoId: grupo.id, entidadUsuarioId: item.usuarioId };
    const peticion = activo ? this.service.agregarUsuario(dto) : this.service.quitarUsuario(dto);

    peticion.subscribe({
      next: () => this.cargarUsuarios(grupo.id),
      error: (err) => this.fallo(err, 'No se pudo actualizar el usuario', grupo.id),
    });
  }

  private cargarTodo(grupoId: number): void {
    forkJoin({
      asignados: this.service.obtenerUsuariosPorGrupo(grupoId),
      noAsignados: this.service.buscarUsuariosNoAsignados(grupoId),
    }).subscribe({
      next: ({ asignados, noAsignados }) => {
        this.usuarios.set(this.mapAsignados(asignados?.datos));
        this.usuariosNoAsignados.set(this.mapNoAsignados(noAsignados?.datos));
      },
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar los usuarios')),
    });
  }

  private cargarUsuarios(grupoId: number): void {
    this.service.obtenerUsuariosPorGrupo(grupoId).subscribe({
      next: (resp) => this.usuarios.set(this.mapAsignados(resp?.datos)),
      error: (err) =>
        this.notifications.error('Error', errorDetail(err, 'No se pudieron cargar los usuarios')),
    });
  }

  /** Tras un fallo se recarga el listado para que los interruptores reflejen el estado real. */
  private fallo(err: unknown, fallback: string, grupoId: number): void {
    this.notifications.error('Error', errorDetail(err, fallback));
    this.cargarTodo(grupoId);
  }

  private mapAsignados(datos: UsuarioDeGrupo[] | undefined): GrupoUsuarioVM[] {
    return (datos ?? []).map((u) => ({
      usuarioId: u.usuarioId,
      nombres: u.nombres,
      apellidos: u.apellidos,
      email: u.email,
      nombreCompleto: `${u.nombres} ${u.apellidos}`,
      activo: u.conexionActiva,
    }));
  }

  private mapNoAsignados(datos: UsuarioNoAsignado[] | undefined): UsuarioOpcionVM[] {
    return Array.isArray(datos)
      ? datos.map((u) => ({ ...u, nombreCompleto: `${u.nombres} ${u.apellidos}` }))
      : [];
  }
}
