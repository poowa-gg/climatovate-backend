const express = require('express');
const router = express.Router();
const ipmService = require('../services/ipm.service');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const prisma = require('../config/database');

router.use(authenticate);

router.get('/recommendations/:assetId', async (req, res, next) => {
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

    const recommendations = await ipmService.getIPMRecommendations(req.params.assetId);

    res.json({
      status: 'success',
      data: { recommendations }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/action/:outbreakId', async (req, res, next) => {
  try {
    const outbreak = await prisma.pestDiseaseOutbreak.findFirst({
      where: {
        id: req.params.outbreakId,
        asset: { userId: req.user.id }
      }
    });

    if (!outbreak) {
      throw new AppError('Outbreak not found', 404);
    }

    const result = await ipmService.logIPMAction(
      req.params.outbreakId,
      req.body,
      req.user.id
    );

    res.json({
      status: 'success',
      data: { result }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
