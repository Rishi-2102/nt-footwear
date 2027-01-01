import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Database,
  Mail,
  MapPin,
  Phone,
  Radio,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { healthCheck } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';

export default function SettingsView() {
  const { user } = useAuth();
  const { connected, status: sseStatus, lastEvent } = useRealtime();
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(true);

  const checkHealth = useCallback(async () => {
    setChecking(true);
    try {
      const res = await healthCheck();
      setHealth(res);
    } catch {
      setHealth({ status: 'unreachable', database: null });
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const dbInfo = health?.database && typeof health.database === 'object' ? health.database : null;
  const dbEngineLabel = dbInfo
    ? dbInfo.engine === 'postgresql'
      ? 'PostgreSQL (Primary)'
      : 'SQLite (Automatic Fallback)'
    : typeof health?.database === 'string'
    ? health.database
    : 'Checking...';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-slate-900">Store &amp; Portal Settings</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            NT Footwear business profile, tax details, shipping rules, and live backend health status.
          </p>
        </div>
        <button
          type="button"
          onClick={checkHealth}
          disabled={checking}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Checking...' : 'Refresh System Health'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Store Identity */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Building2 className="w-5 h-5 text-[#6D28D9]" />
            <h2 className="text-base font-bold font-display text-slate-900">NT Footwear — Store Profile</h2>
          </div>

          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5 text-slate-700">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                No.10, 103/7, Sundhara Vinayagar Kovil, Near S.K. Road, Ambur - 635 802, Tirupattur District,
                Tamilnadu
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" />
              <span>+91 83006 53374</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span>ntfootwear585@gmail.com</span>
            </div>
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 block">GSTIN</span>
                <span className="font-mono font-bold text-slate-900">33CCJPT0067R1ZY</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-slate-400 block">Free Shipping Threshold</span>
                <span className="font-bold text-slate-900">₹999 (₹99 below)</span>
              </div>
            </div>
          </div>
        </section>

        {/* System Health & Staff Session */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-[#6D28D9]" />
            <h2 className="text-base font-bold font-display text-slate-900">Admin Session &amp; System Health</h2>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">Signed In Owner</p>
              <p className="text-sm font-bold text-slate-900">{user?.full_name || 'Naveen Kumar'}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#FACC15] text-[#11101D] text-xs font-extrabold uppercase">
              {user?.role || 'Owner'}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="w-5 h-5 text-emerald-600" />
                <div>
                  <p className="text-xs font-bold text-slate-900">Backend API &amp; Database</p>
                  <p className="text-xs text-slate-600">
                    Engine: <span className="font-mono font-semibold">{dbEngineLabel}</span>
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                {health?.status === 'ok' ? 'Connected' : health?.status || 'Checking'}
              </span>
            </div>
            {dbInfo?.fallback_reason && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                Fallback note: {dbInfo.fallback_reason}
              </p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Radio className={`w-5 h-5 ${connected ? 'text-emerald-600' : 'text-amber-600'}`} />
              <div>
                <p className="text-xs font-bold text-slate-900">Real-Time SSE Event Stream</p>
                <p className="text-xs text-slate-600">
                  {lastEvent?.type ? `Last event: ${lastEvent.type}` : 'Listening for live store events'}
                </p>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                connected
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {connected ? 'LIVE' : sseStatus}
            </span>
          </div>

          <div className="text-xs text-slate-500 pt-1">
            Low stock threshold triggers warning badge when total shoe pairs drop to <strong>15 or below</strong>, and
            critical alert when <strong>5 or below</strong>.
          </div>
        </section>
      </div>
    </div>
  );
}
