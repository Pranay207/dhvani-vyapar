import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Volume2, Clock, AlertTriangle, ArrowRight } from 'lucide-react';

export default function ConfirmationCard({ draft, onConfirm, onDiscard, onReplayAudio, onUpdateAmount }) {
  const [countdown, setCountdown] = useState(5);
  const [isEditing, setIsEditing] = useState(false);
  const [editAmount, setEditAmount] = useState(draft?.amount || 0);

  useEffect(() => {
    if (!draft || draft.requires_verification || isEditing) return;

    setCountdown(5);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onConfirm(draft);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [draft, isEditing]);

  if (!draft) return null;

  const isUdhar = draft.payment_type === 'udhar';

  return (
    <div className="w-full max-w-lg mx-auto my-4 p-5 rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-amber-500/50 shadow-2xl shadow-amber-500/10">
      {/* Header Badge */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-700/60">
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 text-xs font-bold uppercase rounded-md tracking-wider ${
            isUdhar ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
          }`}>
            {isUdhar ? 'Credit Entry (उधार)' : 'Payment Received (जमा)'}
          </span>
          {draft.requires_verification && (
            <span className="flex items-center gap-1 px-2 py-0.5 text-xs bg-red-500/20 text-red-300 rounded border border-red-500/30">
              <AlertTriangle className="w-3 h-3" /> High Value
            </span>
          )}
        </div>
        
        {!draft.requires_verification && !isEditing && (
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-medium">
            <Clock className="w-3.5 h-3.5 animate-spin" />
            <span>Auto-saving in {countdown}s</span>
          </div>
        )}
      </div>

      {/* Main Details */}
      <div className="py-4 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Customer</p>
            <h3 className="text-xl font-bold text-white tracking-wide">{draft.customer_name}</h3>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 uppercase font-semibold">Amount</p>
            {isEditing ? (
              <div className="flex items-center gap-1 mt-1">
                <span className="text-lg font-bold text-amber-400">₹</span>
                <input
                  type="number"
                  value={editAmount}
                  onChange={(e) => setEditAmount(Number(e.target.value))}
                  className="w-24 px-2 py-1 text-lg font-bold bg-slate-950 border border-amber-500 rounded text-white text-right"
                  autoFocus
                />
              </div>
            ) : (
              <p className={`text-2xl font-black ${isUdhar ? 'text-amber-400' : 'text-emerald-400'}`}>
                ₹{draft.amount.toLocaleString('en-IN')}
              </p>
            )}
          </div>
        </div>

        {/* Items Summary */}
        <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
          <p className="text-xs text-slate-400 mb-1 font-medium">Recorded Items & Units:</p>
          <p className="text-sm font-semibold text-slate-200">
            {draft.items_summary || 'Kirana items'}
          </p>
          {isUdhar && draft.due_label && (
            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">Promised Due Date:</span>
              <span className="text-amber-300 font-semibold">{draft.due_label}</span>
            </div>
          )}
        </div>

        {/* Spoken Feedback Pill */}
        <div className="flex items-center justify-between p-2.5 bg-slate-800/50 rounded-lg text-xs text-slate-300">
          <span className="italic truncate pr-2">"{draft.spoken_feedback}"</span>
          <button
            onClick={() => onReplayAudio(draft.spoken_feedback)}
            className="flex items-center gap-1 text-amber-400 hover:text-amber-300 font-semibold shrink-0"
            title="Replay Audio"
          >
            <Volume2 className="w-4 h-4" /> Listen
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-700/60">
        <button
          onClick={onDiscard}
          className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition"
        >
          <XCircle className="w-4 h-4 text-red-400" /> Cancel (गलत)
        </button>

        {isEditing ? (
          <button
            onClick={() => {
              onUpdateAmount(editAmount);
              setIsEditing(false);
            }}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition"
          >
            Update ₹{editAmount}
          </button>
        ) : (
          <button
            onClick={() => onConfirm(draft)}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition"
          >
            <CheckCircle2 className="w-4 h-4" /> Confirm & Save
          </button>
        )}
      </div>

      {!isEditing && (
        <div className="mt-2 text-center">
          <button
            onClick={() => setIsEditing(true)}
            className="text-xs text-slate-400 hover:text-amber-300 underline"
          >
            Need to edit amount manually? Click here
          </button>
        </div>
      )}
    </div>
  );
}
