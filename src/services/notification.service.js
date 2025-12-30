const twilio = require('twilio');
const logger = require('../utils/logger');

class NotificationService {
  constructor() {
    this.client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
  }

  async sendSMS(to, message) {
    try {
      const result = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to
      });
      
      logger.info(`SMS sent to ${to}: ${result.sid}`);
      return result;
    } catch (error) {
      logger.error('SMS sending failed:', error);
      throw error;
    }
  }

  async sendBulkSMS(recipients, message) {
    const promises = recipients.map(phone => this.sendSMS(phone, message));
    return await Promise.allSettled(promises);
  }
}

module.exports = new NotificationService();
