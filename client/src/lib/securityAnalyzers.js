const SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd',
  'buff.ly', 'cutt.ly', 'rb.gy', 'shorturl.at', 'rebrand.ly', 'tiny.cc',
]);
const RISKY_TLDS = new Set([
  'xyz', 'top', 'zip', 'click', 'tk', 'ml', 'ga', 'cf', 'gq', 'icu', 'shop', 'buzz', 'work',
]);
const URL_KEYWORDS = [
  'login', 'signin', 'verify', 'update', 'secure', 'account', 'password', 'otp',
  'upi', 'kyc', 'bank', 'refund', 'prize', 'winner', 'scholarship', 'hallticket',
  'exam-fee', 'suspend', 'urgent', 'wallet', 'confirm',
];
const BRAND_LURES = [
  'dsce', 'vtu', 'sbi', 'hdfc', 'icici', 'paytm', 'phonepe', 'gpay', 'google', 'microsoft', 'amazon',
];
const HISTORY_KEY = 'cybershield_recent_scans_v1';

export function recordLocalScan({ tool, riskLevel, score }) {
  try {
    const ex = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tool,
          riskLevel,
          score,
          timestamp: new Date().toISOString(),
        },
        ...ex,
      ].slice(0, 8))
    );
  } catch {}
}

export function getLocalScanHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

export function clearLocalScanHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {}
}

export function analyzeUrl(rawInput) {
  const input = String(rawInput || '').trim();
  if (!input) throw new Error('Please paste a URL to analyze.');
  const norm = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(input) ? input : `https://${input}`;
  let parsed;
  try {
    parsed = new URL(norm);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return {
      url: input,
      hostname: parsed.hostname || 'non-http',
      score: 85,
      riskLevel: 'High',
      indicators: [
        {
          label: 'Non-HTTP(S) Protocol',
          severity: 'high',
          points: 85,
          why: `Scheme "${parsed.protocol}" can bypass browser protections.`,
        },
      ],
      recommendations: ['Do not open this link.', 'Report to CyberShield Incident Portal.'],
    };
  }

  const indicators = [];
  let score = 0;
  const host = parsed.hostname.toLowerCase();
  const full = parsed.href.toLowerCase();
  const labels = host.split('.').filter(Boolean);
  const tld = labels[labels.length - 1];
  const add = (label, severity, points, why) => {
    score += points;
    indicators.push({ label, severity, points, why });
  };

  if (parsed.protocol === 'http:' || input.toLowerCase().startsWith('http://')) {
    add('Insecure HTTP Connection', 'medium', 22, 'Unencrypted HTTP allows interception on public or campus Wi-Fi.');
  }
  const isIpv4 = /^(\d{1,3}\.){3}\d{1,3}$/.test(host);
  if (isIpv4 || host.startsWith('[') || host.includes(':')) {
    add('Raw IP Address Used', 'high', 30, 'Legitimate colleges and banks use verified domains, not raw IP addresses.');
  }
  if (SHORTENERS.has(host)) {
    add('URL Shortening Service', 'medium', 18, 'Short links conceal the true destination website.');
  }
  if (input.length > 120) {
    add('Excessively Long URL', 'medium', 18, `Length is ${input.length} characters; long strings often obscure the real domain.`);
  } else if (input.length > 75) {
    add('Long URL Structure', 'low', 8, `Length is ${input.length} characters; inspect carefully.`);
  }
  if (!isIpv4 && labels.length >= 4) {
    add('Excessive Subdomains', 'medium', 18, `${labels.length} domain labels (${host}) can mimic trusted sites.`);
  }
  if (input.includes('@') || parsed.username || parsed.password) {
    add('URL Obfuscation Using @', 'high', 28, 'Browsers ignore text before @ when connecting to the host.');
  }
  if (host.includes('xn--') || /%[0-9a-f]{2}.*%[0-9a-f]{2}/i.test(input)) {
    add('Unusual Encoding / Punycode', 'medium', 16, 'Homograph or percent-encoding can disguise spoofed characters.');
  }
  const kw = URL_KEYWORDS.filter((k) => full.includes(k));
  if (kw.length) {
    add('Suspicious Action Keywords', kw.length >= 2 ? 'high' : 'low', Math.min(26, 8 + kw.length * 6), `Keywords: ${kw.join(', ')}.`);
  }
  const br = BRAND_LURES.filter((b) => host.includes(b));
  const official =
    host === 'dsce.edu.in' ||
    host.endsWith('.dsce.edu.in') ||
    host.endsWith('.vtu.ac.in') ||
    host.endsWith('.gov.in');
  if (br.length && !official && (host.includes('-') || labels.length >= 3 || RISKY_TLDS.has(tld))) {
    add('Possible Brand / Campus Impersonation', 'high', 24, `Mentions ${br.join(', ')} on unofficial domain ${host}.`);
  }
  if (RISKY_TLDS.has(tld)) {
    add(`High-Abuse TLD (.${tld})`, 'medium', 14, `.${tld} is frequently abused for short-lived scam sites.`);
  }
  if (parsed.port && !['80', '443'].includes(parsed.port)) {
    add(`Unusual Port (:${parsed.port})`, 'medium', 15, 'Non-standard ports can indicate unauthorized servers.');
  }

  score = Math.min(100, Math.max(0, score));
  const riskLevel = score >= 60 ? 'High' : score >= 25 ? 'Medium' : 'Low';
  const recommendations =
    riskLevel === 'High'
      ? ['Do NOT open this link or enter credentials/OTPs.', 'Verify manually via official bookmarks.', 'Submit to the CyberShield Incident Portal.']
      : riskLevel === 'Medium'
      ? ['Inspect the root domain right before the first single slash (/).', 'Confirm the sender through a trusted secondary channel.']
      : ['No major heuristic flags matched.', 'Never share OTPs or passwords even on HTTPS sites.', 'A Low-risk score does NOT guarantee safety.'];

  return { url: input, hostname: host, score, riskLevel, indicators, recommendations };
}

const MSG_RULES = [
  {
    label: 'Urgency or Threatening Language',
    severity: 'high',
    points: 20,
    regex: /\b(urgent|immediately|act now|account suspended|deactivat\w*|blocked today|last warning|within \d+\s?(hours?|mins?|minutes?)|legal action|withheld)\b/gi,
    why: 'Panic tactics pressure victims to skip verification.',
  },
  {
    label: 'Request for Password, OTP, or PIN',
    severity: 'high',
    points: 32,
    regex: /\b(otp|one[- ]time password|password|cvv|atm pin|upi pin|mpin|share your code|credentials)\b/gi,
    why: 'No legitimate bank, college, or IT desk ever asks for passwords, OTPs, or PINs.',
  },
  {
    label: 'Suspicious Payment / UPI Request',
    severity: 'high',
    points: 24,
    regex: /\b(upi|paytm|phonepe|gpay|registration fee|refundable deposit|processing fee|send money|scan qr to receive|collect request)\b/gi,
    why: 'Fake fees and QR receive-money scams authorize outgoing debit payments.',
  },
  {
    label: 'Fake Rewards or Lottery Claims',
    severity: 'medium',
    points: 18,
    regex: /\b(congratulations|you won|lottery|lucky winner|free gift|cashback|guaranteed internship|guaranteed job)\b/gi,
    why: 'Unrealistic rewards are classic social-engineering bait.',
  },
  {
    label: 'Authority / Campus Impersonation',
    severity: 'medium',
    points: 16,
    regex: /\b(it helpdesk|cyber cell|principal|hod|examination cell|dean|rbi|bank manager|hr department)\b/gi,
    why: 'Impersonating authorities intimidates students into complying.',
  },
  {
    label: 'Social-Engineering Phrasing',
    severity: 'low',
    points: 10,
    regex: /\b(kindly do the needful|do not tell anyone|dear valued customer|dear user|verify kyc)\b/gi,
    why: 'Generic greetings and secrecy demands appear often in phishing templates.',
  },
];

export function analyzeMessage(rawText) {
  const text = String(rawText || '').trim();
  if (text.length < 10) throw new Error('Please paste at least 10 characters.');
  let score = 0;
  const indicators = [];
  const highlights = [];

  for (const r of MSG_RULES) {
    const m = [...text.matchAll(r.regex)];
    if (m.length) {
      const uniq = [...new Set(m.map((x) => x[0]))];
      const pts = Math.min(r.points + 8, r.points + (uniq.length - 1) * 4);
      score += pts;
      indicators.push({ label: r.label, severity: r.severity, points: pts, why: r.why });
      m.forEach((x) =>
        highlights.push({ start: x.index, end: x.index + x[0].length, severity: r.severity, reason: r.label })
      );
    }
  }

  const urlMatches = [...text.matchAll(/(https?:\/\/[^\s<>'"]+|www\.[^\s<>'"]+)/gi)];
  const analyzedUrls = [];
  for (const m of urlMatches.slice(0, 3)) {
    try {
      const u = analyzeUrl(m[0]);
      analyzedUrls.push(u);
      highlights.push({
        start: m.index,
        end: m.index + m[0].length,
        severity: u.riskLevel === 'High' ? 'high' : 'medium',
        reason: `Embedded Link (${u.riskLevel})`,
      });
      score += u.riskLevel === 'High' ? 22 : u.riskLevel === 'Medium' ? 12 : 5;
    } catch {}
  }

  if (urlMatches.length) {
    indicators.push({
      label: `Contains ${urlMatches.length} Embedded Link(s)`,
      severity: analyzedUrls.some((u) => u.riskLevel === 'High') ? 'high' : 'medium',
      points: 12,
      why: 'Unexpected links are the main delivery method for phishing.',
    });
  }

  highlights.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged = [];
  highlights.forEach((h) => {
    if (!merged.length || h.start >= merged[merged.length - 1].end) merged.push(h);
  });

  score = Math.min(100, Math.max(0, score));
  const riskLevel = score >= 55 ? 'High' : score >= 25 ? 'Medium' : 'Low';
  return {
    text,
    score,
    riskLevel,
    indicators,
    highlights: merged,
    recommendations: [
      'Never share OTPs, passwords, or UPI PINs.',
      'Verify campus/bank notices via official websites.',
      ...(riskLevel !== 'Low' ? ['Block the sender and report through CyberShield.'] : []),
    ],
  };
}

const COMMON_WEAK = [
  'password', 'qwerty', 'admin', 'welcome', 'dsce', 'bangalore', 'india', 'letmein', '123456', 'iloveyou', 'student',
];

export function analyzePassword(pw) {
  const v = String(pw || '');
  if (!v) {
    return {
      score: 0,
      category: 'Empty',
      entropyBits: 0,
      crackEstimate: '-',
      checks: [],
      warnings: [],
      suggestions: ['Start typing to evaluate privately inside your browser.'],
    };
  }
  const hasLower = /[a-z]/.test(v);
  const hasUpper = /[A-Z]/.test(v);
  const hasDigit = /\d/.test(v);
  const hasSymbol = /[^A-Za-z0-9]/.test(v);
  const cs = (hasLower ? 26 : 0) + (hasUpper ? 26 : 0) + (hasDigit ? 10 : 0) + (hasSymbol ? 32 : 0);
  let ent = cs ? v.length * Math.log2(cs) : 0;
  const warnings = [];

  if (COMMON_WEAK.some((w) => v.toLowerCase().includes(w))) {
    ent -= 24;
    warnings.push('Contains a common dictionary or campus keyword.');
  }
  if (/(.)\1{2,}/.test(v)) {
    ent -= 12;
    warnings.push('Contains repeated consecutive characters.');
  }
  if (/(012|123|234|345|456|567|678|789|abc|qwe|asd|zxc)/i.test(v)) {
    ent -= 14;
    warnings.push('Contains predictable keyboard or alphanumeric sequences.');
  }
  if (/\b(19|20)\d{2}\b/.test(v)) {
    ent -= 10;
    warnings.push('Includes a year pattern.');
  }

  const bits = Math.max(0, Math.round(ent));
  let score = Math.min(100, Math.round((bits / 85) * 100));
  if (v.length < 8) score = Math.min(score, 24);
  const category =
    score >= 82 ? 'Very Strong' : score >= 64 ? 'Strong' : score >= 44 ? 'Medium' : score >= 24 ? 'Weak' : 'Very Weak';
  const crackEstimate =
    bits >= 80 ? 'Centuries (offline GPU)' : bits >= 62 ? 'Years to Decades' : bits >= 48 ? 'Days to Months' : bits >= 34 ? 'Minutes to Hours' : 'Instantly';

  const checks = [
    { label: '12+ characters', passed: v.length >= 12 },
    { label: 'Lowercase (a-z)', passed: hasLower },
    { label: 'Uppercase (A-Z)', passed: hasUpper },
    { label: 'Number (0-9)', passed: hasDigit },
    { label: 'Symbol (!@#$%)', passed: hasSymbol },
    { label: 'No common patterns', passed: warnings.length === 0 },
  ];
  const suggestions = [];
  if (v.length < 12) suggestions.push('Use 14+ characters.');
  if (!hasUpper || !hasLower || !hasDigit || !hasSymbol) suggestions.push('Mix uppercase, lowercase, digits, and symbols.');
  if (warnings.length) suggestions.push('Use 4 unrelated words plus symbols and digits.');
  if (!suggestions.length) suggestions.push('Strong! Store in a password manager and enable 2FA.');

  return { score, category, entropyBits: bits, crackEstimate, checks, warnings, suggestions };
}