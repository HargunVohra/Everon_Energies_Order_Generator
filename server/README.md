# Authentication Server

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables in `.env` file (already configured)

3. Start the server:
```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start
```

## API Endpoints

### Health Check
- `GET /health` - Server health status

### Authentication (To be implemented)
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/verify-otp` - Verify OTP code
- `POST /api/auth/reset-password` - Reset password
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh token

### Admin (To be implemented)
- `POST /api/admin/create-user` - Create new user
- `GET /api/admin/users` - List users
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user

## Project Structure

```
server/
├── config/
│   └── database.js         # Database connection
├── middleware/
│   └── auth.js            # Authentication middleware
├── models/
│   ├── User.js            # User model
│   └── OTP.js             # OTP model
├── routes/
│   ├── auth.js            # Authentication routes
│   └── admin.js           # Admin routes
├── services/
│   └── emailService.js    # Email service
├── .env                   # Environment variables
├── index.js               # Main server file
└── package.json           # Dependencies
```