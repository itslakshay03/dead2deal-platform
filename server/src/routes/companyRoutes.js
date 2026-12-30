import { Router } from 'express';
import { companyController } from '../controllers/companyController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', companyController.mine);
router.post('/', companyController.upsert);
router.post('/gstin', companyController.submitGstin);

export default router;
