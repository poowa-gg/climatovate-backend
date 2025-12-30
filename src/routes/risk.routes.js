const express = require('express');
const router = express.Router();
const riskService = require('../services/risk.service');
const pdiService = require('../services/pdi.service');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const prisma = require('../config/database');

router.use(authenticate);

router.get('/score/:assetId', async (req, res, next) => {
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

    const riskScore = await riskService.getRiskScore(req.params.assetId);

    res.json({
      status: 'success',
      data: { riskScore }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/history/:assetId', async (req, res, next) => {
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

    const days = parseInt(req.query.days) || 30;
    const history = await riskService.getRiskHistory(req.params.assetId, days);

    res.json({
      status: 'success',
      data: { history }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/calculate/:assetId', async (req, res, next) => {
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

    const riskScore = await riskService.calculateCropRiskIndex(req.params.assetId);

    res.json({
      status: 'success',
      data: { riskScore }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/pdi-alerts', async (req, res, next) => {
  try {
    const filters = {
      riskLevel: req.query.riskLevel,
      outbreakType: req.query.outbreakType
    };

    const alerts = await pdiService.getPDIAlerts(req.user.id, filters);

    res.json({
      status: 'success',
      data: { alerts, count: alerts.length }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/pdi-analyze/:assetId', async (req, res, next) => {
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

    const outbreaks = await pdiService.analyzeAsset(req.params.assetId);

    res.json({
      status: 'success',
      data: { outbreaks }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/pdi-alerts/:assetId', async (req, res, next) => {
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

    const alerts = await prisma.pestDiseaseOutbreak.findMany({
      where: {
        assetId: req.params.assetId,
        isActive: true
      },
      orderBy: { detectedAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { alerts }
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/pdi-alerts/:alertId/resolve', async (req, res, next) => {
  try {
    const alert = await prisma.pestDiseaseOutbreak.findFirst({
      where: {
        id: req.params.alertId,
        asset: { userId: req.user.id }
      }
    });

    if (!alert) {
      throw new AppError('Alert not found', 404);
    }

    const updated = await prisma.pestDiseaseOutbreak.update({
      where: { id: req.params.alertId },
      data: {
        isActive: false,
        resolvedAt: new Date()
      }
    });

    res.json({
      status: 'success',
      data: { alert: updated }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
