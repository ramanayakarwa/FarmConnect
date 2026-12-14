require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

// Initialize PostgreSQL connection.
require('./src/config/database');

// Import routes.
const authRoutes = require('./src/routes/auth');
const equipmentRoutes = require('./src/routes/equipment');
const bookingRoutes = require('./src/routes/bookings');
const providerRoutes = require('./src/routes/provider');
const notificationRoutes = require('./src/routes/notifications');

// Import error handler.
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

// Global middleware.
app.use(cors());
app.use((req,res,next)=>{req.requestId=require('node:crypto').randomUUID();res.set('X-Request-ID',req.requestId);next();});
morgan.token('request-id',req=>req.requestId);
morgan.token('path',req=>req.path);
app.use(morgan(':request-id :method :path :status :response-time ms'));
app.use(express.json({limit:'800kb'}));
app.use(express.urlencoded({ extended: true }));

app.get('/uploads/photo/:id/:revision',async(req,res,next)=>{
  try {
    const {rows}=await require('./src/config/database').query(
      'SELECT p.jpeg FROM equipment_photos p JOIN equipment e ON e.id=p.equipment_id WHERE e.id=$1 AND e.image=$2',
      [req.params.id,req.path]);
    if (!rows[0]) return res.sendStatus(404);
    res.set('Cache-Control','public,max-age=86400,immutable').type('image/jpeg').send(Buffer.from(rows[0].jpeg));
  }catch(error){next(error);}
});
// Serve equipment images.
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'))
);

// Health check.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'FarmConnect API is running successfully.',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', (req,res,next)=>{res.set('Cache-Control','no-store');next();});
app.use('/api',require('./src/routes/release'));
app.use('/api/admin',require('./src/routes/admin'));
// API routes.
app.use('/api/auth', authRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/bookings', require('./src/routes/bookingExtras'));
app.use('/api/bookings', bookingRoutes);
app.use('/api/provider', providerRoutes);
app.use('/api/notifications', notificationRoutes);

// Handle unknown routes.
// This must remain after all API routes.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Global error handler must remain last.
app.use(errorHandler);

// Start the server.
const PORT = process.env.PORT || 5000;

if (require.main === module) app.listen(PORT, '0.0.0.0', () => {
  console.log('=======================================');
  console.log('FarmConnect Backend Started');
  console.log('=======================================');
  console.log(
    `Environment: ${process.env.NODE_ENV || 'development'}`
  );
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`API: http://localhost:${PORT}/api`);
  console.log(
    `Health: http://localhost:${PORT}/api/health`
  );
  console.log('=======================================');
});

module.exports = app;