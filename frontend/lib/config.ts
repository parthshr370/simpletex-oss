export const config = {
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
    endpoints: {
      parseAndEnhance: '/api/parse-and-enhance',
      generateLatex: '/api/generate-enhanced-latex',
      health: '/health'
    }
  },
  app: {
    name: 'LaTeX Resume Builder',
    version: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  },
  features: {
    analytics: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true',
    errorTracking: process.env.NEXT_PUBLIC_ENABLE_ERROR_TRACKING === 'true'
  },
  limits: {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxTemplateSize: 1 * 1024 * 1024, // 1MB
    requestTimeout: 60000 // 60 seconds
  },
  auth: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || 'your-google-client-id',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || ''
    },
    nextauth: {
      url: process.env.NEXTAUTH_URL || 'http://localhost:3000',
      secret: process.env.NEXTAUTH_SECRET || 'your-super-secret-key-change-this-in-production'
    }
  }
}; 