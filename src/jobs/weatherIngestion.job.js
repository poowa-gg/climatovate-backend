const weatherService = require('../services/weather.service');
const pdiService = require('../services/pdi.service');
const riskService = require('../services/risk.service');
const prisma = require('../config/database');
const logger = require('../utils/logger');

async function ingestWeatherForAllAssets() {
  try {
    const assets = await prisma.asset.findMany({
      where: { isActive: true }
    });

    logger.info(`Starting weather ingestion for ${assets.length} assets`);

    for (const asset of assets) {
      try {
        await weatherService.ingestWeatherForAsset(asset.id);
        await pdiService.analyzeAsset(asset.id);
        await riskService.calculateCropRiskIndex(asset.id);
        
        logger.info(`Completed ingestion for asset ${asset.id}`);
      } catch (error) {
        logger.error(`Failed to process asset ${asset.id}:`, error);
      }
    }

    logger.info('Weather ingestion completed');
  } catch (error) {
    logger.error('Weather ingestion job failed:', error);
  }
}

module.exports = { ingestWeatherForAllAssets };
