// Tamil Voice Prompt Typer - Tanglish NLP, Romanization & Voice Command Engine
// Shared across content scripts (browser) and Node.js unit tests.

(function (root) {
  'use strict';

  // ----------------------------------------------------
  // Multi-Word Phrases (Matched Longest-First BEFORE Single Words)
  // ----------------------------------------------------
  const TANGLISH_PHRASES = {
    // AI, Coding & Tech Phrases
    'ஆர்டிபிஷியல் இன்டெலிஜென்ஸ்': 'artificial intelligence',
    'மெஷின் லேர்னிங்': 'machine learning',
    'டீப் லேர்னிங்': 'deep learning',
    'வெப் அப்ளிகேஷன்': 'web application',
    'மொபைல் அப்ளிகேஷன்': 'mobile application',
    'சோசியல் மீடியா': 'social media',
    'கூகுள் குரோம்': 'Google Chrome',
    'கூகுள் டிரைவ்': 'Google Drive',
    'கூகுள் ஜெமினி': 'Google Gemini',
    'கூகுள் மேப்ஸ்': 'Google Maps',
    'கூகுள் மேப்': 'Google Map',
    'சாட் ஜிபிடி': 'ChatGPT',
    'விஎஸ் கோட்': 'VS Code',
    'சோர்ஸ் கோட்': 'source code',
    'புல் ரிக்வெஸ்ட்': 'pull request',
    'யூனிட் டெஸ்ட்': 'unit test',
    'டேட்டா பேஸ்': 'database',
    'டேட்டா சயின்ஸ்': 'data science',
    'ஃபுல் ஸ்டாக்': 'full stack',
    'புல் ஸ்டாக்': 'full stack',
    'ஃப்ரண்ட் எண்ட்': 'front end',
    'பிரண்ட் எண்ட்': 'front end',
    'பேக் எண்ட்': 'back end',
    'டார்க் மோட்': 'dark mode',
    'லைட் மோட்': 'light mode',
    'ஸ்கிரீன் ஷாட்': 'screenshot',
    'ஸ்க்ரீன் ஷாட்': 'screenshot',
    'மொபைல் ஆப்': 'mobile app',
    'யூசர் நேம்': 'username',
    'பாஸ்வேர்ட் ரீசெட்': 'password reset',
    'சைன் இன்': 'sign in',
    'சைன் அப்': 'sign up',
    'சைன் அவுட்': 'sign out',
    'லாக் இன்': 'login',
    'லாக் அவுட்': 'logout',
    'ஈமெயில் ஐடி': 'email ID',
    'இமெயில் ஐடி': 'email ID',
    'மெயில் ஐடி': 'mail ID',
    'போன் நம்பர்': 'phone number',
    'மொபைல் நம்பர்': 'mobile number',
    'வீடியோ கால்': 'video call',
    'வாய்ஸ் கால்': 'voice call',
    'போன் கால்': 'phone call',
    'மிஸ்டு கால்': 'missed call',
    'வாய்ஸ் மெசேஜ்': 'voice message',
    'வாய்ஸ் நோட்': 'voice note',
    'வாய்ஸ் டைப்பிங்': 'voice typing',
    'ஸ்விட்ச் ஆஃப்': 'switch off',
    'ஸ்விட்ச் ஆன்': 'switch on',
    'ஆஃப் பண்ணுங்க': 'off பண்ணுங்க',
    'ஆஃப் பண்ணு': 'off பண்ணு',
    'ஆன் பண்ணுங்க': 'on பண்ணுங்க',
    'ஆன் பண்ணு': 'on பண்ணு',
    'கால் பண்ணுங்க': 'call பண்ணுங்க',
    'கால் பண்ணு': 'call பண்ணு',
    'கால் பண்றேன்': 'call பண்றேன்',
    'கால் பண்ணேன்': 'call பண்ணேன்',
    'கால் பண்ண': 'call பண்ண',
    'கால் வருது': 'call வருது',
    'கால் வந்துச்சு': 'call வந்துச்சு',
    'கால்பண்ணு': 'call பண்ணு',
    'செண்ட்பண்ணு': 'send பண்ணு',
    'செக்பண்ணு': 'check பண்ணு',

    // Finance, Work & Daily Life Phrases
    'வொர்க் ஃப்ரம் ஹோம்': 'work from home',
    'வொர்க் பிரம் ஹோம்': 'work from home',
    'கஸ்டமர் கேர்': 'customer care',
    'கஸ்டமர் சப்போர்ட்': 'customer support',
    'கிரெடிட் கார்டு': 'credit card',
    'டெபிட் கார்டு': 'debit card',
    'பேங்க் அக்கவுண்ட்': 'bank account',
    'ஆதார் கார்டு': 'Aadhaar card',
    'பான் கார்டு': 'PAN card',
    'ஐடி கார்டு': 'ID card',
    'மணி டிரான்ஸ்பர்': 'money transfer',
    'பாக்கெட் மணி': 'pocket money',
    'பஸ் ஸ்டாண்ட்': 'bus stand',
    'பஸ் ஸ்டாப்': 'bus stop',
    'ரயில்வே ஸ்டேஷன்': 'railway station',
    'மெட்ரோ ஸ்டேஷன்': 'metro station',
    'டைம் டேபிள்': 'timetable',
    'டூ டூ லிஸ்ட்': 'to-do list',
    'ஹோம் வொர்க்': 'homework',
    'டீம் லீடர்': 'team leader',
    'ப்ராஜெக்ட் மேனேஜர்': 'project manager',
    'குட் மார்னிங்': 'good morning',
    'குட் ஆப்டர்நூன்': 'good afternoon',
    'குட் ஈவினிங்': 'good evening',
    'குட் நைட்': 'good night',
    'ஹேப்பி பர்த்டே': 'happy birthday',
    'ஆல் தி பெஸ்ட்': 'all the best',
    'டேக் கேர்': 'take care',
    'வெரி குட்': 'very good',
    'நோ ப்ராப்ளம்': 'no problem',
    'நோ பிராப்ளம்': 'no problem',
    'தேங்க் யூ': 'thank you',
    'குட் பாய்': 'goodbye',
    'பாய் பாய்': 'bye bye',
    'டெலிவரி பாய்': 'delivery boy'
  };

  // ----------------------------------------------------
  // Single-Word Tanglish Dictionary (Deduplicated & Curated)
  // Avoids ambiguous pure Tamil homographs (like மணி, கால், பாய், சீக்கிரம்)
  // ----------------------------------------------------
  const TANGLISH_DICT = {
    // Technology, AI, Coding & Social Media
    'கூகுள்': 'Google', 'கூகிள்': 'Google',
    'வாட்ஸ்அப்': 'WhatsApp', 'வாட்சப்': 'WhatsApp', 'வாட்ஸப்': 'WhatsApp',
    'யூடியூப்': 'YouTube', 'யூடுயூப்': 'YouTube',
    'பேஸ்புக்': 'Facebook', 'ஃபேஸ்புக்': 'Facebook',
    'இன்ஸ்டாகிராம்': 'Instagram', 'இன்ஸ்டா': 'Instagram',
    'ட்விட்டர்': 'Twitter', 'டெலிகிராம்': 'Telegram',
    'லிங்க்டின்': 'LinkedIn', 'ஸ்னாப்சாட்': 'Snapchat',
    'கிட்ஹப்': 'GitHub', 'கிட்': 'Git',
    'ஜெமினி': 'Gemini', 'கிளாட்': 'Claude', 'சாட்ஜிபிடி': 'ChatGPT',
    'குரோம்': 'Chrome', 'பிரவுசர்': 'browser', 'ப்ரவுசர்': 'browser',
    'எக்ஸ்டென்ஷன்': 'extension', 'பிளகின்': 'plugin',
    'இன்டர்நெட்': 'internet', 'இன்டர்நெட்டு': 'internet',
    'வைபை': 'WiFi', 'வை-பை': 'WiFi', 'வைஃபை': 'WiFi',
    'ஆன்லைன்': 'online', 'ஆஃப்லைன்': 'offline', 'ஆப்லைன்': 'offline',
    'வெப்சைட்': 'website', 'வெப்சைட்டு': 'website',
    'லிங்க்': 'link', 'லிங்கு': 'link', 'யுஆர்எல்': 'URL',
    'சாப்ட்வேர்': 'software', 'ஹார்ட்வேர்': 'hardware',
    'ஆப்': 'app', 'ஆப்ஸ்': 'apps', 'அப்ளிகேஷன்': 'application',
    'டவுன்லோட்': 'download', 'டவுன்லோடு': 'download',
    'அப்லோட்': 'upload', 'அப்லோடு': 'upload',
    'இன்ஸ்டால்': 'install', 'அன்இன்ஸ்டால்': 'uninstall',
    'அப்டேட்': 'update', 'அப்கிரேட்': 'upgrade',
    'பாஸ்வேர்ட்': 'password', 'யூசர்நேம்': 'username', 'யூசர்': 'user',
    'அக்கவுண்ட்': 'account', 'அக்கவுண்டு': 'account',
    'புரொபைல்': 'profile', 'ப்ரொஃபைல்': 'profile', 'ப்ரொபைல்': 'profile',
    'லாகின்': 'login', 'லாகவுட்': 'logout',
    'நோட்டிபிகேஷன்': 'notification', 'செட்டிங்ஸ்': 'settings', 'செட்டிங்': 'setting',
    'பைல்': 'file', 'ஃபைல்': 'file', 'பைல்கள்': 'files', 'ஃபைல்கள்': 'files',
    'போல்டர்': 'folder', 'ஃபோல்டர்': 'folder',
    'டாக்குமெண்ட்': 'document', 'டாக்குமெண்ட்டு': 'document',
    'பிடிஎப்': 'PDF', 'பிடிஎஃப்': 'PDF', 'எக்செல்': 'Excel', 'வேர்ட்': 'Word',
    'பவர்பாயிண்ட்': 'PowerPoint', 'ஸ்லைடு': 'slide', 'ஸ்லைட்': 'slide',
    'கம்ப்யூட்டர்': 'computer', 'கம்ப்யூட்டரு': 'computer',
    'லேப்டாப்': 'laptop', 'லேப்டாப்பு': 'laptop',
    'டெஸ்க்டாப்': 'desktop', 'சிஸ்டம்': 'system',
    'மொபைல்': 'mobile', 'ஸ்மார்ட்போன்': 'smartphone',
    'போன்': 'phone', 'ஃபோன்': 'phone',
    'சார்ஜர்': 'charger', 'சார்ஜ்': 'charge', 'பேட்டரி': 'battery', 'கேபிள்': 'cable',
    'ஸ்கிரீன்': 'screen', 'ஸ்க்ரீன்': 'screen', 'டிஸ்ப்ளே': 'display', 'மானிட்டர்': 'monitor',
    'கீபோர்டு': 'keyboard', 'கீபோர்ட்': 'keyboard', 'மவுஸ்': 'mouse',
    'கேமரா': 'camera', 'மைக்': 'mic', 'மைக்ரோபோன்': 'microphone',
    'ஸ்பீக்கர்': 'speaker', 'ஹெட்போன்': 'headphone', 'இயர்போன்': 'earphone',
    'ப்ளூடூத்': 'Bluetooth', 'புளூடூத்': 'Bluetooth',
    'நெட்வொர்க்': 'network', 'சிக்னல்': 'signal', 'ஸ்டோரேஜ்': 'storage', 'மெமரி': 'memory',
    'பேக்கப்': 'backup', 'பிரிண்டர்': 'printer', 'பிரின்டர்': 'printer', 'ஸ்கேனர்': 'scanner',
    'மெயில்': 'mail', 'ஈமெயில்': 'email', 'இமெயில்': 'email', 'ஜிமெயில்': 'Gmail',
    'இன்பாக்ஸ்': 'inbox', 'அட்டாச்மெண்ட்': 'attachment', 'ஸ்பேம்': 'spam',
    'ப்ராம்ப்ட்': 'prompt', 'பிராம்ப்ட்': 'prompt', 'புராம்ட்': 'prompt', 'ப்ராம்ப்ட்டு': 'prompt',
    'கோடு': 'code', 'கோடிங்': 'coding', 'ப்ரோக்ராமிங்': 'programming', 'ப்ரோக்ராம்': 'program',
    'ஜாவாஸ்கிரிப்ட்': 'JavaScript', 'பைதான்': 'Python', 'ஜாவா': 'Java', 'ரியாக்ட்': 'React',
    'ஏபிஐ': 'API', 'ஜேசன்': 'JSON', 'எச்டிஎம்எல்': 'HTML', 'சிஎஸ்எஸ்': 'CSS',
    'டேட்டா': 'data', 'டேட்டாபேஸ்': 'database', 'கிளவுட்': 'cloud', 'சர்வர்': 'server',
    'எர்ரர்': 'error', 'பக்': 'bug', 'டீபக்': 'debug', 'பிக்ஸ்': 'fix', 'ஃபிக்ஸ்': 'fix',
    'டிப்ளாய்': 'deploy', 'பில்ட்': 'build', 'கமிட்': 'commit', 'பிராஞ்ச்': 'branch', 'மெர்ஜ்': 'merge',
    'பங்ஷன்': 'function', 'ஃபங்ஷன்': 'function', 'வேரியபிள்': 'variable',
    'அரே': 'array', 'ஆப்ஜெக்ட்': 'object', 'மாடல்': 'model', 'அல்காரிதம்': 'algorithm',
    'பீச்சர்': 'feature', 'ஃபீச்சர்': 'feature', 'டிசைன்': 'design', 'லேஅவுட்': 'layout',
    'பட்டன்': 'button', 'மெனு': 'menu', 'டேப்': 'tab', 'விண்டோ': 'window',
    'ஸ்கிரிப்ட்': 'script', 'டெர்மினல்': 'terminal', 'கன்சோல்': 'console', 'லொக்கல்ஹோஸ்ட்': 'localhost',

    // Communication & Work
    'ஆபீஸ்': 'office', 'ஆபீசு': 'office', 'ஆபிஸ்': 'office',
    'மீட்டிங்': 'meeting', 'மீட்டிங்கு': 'meeting',
    'மெசேஜ்': 'message', 'சாட்': 'chat', 'சாட்டிங்': 'chatting',
    'வாய்ஸ்': 'voice', 'வீடியோ': 'video', 'ஆடியோ': 'audio',
    'போட்டோ': 'photo', 'ஃபோட்டோ': 'photo', 'இமேஜ்': 'image', 'பிக்சர்': 'picture',
    'சென்ட்': 'send', 'ரிசீவ்': 'receive', 'ஷேர்': 'share', 'பார்வர்ட்': 'forward', 'ரிப்ளை': 'reply',
    'காப்பி': 'copy', 'பேஸ்ட்': 'paste', 'டெலீட்': 'delete', 'எடிட்': 'edit',
    'சேவ்': 'save', 'சப்மிட்': 'submit', 'கேன்சல்': 'cancel', 'ரீசெட்': 'reset',
    'ஓபன்': 'open', 'குளோஸ்': 'close', 'க்ளோஸ்': 'close',
    'ஸ்டார்ட்': 'start', 'ஸ்டாப்': 'stop', 'பாஸ்': 'pause', 'ரீஸ்டார்ட்': 'restart', 'ரெஃப்ரெஷ்': 'refresh',
    'செக்': 'check', 'வெரிபை': 'verify', 'வெரிஃபை': 'verify', 'டெஸ்ட்': 'test', 'டெஸ்டிங்': 'testing',
    'ஹெல்ப்': 'help', 'சப்போர்ட்': 'support', 'சர்வீஸ்': 'service',
    'ப்ராஜெக்ட்': 'project', 'பிராஜெக்ட்': 'project', 'ப்ராஜெக்ட்டு': 'project',
    'டாஸ்க்': 'task', 'வொர்க்': 'work', 'வொர்க்கு': 'work', 'ஜாப்': 'job', 'இன்டர்வியூ': 'interview',
    'ரெஸ்யூம்': 'resume', 'லீவ்': 'leave', 'ஷிப்ட்': 'shift', 'டெட்லைன்': 'deadline',
    'ரிப்போர்ட்': 'report', 'டீடெய்ல்ஸ்': 'details', 'டீடெய்ல்': 'detail', 'இன்பர்மேஷன்': 'information',
    'டீம்': 'team', 'மேனேஜர்': 'manager', 'லீடர்': 'leader', 'ஸ்டாஃப்': 'staff',
    'கிளையன்ட்': 'client', 'கிளையண்ட்': 'client', 'கஸ்டமர்': 'customer',
    'கம்பெனி': 'company', 'பிசினஸ்': 'business', 'ஸ்டார்ட்அப்': 'startup',
    'ஷாப்': 'shop', 'ஸ்டோர்': 'store', 'மார்க்கெட்': 'market', 'மால்': 'mall',
    'ஆர்டர்': 'order', 'டெலிவரி': 'delivery', 'ட்ராக்': 'track', 'ரிட்டர்ன்': 'return', 'ரீபண்ட்': 'refund',
    'பேமெண்ட்': 'payment', 'பேமென்ட்': 'payment', 'பில்': 'bill', 'பில்லு': 'bill', 'கேஷ்': 'cash',
    'கார்டு': 'card', 'கார்ட்டு': 'card', 'கார்ட்': 'card',
    'பேங்க்': 'bank', 'பேங்கு': 'bank', 'லோன்': 'loan', 'சேலரி': 'salary', 'பட்ஜெட்': 'budget',
    'ஜிபே': 'GPay', 'போன்பே': 'PhonePe', 'பேடிஎம்': 'Paytm', 'யுபிஐ': 'UPI',
    'அட்ரஸ்': 'address', 'லொகேஷன்': 'location', 'மேப்': 'map', 'பின்கோடு': 'pincode',

    // Daily Expressions & Common Loanwords
    'ப்ளீஸ்': 'please', 'ப்ளீசு': 'please', 'பிளீஸ்': 'please',
    'தேங்க்ஸ்': 'thanks', 'தேங்க்யூ': 'thank you',
    'சாரி': 'sorry', 'வெல்கம்': 'welcome', 'எக்ஸ்க்யூஸ்': 'excuse',
    'ஓகே': 'OK', 'ஒகே': 'OK',
    'எஸ்': 'yes', 'நோ': 'no',
    'ஹாய்': 'hi', 'ஹலோ': 'hello',
    'சூப்பர்': 'super', 'கிரேட்': 'great', 'நைஸ்': 'nice', 'பெஸ்ட்': 'best', 'பர்ஃபெக்ட்': 'perfect', 'பர்பெக்ட்': 'perfect',
    'கரெக்ட்': 'correct', 'கரெக்ட்டு': 'correct', 'ராங்': 'wrong', 'ராங்கு': 'wrong',
    'ப்ராப்ளம்': 'problem', 'பிராப்ளம்': 'problem', 'ப்ராப்ளம்ஸ்': 'problems',
    'இஸ்யூ': 'issue', 'இஸ்யூஸ்': 'issues', 'சொல்யூஷன்': 'solution',
    'டவுட்': 'doubt', 'டவுட்டு': 'doubt', 'ஐடியா': 'idea', 'ப்ளான்': 'plan', 'பிளான்': 'plan',
    'ஆன்சர்': 'answer', 'கொஸ்டின்': 'question', 'நோட்': 'note', 'நோட்ஸ்': 'notes', 'லிஸ்ட்': 'list',
    'ரெடி': 'ready', 'வெயிட்': 'wait', 'பிஸி': 'busy', 'ஃப்ரீ': 'free', 'ப்ரீ': 'free',
    'லேட்': 'late', 'ஸ்லோ': 'slow', 'பாஸ்ட்': 'fast', 'ஃபாஸ்ட்': 'fast',
    'ஈஸி': 'easy', 'ஈசி': 'easy', 'சிம்பிள்': 'simple', 'டஃப்': 'tough', 'ஹார்டு': 'hard',
    'இம்பார்டன்ட்': 'important', 'அர்ஜென்ட்': 'urgent', 'எமர்ஜென்சி': 'emergency',
    'பர்ஸ்ட்': 'first', 'ஃபர்ஸ்ட்': 'first', 'செகண்ட்': 'second', 'லாஸ்ட்': 'last', 'நெக்ஸ்ட்': 'next',
    'ஃபைனல்': 'final', 'பைனல்': 'final', 'டோட்டல்': 'total', 'பிரைஸ்': 'price', 'ரேட்': 'rate',
    'ஆபர்': 'offer', 'ஆஃபர்': 'offer', 'டிஸ்கவுண்ட்': 'discount', 'குவாலிட்டி': 'quality',
    'நார்மல்': 'normal', 'ஸ்பெஷல்': 'special', 'காமன்': 'common', 'டெய்லி': 'daily',
    'டைம்': 'time', 'டேட்': 'date', 'வீக்': 'week', 'வீக்கெண்ட்': 'weekend', 'மந்த்': 'month',
    'பாயிண்ட்': 'point', 'ரீசன்': 'reason', 'எக்ஸாம்பிள்': 'example', 'சம்மரி': 'summary',
    'பாராகிராப்': 'paragraph', 'டைட்டில்': 'title', 'ஹெட்டிங்': 'heading', 'டாபிக்': 'topic',
    'லெவல்': 'level', 'ஸ்டெப்': 'step', 'ஸ்டெப்ஸ்': 'steps', 'ஆப்ஷன்': 'option', 'சாய்ஸ்': 'choice',
    'கன்பார்ம்': 'confirm', 'கன்ஃபார்ம்': 'confirm', 'அப்ரூவ்': 'approve', 'ரிஜெக்ட்': 'reject',
    'சேஞ்ச்': 'change', 'அட்ஜஸ்ட்': 'adjust', 'மேனேஜ்': 'manage', 'ஹேண்டில்': 'handle',
    'ட்ரை': 'try', 'யூஸ்': 'use', 'யூஸ்புல்': 'useful', 'மிஸ்': 'miss', 'பினிஷ்': 'finish', 'ஃபினிஷ்': 'finish',
    'கம்ப்ளீட்': 'complete', 'பெண்டிங்': 'pending', 'பெயில்': 'fail', 'ஃபெயில்': 'fail', 'சக்சஸ்': 'success',
    'ஹேப்பி': 'happy', 'சேட்': 'sad', 'போர்': 'bore', 'பன்': 'fun', 'ஃபன்': 'fun',

    // Travel & Transport
    'டிக்கெட்': 'ticket', 'டிக்கெட்டு': 'ticket', 'புக்கிங்': 'booking', 'சீட்': 'seat',
    'பஸ்': 'bus', 'பஸ்ஸு': 'bus',
    'ட்ரெயின்': 'train', 'டிரெயின்': 'train',
    'ளைட்': 'flight', 'ஃப்ளைட்': 'flight', 'ப்ளைட்': 'flight', 'ஃப்ளைட்டு': 'flight',
    'ஏர்போர்ட்': 'airport', 'ஸ்டேஷன்': 'station', 'பிளாட்பார்ம்': 'platform',
    'கார்': 'car', 'காரு': 'car', 'பைக்': 'bike', 'பைக்கு': 'bike', 'ஸ்கூட்டர்': 'scooter',
    'ஆட்டோ': 'auto', 'டாக்ஸி': 'taxi', 'கேப்': 'cab', 'ஊபர்': 'Uber', 'ஓலா': 'Ola',
    'டிரைவர்': 'driver', 'ட்ரைவர்': 'driver', 'பார்க்கிங்': 'parking',
    'ரோடு': 'road', 'ரோட்டு': 'road', 'டிராபிக்': 'traffic', 'பெட்ரோல்': 'petrol', 'டீசல்': 'diesel',
    'ட்ரிப்': 'trip', 'டூர்': 'tour', 'லக்கேஜ்': 'luggage', 'பேக்': 'bag',

    // Hospitality, Food & Health
    'ரூம்': 'room', 'ரூமு': 'room', 'பிளாட்': 'flat', 'அபார்ட்மெண்ட்': 'apartment', 'ஹாஸ்டல்': 'hostel',
    'ஹோட்டல்': 'hotel', 'ரெஸ்டாரன்ட்': 'restaurant', 'ரெஸ்டாரண்ட்': 'restaurant', 'கபே': 'cafe',
    'லஞ்ச்': 'lunch', 'டின்னர்': 'dinner', 'பிரேக்ஃபாஸ்ட்': 'breakfast', 'பிரேக்பாஸ்ட்': 'breakfast', 'ஸ்நாக்ஸ்': 'snacks',
    'டீ': 'tea', 'காபி': 'coffee', 'காஃபி': 'coffee', 'ஜூஸ்': 'juice', 'பீட்சா': 'pizza', 'பர்கர்': 'burger', 'கேக்': 'cake',
    'ஹாஸ்பிடல்': 'hospital', 'கிளினிக்': 'clinic', 'பார்மசி': 'pharmacy', 'மெடிக்கல்': 'medical',
    'டாக்டர்': 'doctor', 'நர்ஸ்': 'nurse', 'மெடிசின்': 'medicine', 'டேப்லெட்': 'tablet', 'செக்கப்': 'checkup', 'அப்பாயிண்ட்மெண்ட்': 'appointment',

    // Education & People
    'ஸ்கூல்': 'school', 'காலேஜ்': 'college', 'யுனிவர்சிட்டி': 'university', 'இன்ஸ்டிடியூட்': 'institute',
    'கிளாஸ்': 'class', 'கோர்ஸ்': 'course', 'சப்ஜெக்ட்': 'subject', 'சிலபஸ்': 'syllabus', 'லெக்சர்': 'lecture',
    'எக்சாம்': 'exam', 'எக்ஸாம்': 'exam', 'குவிஸ்': 'quiz', 'அசைன்மெண்ட்': 'assignment', 'செமினார்': 'seminar',
    'ரிசல்ட்': 'result', 'மார்க்': 'mark', 'மார்க்கு': 'mark', 'மார்க்ஸ்': 'marks', 'கிரேடு': 'grade', 'ரேங்க்': 'rank', 'டிகிரி': 'degree',
    'டீச்சர்': 'teacher', 'புரொபசர்': 'professor', 'ஸ்டூடண்ட்': 'student', 'ஸ்டூடென்ட்': 'student',
    'பிரண்ட்': 'friend', 'ஃப்ரெண்ட்': 'friend', 'பிரண்ட்ஸ்': 'friends', 'ஃப்ரெண்ட்ஸ்': 'friends',
    'ஃபேமிலி': 'family', 'பேமிலி': 'family', 'பார்ட்டி': 'party',
    'சார்': 'sir', 'மேடம்': 'madam', 'மேம்': 'ma\'am', 'ப்ரோ': 'bro', 'சிஸ்': 'sis',
    'கேர்ள்': 'girl', 'பாய்ஸ்': 'boys', 'கேர்ள்ஸ்': 'girls', 'பேபி': 'baby'
  };

  // ----------------------------------------------------
  // Tamil Suffix Table (Ordered Longest-First)
  // vowelInit = true means the suffix starts with a Tamil vowel sign that fuses
  // onto a consonant stem (requiring pulli '்' or kutriyalugaram 'ு' restoration).
  // ----------------------------------------------------
  const TANGLISH_SUFFIXES = [
    // Longest vowel-initial suffixes
    { suffix: 'ிலிருந்தும்', rep: '-லிருந்தும்', vowelInit: true },
    { suffix: 'ிலிருந்து', rep: '-லிருந்து', vowelInit: true },
    { suffix: 'லிருந்தும்', rep: '-லிருந்தும்', vowelInit: false },
    { suffix: 'லிருந்து', rep: '-லிருந்து', vowelInit: false },
    { suffix: 'ிலேயே', rep: '-லேயே', vowelInit: true },
    { suffix: 'ில்தான்', rep: '-ல்தான்', vowelInit: true },
    { suffix: 'லேயே', rep: '-லேயே', vowelInit: false },
    { suffix: 'லயே', rep: '-லயே', vowelInit: false },
    { suffix: 'லதான்', rep: '-லதான்', vowelInit: false },
    { suffix: 'ாலேயே', rep: '-ஆலேயே', vowelInit: true },
    { suffix: 'ுக்காக', rep: '-க்காக', vowelInit: true },
    { suffix: 'ுக்கும்', rep: '-க்கும்', vowelInit: true },
    { suffix: 'ுக்கு', rep: '-க்கு', vowelInit: true },
    { suffix: 'கிட்டயே', rep: '-கிட்டயே', vowelInit: false },
    { suffix: 'கிட்ட', rep: '-கிட்ட', vowelInit: false },
    { suffix: 'க்காக', rep: '-க்காக', vowelInit: false },
    { suffix: 'க்கும்', rep: '-க்கும்', vowelInit: false },
    { suffix: 'வுக்கு', rep: '-க்கு', vowelInit: false },
    { suffix: 'க்கு', rep: '-க்கு', vowelInit: false },
    { suffix: 'உடைய', rep: '-உடைய', vowelInit: false },
    { suffix: 'உடன்', rep: '-உடன்', vowelInit: false },
    { suffix: 'கூட', rep: '-கூட', vowelInit: false },
    { suffix: 'தான்', rep: '-தான்', vowelInit: false },
    { suffix: 'லாம்', rep: '-லாம்', vowelInit: false },
    { suffix: 'களும்', rep: '-களும்', vowelInit: false },
    { suffix: 'கள்', rep: '-கள்', vowelInit: false },
    { suffix: 'வாக', rep: '-ஆக', vowelInit: false },
    { suffix: 'யாக', rep: '-ஆக', vowelInit: false },
    { suffix: 'ிலும்', rep: '-லும்', vowelInit: true },
    { suffix: 'ில்', rep: '-ல்', vowelInit: true },
    { suffix: 'வில்', rep: '-ல்', vowelInit: false },
    { suffix: 'யில்', rep: '-ல்', vowelInit: false },
    { suffix: 'லும்', rep: '-லும்', vowelInit: false },
    { suffix: 'ோட', rep: '-ஓட', vowelInit: true },
    { suffix: 'ோடு', rep: '-ஓடு', vowelInit: true },
    { suffix: 'ால', rep: '-ஆல', vowelInit: true },
    { suffix: 'ால்', rep: '-ஆல்', vowelInit: true },
    { suffix: 'வை', rep: '-ஐ', vowelInit: false },
    { suffix: 'யை', rep: '-ஐ', vowelInit: false },
    { suffix: 'வா', rep: '-வா', vowelInit: false },
    { suffix: 'யா', rep: '-ஆ', vowelInit: false },
    { suffix: 'ும்', rep: '-உம்', vowelInit: true },
    { suffix: 'ல', rep: '-ல', vowelInit: false },
    { suffix: 'ை', rep: '-ஐ', vowelInit: true },
    { suffix: 'ா', rep: '-ஆ', vowelInit: true },
    { suffix: 'ே', rep: '-ஏ', vowelInit: true }
  ];

  // Pre-sorted phrase entries (longest first)
  const SORTED_PHRASE_ENTRIES = Object.entries(TANGLISH_PHRASES)
    .sort((a, b) => b[0].length - a[0].length);

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function lookupDict(word, customDict) {
    if (customDict && Object.prototype.hasOwnProperty.call(customDict, word)) {
      return customDict[word];
    }
    if (Object.prototype.hasOwnProperty.call(TANGLISH_DICT, word)) {
      return TANGLISH_DICT[word];
    }
    return null;
  }

  // Generate candidate dictionary stems from a Tamil stem after stripping a suffix
  function generateStemCandidates(rawStem, vowelInit) {
    const candidates = [rawStem];
    if (!rawStem) return candidates;

    if (vowelInit) {
      // 1. Restore pulli (e.g., கூகுள -> கூகுள், ஆபீஸ -> ஆபீஸ்)
      candidates.push(rawStem + '்');

      // 2. Restore kutriyalugaram 'ு' (e.g., கார்ட -> கார்டு, ரோட -> ரோடு, கீபோர்ட -> கீபோர்டு)
      candidates.push(rawStem + 'ு');

      // 3. De-geminate final doubled consonant (e.g., லேப்டாப்ப -> லேப்டாப், லிங்க்க -> லிங்க், பஸ்ஸ -> பஸ்)
      const degem = rawStem.replace(/([கசடதபறஸலனணரம])்\1$/, '$1');
      if (degem !== rawStem) {
        candidates.push(degem + '்');
        candidates.push(degem + 'ு');
        candidates.push(degem);
      }

      // 4. Strip intervocalic glide 'வ' or 'ய' (e.g., போட்டோவ -> போட்டோ, கம்பெனிய -> கம்பெனி)
      if (rawStem.endsWith('வ') || rawStem.endsWith('ய')) {
        const noGlide = rawStem.slice(0, -1);
        if (noGlide.length >= 2) {
          candidates.push(noGlide);
          candidates.push(noGlide + '்');
        }
      }

      // 5. Normalize ஸ/ச variation (e.g., ஆபீசுக்கு -> ஆபீச -> ஆபீஸ்)
      if (rawStem.endsWith('ச')) {
        candidates.push(rawStem.slice(0, -1) + 'ஸ்');
      } else if (rawStem.endsWith('ஸ')) {
        candidates.push(rawStem.slice(0, -1) + 'சு');
      }
    } else {
      // Consonant suffix: sometimes final consonant is assimilated or unchanged
      if (!rawStem.endsWith('்')) {
        candidates.push(rawStem + '்');
      }
      const degem = rawStem.replace(/([கசடதபறஸலனணரம])்\1$/, '$1');
      if (degem !== rawStem) {
        candidates.push(degem + '்');
      }
    }

    return candidates;
  }

  // Convert Tamil text containing English loanwords into authentic Mixed Tanglish (தமிழ் + EN)
  function processTanglishMixed(text, customDict = null) {
    if (!text) return '';

    let working = text;

    // 1. Apply custom multi-word entries first (if any contain spaces)
    if (customDict) {
      const customPhrases = Object.entries(customDict)
        .filter(([k]) => k.includes(' '))
        .sort((a, b) => b[0].length - a[0].length);
      for (const [phrase, rep] of customPhrases) {
        const re = new RegExp(`(?<![\\u0B80-\\u0BFF])${escapeRegex(phrase)}(?![\\u0B80-\\u0BFF])`, 'g');
        working = working.replace(re, rep);
      }
    }

    // 2. Apply built-in multi-word phrases (longest first)
    for (const [phrase, rep] of SORTED_PHRASE_ENTRIES) {
      if (working.includes(phrase)) {
        const re = new RegExp(`(?<![\\u0B80-\\u0BFF])${escapeRegex(phrase)}(?![\\u0B80-\\u0BFF])`, 'g');
        working = working.replace(re, rep);
      }
    }

    // 3. Process individual Tamil words (direct lookup + morphological suffix decomposition)
    return working.replace(/[\u0B80-\u0BFF]+(?:-[\u0B80-\u0BFF]+)*/g, (tamilWord) => {
      const direct = lookupDict(tamilWord, customDict);
      if (direct) return direct;

      for (const rule of TANGLISH_SUFFIXES) {
        if (tamilWord.length > rule.suffix.length + 1 && tamilWord.endsWith(rule.suffix)) {
          const rawStem = tamilWord.slice(0, -rule.suffix.length);
          const candidates = generateStemCandidates(rawStem, rule.vowelInit);
          for (const stem of candidates) {
            const mapped = lookupDict(stem, customDict);
            if (mapped) {
              return mapped + rule.rep;
            }
          }
        }
      }

      return tamilWord;
    });
  }

  // ----------------------------------------------------
  // Natural Phonetic Tamil -> Roman Transliterator (abc Roman)
  // ----------------------------------------------------
  const VOWELS = {
    'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u',
    'ஊ': 'oo', 'எ': 'e', 'ஏ': 'e', 'ஐ': 'ai', 'ஒ': 'o',
    'ஓ': 'o', 'ஔ': 'au', 'ஃ': 'h'
  };

  const VOWEL_SIGNS = {
    'ா': 'aa', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo',
    'ெ': 'e', 'ே': 'e', 'ை': 'ai', 'ொ': 'o', 'ோ': 'o',
    'ௌ': 'au'
  };

  const BASE_CONSONANTS = {
    'க': 'k', 'ங': 'ng', 'ச': 's', 'ஞ': 'nj', 'ட': 't',
    'ண': 'n', 'த': 'th', 'ந': 'n', 'ப': 'p', 'ம': 'm',
    'ய': 'y', 'ர': 'r', 'ல': 'l', 'வ': 'v', 'ழ': 'zh',
    'ள': 'l', 'ற': 'r', 'ன': 'n', 'ஜ': 'j', 'ஷ': 'sh',
    'ஸ': 's', 'ஹ': 'h', 'ஶ': 'sh'
  };

  // Nasal + stop clusters -> natural voiced Tanglish pronunciation
  const CLUSTERS = {
    'ங்க': 'ng',
    'ஞ்ச': 'nj',
    'ண்ட': 'nd',
    'ந்த': 'ndh',
    'ம்ப': 'mb',
    'ன்ற': 'ndr',
    'ற்ற': 'tr',
    'க்ஷ': 'ksh',
    'ச்ச': 'ch',
    'க்க': 'kk',
    'ட்ட': 'tt',
    'த்த': 'th',
    'ப்ப': 'pp'
  };

  const PULLI = '்';

  function isTamilChar(ch) {
    if (!ch) return false;
    const code = ch.charCodeAt(0);
    return code >= 0x0B80 && code <= 0x0BFF;
  }

  function transliterateTamilWord(word) {
    let result = '';
    let i = 0;
    const len = word.length;

    while (i < len) {
      const ch = word[i];
      const next = i + 1 < len ? word[i + 1] : '';
      const third = i + 2 < len ? word[i + 2] : '';
      const fourth = i + 3 < len ? word[i + 3] : '';

      // Special: ஸ்ரீ / ஶ்ரீ -> sri
      if ((ch === 'ஸ' || ch === 'ஶ') && next === PULLI && third === 'ர' && fourth === 'ீ') {
        result += 'sri';
        i += 4;
        continue;
      }

      // Aytham combinations: ஃப -> f, ஃஜ -> z, ஃக -> kh
      if (ch === 'ஃ' && (next === 'ப' || next === 'ஜ' || next === 'க')) {
        const base = next === 'ப' ? 'f' : (next === 'ஜ' ? 'z' : 'kh');
        if (third === PULLI) {
          result += base;
          i += 3;
        } else if (VOWEL_SIGNS[third]) {
          result += base + VOWEL_SIGNS[third];
          i += 3;
        } else {
          result += base + 'a';
          i += 2;
        }
        continue;
      }

      // 3-char consonant clusters (C1 + pulli + C2)
      if (next === PULLI && third) {
        const clusterKey = ch + PULLI + third;
        if (CLUSTERS[clusterKey]) {
          const rom = CLUSTERS[clusterKey];
          if (fourth === PULLI) {
            result += rom;
            i += 4;
          } else if (VOWEL_SIGNS[fourth]) {
            result += rom + VOWEL_SIGNS[fourth];
            i += 4;
          } else {
            result += rom + 'a';
            i += 3;
          }
          continue;
        }
      }

      // Standalone vowel
      if (VOWELS[ch]) {
        result += VOWELS[ch];
        i++;
        continue;
      }

      // Single consonant (with positional voicing rules)
      if (BASE_CONSONANTS[ch]) {
        let base = BASE_CONSONANTS[ch];
        const isMedial = i > 0 && isTamilChar(word[i - 1]) && word[i - 1] !== PULLI;

        if (isMedial && next !== PULLI) {
          if (ch === 'க') base = 'g';
          else if (ch === 'ட') base = 'd';
          else if (ch === 'த') base = 'dh';
          else if (ch === 'ப') base = 'b';
        }

        if (next === PULLI) {
          result += base;
          i += 2;
        } else if (VOWEL_SIGNS[next]) {
          result += base + VOWEL_SIGNS[next];
          i += 2;
        } else {
          result += base + 'a';
          i++;
        }
        continue;
      }

      result += ch;
      i++;
    }

    return result;
  }

  function transliterateTamilToRoman(text, capitalizeStart = false) {
    if (!text) return '';

    let result = text.replace(/[\u0B80-\u0BFF]+/g, (tamilChunk) => transliterateTamilWord(tamilChunk));

    // Capitalize after sentence-ending punctuation
    result = result.replace(/([.!?]\s+)([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());

    if (capitalizeStart) {
      result = result.replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase());
    }

    return result;
  }

  // Master Tanglish processor
  function processTanglish(text, format = 'mixed', options = {}) {
    if (!text) return '';
    const { customDict = null, capitalizeStart = false } = options;
    const mixed = processTanglishMixed(text, customDict);
    if (format === 'roman') {
      return transliterateTamilToRoman(mixed, capitalizeStart);
    }
    return mixed;
  }

  // ----------------------------------------------------
  // Voice Commands Engine (Punctuation & Control Actions)
  // ----------------------------------------------------
  const STANDALONE_ACTIONS = {
    'undo': { type: 'action', action: 'undo' },
    'undo last': { type: 'action', action: 'undo' },
    'அதை அழி': { type: 'action', action: 'undo' },
    'கடைசி அழி': { type: 'action', action: 'undo' },
    'delete last word': { type: 'action', action: 'deleteWord' },
    'கடைசி வார்த்தை அழி': { type: 'action', action: 'deleteWord' },
    'stop listening': { type: 'action', action: 'stop' },
    'stop dictation': { type: 'action', action: 'stop' },
    'மைக் நிறுத்து': { type: 'action', action: 'stop' },
    'வாய்ஸ் நிறுத்து': { type: 'action', action: 'stop' },
    'clear all text': { type: 'action', action: 'clear' },
    'எல்லாம் அழி': { type: 'action', action: 'clear' },
    'switch to tamil': { type: 'action', action: 'mode', mode: 'ta' },
    'தமிழ் மோடு': { type: 'action', action: 'mode', mode: 'ta' },
    'switch to english': { type: 'action', action: 'mode', mode: 'en' },
    'இங்கிலீஷ் மோடு': { type: 'action', action: 'mode', mode: 'en' },
    'switch to tanglish': { type: 'action', action: 'mode', mode: 'tanglish' },
    'தங்கிலீஷ் மோடு': { type: 'action', action: 'mode', mode: 'tanglish' }
  };

  // Inline punctuation replacements (ordered longest-first)
  const INLINE_PUNCTUATION = [
    { pattern: /\bnew paragraph\b/gi, rep: '\n\n' },
    { pattern: /புதிய பத்தி/g, rep: '\n\n' },
    { pattern: /\bnew line\b/gi, rep: '\n' },
    { pattern: /புதிய வரி|நியூ லைன்/g, rep: '\n' },
    { pattern: /\bexclamation mark\b/gi, rep: '!' },
    { pattern: /ஆச்சரியக்குறி|எக்ஸ்கிளமேஷன் மார்க்/g, rep: '!' },
    { pattern: /\bquestion mark\b/gi, rep: '?' },
    { pattern: /கேள்விக்குறி|கொஸ்டின் மார்க்/g, rep: '?' },
    { pattern: /\bfull stop\b/gi, rep: '.' },
    { pattern: /முற்றுப்புள்ளி|ஃபுல் ஸ்டாப்|புல் ஸ்டாப்/g, rep: '.' },
    { pattern: /\bsemicolon\b/gi, rep: ';' },
    { pattern: /அரைப்புள்ளி|செமிகோலன்/g, rep: ';' },
    { pattern: /\bcolon\b/gi, rep: ':' },
    { pattern: /முக்காற்புள்ளி|கோலன்/g, rep: ':' },
    { pattern: /\bcomma\b/gi, rep: ',' },
    { pattern: /காற்புள்ளி/g, rep: ',' }
  ];

  function parseVoiceCommand(rawText, enabled = true) {
    if (!rawText) return { type: 'text', text: '' };
    const trimmed = rawText.trim();
    if (!enabled) return { type: 'text', text: trimmed };

    const normalized = trimmed.toLowerCase().replace(/[.!?]+$/, '').trim();
    if (Object.prototype.hasOwnProperty.call(STANDALONE_ACTIONS, normalized)) {
      return STANDALONE_ACTIONS[normalized];
    }

    let text = trimmed;
    for (const rule of INLINE_PUNCTUATION) {
      text = text.replace(rule.pattern, rule.rep);
    }

    // Clean spacing around punctuation and newlines
    text = text
      .replace(/[ \t]+([.,?!;:])/g, '$1')
      .replace(/([.,?!;:])(?=[^\s\n.,?!;:])/g, '$1 ')
      .replace(/[ \t]*\n[ \t]*/g, '\n');

    return { type: 'text', text };
  }

  // Export API
  const api = {
    TANGLISH_PHRASES,
    TANGLISH_DICT,
    TANGLISH_SUFFIXES,
    processTanglishMixed,
    transliterateTamilToRoman,
    processTanglish,
    parseVoiceCommand
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.TamilVoiceNLP = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
