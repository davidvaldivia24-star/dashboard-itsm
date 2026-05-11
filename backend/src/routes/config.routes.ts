import { Router } from 'express';
import {
  getMappings,
  createMapping,
  deleteMapping,
  getEstadosSinMapping
} from '../controllers/config.controller';

const router = Router();

router.get('/config/mappings', getMappings);
router.get('/config/estados-sin-mapping', getEstadosSinMapping);
router.post('/config/mappings', createMapping);
router.delete('/config/mappings/:id', deleteMapping);

export default router;