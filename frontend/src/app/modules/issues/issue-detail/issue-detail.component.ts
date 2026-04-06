// =============================================================================
// src/app/modules/issues/issue-detail/issue-detail.component.ts
// Componente STANDALONE (Angular 17+)
// =============================================================================

import { Component, OnInit, Inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';

import { IssuesService, Issue } from '../../../core/services/issues.service';

@Component({
  selector: 'app-issue-detail',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
  ],
  templateUrl: './issue-detail.component.html',
  styleUrls: ['./issue-detail.component.scss']
})
export class IssueDetailComponent implements OnInit {

  issue: Issue | null = null;
  cargando = true;
  error = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { issueId: number },
    private dialogRef: MatDialogRef<IssueDetailComponent>,
    private issuesService: IssuesService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarDetalle();
  }

  cargarDetalle(): void {
    this.cargando = true;
    this.error = false;

    this.issuesService.getIssueById(this.data.issueId).subscribe({
      next: (issue) => {
        console.log('Issue recibido:', issue);
        this.issue = issue;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error cargando detalle:', err);
        this.cargando = false;
        this.error = true;
        this.cdr.detectChanges();
      }
    });
  }

  cerrar(): void {
    this.dialogRef.close();
  }

  irAIssue(): void {
    if (this.issue?.url_issue) {
      window.open(this.issue.url_issue, '_blank');
    }
  }
}