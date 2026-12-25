export const ACADEMY_MODULES = [
  {
    id: 'phishing',
    title: 'What is Phishing?',
    duration: '4 min',
    level: 'Beginner',
    summary: 'Disguised messages impersonating trusted institutions.',
    content: [
      'Attackers impersonate colleges, banks, or IT teams via email, SMS (smishing), or WhatsApp to steal credentials or money.',
    ],
    example: 'Campus Example: Urgent email claiming DSCE account deletion links to http://dsce-verify-login.xyz.',
    quiz: [
      {
        question: 'Safest first step after an unexpected urgent reset email?',
        options: [
          'Click the link quickly',
          'Reply with your USN',
          'Open the official site manually via bookmark',
          'Forward to classmates',
        ],
        answerIndex: 2,
        explanation: 'Never click links inside unexpected urgent emails.',
      },
    ],
  },
  {
    id: 'social-engineering',
    title: 'Social Engineering',
    duration: '4 min',
    level: 'Beginner',
    summary: 'Exploiting human emotions like urgency and authority.',
    content: [
      'Social engineers bypass technical controls by triggering fear, greed, or respect for authority.',
    ],
    example: 'Caller pretends to be IT Wi-Fi Helpdesk requesting a 6-digit OTP.',
    quiz: [
      {
        question: 'Why do scammers demand action within 15 minutes?',
        options: [
          'Reduce server load',
          'Prevent you from pausing to verify',
          'Real banks delete accounts fast',
          'Save SMS cost',
        ],
        answerIndex: 1,
        explanation: 'Urgency stops critical thinking.',
      },
    ],
  },
  {
    id: 'fake-websites',
    title: 'Identifying Fake Websites',
    duration: '5 min',
    level: 'Beginner',
    summary: 'Reading domains right-to-left and spotting HTTPS myths.',
    content: [
      'Read the domain immediately left of the first single slash (/). HTTPS only proves encryption, not legitimacy.',
    ],
    example: 'In https://dsce.edu.in.verify-now.xyz/form, the owner is verify-now.xyz.',
    quiz: [
      {
        question: 'Who owns https://login.dsce.edu.in.verify-now.xyz/form?',
        options: ['dsce.edu.in', 'verify-now.xyz', 'login.dsce', 'https'],
        answerIndex: 1,
        explanation: 'The registrable domain before the first slash controls the site.',
      },
    ],
  },
  {
    id: 'password-security',
    title: 'Password Security & 2FA',
    duration: '4 min',
    level: 'Beginner',
    summary: 'Unique passphrases plus multi-factor authentication.',
    content: [
      'Use 14+ character unique passphrases and enable app-based 2FA so leaked passwords alone cannot open accounts.',
    ],
    example: 'Strong passphrase: Four unrelated words with symbols and numbers.',
    quiz: [
      {
        question: 'Best defense against credential stuffing?',
        options: [
          'Same strong password everywhere',
          'Append birth year',
          'Unique password per account + 2FA',
          'Rotate weekly',
        ],
        answerIndex: 2,
        explanation: 'Unique passwords isolate breaches and 2FA blocks unauthorized access.',
      },
    ],
  },
  {
    id: 'otp-upi-fraud',
    title: 'OTP & UPI Fraud Awareness',
    duration: '5 min',
    level: 'Essential',
    summary: 'Avoiding collect requests, fake refunds, and screen-share scams.',
    content: [
      'You NEVER enter your UPI PIN or share an OTP to RECEIVE money. UPI PIN strictly authorizes outgoing debit payments.',
    ],
    example: 'Fake buyers send payment links claiming you must enter PIN for a refund.',
    quiz: [
      {
        question: 'When should you enter your UPI PIN?',
        options: [
          'To receive cashback',
          'Only when sending money or checking balance',
          'To accept a refund',
          'To cancel spam',
        ],
        answerIndex: 1,
        explanation: 'UPI PIN only debits money or shows balance.',
      },
    ],
  },
  {
    id: 'qr-safety',
    title: 'QR Code Safety',
    duration: '3 min',
    level: 'Essential',
    summary: 'Detecting tampered stickers on public posters and desks.',
    content: [
      'Attackers paste fake QR stickers over genuine prints. Always preview the decoded URL before opening.',
    ],
    example: 'Check public QR prints for raised or misaligned sticker edges.',
    quiz: [
      {
        question: 'Safest habit before opening a public QR link?',
        options: [
          'Enable auto-open',
          'Preview destination domain first',
          'Disable antivirus',
          'Share OTP',
        ],
        answerIndex: 1,
        explanation: 'Previewing exposes shortened or spoofed phishing links.',
      },
    ],
  },
  {
    id: 'email-security',
    title: 'Email Security Hygiene',
    duration: '3 min',
    level: 'Beginner',
    summary: 'Verifying real sender addresses and attachment risks.',
    content: [
      'Display names are easy to fake. Expand sender details and avoid unexpected .exe, .zip, or .docm files.',
    ],
    example: 'DSCE Placement Cell <freejobs123@gmail.com> is an obvious spoof.',
    quiz: [
      {
        question: 'Highest-risk unexpected attachment?',
        options: ['.txt', '.png', '.docm / .exe', 'Plain text'],
        answerIndex: 2,
        explanation: 'Executables and macro documents can run malicious code.',
      },
    ],
  },
  {
    id: 'safe-browsing',
    title: 'Safe Browsing Practices',
    duration: '3 min',
    level: 'Beginner',
    summary: 'Updates, browser permissions, and scareware pop-ups.',
    content: [
      'Keep browsers updated, avoid cracked software, and reject fake virus-scan pop-ups.',
    ],
    example: 'Fake 5-viruses-detected tabs are scareware scams.',
    quiz: [
      {
        question: 'Best response to a fake browser virus pop-up?',
        options: [
          'Call support number',
          'Install cleaner',
          'Close tab immediately',
          'Pay for scan',
        ],
        answerIndex: 2,
        explanation: 'Browsers cannot scan devices for viruses.',
      },
    ],
  },
  {
    id: 'public-wifi',
    title: 'Public Wi-Fi Security',
    duration: '4 min',
    level: 'Intermediate',
    summary: 'Avoiding Evil Twin hotspots and eavesdropping.',
    content: [
      'Disable auto-connect on open Wi-Fi and use cellular mobile data for banking or sensitive logins.',
    ],
    example: 'Be cautious of open networks mimicking campus Wi-Fi names.',
    quiz: [
      {
        question: 'Safest option for mobile banking while traveling?',
        options: [
          'Open cafe Wi-Fi',
          'Your own 4G/5G mobile data',
          'Random free hotspot',
          'Ignore HTTPS warnings',
        ],
        answerIndex: 1,
        explanation: 'Cellular data avoids local Wi-Fi interception.',
      },
    ],
  },
];

export const DAILY_TIPS = [
  'Never enter your UPI PIN to receive money - PINs strictly approve outgoing payments.',
  'Read suspicious URLs leftward from the first single slash (/) to verify the real domain.',
  'Enable app-based 2FA on college email, GitHub, and Google accounts.',
  'Preview decoded URLs from public QR codes before opening them.',
  'Never reuse your college password on third-party sites.',
];