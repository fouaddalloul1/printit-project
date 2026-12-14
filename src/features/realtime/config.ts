// All new capabilities are opt-in until the target backend is migrated and verified.
export const chatEnabled = import.meta.env.VITE_CUSTOM_REQUEST_CHAT === 'true' && !(import.meta.env.VITE_USE_MOCK_API === 'true')
export const realtimeEnabled = import.meta.env.VITE_REALTIME_ENABLED === 'true' && !(import.meta.env.VITE_USE_MOCK_API === 'true')
