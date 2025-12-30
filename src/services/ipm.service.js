const prisma = require('../config/database');
const logger = require('../utils/logger');

class IPMService {
  generateIPMAdvisory(outbreak) {
    const advisories = {
      'Late Blight': {
        immediate: [
          'Apply copper-based fungicide (e.g., Bordeaux mixture) immediately',
          'Remove and destroy infected plant material',
          'Avoid overhead irrigation'
        ],
        preventive: [
          'Ensure proper plant spacing for air circulation',
          'Apply preventive fungicides every 7-10 days',
          'Monitor weather conditions daily'
        ],
        cultural: [
          'Use resistant varieties in future plantings',
          'Rotate crops with non-host plants',
          'Improve drainage in affected areas'
        ]
      },
      'Powdery Mildew': {
        immediate: [
          'Apply sulfur-based fungicide within 24 hours',
          'Increase air circulation around plants',
          'Remove heavily infected leaves'
        ],
        preventive: [
          'Apply neem oil as preventive measure',
          'Avoid excessive nitrogen fertilization',
          'Water at soil level, not foliage'
        ],
        cultural: [
          'Plant in full sun locations',
          'Maintain proper plant spacing',
          'Use resistant cultivars'
        ]
      },
      'Aphid Migration': {
        immediate: [
          'Deploy yellow sticky traps',
          'Apply neem oil or insecticidal soap',
          'Introduce beneficial insects (ladybugs, lacewings)'
        ],
        preventive: [
          'Monitor population levels twice weekly',
          'Use reflective mulches',
          'Maintain habitat for natural predators'
        ],
        cultural: [
          'Remove weeds that harbor aphids',
          'Avoid excessive nitrogen fertilization',
          'Use companion planting (garlic, chives)'
        ]
      },
      'Early Pest Activity': {
        immediate: [
          'Increase monitoring frequency to daily',
          'Set up pheromone traps',
          'Prepare IPM action plan'
        ],
        preventive: [
          'Scout fields regularly',
          'Maintain field hygiene',
          'Document pest populations'
        ],
        cultural: [
          'Encourage beneficial insects',
          'Use trap crops if appropriate',
          'Maintain diverse plantings'
        ]
      }
    };

    return advisories[outbreak.diseaseName] || {
      immediate: ['Consult with local agricultural extension service'],
      preventive: ['Monitor conditions closely'],
      cultural: ['Follow integrated pest management guidelines']
    };
  }

  async getIPMRecommendations(assetId) {
    const outbreaks = await prisma.pestDiseaseOutbreak.findMany({
      where: {
        assetId,
        isActive: true
      },
      orderBy: { riskLevel: 'desc' }
    });

    const recommendations = outbreaks.map(outbreak => ({
      outbreak: {
        id: outbreak.id,
        type: outbreak.outbreakType,
        disease: outbreak.diseaseName,
        riskLevel: outbreak.riskLevel,
        detectedAt: outbreak.detectedAt
      },
      advisory: this.generateIPMAdvisory(outbreak),
      urgency: this.calculateUrgency(outbreak)
    }));

    return recommendations;
  }

  calculateUrgency(outbreak) {
    const hoursSinceDetection = (Date.now() - outbreak.detectedAt.getTime()) / (1000 * 60 * 60);
    
    if (outbreak.riskLevel === 'CRITICAL') {
      return { level: 'IMMEDIATE', actionWindow: '0-6 hours' };
    }
    
    if (outbreak.riskLevel === 'HIGH') {
      if (hoursSinceDetection > 24) {
        return { level: 'URGENT', actionWindow: 'Overdue - act now' };
      }
      return { level: 'URGENT', actionWindow: '6-24 hours' };
    }
    
    if (outbreak.riskLevel === 'MEDIUM') {
      return { level: 'MODERATE', actionWindow: '24-48 hours' };
    }
    
    return { level: 'LOW', actionWindow: '48-72 hours' };
  }

  async logIPMAction(outbreakId, action, userId) {
    return await prisma.pestDiseaseOutbreak.update({
      where: { id: outbreakId },
      data: {
        recommendation: `${action.type}: ${action.description} (Applied by user ${userId})`
      }
    });
  }
}

module.exports = new IPMService();
