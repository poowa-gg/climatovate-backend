const express = require('express');
const router = express.Router();
const weatherService = require('../services/weather.service');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const prisma = require('../config/database');

router.use(authenticate);

router.post('/ingest/:assetId', async (req, res, next) => {
  try {
    const asset = await prisma.asset.findFirst({
      where: {
        id: req.params.assetId,
        userId: req.user.id
      }
    });

    if (!asset) {
      throw new AppError('Asset not found', 404);
    }

    const weatherData = await weatherService.ingestWeatherForAsset(req.params.assetId);

    res.status(201).json({
      status: 'success',
      data: { weatherData }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/historical/:assetId', async (req, res, next) => {
  try {
    const asset = await prisma.asset.findFirst({
      where: {
        id: req.params.assetId,
        userId: req.user.id
      }
    });

    if (!asset) {
      throw new AppError('Asset not found', 404);
    }

    const days = parseInt(req.query.days) || 7;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const endDate = new Date();

    const data = await weatherService.getHistoricalData(
      req.params.assetId,
      startDate,
      endDate
    );

    res.json({
      status: 'success',
      data: { weatherData: data }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
