const prisma = require('../config/database');
const cache = require('../config/redis');
const logger = require('../utils/logger');

class RiskService {
  async calculateCropRiskIndex(assetId) {
    const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    
    const weatherData = await prisma.rawWeatherData.findMany({
      where: {
        assetId,
        timestamp: { gte: last7Days }
      },
      orderBy: { timestamp: 'desc' }
    });

    if (weatherData.length === 0) {
      return null;
    }

    const factors = this.analyzeWeatherFactors(weatherData);
    const cropRiskIndex = this.computeCRI(factors);
    const riskLevel = this.determineRiskLevel(cropRiskIndex);

    const asset = await prisma.asset.findUnique({
      where: { id: assetId }
    });

    const riskScore = await prisma.riskScore.create({
      data: {
        assetId,
        userId: asset.userId,
        cropRiskIndex,
        riskLevel,
        factors
      }
    });

    await cache.set(`risk:${assetId}`, riskScore, 3600);
    return riskScore;
  }

  analyzeWeatherFactors(weatherData) {
    const temps = weatherData.map(d => d.temperature);
    const humidities = weatherData.map(d => d.humidity);
    const precipitations = weatherData.map(d => d.precipitation);

    const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;
    const avgHumidity = humidities.reduce((a, b) => a + b, 0) / humidities.length;
    const totalPrecip = precipitations.reduce((a, b) => a + b, 0);

    const tempVariance = this.calculateVariance(temps);
    const extremeTemp = temps.some(t => t < 0 || t > 40);
    const drought = totalPrecip < 10;
    const flooding = totalPrecip > 100;

    return {
      avgTemperature: avgTemp,
      avgHumidity,
      totalPrecipitation: totalPrecip,
      temperatureVariance: tempVariance,
      extremeTemperature: extremeTemp,
      droughtCondition: drought,
      floodingRisk: flooding
    };
  }

  calculateVariance(values) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }

  computeCRI(factors) {
    let score = 0;

    if (factors.extremeTemperature) score += 30;
    if (factors.temperatureVariance > 50) score += 20;
    if (factors.avgHumidity > 85) score += 15;
    if (factors.avgHumidity < 30) score += 10;
    if (factors.droughtCondition) score += 25;
    if (factors.floodingRisk) score += 30;
    if (factors.totalPrecipitation > 50 && factors.avgHumidity > 80) score += 15;

    return Math.min(100, score);
  }

  determineRiskLevel(cri) {
    if (cri >= 75) return 'CRITICAL';
    if (cri >= 50) return 'HIGH';
    if (cri >= 25) return 'MEDIUM';
    return 'LOW';
  }

  async getRiskScore(assetId) {
    const cached = await cache.get(`risk:${assetId}`);
    if (cached) return cached;

    const latest = await prisma.riskScore.findFirst({
      where: { assetId },
      orderBy: { calculatedAt: 'desc' }
    });

    if (latest) {
      const age = Date.now() - latest.calculatedAt.getTime();
      if (age < 3600000) {
        await cache.set(`risk:${assetId}`, latest, 3600);
        return latest;
      }
    }

    return await this.calculateCropRiskIndex(assetId);
  }

  async getRiskHistory(assetId, days = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    return await prisma.riskScore.findMany({
      where: {
        assetId,
        calculatedAt: { gte: startDate }
      },
      orderBy: { calculatedAt: 'asc' }
    });
  }
}

module.exports = new RiskService();
