// =============================================================================
// src/app/modules/issues/issues-list/issues-list.component.ts
// Componente STANDALONE (Angular 17+)
// =============================================================================

import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { interval, Subscription } from 'rxjs';
import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';

// Angular Material
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

import {
  IssuesService,
  Issue,
  ITSMSource,
  IssueFilters,
  FiltrosDisponibles
} from '../../../core/services/issues.service';
import { IssueDetailComponent } from '../issue-detail/issue-detail.component';

@Component({
  selector: 'app-issues-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  templateUrl: './issues-list.component.html',
  styleUrls: ['./issues-list.component.scss']
})
export class IssuesListComponent implements OnInit, OnDestroy {

  columnasTabla: string[] = [
    'external_id', 'titulo', 'estado', 'prioridad',
    'itsm_nombre', 'asignado_a', 'fecha_creacion', 'acciones'
  ];

  issues: Issue[] = [];
  totalIssues = 0;
  cargando = false;

  paginaActual = 1;
  limitePorPagina = 20;
  opcionesLimite = [10, 20, 50, 100];

  orderBy = 'fecha_creacion';
  orderDir: 'ASC' | 'DESC' = 'DESC';

  filtrosForm!: FormGroup;
  itsmSources: ITSMSource[] = [];

  // Todos los estados y prioridades disponibles
  todosLosEstados: string[] = [];
  todasLasPrioridades: string[] = [];

  // Estados y prioridades filtrados según el ITSM seleccionado
  estados: string[] = [];
  prioridades: string[] = [];

  // Mapa de estados y prioridades por ITSM
  estadosPorITSM: { [key: number]: string[] } = {};
  prioridadesPorITSM: { [key: number]: string[] } = {};

  private pollingSubscription?: Subscription;

  constructor(
    private issuesService: IssuesService,
    private dialog: MatDialog,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.inicializarFiltros();
    this.cargarFiltrosDisponibles();
    this.cargarITSMSources();
    this.cargarIssues();

    // Refresco automático cada 10 minutos
    this.pollingSubscription = interval(600000).subscribe(() => {
      this.cargarIssues();
    });

    // Escuchar cambios en el ITSM seleccionado para filtrar estados y prioridades
    this.filtrosForm.get('itsm_source_id')?.valueChanges.subscribe((itsmId) => {
      this.actualizarFiltrosDinamicos(itsmId);
      // Resetear estado y prioridad al cambiar ITSM
      this.filtrosForm.patchValue({ estado: '', prioridad: '' }, { emitEvent: false });
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.pollingSubscription?.unsubscribe();
  }

  private inicializarFiltros(): void {
    this.filtrosForm = this.fb.group({
      itsm_source_id: [''],
      estado:         [''],
      prioridad:      [''],
      fecha_desde:    [''],
      fecha_hasta:    [''],
      texto:          ['']
    });
  }

  private cargarFiltrosDisponibles(): void {
    this.issuesService.getFiltrosDisponibles().subscribe({
      next: (filtros: FiltrosDisponibles) => {
         console.log('Filtros generales:', filtros);
        this.todosLosEstados    = filtros.estados;
        this.todasLasPrioridades = filtros.prioridades;
        this.estados    = filtros.estados;
        this.prioridades = filtros.prioridades;
      },
      error: (err) => console.error('Error cargando filtros:', err)
    });

    // Cargar estados y prioridades por ITSM
    this.issuesService.getFiltrosDisponiblesPorITSM().subscribe({
      next: (filtrosPorITSM) => {
        console.log('Filtros por ITSM:', filtrosPorITSM);
        this.estadosPorITSM    = filtrosPorITSM.estados;
        this.prioridadesPorITSM = filtrosPorITSM.prioridades;
      },
      error: (err) => console.error('Error cargando filtros por ITSM:', err)
    });
  }

  // Actualiza los desplegables de estado y prioridad según el ITSM seleccionado
  private actualizarFiltrosDinamicos(itsmId: any): void {
    if (!itsmId) {
      // Sin ITSM seleccionado → mostrar todos
      this.estados    = this.todosLosEstados;
      this.prioridades = this.todasLasPrioridades;
    } else {
      const id = Number(itsmId);
      this.estados    = this.estadosPorITSM[id]    || this.todosLosEstados;
      this.prioridades = this.prioridadesPorITSM[id] || this.todasLasPrioridades;
    }
  }

  private cargarITSMSources(): void {
    this.issuesService.getITSMSources().subscribe({
      next: (sources) => this.itsmSources = sources,
      error: (err) => console.error('Error cargando ITSM sources:', err)
    });
  }

  cargarIssues(): void {
    this.cargando = true;
    const filtros: IssueFilters = {};
    const form = this.filtrosForm.value;

    if (form.texto)          filtros.texto          = form.texto;
    if (form.estado)         filtros.estado         = form.estado;
    if (form.prioridad)      filtros.prioridad      = form.prioridad;
    if (form.itsm_source_id) filtros.itsm_source_id = Number(form.itsm_source_id);
    if (form.fecha_desde)    filtros.fecha_desde    = form.fecha_desde;
    if (form.fecha_hasta)    filtros.fecha_hasta    = form.fecha_hasta;

    this.issuesService.getIssues(filtros, this.paginaActual, this.limitePorPagina, this.orderBy, this.orderDir)
      .subscribe({
        next: (resultado) => {
          this.issues = resultado.data;
          this.totalIssues = resultado.total;
          this.cargando = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error cargando issues:', err);
          this.cargando = false;
          this.cdr.detectChanges();
        }
      });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1;
    this.cargarIssues();
  }

  trackByIssue(index: number, issue: Issue): number {
    return issue.id;
  }

  onPageChange(event: PageEvent): void {
    this.paginaActual = event.pageIndex + 1;
    this.limitePorPagina = event.pageSize;
    this.cargarIssues();
  }

  onSortChange(sort: Sort): void {
    this.orderBy = sort.active;
    this.orderDir = sort.direction.toUpperCase() as 'ASC' | 'DESC';
    this.paginaActual = 1;
    this.cargarIssues();
  }

  limpiarFiltros(): void {
    this.filtrosForm.reset();
    this.estados    = this.todosLosEstados;
    this.prioridades = this.todasLasPrioridades;
    this.paginaActual = 1;
    this.cargarIssues();
  }

  verDetalle(issue: Issue): void {
    this.dialog.open(IssueDetailComponent, {
      width: '700px',
      maxHeight: '90vh',
      data: { issueId: issue.id }
    });
  }

  irAIssue(url: string | undefined): void {
    if (url) window.open(url, '_blank');
  }

  getEstadoClass(estado: string | undefined): string {
    if (!estado) return '';
    const e = estado.toLowerCase();
    if (e.includes('abierto') || e.includes('nueva') || e.includes('new') || e.includes('open'))        return 'estado-abierto';
    if (e.includes('progreso') || e.includes('asignada') || e.includes('progress') || e.includes('assigned')) return 'estado-progreso';
    if (e.includes('cerrado') || e.includes('resuelta') || e.includes('closed') || e.includes('resolved'))  return 'estado-cerrado';
    return 'estado-otro';
  }

  getPrioridadClass(prioridad: string | undefined): string {
    if (!prioridad) return '';
    const p = prioridad.toLowerCase();
    if (p.includes('críti') || p.includes('inmediata') || p.includes('urgente') || p.includes('urgent') || p.includes('alta') || p.includes('high')) return 'prioridad-alta';
    if (p.includes('media') || p.includes('normal') || p.includes('medium'))                      return 'prioridad-media';
    if (p.includes('baja')  || p.includes('low')    || p.includes('minor'))                       return 'prioridad-baja';
    return '';
  }
}