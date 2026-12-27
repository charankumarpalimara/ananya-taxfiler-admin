/**
 * Centralized API Configuration for Admin Dashboard.
 * Single source of truth for the Express Backend API Base URL.
 */
export const API_BASE_URL =
    import.meta.env.VITE_BACKEND_API_URL || 'https://api.ananyataxco.com/api';
// export const API_BASE_URL = import.meta.env.VITE_BACKEND_API_URL || 'http://localhost:5001/api';
