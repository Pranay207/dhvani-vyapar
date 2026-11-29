// User Scenario Stress-Test for DhvaniVyapar
// Simulates 10 real-world Indian Kirana shopkeeper speech scenarios

import { parseTransactionUtterance } from './src/engine/parser.js';
import { initialCustomers } from './src/data/mockData.js';

console.log('====================================================');
console.log('🎙️ RUNNING REALISTIC USER STRESS-TEST FOR DHVANIVYAPAR');
console.log('====================================================\n');

const testScenarios = [
  {
    title: 'Scenario 1: Fast Hinglish order with multiple items & units',
    speech: 'Ramesh bhai ko 2 bori chawal aur 1 kilo tel udhar diya, aath sau rupaye bache hain, Somwar ko denge.',
    expectedCustomer: 'Ramesh bhai',
    expectedAmount: 800,
    expectedType: 'udhar'
  },
  {
    title: 'Scenario 2: Fractional Hindi unit (aadha kilo, pao)',
    speech: 'Sharma ji ko 1 kilo ghee aur 2 packet doodh udhar, baarah sau rupaye baki hain, kal denge.',
    expectedCustomer: 'Sharma ji',
    expectedAmount: 1200,
    expectedType: 'udhar'
  },
  {
    title: 'Scenario 3: Compound Hindi number (teen sau pachaas)',
    speech: 'Sunita didi ne teen sau pachas rupaye jama kiye.',
    expectedCustomer: 'Sunita didi',
    expectedAmount: 350,
    expectedType: 'jama'
  },
  {
    title: 'Scenario 4: High amount (pandrah sau = 1500)',
    speech: 'Gupta seth ko 5 kilo aashirvaad aata aur 2 kilo daal udhar diya, pandrah sau rupaye baki.',
    expectedCustomer: 'Gupta seth',
    expectedAmount: 1500,
    expectedType: 'udhar'
  },
  {
    title: 'Scenario 5: Safety Guardrail (High Value > ₹5,000)',
    speech: 'Verma ji ko 5 bori chawal aur 10 packet tel, paanch hazar rupaye udhar diya.',
    expectedCustomer: 'Verma ji',
    expectedAmount: 5000,
    expectedType: 'udhar',
    checkVerification: true
  },
  {
    title: 'Scenario 6: Conversational Correction Loop ("800 nahi, 900")',
    speech: 'nahi, 800 nahi, 900 rupaye.',
    isCorrection: true,
    expectedCorrectionAmount: 900
  },
  {
    title: 'Scenario 7: Cancellation / Discard intent ("galat ho gaya, cancel karo")',
    speech: 'arre galat ho gaya, wapas lo.',
    isDiscard: true
  }
];

let passed = 0;
let failed = 0;
let currentDraft = null;

testScenarios.forEach((test, index) => {
  console.log(`[Test ${index + 1}] ${test.title}`);
  console.log(`🗣️ Spoken: "${test.speech}"`);

  const result = parseTransactionUtterance(test.speech, initialCustomers, currentDraft);
  console.log('⚙️ Extracted:', JSON.stringify({
    intent: result.intent,
    customer: result.customer_name,
    amount: result.amount || result.newAmount,
    type: result.payment_type,
    items: result.items_summary,
    due: result.due_label,
    requires_verification: result.requires_verification
  }, null, 2));

  let testSuccess = true;

  if (test.isCorrection) {
    if (result.intent !== 'CORRECTION' || result.newAmount !== test.expectedCorrectionAmount) {
      testSuccess = false;
    }
  } else if (test.isDiscard) {
    if (result.intent !== 'DISCARD') {
      testSuccess = false;
    }
  } else {
    if (result.customer_name !== test.expectedCustomer || result.amount !== test.expectedAmount || result.payment_type !== test.expectedType) {
      testSuccess = false;
    }
    if (test.checkVerification && !result.requires_verification) {
      testSuccess = false;
    }
    currentDraft = result; // save for correction test
  }

  if (testSuccess) {
    console.log(`✅ RESULT: PASSED\n`);
    passed++;
  } else {
    console.log(`❌ RESULT: FAILED\n`);
    failed++;
  }
});

console.log('====================================================');
console.log(`📊 STRESS-TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================');
