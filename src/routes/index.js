'use strict';

const { Router } = require('express');
const currentUser = require('../middlewares/current-user');

const router = Router();

// Public / Hub Contract endpoints & API documentation
router.use('/health', require('./health.routes'));
router.use('/game-info', require('./game-info.routes'));
router.use('/results', require('./results.routes'));
router.use(require('./docs.routes'));

// From here on, req.user is set from the Authorization: Bearer <token> header
router.use(currentUser);

// Accounts and Game Modules
router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/shifts', require('./shift.routes'));
router.use('/sessions', require('./session.routes'));

module.exports = router;