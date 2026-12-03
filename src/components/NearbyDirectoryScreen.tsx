import React, { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  ExternalLink,
  MapPin,
  Navigation,
  PhoneCall,
  Search,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import {
  INDIA_PARTNER_CENTERS,
  NATIONAL_HELPLINES,
  STATE_GREETINGS,
  findGreeting,
} from '../../shared/regions';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsSearchUrl,
  haversineKm,
  requestBrowserLocation,
  type Coordinates,
} from '../services/mapsService';

interface NearbyDirectoryScreenProps {
  regionId: string;
  onChangeRegion: (id: string) => void;
  onOpenPlusModal: (initialTab: 'plus' | 'call') => void;
}

type FacilitySearchType =
  | 'Government Hospital & Emergency'
  | 'Primary Health Centre (PHC / HWC)'
  | 'Blood Test & Malaria Lab'
  | 'Jan Aushadhi / Medical Store';

const FACILITY_TYPES: FacilitySearchType[] = [
  'Government Hospital & Emergency',
  'Primary Health Centre (PHC / HWC)',
  'Blood Test & Malaria Lab',
  'Jan Aushadhi / Medical Store',
];

export const NearbyDirectoryScreen: React.FC<NearbyDirectoryScreenProps> = ({
  regionId,
  onChangeRegion,
  onOpenPlusModal,
}) => {
  const activeRegion = findGreeting(regionId);
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [query, setQuery] = useState<string>('');
  const [facilityFilter, setFacilityFilter] = useState<FacilitySearchType>(FACILITY_TYPES[0]);
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [bookedIds, setBookedIds] = useState<Record<string, 'appointment' | 'info'>>({});

  const cityChoices = useMemo(() => {
    const unique = Array.from(new Set(INDIA_PARTNER_CENTERS.map((c) => c.city)));
    return ['All Cities', ...unique];
  }, []);

  const filteredCenters = useMemo(() => {
    const list = INDIA_PARTNER_CENTERS.filter((center) => {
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

    if (userCoords) {
      return [...list].sort(
        (a, b) =>
          haversineKm(userCoords, { lat: a.lat, lng: a.lng }) -
          haversineKm(userCoords, { lat: b.lat, lng: b.lng }),
      );
    }
    return list;
  }, [selectedCity, query, userCoords]);

  const mapSearchArea =
    selectedCity !== 'All Cities'
      ? `${selectedCity}, India`
      : query.trim()
        ? `${query.trim()}, India`
        : `${activeRegion.state}, India`;

  const embedMapUrl = buildGoogleMapsEmbedUrl(
    `${facilityFilter} in ${mapSearchArea}`,
    userCoords,
  );
  const externalMapSearchUrl = buildGoogleMapsSearchUrl(
    `${facilityFilter} ${userCoords ? '' : `in ${mapSearchArea}`}`.trim(),
    userCoords,
  );

  const handleUseGps = async () => {
    setGpsLoading(true);
    setGpsStatus(null);
    try {
      const coords = await requestBrowserLocation();
      setUserCoords(coords);
      setGpsStatus(`GPS locked (${coords.lat}, ${coords.lng}) — showing nearest care & Google Maps directions.`);
    } catch (err) {
      setGpsStatus(err instanceof Error ? err.message : 'Unable to fetch GPS location.');
    } finally {
      setGpsLoading(false);
    }
  };

  const handleAction = (id: string, kind: 'appointment' | 'info') => {
    setBookedIds((prev) => ({ ...prev, [id]: kind }));
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Google Maps Live Locator Section */}
      <section className="clinic-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] text-xs font-semibold">
              <MapPin className="w-3.5 h-3.5" />
              All-India Google Maps Hospital, PHC & Lab Locator
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] mt-2">
              Find Nearby Care Anywhere in India
            </h1>
            <p className="text-sm text-[#52635e] mt-1">
              Use GPS or choose any Indian state/city to view nearby government PHCs, hospitals, labs, and open turn-by-turn directions in Google Maps.
            </p>
          </div>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={gpsLoading}
            className="min-h-[46px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Compass className="w-4 h-4" />
            <span>{gpsLoading ? 'Locating GPS...' : userCoords ? 'Refresh GPS Location' : 'Use My GPS Location'}</span>
          </button>
        </div>

        {gpsStatus && (
          <p className="text-xs font-medium text-[#065f46] bg-[#ecfdf5] border border-[#a7f3d0] rounded-xl px-3.5 py-2">
            {gpsStatus}
          </p>
        )}

        {/* Facility Type Pills */}
        <div className="flex flex-wrap gap-2">
          {FACILITY_TYPES.map((ft) => (
            <button
              key={ft}
              type="button"
              onClick={() => setFacilityFilter(ft)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                facilityFilter === ft
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white text-[#41534e] border-[#dce5df] hover:border-[#059669]'
              }`}
            >
              {ft}
            </button>
          ))}
        </div>

        {/* All 36 State/UT + Hub City + Search Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4">
            <select
              aria-label="Select any Indian state or Union Territory"
              value={regionId}
              onChange={(e) => {
                onChangeRegion(e.target.value);
                setSelectedCity('All Cities');
                setUserCoords(null);
              }}
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-[#dce5df] bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#059669] cursor-pointer"
            >
              {STATE_GREETINGS.map((st) => (
                <option key={st.id} value={st.id}>
                  State: {st.state}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Filter partner city hub"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-[#dce5df] bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#059669] cursor-pointer"
            >
              {cityChoices.map((city) => (
                <option key={city} value={city}>
                  Hub: {city}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4 relative">
            <Search className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="City, district, or lab test..."
              className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl border border-[#dce5df] bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#059669]"
            />
          </div>
        </div>

        {/* Live Embedded Google Maps Frame + Open Full Maps CTA */}
        <div className="rounded-2xl overflow-hidden border border-[#dce5df] bg-[#eef4f1]">
          <iframe
            title="Google Maps Nearby Health Centers"
            src={embedMapUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-64 sm:h-80 border-0"
          />
          <div className="px-4 py-3 bg-white border-t border-[#dce5df] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#52635e]">
              Showing: <strong className="text-[#0F172A]">{facilityFilter}</strong> in{' '}
              <strong className="text-[#059669]">
                {userCoords ? `GPS (${userCoords.lat}, ${userCoords.lng})` : mapSearchArea}
              </strong>
            </span>
            <a
              href={externalMapSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white font-semibold transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Open in Google Maps App</span>
              <ExternalLink className="w-3 h-3" />
            </a>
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
              Speak directly with a verified primary care nurse or doctor in regional languages to review your symptom handoff summary.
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

      {/* Verified Partner Centers Grid with Maps Directions */}
      <section className="space-y-3">
        <h2 className="font-display text-xl text-[#0F172A]">
          All-India Partner Diagnostic & Community Clinics ({filteredCenters.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCenters.map((center) => {
            const actionState = bookedIds[center.id];
            const distKm = userCoords
              ? Math.round(haversineKm(userCoords, { lat: center.lat, lng: center.lng }))
              : null;
            const directionsHref = buildGoogleMapsDirectionsUrl(
              `${center.name}, ${center.address}, ${center.city}, ${center.state}`,
              userCoords,
            );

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
                        {distKm !== null ? ` • ~${distKm} km` : ''}
                      </span>
                      <h3 className="font-semibold text-base text-[#0F172A] mt-0.5">
                        {center.name}
                      </h3>
                      <p className="text-xs text-[#52635e] flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3.5 h-3.5" />
                        {center.type}
                      </p>
                    </div>

                    <a
                      href={directionsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open directions in Google Maps"
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] text-[11px] font-semibold hover:bg-[#059669] hover:text-white transition-colors"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Maps</span>
                    </a>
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
          <span>Always Free Government Health & Emergency Helplines (Pan-India)</span>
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
