export const initialCustomers = [
  {
    id: 'cust-1',
    name: 'Ramesh bhai',
    phone: '9876543210',
    totalOwed: 800,
    dueDate: '2026-11-30', // Next Monday
    dueDateLabel: 'Next Monday (30 Nov)',
    lastItems: ['2 bori chawal', '1 kilo tel'],
    lastTransaction: '₹800 udhar',
    history: [
      { id: 'tx-1', type: 'udhar', amount: 800, date: '2026-11-27', items: '2 bori chawal, 1 kilo tel', due: '2026-11-30' }
    ]
  },
  {
    id: 'cust-2',
    name: 'Sharma ji',
    phone: '9898989898',
    totalOwed: 1200,
    dueDate: '2026-12-01',
    dueDateLabel: 'Tuesday (1 Dec)',
    lastItems: ['1 kilo ghee', '2 kilo daal'],
    lastTransaction: '₹1,200 udhar',
    history: [
      { id: 'tx-2', type: 'udhar', amount: 1200, date: '2026-11-26', items: '1 kilo ghee, 2 kilo daal', due: '2026-12-01' }
    ]
  },
  {
    id: 'cust-3',
    name: 'Sunita didi',
    phone: '9812345678',
    totalOwed: 0,
    dueDate: null,
    dueDateLabel: 'Paid / Clear',
    lastItems: ['5 kilo aashirvaad aata'],
    lastTransaction: '₹350 jama (cleared)',
    history: [
      { id: 'tx-3', type: 'jama', amount: 350, date: '2026-11-25', items: 'Payment cleared' }
    ]
  },
  {
    id: 'cust-4',
    name: 'Rakesh bhai',
    phone: '9765432109',
    totalOwed: 350,
    dueDate: '2026-12-03',
    dueDateLabel: 'Thursday (3 Dec)',
    lastItems: ['1 dabba chai patti', '2 packet biscuit'],
    lastTransaction: '₹350 udhar',
    history: [
      { id: 'tx-4', type: 'udhar', amount: 350, date: '2026-11-26', items: 'chai patti, biscuit', due: '2026-12-03' }
    ]
  }
];

export const sampleVoiceInputs = [
  {
    id: 'sample-1',
    label: 'Standard Credit (Udhar)',
    hindi: 'Ramesh bhai ko 2 bori chawal aur 1 kilo tel udhar diya, aath sau rupaye bache hain, Somwar ko denge.',
    description: 'Ramesh bhai: ₹800 credit, due Monday'
  },
  {
    id: 'sample-2',
    label: 'Payment Clear (Jama)',
    hindi: 'Sunita didi ne teen sau pachas rupaye jama kiye.',
    description: 'Sunita didi: ₹350 payment received'
  },
  {
    id: 'sample-3',
    label: 'Trade Units (Bori, Dabba)',
    hindi: 'Sharma ji ko 1 kilo ghee aur 2 packet doodh udhar, baarah sau rupaye baki hain.',
    description: 'Sharma ji: ₹1,200 credit'
  },
  {
    id: 'sample-4',
    label: 'Voice Correction',
    hindi: 'nahi, 800 nahi, 900 rupaye.',
    description: 'Updates active amount from 800 to 900'
  }
];
