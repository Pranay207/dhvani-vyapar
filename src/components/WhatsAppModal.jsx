import React from 'react';
import { MessageSquare, Volume2, X, ExternalLink, ShieldCheck } from 'lucide-react';

export default function WhatsAppModal({ customer, storeName = 'Gupta Kirana Store', onClose, onPlayAudio }) {
  if (!customer) return null;

  const dueText = customer.dueDateLabel ? customer.dueDateLabel : 'Somwar ko';
  const upiLink = `upi://pay?pa=guptakirana@upi&pn=GuptaKirana&am=${customer.totalOwed}&cu=INR`;
  const message = `Namaste ${customer.name}, aapke kirana khate me ₹${customer.totalOwed.toLocaleString('en-IN')} ${dueText} baaki hain. Kripya samay par bhej dein.\n\n📱 GPay / PhonePe / Paytm se turant chukta karne ke liye yahan tap karein:\n${upiLink}\n\nDhanyavad! - ${storeName}`;
  const whatsappUrl = `https://wa.me/91${customer.phone}?text=${encodeURIComponent(message)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-emerald-700 px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-200" />
            <div>
              <h3 className="font-bold text-base">WhatsApp Recovery Reminder</h3>
              <p className="text-xs text-emerald-100">Zero-awkwardness collection</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-emerald-600 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* WhatsApp Chat Simulation */}
        <div className="p-5 bg-slate-950/80">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
            <span className="font-semibold text-slate-300">Recipient:</span>
            <span>{customer.name} (+91 {customer.phone})</span>
          </div>

          <div className="p-4 bg-emerald-950/50 border border-emerald-500/30 rounded-2xl text-slate-200 text-sm leading-relaxed relative">
            <p className="font-medium text-emerald-300 mb-1 flex items-center gap-1.5 text-xs">
              <ShieldCheck className="w-4 h-4" /> Polite Vernacular Voice/Text Note:
            </p>
            "{message}"
            <div className="mt-2 text-right">
              <span className="text-[10px] text-slate-400">Automated by DhvaniVyapar</span>
            </div>
          </div>

          {/* Audio Preview */}
          <div className="mt-4 flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-amber-400" />
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-200">Hear Audio Message</p>
                <p className="text-[10px] text-slate-400">Play spoken Hindi reminder</p>
              </div>
            </div>
            <button
              onClick={() => onPlayAudio(message)}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold rounded-lg border border-amber-500/40 transition"
            >
              Play Audio
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition"
          >
            Cancel
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-[2] flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition"
          >
            Open in WhatsApp <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
