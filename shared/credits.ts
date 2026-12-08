/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

export const APP_NAME = 'Kathana' as const;
export const APP_NAME_NATIVE = 'ಕಥನ / कथन' as const;
export const APP_VERSION = '1.0.0' as const;

export const CREDIT = {
  name: 'MyDesignNexus',
  url: 'https://www.mydesignnexus.in/',
  line: 'Designed and developed by MyDesignNexus',
  watermark: 'mydesignnexus',
} as const;

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', script: 'Latin', fontFamily: '"Baloo 2", sans-serif', wpm: 150 },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari', fontFamily: '"Baloo 2", sans-serif', wpm: 135 },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada', fontFamily: '"Baloo Tamma 2", sans-serif', wpm: 125 },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil', fontFamily: '"Baloo Thambi 2", sans-serif', wpm: 125 },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu', fontFamily: '"Baloo Tammudu 2", sans-serif', wpm: 128 },
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code'];
export type AspectRatio = '9:16' | '4:5' | '1:1';
export type BrandCategory = 'fashion' | 'beauty' | 'food' | 'home' | 'electronics' | 'health' | 'kids' | 'other';
export type OrgRole = 'owner' | 'creative_lead' | 'editor' | 'analyst';
export type PlatformRole = 'admin' | 'user';
