const express = require('express');
const router = express.Router();
const Joi = require('joi');
const prisma = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const assetSchema = Joi.object({
  name: Joi.string().required(),
  cropType: Joi.string().required(),
  location: Joi.object({
    lat: Joi.number().required(),
    lon: Joi.number().required(),
    address: Joi.string().optional()
  }).required(),
  area: Joi.number().positive().required(),
  plantingDate: Joi.date().optional()
});

router.use(authenticate);

router.post('/', async (req, res, next) => {
  try {
    const { error, value } = assetSchema.validate(req.body);
    if (error) throw new AppError(error.details[0].message, 400);

    const asset = await prisma.asset.create({
      data: {
        userId: req.user.id,
        name: value.name,
        cropType: value.cropType,
        location: value.location,
        area: value.area,
        plantingDate: value.plantingDate
      }
    });

    res.status(201).json({
      status: 'success',
      data: { asset }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const assets = await prisma.asset.findMany({
      where: {
        userId: req.user.id,
        isActive: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      data: { assets }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const asset = await prisma.asset.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!asset) {
      throw new AppError('Asset not found', 404);
    }

    res.json({
      status: 'success',
      data: { asset }
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const asset = await prisma.asset.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!asset) {
      throw new AppError('Asset not found', 404);
    }

    const updated = await prisma.asset.update({
      where: { id: req.params.id },
      data: req.body
    });

    res.json({
      status: 'success',
      data: { asset: updated }
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const asset = await prisma.asset.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!asset) {
      throw new AppError('Asset not found', 404);
    }

    await prisma.asset.update({
      where: { id: req.params.id },
      data: { isActive: false }
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
