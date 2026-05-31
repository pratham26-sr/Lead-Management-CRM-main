import { Router } from 'express';
import { authenticate } from '../../core/middleware/authenticate.middleware';
import { realtimeController } from './realtime.controller';

const router = Router();

// All realtime routes require standard JWT authentication
// Since SSE uses standard HTTP GET, the browser will attach the HttpOnly cookie automatically.
router.use(authenticate);

/**
 * @route  GET /api/v1/realtime/stream
 * @access All authenticated users
 * @desc   Establishes a Server-Sent Events (SSE) connection
 */
router.get('/stream', realtimeController.subscribe);

export { router as realtimeRouter };
