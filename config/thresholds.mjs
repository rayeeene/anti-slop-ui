// Shared thresholds and constants for anti-slop-ui v1.1.5
// Single source of truth imported by all CLI scripts and tests.

export const TOOL_VERSION = '1.1.5';
export const SCHEMA_VERSION = '3.0.0';

export const WCAG = {
  normalTextRatio: 4.5,
  largeTextRatio: 3.0,
  largeTextPx: 24,
  largeTextBoldPx: 18.66, // 14pt in CSS px
  boldWeight: 700,
  nonTextRatio: 3.0,
  targetSizeMinPx: 24, // WCAG 2.5.8 AA
  targetSizeAdvisoryPx: 44, // WCAG 2.5.5 AAA / platform advisory
};

export const REFLOW_VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, mobile: false },
  { name: 'mobile-390', width: 390, height: 844, mobile: true },
  { name: 'mobile-360', width: 360, height: 800, mobile: true },
  { name: 'mobile-320', width: 320, height: 800, mobile: true },
];

export const MOTION = {
  fpsHouseTarget: 50, // lab house target (not a web standard)
  fpsWarnFloor: 35,
  clsHouseTarget: 0.05, // stricter lab house target
  clsCwvGood: 0.1, // Core Web Vitals good threshold (field p75)
  lcpGoodMs: 2500,
  lcpWarnMs: 4000,
  inpGoodMs: 200,
  inpWarnMs: 500,
  longTaskMs: 50,
  minContentChars: 80,
};

// Monotonic network/CPU throttle presets: fast3g is strictly faster than slow4g.
export const THROTTLE_PRESETS = {
  none: { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1, cpuRate: 1 },
  fast3g: {
    offline: false,
    latency: 150,
    downloadThroughput: Math.round((1.6 * 1024 * 1024) / 8),
    uploadThroughput: Math.round((750 * 1024) / 8),
    cpuRate: 4,
  },
  slow4g: {
    offline: false,
    latency: 300,
    downloadThroughput: Math.round((750 * 1024) / 8),
    uploadThroughput: Math.round((250 * 1024) / 8),
    cpuRate: 4,
  },
};

export const MOBILE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

export const HYPE_WORDS = [
  'supercharge',
  'turbocharge',
  'revolutionize',
  'revolutionary',
  'game-changer',
  'next-gen',
  'seamlessly',
  'seamless',
  'unleash',
  'elevate your',
  'elevate every',
  'unlock the power',
  'unlock access',
  'cutting-edge',
  'world-class',
  'blazing-fast',
  'future-proof',
  'best-in-class',
  'limitless',
  'effortless',
  'ai-powered',
];

export const HONESTY_PATTERNS = {
  certifications: /\b(SOC\s*2|HIPAA|ISO\s*27001|PCI\s*DSS|GDPR\s+certified|FedRAMP)\b/i,
  urgency: /\b(only\s+\d+\s+(?:seats?|spots?|left|remaining)|offer\s+ends\s+in|limited\s+time\s+only)\b/i,
  consentDarkPattern: /consent\s+is\s+assumed|data\s+is\s+sold\s+to\s+third\s+parties/i,
  trustedBy: /\b(trusted\s+by\s+[\d,+]+|featured\s+in|as\s+seen\s+(?:on|in))\b/i,
  placeholders: /\b(lorem\s+ipsum|acme\s+corp|john\s+doe|jane\s+doe|your\s+company\s+here)\b/i,
  fakeStats: /(\b10x\b|\b99\.9{1,3}%\s*uptime\b|\bfortune\s+50\b|\b4\.[89]\s*\/\s*5\s*(?:on\s+)?g2\b)/i,
};

// Token-boundary leak regex (must NOT match ordinary words like "forty", "forty-two", "raveling")
const _LEAK_TOKENS = ['ve' + 'lin', 'reg' + 'line', 'or' + 'ty', 'ra' + 'yene', 'geto' + 'rty'];
const _WIN_HOME = 'C:\\\\Us' + 'ers\\\\';
export const LEAK_REGEX = new RegExp(`(?<![a-z0-9])(${_LEAK_TOKENS.join('|')})(?![a-z0-9])|${_WIN_HOME}`, 'i');

// Repo hygiene: zero literal em/en dashes in repository files (constructed via escape)
export const DASH_REGEX = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`);
