const express = require('express');
const router = express.Router();

const referencesRouter = require('./references');
const tagsRouter = require('./tags');
const exportRouter = require('./export');

router.use('/references', referencesRouter);
router.use('/tags', tagsRouter);
router.use('/', exportRouter);

module.exports = router;
