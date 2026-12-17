/**
 * Configuration and constants for the YouTube Money Calculator module.
 */

export const YOUTUBE_CALCULATOR_CONFIG = Object.freeze({
  id: 'youtube-money',
  title: 'YouTube Money Calculator – Shorts & Long Videos',
  rpmMaxDecimals: 6,
  goalMaxDecimals: 2,
  revenueScale: 9, // views (10^0) * rpmMicros (10^6) / 1000 = scaled by 10^9
  officialRpmDocUrl: 'https://support.google.com/youtube/answer/9314357?hl=en',
  fictionalExample: Object.freeze({
    longEnabled: true,
    longViews: '10000',
    longRpm: '4',
    shortsEnabled: true,
    shortsViews: '100000',
    shortsRpm: '0.05',
    monthlyGoal: '100',
    remainingVideos: '3',
    futureType: 'long',
  }),
  emptyState: Object.freeze({
    longEnabled: true,
    longViews: '',
    longRpm: '',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '',
    monthlyGoal: '',
    remainingVideos: '',
    futureType: 'long',
  }),
});
