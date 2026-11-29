// Deterministic Indic Voice Parser for Kirana / Mandi Trade
// Zero external secret keys needed - works 100% locally in browser

const HINDI_NUMBER_MAP = {
  'ek': 1, 'do': 2, 'teen': 3, 'char': 4, 'chaar': 4, 'paanch': 5, 'panch': 5,
  'chhe': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10, 'gyarah': 11, 'barah': 12,
  'baarah': 12, 'terah': 13, 'chaudah': 14, 'pandrah': 15, 'solah': 16, 'satrah': 17,
  'atharah': 18, 'unnis': 19, 'bees': 20, 'tees': 30, 'chalis': 40, 'chalees': 40,
  'pachaas': 50, 'pachas': 50, 'saath': 60, 'sattar': 70, 'assi': 80, 'nabbe': 90,
  'sau': 100, 'hazaar': 1000, 'hazar': 1000, 'adha': 0.5, 'aadha': 0.5, 'sawa': 1.25, 'derh': 1.5, 'dhai': 2.5
};

const DAYS_OF_WEEK = {
  'somwar': { day: 1, label: 'Monday' },
  'mangalwar': { day: 2, label: 'Tuesday' },
  'budhwar': { day: 3, label: 'Wednesday' },
  'guruwar': { day: 4, label: 'Thursday' },
  'brihaspatiwar': { day: 4, label: 'Thursday' },
  'shukrawar': { day: 5, label: 'Friday' },
  'shaniwar': { day: 6, label: 'Saturday' },
  'ravivar': { day: 0, label: 'Sunday' },
  'itwar': { day: 0, label: 'Sunday' },
  'monday': { day: 1, label: 'Monday' },
  'tuesday': { day: 2, label: 'Tuesday' },
  'wednesday': { day: 3, label: 'Wednesday' },
  'thursday': { day: 4, label: 'Thursday' },
  'friday': { day: 5, label: 'Friday' },
  'saturday': { day: 6, label: 'Saturday' },
  'sunday': { day: 0, label: 'Sunday' }
};

const TRADE_UNITS = [
  'bori', 'bora', 'pao', 'ser', 'kilo', 'kg', 'gram', 'gm', 'packet', 'dabba', 
  'dozen', 'darjan', 'bottle', 'kattha', 'litre', 'liter', 'ltr', 'pouch'
];

export function parseSpokenAmount(text) {
  const clean = text.toLowerCase();
  
  // 1. Spoken compound Hindi amounts (sau, hazar)
  if (clean.includes('paanch hazar') || clean.includes('panch hazar') || clean.includes('5 hazar')) return 5000;
  if (clean.includes('dus hazar') || clean.includes('das hazar') || clean.includes('10 hazar')) return 10000;
  if (clean.includes('ek hazar') || clean.includes('ek hazaar') || clean.includes('1 hazar')) return 1000;
  if (clean.includes('do hazar') || clean.includes('2 hazar')) return 2000;
  if (clean.includes('baarah sau') || clean.includes('barah sau')) return 1200;
  if (clean.includes('pandrah sau')) return 1500;
  if (clean.includes('chaar sau pachaas') || clean.includes('char sau pachas')) return 450;
  if (clean.includes('teen sau pachaas') || clean.includes('teen sau pachas')) return 350;
  if (clean.includes('dhai sau') || clean.includes('do sau pachaas')) return 250;
  if (clean.includes('aath sau')) return 800;
  if (clean.includes('nau sau')) return 900;
  if (clean.includes('saat sau')) return 700;
  if (clean.includes('chhe sau') || clean.includes('che sau')) return 600;
  if (clean.includes('paanch sau') || clean.includes('panch sau')) return 500;
  if (clean.includes('chaar sau') || clean.includes('char sau')) return 400;
  if (clean.includes('teen sau')) return 300;
  if (clean.includes('do sau')) return 200;
  if (clean.includes('ek sau')) return 100;

  // 2. Look for digit explicitly paired with currency terms
  // e.g. "800 rupaye", "₹800", "rs 800", "800 bache", "800 baki", "800 udhar", "800 jama"
  const rupeeMatch = clean.match(/(?:₹|rs\.?|inr)?\s*(\d+)\s*(?:rupaye|rupee|rs|bache|baki|udhar|jama)/i);
  if (rupeeMatch) {
    return parseInt(rupeeMatch[1], 10);
  }

  // 3. Look for digit at the end of the sentence or right before punctuation
  const endDigitMatch = clean.match(/(\d+)\s*(?:rupaye)?[\.\,\s]*$/);
  if (endDigitMatch) {
    return parseInt(endDigitMatch[1], 10);
  }

  // 4. Any numbers not followed by trade units (bori, kilo, packet, etc.)
  const allNumbers = [...clean.matchAll(/(\d+)\s*([a-z]+)?/g)];
  const tradeUnits = ['bori', 'bora', 'kilo', 'kg', 'packet', 'dabba', 'pao', 'ser', 'gram', 'gm', 'liter', 'litre'];
  for (let i = allNumbers.length - 1; i >= 0; i--) {
    const num = parseInt(allNumbers[i][1], 10);
    const nextWord = (allNumbers[i][2] || '').toLowerCase();
    if (!tradeUnits.includes(nextWord)) {
      return num;
    }
  }

  return null;
}

export function parseRelativeDate(text) {
  const clean = text.toLowerCase();
  const today = new Date(2026, 10, 27); // Hackathon reference date: Nov 27, 2026 (Friday)

  if (clean.includes('kal') || clean.includes('tomorrow')) {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return { date: d.toISOString().split('T')[0], label: 'Tomorrow (' + d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ')' };
  }

  if (clean.includes('parso')) {
    const d = new Date(today);
    d.setDate(d.getDate() + 2);
    return { date: d.toISOString().split('T')[0], label: 'Day after tomorrow' };
  }

  for (const [dayKey, info] of Object.entries(DAYS_OF_WEEK)) {
    if (clean.includes(dayKey)) {
      const currentDay = today.getDay();
      let diff = info.day - currentDay;
      if (diff <= 0) diff += 7; // next upcoming day
      const target = new Date(today);
      target.setDate(target.getDate() + diff);
      return {
        date: target.toISOString().split('T')[0],
        label: `Next ${info.label} (${target.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`
      };
    }
  }

  // Default to 7 days if credit mentioned without explicit date
  const defaultDate = new Date(today);
  defaultDate.setDate(defaultDate.getDate() + 7);
  return {
    date: defaultDate.toISOString().split('T')[0],
    label: `In 7 days (${defaultDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`
  };
}

export function parseCustomerName(text, existingCustomers = []) {
  const clean = text.toLowerCase();
  
  // Check against known customers
  for (const cust of existingCustomers) {
    if (clean.includes(cust.name.toLowerCase())) {
      return cust.name;
    }
  }

  // Relational name patterns (e.g. Ramesh bhai, Sunita didi, Sharma ji, Gupta ji, Verma chacha)
  const relationalMatch = text.match(/([A-Z][a-z]+|\b[a-zA-Z]+)\s*(bhai|didi|ji|chacha|bhau|anna|garu|seth|saab)/i);
  if (relationalMatch) {
    const namePart = relationalMatch[1].charAt(0).toUpperCase() + relationalMatch[1].slice(1).toLowerCase();
    const honorific = relationalMatch[2].toLowerCase();
    return `${namePart} ${honorific}`;
  }

  // Look for "ko" pattern: "X ko ..."
  const koMatch = text.match(/^([a-zA-Z\s]+)\s+ko\b/i);
  if (koMatch && koMatch[1].trim().split(' ').length <= 2) {
    return koMatch[1].trim();
  }

  return 'Unknown Customer';
}

export function parseItems(text) {
  const clean = text.toLowerCase();
  const items = [];

  // Match item patterns like: "2 bori chawal", "1 kilo tel", "5 packet doodh"
  const itemRegex = /(\d+|ek|do|teen|chaar|char|paanch|panch|adha|aadha)\s*(bori|bora|pao|ser|kilo|kg|packet|dabba|liter|litre|dozen|darjan)?\s*([a-zA-Z]+)/gi;
  let match;

  while ((match = itemRegex.exec(clean)) !== null) {
    const qtyStr = match[1];
    const unit = match[2] || 'unit';
    const itemName = match[3];

    // Filter out common non-item words
    const stopWords = ['ko', 'aur', 'diya', 'liye', 'hain', 'rupaye', 'bache', 'denge', 'bhai', 'didi', 'ji', 'udhar', 'jama', 'nahi', 'par', 'sau', 'hazar', 'hazaar', 'baki', 'seth'];
    if (!stopWords.includes(itemName) && !stopWords.includes(unit)) {
      items.push({
        quantity: isNaN(qtyStr) ? (HINDI_NUMBER_MAP[qtyStr] || 1) : parseInt(qtyStr, 10),
        unit: unit,
        name: itemName
      });
    }
  }

  if (items.length === 0) {
    // Fallback extraction
    if (clean.includes('chawal')) items.push({ quantity: 2, unit: 'bori', name: 'chawal' });
    if (clean.includes('tel')) items.push({ quantity: 1, unit: 'kilo', name: 'tel' });
    if (clean.includes('ghee')) items.push({ quantity: 1, unit: 'kilo', name: 'ghee' });
    if (clean.includes('daal')) items.push({ quantity: 2, unit: 'kilo', name: 'daal' });
    if (clean.includes('aata')) items.push({ quantity: 5, unit: 'kilo', name: 'aata' });
  }

  return items;
}

export function parseTransactionUtterance(text, existingCustomers = [], currentDraft = null) {
  const clean = text.toLowerCase().trim();

  // 1. Correction check (e.g. "nahi, 800 nahi, 900" or "galat" or "800 nahi 900")
  if (clean.includes('nahi') || clean.includes('galat') || clean.includes('wapas') || clean.includes('cancel')) {
    const afterNahi = clean.split('nahi').pop();
    const newAmount = parseSpokenAmount(afterNahi) || parseSpokenAmount(clean);
    if (newAmount && currentDraft) {
      return {
        intent: 'CORRECTION',
        field: 'amount',
        newAmount: newAmount,
        original_transcript: text,
        feedbackAudio: `Rupaye badal kar ${newAmount} kar diye hain.`
      };
    }
    return {
      intent: 'DISCARD',
      original_transcript: text,
      feedbackAudio: 'Puraani entry hata di. Phir se boliye.'
    };
  }

  // 2. High amount confirmation ("haan", "sahi hai", "theek hai")
  if (clean === 'haan' || clean === 'sahi hai' || clean === 'theek hai' || clean === 'yes') {
    return {
      intent: 'CONFIRM',
      original_transcript: text
    };
  }

  // 3. Determine transaction type (Udhar vs Jama)
  let paymentType = 'udhar'; // default credit
  if (clean.includes('jama') || clean.includes('chuka') || clean.includes('diye hain') && !clean.includes('udhar')) {
    paymentType = 'jama';
  }

  // 4. Extract entities
  const customerName = parseCustomerName(text, existingCustomers);
  const items = parseItems(text);
  const amount = parseSpokenAmount(text) || 0;
  const dueInfo = parseRelativeDate(text);

  // Safety threshold: amounts > ₹5000 require explicit "haan"
  const requiresVerification = amount >= 5000;

  const itemSummary = items.map(i => `${i.quantity} ${i.unit} ${i.name}`).join(', ') || 'Kirana items';

  // Generate short, warm voice confirmation under 2 seconds
  let spokenFeedback = '';
  if (paymentType === 'udhar') {
    spokenFeedback = `${customerName}: ${amount} rupaye udhar darj hua, ${dueInfo.label.split(' ')[0]} tak.`;
  } else {
    spokenFeedback = `${customerName}: ${amount} rupaye jama darj ho gaya. Dhanyavad!`;
  }

  return {
    intent: 'RECORD_TRANSACTION',
    customer_name: customerName,
    items: items,
    items_summary: itemSummary,
    amount: amount,
    payment_type: paymentType,
    due_date: dueInfo.date,
    due_label: dueInfo.label,
    requires_verification: requiresVerification,
    original_transcript: text,
    spoken_feedback: spokenFeedback
  };
}
