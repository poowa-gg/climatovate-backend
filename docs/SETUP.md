# Climatovate Backend Setup Guide

## Prerequisites
- Node.js 18+ and npm
- PostgreSQL 14+
- Redis 6+
- Twilio account (for SMS alerts)
- Weather API key

## Installation

### 1. Clone and Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Update the following variables:
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - Strong secret key for JWT
- `WEATHER_API_KEY` - Your weather API key
- `TWILIO_ACCOUNT_SID` - Twilio account SID
- `TWILIO_AUTH_TOKEN` - Twilio auth token
- `TWILIO_PHONE_NUMBER` - Twilio phone number

### 3. Database Setup
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# (Optional) Open Prisma Studio
npm run prisma:studio
```

### 4. Start Redis
```bash
# Using Docker
docker run -d -p 6379:6379 redis:latest

# Or use local Redis installation
redis-server
```

### 5. Start Development Server
```bash
npm run dev
```

The server will start on `http://localhost:3000`

## Testing the API

### 1. Register a User
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "farmer@example.com",
    "password": "securepass123",
    "name": "John Farmer",
    "phone": "+1234567890",
    "role": "B2C_FARMER"
  }'
```

### 2. Login
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "farmer@example.com",
    "password": "securepass123"
  }'
```

Save the returned token for authenticated requests.

### 3. Create an Asset
```bash
curl -X POST http://localhost:3000/api/v1/assets \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "North Field",
    "cropType": "Potato",
    "location": {
      "lat": 40.7128,
      "lon": -74.0060,
      "address": "New York, NY"
    },
    "area": 5.5,
    "plantingDate": "2024-04-15"
  }'
```

### 4. Ingest Weather Data
```bash
curl -X POST http://localhost:3000/api/v1/weather/ingest/ASSET_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5. Get PDI Alerts
```bash
curl -X GET http://localhost:3000/api/v1/risk/pdi-alerts \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 6. Get IPM Recommendations
```bash
curl -X GET http://localhost:3000/api/v1/ipm/recommendations/ASSET_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Scheduled Jobs

For production, set up cron jobs or use a scheduler like node-cron:

```javascript
const cron = require('node-cron');
const { ingestWeatherForAllAssets } = require('./src/jobs/weatherIngestion.job');

// Run every hour
cron.schedule('0 * * * *', async () => {
  await ingestWeatherForAllAssets();
});
```

## Production Deployment

### Environment Variables
Ensure all production environment variables are set securely.

### Database
- Use connection pooling
- Enable SSL for PostgreSQL connections
- Regular backups

### Redis
- Use Redis Cluster for high availability
- Enable persistence (AOF/RDB)

### Monitoring
- Set up logging aggregation (e.g., CloudWatch, Datadog)
- Monitor API response times
- Track weather API quota usage
- Alert on failed SMS deliveries

### Serverless Deployment (AWS Lambda)
1. Use Serverless Framework or AWS SAM
2. Configure API Gateway
3. Use RDS Proxy for database connections
4. Use ElastiCache for Redis
5. Set appropriate timeout and memory limits
