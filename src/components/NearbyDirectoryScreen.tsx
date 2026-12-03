import React, { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Crown,
  MapPin,
  PhoneCall,
  Search,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import { INDIA_PARTNER_CENTERS, NATIONAL_HELPLINES } from '../../shared/regions';

interface NearbyDirectoryScreenProps {
  onOpenPlusModal: (initialTab: 'plus' | 'call') => void;
}

const CITY_FILTERS = [
  'All Cities',
  'Ranchi',
  'Giridih',
  'Delhi NCR',
  'Mumbai',
  'Bengaluru',
  'Kolkata',
  'Chennai',
  'Lucknow',
] as const;

export const NearbyDirectoryScreen: React.FC<NearbyDirectoryScreenProps> = ({
  onOpenPlusModal,
}) => {
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [query, setQuery] = useState<string>('');
  const [bookedIds, setBookedIds] = useState<Record<string, 'appointment' | 'info'>>({});

  const filteredCenters = useMemo(() => {
    return INDIA_PARTNER_CENTERS.filter((center) => {
      const cityMatch = selectedCity === 'All Cities' || center.city === selectedCity;
      const q = query.trim().toLowerCase();
      const searchMatch =
        !q ||
        center.name.toLowerCase().includes(q) ||
        center.city.toLowerCase().includes(q) ||
        center.state.toLowerCase().includes(q) ||
        center.services.some((s) => s.toLowerCase().includes(q));
      return cityMatch && searchMatch;
    });
  }, [selectedCity, query]);

  const handleAction = (id: string, kind: 'appointment' | 'info') => {
    setBookedIds((prev) => ({ ...prev, [id]: kind }));
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Banner + Quick Filters */}
      <section className="clinic-card p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] text-xs font-semibold">
              <MapPin className="w-3.5 h-3.5" />
              All-India Directory & Care Access
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] mt-2">
              Nearby Partner Centers & Community Workers
            </h1>
            <p className="text-sm text-[#52635e] mt-1">
              Find verified diagnostic centers, community clinics, and toll-free care support across Indian cities and districts.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
          <div className="sm:col-span-5">
            <select
              aria-label="Filter by Indian city or state"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#dce5df] bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#059669] cursor-pointer"
            >
              {CITY_FILTERS.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-7 relative">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search center, test (Malaria, CBC), or state..."
              className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl border border-[#dce5df] bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#059669]"
            />
          </div>
        </div>
      </section>

      {/* Expert Call (Rs 99) + Aarogya Mitra Plus (Rs 49/mo) Highlight Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="clinic-card p-5 border-[#a7f3d0] bg-gradient-to-br from-[#ecfdf5] to-white flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#a7f3d0] text-[#059669] text-xs font-semibold">
              <Video className="w-3.5 h-3.5" />
              1-on-1 Live Guidance
            </span>
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              Book 1-on-1 Expert Call (Rs 99 / 10 mins)
            </h2>
            <p className="text-xs sm:text-sm text-[#41534e]">
              Speak directly with a verified primary care nurse or doctor in Hindi, English, or regional languages to review your symptom handoff summary.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenPlusModal('call')}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Book 10-Min Call (Rs 99)</span>
          </button>
        </div>

        <div className="clinic-card p-5 border-[#fde68a] bg-gradient-to-br from-[#fffbeb] to-white flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#fde68a] text-[#D97706] text-xs font-semibold">
              <Crown className="w-3.5 h-3.5" />
              Aarogya Mitra Plus
            </span>
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              Family Care Plan (Rs 49 / month)
            </h2>
            <div className="flex flex-wrap gap-3 text-xs text-[#41534e] pt-1">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#D97706]" />
                Up to 6 family profiles
              </span>
              <span className="inline-flex items-center gap-1">
                <Bell className="w-3.5 h-3.5 text-[#D97706]" />
                Daily check-in & follow-up reminders
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenPlusModal('plus')}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1e293b] text-white text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Explore Plus Plan (Rs 49/mo)</span>
          </button>
        </div>
      </section>

      {/* Partner Centers Grid */}
      <section className="space-y-3">
        <h2 className="font-display text-xl text-[#0F172A]">
          Verified Partner Centers ({filteredCenters.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCenters.map((center) => {
            const actionState = bookedIds[center.id];
            return (
              <div
                key={center.id}
                className="clinic-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono-tech text-[#059669] font-semibold">
                        {center.city} • {center.state}
                      </span>
                      <h3 className="font-semibold text-base text-[#0F172A] mt-0.5">
                        {center.name}
                      </h3>
                      <p className="text-xs text-[#52635e] flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3.5 h-3.5" />
                        {center.type}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#41534e]">{center.address}</p>
                  <p className="text-xs text-[#52635e] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#059669]" />
                    {center.hours}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {center.services.map((svc) => (
                      <span
                        key={svc}
                        className="px-2.5 py-0.5 rounded-full bg-[#f1f8f5] text-[#059669] border border-[#ccebd9] text-[11px]"
                      >
                        {svc}
                      </span>
                    ))}
                  </div>
                </div>

                {actionState ? (
                  <div className="rounded-xl bg-[#ecfdf5] border border-[#a7f3d0] px-3.5 py-2.5 text-xs font-medium text-[#065f46] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#059669]" />
                    <span>
                      {actionState === 'appointment'
                        ? `Appointment slot request logged for ${center.name}. Keep your ASHA handoff summary ready.`
                        : `Clinic timings & lab prep details requested for ${center.name}.`}
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleAction(center.id, 'appointment')}
                      className="min-h-[48px] px-3 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Book Appointment
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(center.id, 'info')}
                      className="min-h-[48px] px-3 py-2 rounded-xl border border-[#dce5df] hover:border-[#059669] bg-white text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Request Info
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Free Government Toll-Free Directory Reminder */}
      <section className="rounded-2xl border border-[#dce5df] bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
          <PhoneCall className="w-4 h-4 text-[#DC2626]" />
          <span>Always Free Government Health & Emergency Helplines</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {NATIONAL_HELPLINES.map((line) => (
            <a
              key={line.number}
              href={`tel:${line.number}`}
              className="rounded-xl border border-[#dce5df] hover:border-[#059669] p-3 text-center transition-colors"
            >
              <div className="font-mono-tech text-base font-bold text-[#059669]">
                {line.number}
              </div>
              <div className="text-[11px] text-[#52635e] mt-0.5 line-clamp-2">
                {line.titleEn}
              </div>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
};
