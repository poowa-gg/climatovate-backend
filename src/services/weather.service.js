const axios = require('axios');
const logger = require('../utils/logger');
const prisma = require('../config/database');
const cache = require('../config/redis');

class WeatherService {
  constructor() {
    this.apiKey = process.env.WEATHER_API_KEY;
    this.apiUrl = process.env.WEATHER_API_URL;
    this.maxRetries = parseInt(process.env.WEATHER_API_RETRY_ATTEMPTS);
    this.baseDelay = parseInt(process.env.WEATHER_API_RETRY_DELAY);
  }

  async fetchWithRetry(url, attempt = 1) {
    try {
      const response = await axios.get(url, { timeout: 10000 });
      return response.data;
    } catch (error) {
      if (attempt >= this.maxRetries) {
        logger.error(`Weather API failed after ${attempt} attempts:`, error.message);
        throw error;
      }

      const delay = this.baseDelay * Math.pow(2, attempt - 1);
      logger.warn(`Weather API attempt ${attempt} failed, retrying in ${delay}ms`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
      return this.fetchWithRetry(url, attempt + 1);
    }
  }

  async getCurrentWeather(lat, lon) {
    const cacheKey = `weather:current:${lat}:${lon}`;
    const cached = await cache.get(cacheKey);
    
    if (cached) {
      return cached;
    }

    const url = `${this.apiUrl}/current.json?key=${this.apiKey}&q=${lat},${lon}`;
    const data = await this.fetchWithRetry(url);
    
    const weatherData = {
      temperature: data.current.temp_c,
      humidity: data.current.humidity,
      precipitation: data.current.precip_mm,
      windSpeed: data.current.wind_kph,
      pressure: data.current.pressure_mb,
      timestamp: new Date(data.current.last_updated)
    };

    await cache.set(cacheKey, weatherData, 1800);
    return weatherData;
  }

  async storeWeatherData(assetId, weatherData) {
    return await prisma.rawWeatherData.create({
      data: {
        assetId,
        timestamp: weatherData.timestamp,
        temperature: weatherData.temperature,
        humidity: weatherData.humidity,
        precipitation: weatherData.precipitation,
        leafWetness: weatherData.leafWetness || null,
        windSpeed: weatherData.windSpeed,
        pressure: weatherData.pressure
      }
    });
  }

  async getHistoricalData(assetId, startDate, endDate) {
    return await prisma.rawWeatherData.findMany({
      where: {
        assetId,
        timestamp: {
          gte: startDate,
          lte: endDate
        }
      },
      orderBy: { timestamp: 'asc' }
    });
  }

  async ingestWeatherForAsset(assetId) {
    const asset = await prisma.asset.findUnique({
      where: { id: assetId }
    });

    if (!asset) {
      throw new Error('Asset not found');
    }

    const { lat, lon } = asset.location;
    const weatherData = await this.getCurrentWeather(lat, lon);
    
    return await this.storeWeatherData(assetId, weatherData);
  }
}

module.exports = new WeatherService();
