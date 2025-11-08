// API Configuration
// This will automatically use the correct API URL based on the environment
const API_URL = import.meta.env.VITE_API_URL || 
                (import.meta.env.DEV ? 'http://localhost:3001' : '/api');

export { API_URL };

