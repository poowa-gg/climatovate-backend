# Climatovate Backend Architecture

## Overview
Scalable, serverless-ready Node.js/Express backend for climate risk assessment and pest/disease monitoring.

## Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis
- **Notifications**: Twilio SMS
- **Authentication**: JWT

## Architecture Principles
- Serverless-ready (stateless services)
- Modular service-oriented design
- RBAC for B2C, B2B, B2G access control
- Exponential backoff for external API calls
- Time-series weather data storage
- Real-time risk assessment

## Folder Structure
```
climatovate-backend/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── config/
│   │   ├── database.js        # Prisma client
│   │   └── redis.js           # Redis cache client
│   ├── middleware/
│   │   ├── auth.js            # JWT authentication & RBAC
│   │   ├── errorHandler.js    # Global error handling
│   │   └── rateLimiter.js     # Rate limiting
│   ├── routes/
│   │   ├── index.js           # Route aggregator
│   │   ├── auth.routes.js     # Authentication endpoints
│   │   ├── asset.routes.js    # Asset management
│   │   ├── weather.routes.js  # Weather data ingestion
│   │   ├── risk.routes.js     # Risk scoring & PDI alerts
│   │   └── ipm.routes.js      # IPM recommendations
│   ├── services/
│   │   ├── weather.service.js # Weather API integration
│   │   ├── risk.service.js    # Crop Risk Index calculation
│   │   ├── pdi.service.js     # Pest & Disease Indicator engine
│   │   ├── ipm.service.js     # Integrated Pest Management
│   │   └── notification.service.js # SMS alerts
│   ├── jobs/
│   │   └── weatherIngestion.job.js # Scheduled weather ingestion
│   ├── utils/
│   │   └── logger.js          # Winston logger
│   └── server.js              # Express app entry point
├── .env.example
├── .gitignore
└── package.json
```

## Database Schema

### Users
- Multi-tenant support (B2C, B2B, B2G)
- Role-based access control
- Secure password hashing

### Assets
- Farm/field management
- Geolocation tracking
- Crop type classification

### RawWeatherData
- Time-series storage
- Temperature, humidity, precipitation, leaf wetness
- Indexed for fast queries

### RiskScore
- Crop Risk Index (CRI) 0-100
- Risk level classification
- Historical tracking

### PestDiseaseOutbreak
- Fungal, pest, bacterial, viral tracking
- Alert management
- IPM recommendations

## Sprint Implementation

### Sprint 1: Data Ingestion
- ✅ Weather API integration with exponential backoff
- ✅ Time-series storage for weather parameters
- ✅ Redis caching for API responses
- ✅ Automated ingestion jobs

### Sprint 2: Risk & PDI Engine
- ✅ Crop Risk Index (CRI) calculation
- ✅ Fungal disease detection (humidity > 85% for 48h)
- ✅ Pest migration patterns (degree-day accumulation)
- ✅ Endpoints: `/api/v1/risk/pdi-alerts` and `/api/v1/risk/score`

### Sprint 3: Prescriptive Actions & RBAC
- ✅ IPM advisory generation
- ✅ Twilio SMS integration for critical alerts
- ✅ RBAC middleware (B2C_FARMER, B2B_ENTERPRISE, B2G_GOVERNMENT, ADMIN)
- ✅ Secure JWT authentication

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login

### Assets
- `POST /api/v1/assets` - Create asset
- `GET /api/v1/assets` - List user assets
- `GET /api/v1/assets/:id` - Get asset details
- `PATCH /api/v1/assets/:id` - Update asset
- `DELETE /api/v1/assets/:id` - Soft delete asset

### Weather
- `POST /api/v1/weather/ingest/:assetId` - Ingest weather data
- `GET /api/v1/weather/historical/:assetId` - Get historical data

### Risk Assessment
- `GET /api/v1/risk/score/:assetId` - Get current risk score
- `GET /api/v1/risk/history/:assetId` - Get risk history
- `POST /api/v1/risk/calculate/:assetId` - Calculate new risk score
- `GET /api/v1/risk/pdi-alerts` - Get all PDI alerts for user
- `POST /api/v1/risk/pdi-analyze/:assetId` - Analyze asset for outbreaks
- `GET /api/v1/risk/pdi-alerts/:assetId` - Get alerts for specific asset
- `PATCH /api/v1/risk/pdi-alerts/:alertId/resolve` - Resolve alert

### IPM
- `GET /api/v1/ipm/recommendations/:assetId` - Get IPM recommendations
- `POST /api/v1/ipm/action/:outbreakId` - Log IPM action

## Security Features
- JWT-based authentication
- Role-based access control (RBAC)
- Rate limiting
- Helmet.js security headers
- Input validation with Joi
- Password hashing with bcrypt

## Deployment
Serverless-ready architecture supports:
- AWS Lambda + API Gateway
- Google Cloud Functions
- Azure Functions
- Traditional VPS/container deployment
