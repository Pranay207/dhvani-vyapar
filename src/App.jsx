import React, { useState, useEffect } from 'react';
import { 
  Mic, MicOff, Volume2, MessageSquare, Download, CheckCircle2, 
  RotateCcw, Sparkles, TrendingUp, Users, Calendar, AlertCircle, ShoppingBag 
} from 'lucide-react';
import { initialCustomers, sampleVoiceInputs } from './data/mockData';
import { speechEngine } from './engine/speech';
import { parseTransactionUtterance } from './engine/parser';
import AudioWave from './components/AudioWave';
import ConfirmationCard from './components/ConfirmationCard';
import WhatsAppModal from './components/WhatsAppModal';

export default function App() {
  const [customers, setCustomers] = useState(() => {
    const saved = localStorage.getItem('dv_customers');
    return saved ? JSON.parse(saved) : initialCustomers;
  });

  const [language, setLanguage] = useState('hi-IN');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [currentDraft, setCurrentDraft] = useState(null);
  const [selectedCustomerForWhatsApp, setSelectedCustomerForWhatsApp] = useState(null);
  const [todayRecovered, setTodayRecovered] = useState(350);
  const [feedbackBanner, setFeedbackBanner] = useState(null);
  const [filterTab, setFilterTab] = useState('all'); // all, udhar, jama

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('dv_customers', JSON.stringify(customers));
  }, [customers]);

  // Handle Speech Recognition Setup
  const toggleListening = () => {
    if (isListening) {
      speechEngine.stopListening();
      setIsListening(false);
    } else {
      setTranscript('');
      setFeedbackBanner(null);
      speechEngine.setLanguage(language);
      speechEngine.startListening(
        (result) => {
          const currentText = result.final || result.interim;
          setTranscript(currentText);

          if (result.final) {
            handleSpeechInput(result.final);
          }
        },
        (status) => {
          setIsListening(status === 'listening');
        },
        (error) => {
          console.warn('Speech error:', error);
          setIsListening(false);
          setFeedbackBanner({
            type: 'error',
            message: 'Awaaz saaf nahi aayi, phir se boliye (Could not capture audio)'
          });
        }
      );
    }
  };

  // Process Utterance (from live mic or test chip)
  const handleSpeechInput = (spokenText) => {
    if (!spokenText.trim()) return;

    setTranscript(spokenText);
    const parsed = parseTransactionUtterance(spokenText, customers, currentDraft);

    if (parsed.intent === 'DISCARD') {
      setCurrentDraft(null);
      setFeedbackBanner({ type: 'warning', message: parsed.feedbackAudio });
      speechEngine.speak(parsed.feedbackAudio, language);
      return;
    }

    if (parsed.intent === 'CORRECTION') {
      if (currentDraft) {
        const updated = {
          ...currentDraft,
          amount: parsed.newAmount,
          spoken_feedback: `${currentDraft.customer_name}: ₹${parsed.newAmount} udhar update ho gaya.`
        };
        setCurrentDraft(updated);
        speechEngine.speak(parsed.feedbackAudio, language);
        setFeedbackBanner({ type: 'info', message: parsed.feedbackAudio });
      }
      return;
    }

    if (parsed.intent === 'CONFIRM') {
      if (currentDraft) {
        confirmAndSave(currentDraft);
      }
      return;
    }

    if (parsed.intent === 'RECORD_TRANSACTION') {
      setCurrentDraft(parsed);
      speechEngine.speak(parsed.spoken_feedback, language);
      setFeedbackBanner({
        type: 'success',
        message: `Parsed: ${parsed.customer_name} | ₹${parsed.amount} ${parsed.payment_type}`
      });
    }
  };

  // Confirm & Save into Ledger
  const confirmAndSave = (draft) => {
    if (!draft) return;

    setCustomers((prevCustomers) => {
      const existingIndex = prevCustomers.findIndex(
        (c) => c.name.toLowerCase() === draft.customer_name.toLowerCase()
      );

      const isUdhar = draft.payment_type === 'udhar';
      const itemsList = draft.items.map((i) => `${i.quantity} ${i.unit} ${i.name}`);

      if (existingIndex >= 0) {
        const updated = [...prevCustomers];
        const cust = updated[existingIndex];
        const newTotal = isUdhar 
          ? cust.totalOwed + draft.amount 
          : Math.max(0, cust.totalOwed - draft.amount);

        updated[existingIndex] = {
          ...cust,
          totalOwed: newTotal,
          dueDate: isUdhar ? draft.due_date : cust.dueDate,
          dueDateLabel: isUdhar ? draft.due_label : (newTotal === 0 ? 'Paid / Clear' : cust.dueDateLabel),
          lastItems: itemsList.length ? itemsList : cust.lastItems,
          lastTransaction: `₹${draft.amount} ${draft.payment_type}`,
          history: [
            {
              id: `tx-${Date.now()}`,
              type: draft.payment_type,
              amount: draft.amount,
              date: new Date().toISOString().split('T')[0],
              items: draft.items_summary,
              due: draft.due_date
            },
            ...cust.history
          ]
        };

        if (!isUdhar) {
          setTodayRecovered((prev) => prev + draft.amount);
        }

        return updated.sort((a, b) => b.totalOwed - a.totalOwed);
      } else {
        // Create new customer
        const newCust = {
          id: `cust-${Date.now()}`,
          name: draft.customer_name,
          phone: '9800000000',
          totalOwed: isUdhar ? draft.amount : 0,
          dueDate: isUdhar ? draft.due_date : null,
          dueDateLabel: isUdhar ? draft.due_label : 'Paid / Clear',
          lastItems: itemsList,
          lastTransaction: `₹${draft.amount} ${draft.payment_type}`,
          history: [
            {
              id: `tx-${Date.now()}`,
              type: draft.payment_type,
              amount: draft.amount,
              date: new Date().toISOString().split('T')[0],
              items: draft.items_summary,
              due: draft.due_date
            }
          ]
        };

        return [newCust, ...prevCustomers].sort((a, b) => b.totalOwed - a.totalOwed);
      }
    });

    setCurrentDraft(null);
    setTranscript('');
    setFeedbackBanner({
      type: 'success',
      message: `Saved to Khata: ${draft.customer_name} (₹${draft.amount})`
    });
  };

  // CSV Export for night reconciliation
  const exportCSV = () => {
    let csv = 'Customer Name,Phone,Total Owed (Rs),Due Date,Last Items,Last Transaction\n';
    customers.forEach((c) => {
      csv += `"${c.name}","${c.phone}",${c.totalOwed},"${c.dueDateLabel || 'Clear'}","${c.lastItems.join('; ')}","${c.lastTransaction}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `DhvaniVyapar_Khata_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Stats
  const totalOutstanding = customers.reduce((sum, c) => sum + c.totalOwed, 0);
  const totalCustomersWithDue = customers.filter((c) => c.totalOwed > 0).length;

  const filteredCustomers = customers.filter((c) => {
    if (filterTab === 'udhar') return c.totalOwed > 0;
    if (filterTab === 'jama') return c.totalOwed === 0;
    return true;
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-20">
      {/* Top Header */}
      <header className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-amber-500 rounded-xl text-slate-950 font-black text-xl shadow-lg shadow-amber-500/20">
              ध्वनि
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-1.5">
                DhvaniVyapar
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded border border-emerald-500/30">
                  Voice OS
                </span>
              </h1>
              <p className="text-xs text-slate-400">Gupta Kirana & General Store</p>
            </div>
          </div>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs">
          <button
            onClick={() => { setLanguage('hi-IN'); speechEngine.setLanguage('hi-IN'); }}
            className={`px-2.5 py-1 rounded-lg font-bold transition ${
              language === 'hi-IN' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            हिन्दी
          </button>
          <button
            onClick={() => { setLanguage('en-IN'); speechEngine.setLanguage('en-IN'); }}
            className={`px-2.5 py-1 rounded-lg font-bold transition ${
              language === 'en-IN' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            English
          </button>
          <button
            onClick={() => { setLanguage('te-IN'); speechEngine.setLanguage('te-IN'); }}
            className={`px-2.5 py-1 rounded-lg font-bold transition ${
              language === 'te-IN' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            తెలుగు
          </button>
        </div>
      </header>

      {/* Main Metric Cards */}
      <div className="grid grid-cols-2 gap-3 my-4">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Outstanding Udhaar</span>
            <AlertCircle className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 mt-1">₹{totalOutstanding.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{totalCustomersWithDue} accounts pending</p>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Today's Recovered</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-1">₹{todayRecovered.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-emerald-500/80 mt-0.5">+₹350 via WhatsApp voice notes</p>
        </div>
      </div>

      {/* Primary Voice Action Center */}
      <div className="my-6 p-6 rounded-3xl bg-gradient-to-b from-slate-800/80 via-slate-900 to-slate-950 border border-slate-700/60 shadow-2xl text-center relative overflow-hidden">
        <div className={`absolute top-3 right-4 flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border transition-all ${
          isListening 
            ? 'text-red-300 bg-red-950/80 border-red-500/40 animate-pulse' 
            : 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30'
        }`}>
          <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-red-400' : 'bg-emerald-400'}`}></span>
          {isListening ? 'Recording • सुन रहा है' : 'Voice Ready • माइक तैयार'}
        </div>

        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          Hands-Free Voice Input
        </p>
        <h2 className="text-lg font-bold text-white mb-4">
          Bol kar Khata Likhein (Tap and speak)
        </h2>

        {/* Big Mic Button */}
        <div className="relative inline-block my-2">
          {isListening && (
            <div className="absolute inset-0 rounded-full bg-emerald-500/30 animate-ping pointer-events-none"></div>
          )}
          <button
            onClick={toggleListening}
            className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center transition-all duration-300 shadow-2xl ${
              isListening
                ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/40 scale-105'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/40 hover:scale-105'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-10 h-10 animate-pulse" />
                <span className="text-[10px] font-extrabold uppercase mt-1">Stop</span>
              </>
            ) : (
              <>
                <Mic className="w-10 h-10" />
                <span className="text-[10px] font-extrabold uppercase mt-1">Boliye</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-400 mt-3 font-medium">
          {isListening ? 'Listening continuously... Speak in Hindi/Hinglish' : 'Say "likho" or tap to record sale'}
        </p>

        {/* Waveform Animation */}
        <AudioWave isListening={isListening} transcript={transcript} />

        {/* Live Feedback Banner */}
        {feedbackBanner && (
          <div className={`mt-3 p-2.5 rounded-xl text-xs font-semibold ${
            feedbackBanner.type === 'error' ? 'bg-red-950/60 text-red-300 border border-red-500/30' :
            feedbackBanner.type === 'warning' ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30' :
            'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
          }`}>
            {feedbackBanner.message}
          </div>
        )}

        {/* Quick Test Chips for Evaluators */}
        <div className="mt-5 pt-4 border-t border-slate-800 text-left">
          <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Instant Test Chips (Click to test without microphone):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {sampleVoiceInputs.map((sample) => (
              <button
                key={sample.id}
                onClick={() => handleSpeechInput(sample.hindi)}
                className="p-2.5 text-left bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800 rounded-xl transition group"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-amber-400">
                  <span>{sample.label}</span>
                  <span className="text-[10px] text-slate-500 group-hover:text-amber-300">Test →</span>
                </div>
                <p className="text-xs text-slate-300 truncate mt-1 italic">"{sample.hindi}"</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Confirmation & Auto-Save Card */}
      {currentDraft && (
        <ConfirmationCard
          draft={currentDraft}
          onConfirm={confirmAndSave}
          onDiscard={() => {
            setCurrentDraft(null);
            speechEngine.speak('Entry hata di.', language);
          }}
          onReplayAudio={(text) => speechEngine.speak(text, language)}
          onUpdateAmount={(newAmount) => {
            setCurrentDraft({
              ...currentDraft,
              amount: newAmount,
              spoken_feedback: `${currentDraft.customer_name}: ₹${newAmount} udhar update ho gaya.`
            });
            speechEngine.speak(`Rupaye badal kar ${newAmount} kar diye.`, language);
          }}
        />
      )}

      {/* Customer Ledger Feed */}
      <div className="my-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-lg text-white">Bahi-Khata Ledger</h3>
            <span className="text-xs px-2 py-0.5 bg-slate-800 text-slate-300 rounded-full font-bold">
              {filteredCustomers.length}
            </span>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
            <button
              onClick={() => setFilterTab('all')}
              className={`px-2.5 py-1 rounded-lg ${filterTab === 'all' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilterTab('udhar')}
              className={`px-2.5 py-1 rounded-lg ${filterTab === 'udhar' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}
            >
              Udhaar
            </button>
            <button
              onClick={() => setFilterTab('jama')}
              className={`px-2.5 py-1 rounded-lg ${filterTab === 'jama' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}
            >
              Cleared
            </button>
          </div>
        </div>

        {/* Customer Cards */}
        <div className="space-y-2.5">
          {filteredCustomers.map((customer) => (
            <div
              key={customer.id}
              className="p-4 bg-slate-900/90 hover:bg-slate-900 border border-slate-800/80 rounded-2xl flex items-center justify-between transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-amber-400 text-sm">
                  {customer.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-bold text-white text-base leading-tight">{customer.name}</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    <span className="truncate max-w-[140px] sm:max-w-[200px]">
                      {customer.lastItems?.join(', ') || 'No items'}
                    </span>
                    {customer.totalOwed > 0 && customer.dueDateLabel && (
                      <span className="text-[10px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                        Due: {customer.dueDateLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Amount and WhatsApp Button */}
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className={`text-lg font-black ${customer.totalOwed > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    ₹{customer.totalOwed.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase font-bold">
                    {customer.totalOwed > 0 ? 'Baki (Due)' : 'Chukta'}
                  </p>
                </div>

                {customer.totalOwed > 0 ? (
                  <button
                    onClick={() => setSelectedCustomerForWhatsApp(customer)}
                    className="p-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 transition shadow-sm"
                    title="Send WhatsApp Reminder"
                  >
                    <MessageSquare className="w-5 h-5" />
                  </button>
                ) : (
                  <span className="p-2.5 rounded-xl bg-slate-800 text-slate-600">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500/40" />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Day-End CSV Export */}
        <div className="mt-6 flex items-center justify-between p-4 bg-slate-950/70 border border-slate-800 rounded-2xl">
          <div>
            <p className="text-sm font-bold text-white">Day-End Reconciliation</p>
            <p className="text-xs text-slate-400">Download complete ledger summary for records</p>
          </div>
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition border border-slate-700"
          >
            <Download className="w-4 h-4 text-amber-400" /> Export CSV
          </button>
        </div>
      </div>

      {/* WhatsApp Modal */}
      {selectedCustomerForWhatsApp && (
        <WhatsAppModal
          customer={selectedCustomerForWhatsApp}
          onClose={() => setSelectedCustomerForWhatsApp(null)}
          onPlayAudio={(text) => speechEngine.speak(text, language)}
        />
      )}

      {/* Footer Credentials */}
      <footer className="mt-8 text-center text-xs text-slate-500 pb-8">
        <p className="font-semibold text-slate-400">DhvaniVyapar — Hands-Free Voice Ledger for Bharat</p>
        <p className="mt-1">Built for Scaler × Wispr Flow "Build for Bharat" Hackathon</p>
        <p className="mt-1 text-[11px] text-slate-600">Zero Secret Keys • Web Speech API • SpeechSynthesis • WhatsApp DeepLink</p>
      </footer>
    </div>
  );
}
