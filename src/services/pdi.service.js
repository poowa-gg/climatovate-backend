const prisma = require('../config/database');
const logger = require('../utils/logger');
const notificationService = require('./notification.service');

class PDIService {
  constructor() {
    this.humidityThreshold = parseFloat(process.env.PDI_HUMIDITY_THRESHOLD);
    this.humidityDuration = parseInt(process.env.PDI_HUMIDITY_DURATION_HOURS);
    this.degreeDayBase = parseFloat(process.env.PDI_DEGREE_DAY_BASE);
    this.criticalDegreeDays = parseFloat(process.env.PDI_CRITICAL_DEGREE_DAYS);
  }

  async detectFungalRisk(assetId) {
    const hoursAgo = new Date(Date.now() - this.humidityDuration * 60 * 60 * 1000);
    
    const highHumidityData = await prisma.rawWeatherData.findMany({
      where: {
        assetId,
        timestamp: { gte: hoursAgo },
        humidity: { gte: this.humidityThreshold }
      },
      orderBy: { timestamp: 'asc' }
    });

    if (highHumidityData.length === 0) {
      return null;
    }

    const totalDuration = highHumidityData.length;
    const avgHumidity = highHumidityData.reduce((sum, d) => sum + d.humidity, 0) / totalDuration;
    const avgTemp = highHumidityData.reduce((sum, d) => sum + d.temperature, 0) / totalDuration;

    let riskLevel = 'LOW';
    let diseaseName = 'Fungal Disease';

    if (avgHumidity >= 90 && avgTemp >= 15 && avgTemp <= 25) {
      riskLevel = 'CRITICAL';
      diseaseName = 'Late Blight';
    } else if (avgHumidity >= 85 && totalDuration >= this.humidityDuration) {
      riskLevel = 'HIGH';
      diseaseName = 'Powdery Mildew';
    } else if (avgHumidity >= 80) {
      riskLevel = 'MEDIUM';
    }

    if (riskLevel === 'LOW') {
      return null;
    }

    return {
      outbreakType: 'FUNGAL',
      diseaseName,
      riskLevel,
      conditions: {
        avgHumidity,
        avgTemperature: avgTemp,
        duration: totalDuration,
        detectionWindow: this.humidityDuration
      }
    };
  }

  async calculateDegreeDays(assetId, startDate) {
    const weatherData = await prisma.rawWeatherData.findMany({
      where: {
        assetId,
        timestamp: { gte: startDate }
      },
      orderBy: { timestamp: 'asc' }
    });

    let degreeDays = 0;
    for (const data of weatherData) {
      const dd = Math.max(0, data.temperature - this.degreeDayBase);
      degreeDays += dd;
    }

    return degreeDays;
  }

  async detectPestRisk(assetId) {
    const asset = await prisma.asset.findUnique({
      where: { id: assetId }
    });

    if (!asset.plantingDate) {
      return null;
    }

    const degreeDays = await this.calculateDegreeDays(assetId, asset.plantingDate);

    let riskLevel = 'LOW';
    let diseaseName = 'Pest Activity';

    if (degreeDays >= this.criticalDegreeDays) {
      riskLevel = 'HIGH';
      diseaseName = 'Aphid Migration';
    } else if (degreeDays >= this.criticalDegreeDays * 0.7) {
      riskLevel = 'MEDIUM';
      diseaseName = 'Early Pest Activity';
    }

    if (riskLevel === 'LOW') {
      return null;
    }

    return {
      outbreakType: 'PEST',
      diseaseName,
      riskLevel,
      degreeDays,
      conditions: {
        degreeDays,
        threshold: this.criticalDegreeDays,
        plantingDate: asset.plantingDate
      }
    };
  }

  async analyzeAsset(assetId) {
    const [fungalRisk, pestRisk] = await Promise.all([
      this.detectFungalRisk(assetId),
      this.detectPestRisk(assetId)
    ]);

    const outbreaks = [];

    if (fungalRisk) {
      const outbreak = await this.createOrUpdateOutbreak(assetId, fungalRisk);
      outbreaks.push(outbreak);
    }

    if (pestRisk) {
      const outbreak = await this.createOrUpdateOutbreak(assetId, pestRisk);
      outbreaks.push(outbreak);
    }

    return outbreaks;
  }

  async createOrUpdateOutbreak(assetId, riskData) {
    const existing = await prisma.pestDiseaseOutbreak.findFirst({
      where: {
        assetId,
        outbreakType: riskData.outbreakType,
        diseaseName: riskData.diseaseName,
        isActive: true
      }
    });

    if (existing) {
      return await prisma.pestDiseaseOutbreak.update({
        where: { id: existing.id },
        data: {
          riskLevel: riskData.riskLevel,
          conditions: riskData.conditions,
          degreeDays: riskData.degreeDays || null
        }
      });
    }

    const recommendation = this.generateRecommendation(riskData);
    
    const outbreak = await prisma.pestDiseaseOutbreak.create({
      data: {
        assetId,
        outbreakType: riskData.outbreakType,
        diseaseName: riskData.diseaseName,
        riskLevel: riskData.riskLevel,
        conditions: riskData.conditions,
        degreeDays: riskData.degreeDays || null,
        recommendation
      }
    });

    if (riskData.riskLevel === 'HIGH' || riskData.riskLevel === 'CRITICAL') {
      await this.sendAlert(assetId, outbreak);
    }

    return outbreak;
  }

  generateRecommendation(riskData) {
    const recommendations = {
      'Late Blight': 'CRITICAL: Apply fungicide immediately. Consider copper-based sprays. Monitor daily.',
      'Powdery Mildew': 'HIGH: Apply sulfur-based fungicide within 24h. Improve air circulation.',
      'Aphid Migration': 'HIGH: Deploy sticky traps. Consider neem oil application. Monitor population.',
      'Early Pest Activity': 'MEDIUM: Increase monitoring frequency. Prepare IPM strategies.'
    };

    return recommendations[riskData.diseaseName] || 'Monitor conditions closely and follow IPM guidelines.';
  }

  async sendAlert(assetId, outbreak) {
    try {
      const asset = await prisma.asset.findUnique({
        where: { id: assetId },
        include: { user: true }
      });

      if (asset.user.phone && !outbreak.alertSent) {
        await notificationService.sendSMS(
          asset.user.phone,
          `ALERT: ${outbreak.diseaseName} detected at ${asset.name}. ${outbreak.recommendation}`
        );

        await prisma.pestDiseaseOutbreak.update({
          where: { id: outbreak.id },
          data: {
            alertSent: true,
            alertSentAt: new Date()
          }
        });
      }
    } catch (error) {
      logger.error('Failed to send PDI alert:', error);
    }
  }

  async getPDIAlerts(userId, filters = {}) {
    const where = {
      asset: { userId },
      isActive: true
    };

    if (filters.riskLevel) {
      where.riskLevel = filters.riskLevel;
    }

    if (filters.outbreakType) {
      where.outbreakType = filters.outbreakType;
    }

    return await prisma.pestDiseaseOutbreak.findMany({
      where,
      include: {
        asset: {
          select: {
            id: true,
            name: true,
            cropType: true,
            location: true
          }
        }
      },
      orderBy: { detectedAt: 'desc' }
    });
  }
}

module.exports = new PDIService();
