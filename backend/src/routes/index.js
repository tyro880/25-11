const express = require('express');
const router = express.Router();

const referencesRouter = require('./references');
const tagsRouter = require('./tags');
const exportRouter = require('./export');
const uploadRouter = require('./upload');

router.use('/references', referencesRouter);
router.use('/tags', tagsRouter);
router.use('/upload', uploadRouter);
router.use('/', exportRouter);

module.exports = router;
