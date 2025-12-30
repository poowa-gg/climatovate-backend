# Pest and Disease Indicator (PDI) Engine

## Overview
The PDI Engine is the core intelligence system for detecting and predicting pest and disease outbreaks based on environmental conditions and crop-specific thresholds.

## Detection Algorithms

### 1. Fungal Disease Detection

#### Late Blight Detection
**Conditions:**
- Average humidity ≥ 90%
- Temperature between 15°C and 25°C
- Duration: 48+ hours

**Risk Level:** CRITICAL

**Recommendation:**
- Apply copper-based fungicide immediately
- Remove infected plant material
- Avoid overhead irrigation

#### Powdery Mildew Detection
**Conditions:**
- Average humidity ≥ 85%
- Duration: 48+ hours

**Risk Level:** HIGH

**Recommendation:**
- Apply sulfur-based fungicide within 24h
- Improve air circulation
- Monitor daily

### 2. Pest Migration Detection

#### Degree-Day Accumulation Model
The engine calculates Growing Degree Days (GDD) to predict pest activity:

```
GDD = Σ max(0, T_avg - T_base)
```

Where:
- `T_avg` = Average daily temperature
- `T_base` = Base temperature (default: 10°C)

**Thresholds:**
- **500+ GDD**: HIGH risk - Aphid migration expected
- **350-500 GDD**: MEDIUM risk - Early pest activity
- **<350 GDD**: LOW risk - Monitor conditions

## Data Flow

```
Weather Data Ingestion
        ↓
Time-Series Storage (PostgreSQL)
        ↓
PDI Analysis Engine
        ↓
Risk Assessment
        ↓
Alert Generation
        ↓
SMS Notification (if CRITICAL/HIGH)
```

## API Integration

### Analyze Asset for Outbreaks
```http
POST /api/v1/risk/pdi-analyze/:assetId
Authorization: Bearer <token>
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "outbreaks": [
      {
        "id": "uuid",
        "outbreakType": "FUNGAL",
        "diseaseName": "Late Blight",
        "riskLevel": "CRITICAL",
        "conditions": {
          "avgHumidity": 92.5,
          "avgTemperature": 18.3,
          "duration": 52,
          "detectionWindow": 48
        },
        "recommendation": "CRITICAL: Apply fungicide immediately...",
        "detectedAt": "2024-12-29T10:30:00Z"
      }
    ]
  }
}
```

### Get PDI Alerts
```http
GET /api/v1/risk/pdi-alerts?riskLevel=HIGH&outbreakType=FUNGAL
Authorization: Bearer <token>
```

**Query Parameters:**
- `riskLevel`: LOW | MEDIUM | HIGH | CRITICAL
- `outbreakType`: FUNGAL | PEST | BACTERIAL | VIRAL

## Alert System

### SMS Notifications
Automatic SMS alerts are sent when:
- Risk level is HIGH or CRITICAL
- Alert hasn't been sent previously
- User has phone number registered

**Alert Format:**
```
ALERT: Late Blight detected at North Field. 
CRITICAL: Apply fungicide immediately. 
Consider copper-based sprays. Monitor daily.
```

### Alert Management
- Alerts remain active until manually resolved
- Historical alerts are preserved for analysis
- Alert frequency is controlled to prevent spam

## Customization

### Adjusting Thresholds
Modify environment variables in `.env`:

```env
# Fungal disease thresholds
PDI_HUMIDITY_THRESHOLD=85
PDI_HUMIDITY_DURATION_HOURS=48

# Pest migration thresholds
PDI_DEGREE_DAY_BASE=10
PDI_CRITICAL_DEGREE_DAYS=500
```

### Adding New Disease Models
Extend `src/services/pdi.service.js`:

```javascript
async detectBacterialRisk(assetId) {
  // Implement bacterial disease detection logic
  // Return outbreak data or null
}
```

## Performance Considerations

### Caching
- Weather data is cached in Redis (30 min TTL)
- Risk scores are cached (1 hour TTL)
- Reduces database load and API calls

### Batch Processing
- Use `weatherIngestion.job.js` for scheduled batch analysis
- Process multiple assets in parallel
- Implement rate limiting for external APIs

### Database Optimization
- Indexed queries on `assetId` and `timestamp`
- Efficient time-range queries
- Partitioning for large-scale deployments

## Future Enhancements

1. **Machine Learning Integration**
   - Train models on historical outbreak data
   - Improve prediction accuracy
   - Personalized risk thresholds

2. **Additional Disease Models**
   - Bacterial diseases (fire blight, bacterial spot)
   - Viral diseases (mosaic viruses)
   - Nematode detection

3. **Advanced Pest Models**
   - Species-specific degree-day models
   - Migration pattern analysis
   - Population dynamics modeling

4. **Multi-Crop Support**
   - Crop-specific thresholds
   - Disease susceptibility matrices
   - Rotation planning recommendations

5. **Weather Forecasting Integration**
   - Predictive alerts (3-7 day forecast)
   - Proactive IPM recommendations
   - Optimal treatment timing
