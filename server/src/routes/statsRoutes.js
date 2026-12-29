import { Router } from 'express';
import { getPublicStats } from '../controllers/statsController.js';

const router = Router();

// Public: the landing page counts. No authentication, no personal data.
router.get('/', getPublicStats);

export default router;
