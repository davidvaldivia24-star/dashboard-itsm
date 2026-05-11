import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { environment } from '../../../../environments/environment';

interface Mapping {
  id: number;
  itsm_source_id: number;
  estado_original: string;
  estado_normalizado: string;
  itsm_nombre: string;
}

interface ITSMSource {
  id: number;
  nombre: string;
  organismo: string;
}

interface EstadoSinMapping {
  itsm_source_id: number;
  estado: string;
  itsm_nombre: string;
}

@Component({
  selector: 'app-config-estados',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatTabsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCardModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './config-estados.component.html',
  styleUrls: ['./config-estados.component.scss']
})
export class ConfigEstadosComponent implements OnInit {

  itsmSources: ITSMSource[] = [];
  mappings: Mapping[] = [];
  estadosSinMapping: { [key: number]: string[] } = {};
  columnasTabla = ['estado_original', 'estado_normalizado', 'acciones'];
  estadosNormalizados = ['NUEVO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO'];
  formularios: { [key: number]: FormGroup } = {};
  cargando = true;

  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private fb: FormBuilder,
    private snack: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarDatos();
  }

  private cargarDatos(): void {
    this.cargando = true;

    forkJoin({
      sources: this.http.get<ITSMSource[]>(`${this.apiUrl}/itsm-sources`),
      mappings: this.http.get<Mapping[]>(`${this.apiUrl}/config/mappings`),
      sinMapping: this.http.get<EstadoSinMapping[]>(`${this.apiUrl}/config/estados-sin-mapping`)
    }).subscribe({
      next: ({ sources, mappings, sinMapping }) => {
        this.itsmSources = sources;
        this.mappings = mappings;

        this.estadosSinMapping = {};
        sinMapping.forEach(r => {
          if (!this.estadosSinMapping[r.itsm_source_id]) {
            this.estadosSinMapping[r.itsm_source_id] = [];
          }
          this.estadosSinMapping[r.itsm_source_id].push(r.estado);
        });

        sources.forEach(s => {
          this.formularios[s.id] = this.fb.group({
            estado_original: ['', Validators.required],
            estado_normalizado: ['', Validators.required]
          });
        });

        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.snack.open('Error al cargar los datos', 'Cerrar', { duration: 4000 });
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  getMappingsPorITSM(itsmId: number): Mapping[] {
    return this.mappings.filter(m => m.itsm_source_id === itsmId);
  }

  agregarMapping(itsmId: number): void {
    const form = this.formularios[itsmId];
    if (form.invalid) return;

    const body = {
      itsm_source_id: itsmId,
      estado_original: form.value.estado_original,
      estado_normalizado: form.value.estado_normalizado
    };

    this.http.post<Mapping>(`${this.apiUrl}/config/mappings`, body).subscribe({
      next: (nuevo) => {
        const source = this.itsmSources.find(s => s.id === itsmId);
        this.mappings = [...this.mappings, { ...nuevo, itsm_nombre: source?.nombre || '' }];

        // Quitar el estado recién mapeado de la lista de sin mapping
        this.estadosSinMapping[itsmId] = (this.estadosSinMapping[itsmId] || [])
          .filter(e => e !== nuevo.estado_original);

        form.reset();
        this.cdr.detectChanges();
        this.snack.open('Mapping añadido correctamente', 'OK', { duration: 3000 });
      },
      error: (err) => {
        const msg = err.error?.error || 'Error al añadir mapping';
        this.snack.open(msg, 'Cerrar', { duration: 4000 });
      }
    });
  }

  eliminarMapping(id: number): void {
    const mapping = this.mappings.find(m => m.id === id);

    this.http.delete(`${this.apiUrl}/config/mappings/${id}`).subscribe({
      next: () => {
        // Devolver el estado a la lista de sin mapping
        if (mapping) {
          if (!this.estadosSinMapping[mapping.itsm_source_id]) {
            this.estadosSinMapping[mapping.itsm_source_id] = [];
          }
          this.estadosSinMapping[mapping.itsm_source_id] = [
            ...this.estadosSinMapping[mapping.itsm_source_id],
            mapping.estado_original
          ].sort();
        }

        this.mappings = this.mappings.filter(m => m.id !== id);
        this.cdr.detectChanges();
        this.snack.open('Mapping eliminado', 'OK', { duration: 3000 });
      },
      error: () => {
        this.snack.open('Error al eliminar el mapping', 'Cerrar', { duration: 4000 });
      }
    });
  }
}