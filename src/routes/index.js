const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const assetRoutes = require('./asset.routes');
const weatherRoutes = require('./weather.routes');
const riskRoutes = require('./risk.routes');
const ipmRoutes = require('./ipm.routes');

router.use('/auth', authRoutes);
router.use('/assets', assetRoutes);
router.use('/weather', weatherRoutes);
router.use('/risk', riskRoutes);
router.use('/ipm', ipmRoutes);

module.exports = router;
