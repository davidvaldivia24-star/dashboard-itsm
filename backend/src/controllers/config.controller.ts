import { Request, Response } from 'express';
import pool from '../config/db';

export const getMappings = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows]: any = await pool.query(
      `SELECT m.id, m.itsm_source_id, m.estado_original, m.estado_normalizado,
              s.nombre AS itsm_nombre
       FROM estado_mappings m
       JOIN itsm_sources s ON s.id = m.itsm_source_id
       ORDER BY m.itsm_source_id, m.estado_original`
    );
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createMapping = async (req: Request, res: Response): Promise<void> => {
  try {
    const { itsm_source_id, estado_original, estado_normalizado } = req.body;
    if (!itsm_source_id || !estado_original || !estado_normalizado) {
      res.status(400).json({ error: 'Faltan campos obligatorios' });
      return;
    }
    const [result]: any = await pool.query(
      `INSERT INTO estado_mappings (itsm_source_id, estado_original, estado_normalizado)
       VALUES (?, ?, ?)`,
      [itsm_source_id, estado_original, estado_normalizado]
    );
    res.status(201).json({ id: result.insertId, itsm_source_id, estado_original, estado_normalizado });
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: 'Ya existe un mapping para ese estado en ese ITSM' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
};

export const deleteMapping = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    await pool.query(`DELETE FROM estado_mappings WHERE id = ?`, [id]);
    res.json({ ok: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getEstadosSinMapping = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows]: any = await pool.query(
      `SELECT DISTINCT i.itsm_source_id, i.estado, s.nombre AS itsm_nombre
       FROM issues i
       JOIN itsm_sources s ON s.id = i.itsm_source_id
       WHERE i.estado IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM estado_mappings m
         WHERE m.itsm_source_id = i.itsm_source_id
         AND m.estado_original = i.estado
       )
       ORDER BY i.itsm_source_id, i.estado`
    );
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};