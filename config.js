// config.js - Configuration for Google API
const GOOGLE_CONFIG = {
    CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',
    API_KEY: 'YOUR_API_KEY',
    SCOPES: 'https://www.googleapis.com/auth/calendar',
    DISCOVERY_DOCS: ['https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest']
};

// Development fallback
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    console.log('🚧 Development mode: Using demo auth');
    // Можно использовать демо-режим для разработки
}