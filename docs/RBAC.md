# Role-Based Access Control (RBAC)

## User Roles

### B2C_FARMER (Default)
**Target:** Individual farmers and smallholders

**Permissions:**
- Manage own assets (create, read, update, delete)
- Access weather data for own assets
- View risk scores and PDI alerts for own assets
- Receive SMS notifications
- Access IPM recommendations

**Use Cases:**
- Small-scale farmers
- Home gardeners
- Individual agricultural producers

### B2B_ENTERPRISE
**Target:** Agricultural enterprises and cooperatives

**Permissions:**
- All B2C_FARMER permissions
- Manage multiple assets across locations
- Bulk operations support
- Advanced analytics access
- API rate limit: Higher tier
- Priority support

**Use Cases:**
- Large farming operations
- Agricultural cooperatives
- Farm management companies
- Agribusiness corporations

### B2G_GOVERNMENT
**Target:** Government agencies and research institutions

**Permissions:**
- Read-only access to aggregated data
- Regional risk assessment views
- Outbreak trend analysis
- Export capabilities for reports
- No asset creation (observation only)
- Highest API rate limits

**Use Cases:**
- Agricultural extension services
- Government monitoring agencies
- Research institutions
- Policy makers

### ADMIN
**Target:** System administrators

**Permissions:**
- Full system access
- User management
- System configuration
- Database maintenance
- Audit log access

## Implementation

### Middleware Usage

```javascript
const { authenticate, authorize } = require('./middleware/auth');

// Require authentication only
router.get('/assets', authenticate, getAssets);

// Require specific role
router.get('/admin/users', 
  authenticate, 
  authorize('ADMIN'), 
  getAllUsers
);

// Allow multiple roles
router.get('/analytics', 
  authenticate, 
  authorize('B2B_ENTERPRISE', 'B2G_GOVERNMENT', 'ADMIN'), 
  getAnalytics
);
```

### JWT Token Structure

```json
{
  "userId": "uuid",
  "role": "B2C_FARMER",
  "iat": 1703851200,
  "exp": 1704456000
}
```

### Role Assignment

**During Registration:**
```javascript
// Default role
role: 'B2C_FARMER'

// Explicit role (requires verification)
role: 'B2B_ENTERPRISE' // Requires business verification
role: 'B2G_GOVERNMENT' // Requires government email domain
```

**Role Upgrade Process:**
1. User requests role upgrade
2. Admin reviews documentation
3. Admin updates user role
4. User receives notification

## Access Control Matrix

| Resource | B2C_FARMER | B2B_ENTERPRISE | B2G_GOVERNMENT | ADMIN |
|----------|------------|----------------|----------------|-------|
| Own Assets | CRUD | CRUD | - | CRUD |
| Other Assets | - | - | Read | CRUD |
| Weather Data | Own | Own | All | All |
| Risk Scores | Own | Own | All | All |
| PDI Alerts | Own | Own | All | All |
| IPM Recommendations | Own | Own | All | All |
| User Management | - | - | - | Full |
| System Config | - | - | - | Full |
| Analytics | Basic | Advanced | Full | Full |

## Rate Limiting by Role

```javascript
// B2C_FARMER
100 requests per 15 minutes

// B2B_ENTERPRISE
500 requests per 15 minutes

// B2G_GOVERNMENT
1000 requests per 15 minutes

// ADMIN
Unlimited
```

## Security Best Practices

1. **Token Expiration**
   - B2C: 7 days
   - B2B: 30 days
   - B2G: 90 days
   - Admin: 24 hours

2. **Password Requirements**
   - Minimum 8 characters
   - Bcrypt hashing (12 rounds)
   - No password reuse

3. **API Key Management**
   - Separate keys for B2B/B2G
   - Key rotation every 90 days
   - Audit logging

4. **Data Isolation**
   - Row-level security in database
   - User ID validation on all queries
   - No cross-tenant data access

## Future Enhancements

1. **Fine-Grained Permissions**
   - Custom permission sets
   - Resource-level access control
   - Temporary access grants

2. **Multi-Tenancy**
   - Organization-level accounts
   - Team member management
   - Shared asset access

3. **OAuth Integration**
   - Social login support
   - SSO for enterprises
   - Government ID verification

4. **Audit Logging**
   - All access attempts logged
   - Compliance reporting
   - Anomaly detection
