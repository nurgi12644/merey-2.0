import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  MessageCircle,
  Search,
  XCircle,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  buildWhatsAppUrl,
  formatDateKk,
  formatPrice,
  formatServicePrice,
} from '../lib/format';
import type { BookingItem, ServiceItem, StudioInfo } from '../types';
import { ClientVisitCard } from './ClientVisitCard';

interface BookingSectionProps {
  services: ServiceItem[];
  studio: StudioInfo;
  selectedMaster: string;
  selectedServiceId: string;
  prefillDate?: string;
  prefillTime?: string;
  prefillAddonIds?: string[];
  prefillNonce?: number;
  onSelectMaster: (masterName: string) => void;
  onSelectServiceId: (id: string) => void;
  onBookingCreated?: () => void;
}

export function BookingSection({
  services,
  studio,
  selectedMaster,
  selectedServiceId,
  prefillDate,
  prefillTime,
  prefillAddonIds,
  prefillNonce,
  onSelectMaster,
  onSelectServiceId,
  onBookingCreated,
}: BookingSectionProps) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const tomorrowDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const masters =
    studio.masters && studio.masters.length > 0
      ? studio.masters
      : ['Топ Мастер Мерей', 'Мастер Нарқыз', 'Мастер Аңсаған'];

  const activeMaster = masters.includes(selectedMaster) ? selectedMaster : masters[0];

  const masterMainServices = services.filter(
    (s) => s.masterName === activeMaster && !s.isAddon,
  );
  const masterAddons = services.filter(
    (s) =>
      s.masterName === activeMaster &&
      (s.isAddon || s.category === 'Шешу және түзету'),
  );

  const activeServiceId =
    selectedServiceId && masterMainServices.some((s) => s.id === selectedServiceId)
      ? selectedServiceId
      : masterMainServices[0]?.id ?? '';

  const selectedService = masterMainServices.find((s) => s.id === activeServiceId);

  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [date, setDate] = useState(tomorrowDate);
  const [time, setTime] = useState('');
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const [dayOff, setDayOff] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [confirmCancelCard, setConfirmCancelCard] = useState(false);
  const [cancellingCard, setCancellingCard] = useState(false);
  const [cardCancelError, setCardCancelError] = useState('');
  const [cardCancelled, setCardCancelled] = useState(false);

  // Client self-service визитка lookup & cancellation tab
  const [mode, setMode] = useState<'book' | 'cancel'>('book');
  const [lookupCode, setLookupCode] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [foundBooking, setFoundBooking] = useState<{
    id: string;
    bookingCode: string;
    masterName: string;
    serviceName: string;
    servicePrice: number;
    durationMinutes?: number;
    date: string;
    time: string;
    clientName: string;
    status: BookingItem['status'];
  } | null>(null);
  const [confirmCancelLookup, setConfirmCancelLookup] = useState(false);
  const [cancellingLookup, setCancellingLookup] = useState(false);
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState('');

  useEffect(() => {
    if (!prefillNonce) return;
    setMode('book');
    setConfirmedBooking(null);
    setCardCancelled(false);
    setConfirmCancelCard(false);
    setCardCancelError('');
    if (prefillDate) {
      setDate(prefillDate);
    }
    if (prefillTime) {
      setTime(prefillTime);
    }
    if (Array.isArray(prefillAddonIds)) {
      setSelectedAddonIds(prefillAddonIds);
    }
  }, [prefillNonce, prefillDate, prefillTime, prefillAddonIds]);

  useEffect(() => {
    if (!date || !activeMaster) return;
    let cancelled = false;
    setLoadingSlots(true);
    fetch(
      `/api/bookings/slots?date=${encodeURIComponent(date)}&masterName=${encodeURIComponent(activeMaster)}`,
    )
      .then((res) => res.json())
      .then((data: { takenSlots?: string[]; dayOff?: boolean; blockReason?: string }) => {
        if (cancelled) return;
        const taken = Array.isArray(data.takenSlots) ? data.takenSlots : [];
        setTakenSlots(taken);
        setDayOff(Boolean(data.dayOff));
        setBlockReason(typeof data.blockReason === 'string' ? data.blockReason : '');
        setTime((prev) => (!data.dayOff && prev && !taken.includes(prev) ? prev : ''));
      })
      .catch(() => {
        if (!cancelled) {
          setTakenSlots([]);
          setDayOff(false);
          setBlockReason('');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [date, activeMaster]);

  const activeAddons =
    selectedService?.category === 'Кірпік өсіру'
      ? masterAddons.filter((a) => selectedAddonIds.includes(a.id))
      : [];

  const totalPrice =
    (selectedService?.price ?? 0) +
    activeAddons.reduce((sum, a) => sum + a.price, 0);

  const totalDuration =
    (selectedService?.durationMinutes ?? 0) +
    activeAddons.reduce((sum, a) => sum + a.durationMinutes, 0);

  function toggleAddon(addon: ServiceItem) {
    setSelectedAddonIds((prev) => {
      if (prev.includes(addon.id)) {
        return prev.filter((id) => id !== addon.id);
      }
      // Removal options ("Снятие ресниц" / "Снятие (своя)") are mutually exclusive
      if (addon.category === 'Шешу және түзету') {
        const removalIds = new Set(
          masterAddons
            .filter((m) => m.category === 'Шешу және түзету')
            .map((m) => m.id),
        );
        return [...prev.filter((id) => !removalIds.has(id)), addon.id];
      }
      return [...prev, addon.id];
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!activeServiceId) {
      setErrorMsg('Қызмет түрін таңдаңыз.');
      return;
    }
    if (!date) {
      setErrorMsg('Келу күнін таңдаңыз.');
      return;
    }
    if (!time) {
      setErrorMsg('Бос уақытты таңдаңыз.');
      return;
    }
    if (clientName.trim().length < 2) {
      setErrorMsg('Атыңызды енгізіңіз.');
      return;
    }
    if (clientPhone.replace(/\D/g, '').length < 10) {
      setErrorMsg('Дұрыс телефон нөмірін енгізіңіз (мысалы: +7 705 387 4945).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: activeServiceId,
          addonIds: activeAddons.map((a) => a.id),
          date,
          time,
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          notes: notes.trim(),
        }),
      });
      const data = (await res.json()) as { booking?: BookingItem; error?: string };
      if (!res.ok || !data.booking) {
        setErrorMsg(data.error || 'Жазылу кезінде қате шықты.');
        return;
      }

      setConfirmedBooking(data.booking);
      setTakenSlots((prev) => [...prev, time]);
      setTime('');
      setSelectedAddonIds([]);
      setClientName('');
      setClientPhone('');
      setNotes('');
      onBookingCreated?.();
    } catch {
      setErrorMsg('Сервермен байланыс үзілді. Қайталап көріңіз.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="booking" className="py-12 sm:py-16 border-t border-[#F0D5DF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Guidance Column */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#8A4E67] mb-1.5">
                Онлайн жазылу · Шебер кестесі
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-semibold text-[#2B141D] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Алдын ала жазылу
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#5A3646] leading-relaxed">
              Шеберді, қызмет түрін және бос уақытты таңдаңыз. Жазылғаннан кейін
              бірден тіркеу коды беріледі, ал шебер жазбаңызды растайды.
            </p>

            {selectedService && (
              <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-5 space-y-2">
                <div className="text-xs text-[#8A4E67]">{activeMaster}</div>
                <div className="font-display text-2xl font-semibold text-[#2B141D]">
                  {selectedService.name}
                  {activeAddons.length > 0 && (
                    <span className="text-base font-normal text-[#6E4A59]">
                      {' '}
                      + {activeAddons.map((a) => a.name).join(' + ')}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-sm text-[#5A3646] tabular-nums">
                  <span className="font-bold text-[#B8336A]">
                    {totalPrice === 0 ? 'Тегін' : formatPrice(totalPrice)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {totalDuration} мин
                  </span>
                </div>
              </div>
            )}

            {studio.notice && (
              <div className="bg-[#FCE8EE] border border-[#ECC3D2] rounded-xl p-4 text-xs sm:text-sm text-[#5A3646] leading-relaxed">
                {studio.notice}
              </div>
            )}

            {(() => {
              const consultWaUrl = buildWhatsAppUrl(
                studio.whatsappPhone || studio.phone,
                `Сәлеметсіз бе! ${studio.name} — ${activeMaster} шеберіне жазылу бойынша сұрағым бар еді.`,
              );
              if (!consultWaUrl) return null;
              return (
                <a
                  href={consultWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#1F6144] bg-[#EDF8F2] hover:bg-[#DCF1E5] border border-[#BBE2CD] rounded-xl transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  WhatsApp арқылы кеңес алу
                </a>
              );
            })()}
          </div>

          {/* Right Form / Confirmation Column */}
          <div className="lg:col-span-7 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 sm:p-8 space-y-6">
            {/* Mode Switcher */}
            {!confirmedBooking && (
              <div
                role="tablist"
                aria-label="Жазылу әрекеттері"
                className="grid grid-cols-2 gap-2 p-1 bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'book'}
                  onClick={() => {
                    setMode('book');
                    setLookupError('');
                    setCancelSuccessMsg('');
                  }}
                  className={`py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                    mode === 'book'
                      ? 'bg-[#B8336A] text-white'
                      : 'text-[#5A3646] hover:text-[#2B141D]'
                  }`}
                >
                  Жаңа жазылу
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'cancel'}
                  onClick={() => {
                    setMode('cancel');
                    setErrorMsg('');
                  }}
                  className={`py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                    mode === 'cancel'
                      ? 'bg-[#B8336A] text-white'
                      : 'text-[#5A3646] hover:text-[#2B141D]'
                  }`}
                >
                  Менің визиткам / Бас тарту
                </button>
              </div>
            )}

            {confirmedBooking ? (
              <div className="space-y-6">
                {cardCancelled ? (
                  <div className="space-y-5">
                    <div className="flex items-start gap-3.5">
                      <XCircle className="w-7 h-7 text-[#8F2438] shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D]">
                          Жазылуыңыз алынып тасталды
                        </h3>
                        <p className="text-sm text-[#5A3646] mt-1">
                          <span className="font-mono font-semibold text-[#2B141D]">
                            {confirmedBooking.bookingCode}
                          </span>{' '}
                          коды бойынша жазылу тоқтатылды.{' '}
                          {formatDateKk(confirmedBooking.date)}, {confirmedBooking.time}{' '}
                          уақыты қайтадан бос терезе ретінде ашылды.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedBooking(null);
                        setCardCancelled(false);
                        setConfirmCancelCard(false);
                        setCardCancelError('');
                      }}
                      className="px-5 py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors cursor-pointer"
                    >
                      Басқа уақытқа жазылу
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start gap-3.5">
                      <CheckCircle2 className="w-7 h-7 text-[#1F6144] shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D]">
                          Жазылуыңыз сәтті қабылданды!
                        </h3>
                        <p className="text-sm text-[#5A3646] mt-1">
                          Жеке визитка-карточкаңыз дайын — процедура уақыты мен кабинет
                          нөмірі жазылған карточканы сақтап алыңыз.
                        </p>
                      </div>
                    </div>

                    <ClientVisitCard booking={confirmedBooking} studio={studio} />

                    <div className="flex flex-wrap items-center gap-3">
                      {(() => {
                        const priceText =
                          confirmedBooking.servicePrice === 0
                            ? 'Тегін'
                            : formatPrice(confirmedBooking.servicePrice);
                        const waText =
                          `Сәлеметсіз бе! Мен ${studio.name} студиясына онлайн жазылдым:\n` +
                          `Код: ${confirmedBooking.bookingCode}\n` +
                          `Шебер: ${confirmedBooking.masterName}\n` +
                          `Қызмет: ${confirmedBooking.serviceName} (${priceText})\n` +
                          `Күні мен уақыты: ${formatDateKk(confirmedBooking.date)}, ${confirmedBooking.time}\n` +
                          `Аты-жөнім: ${confirmedBooking.clientName}`;
                        const waUrl = buildWhatsAppUrl(
                          studio.whatsappPhone || studio.phone,
                          waText,
                        );
                        if (!waUrl) return null;
                        return (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1F7A52] hover:bg-[#176140] rounded-xl transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-4 h-4" />
                            WhatsApp-қа жіберу
                          </a>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={() => {
                          setConfirmedBooking(null);
                          setConfirmCancelCard(false);
                          setCardCancelError('');
                        }}
                        className="px-5 py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors cursor-pointer"
                      >
                        Тағы бір уақытқа жазылу
                      </button>
                    </div>

                    {/* Direct Self-Cancellation from Digital Card */}
                    <div className="pt-4 border-t border-[#F0D5DF]">
                      {cardCancelError && (
                        <div
                          role="alert"
                          className="mb-3 px-4 py-2.5 text-xs sm:text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
                        >
                          {cardCancelError}
                        </div>
                      )}

                      {!confirmCancelCard ? (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelCard(true)}
                          className="text-xs sm:text-sm font-semibold text-[#8F2438] hover:underline underline-offset-4 cursor-pointer"
                        >
                          Жоспарыңыз өзгерді ме? Жазылуды алып тастау →
                        </button>
                      ) : (
                        <div className="bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <span className="text-xs sm:text-sm font-medium text-[#8F2438]">
                            Осы жазылуды өшіріп, уақытты босатуға сенімдісіз бе?
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={cancellingCard}
                              onClick={async () => {
                                setCancellingCard(true);
                                setCardCancelError('');
                                try {
                                  const res = await fetch('/api/bookings/cancel', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      bookingCode: confirmedBooking.bookingCode,
                                      clientPhone: confirmedBooking.clientPhone,
                                    }),
                                  });
                                  const data = (await res.json()) as { error?: string };
                                  if (!res.ok) {
                                    setCardCancelError(
                                      data.error || 'Жазылуды алып тастау мүмкін болмады.',
                                    );
                                    return;
                                  }
                                  setCardCancelled(true);
                                  setConfirmCancelCard(false);
                                  if (
                                    date === confirmedBooking.date &&
                                    activeMaster === confirmedBooking.masterName
                                  ) {
                                    setTakenSlots((prev) =>
                                      prev.filter((s) => s !== confirmedBooking.time),
                                    );
                                  }
                                  onBookingCreated?.();
                                } catch {
                                  setCardCancelError(
                                    'Сервермен байланыс үзілді. Қайталап көріңіз.',
                                  );
                                } finally {
                                  setCancellingCard(false);
                                }
                              }}
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#8F2438] hover:bg-[#731A2B] disabled:opacity-60 rounded-lg cursor-pointer"
                            >
                              {cancellingCard ? 'Өшірілуде...' : 'Иә, алып тастау'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelCard(false)}
                              className="px-3.5 py-2 text-xs font-semibold text-[#5A3646] bg-white border border-[#EAC5D3] rounded-lg cursor-pointer"
                            >
                              Қалдыру
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : mode === 'cancel' ? (
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D]">
                    Жеке визитканы алу және бас тарту
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5A3646] mt-1">
                    Тіркеу кодыңызды (мысалы, <span className="font-mono">MBS-1024</span>)
                    және жазылған телефон нөміріңізді енгізіп, визиткаңызды жүктеп алыңыз
                    немесе жазылудан бас тартыңыз.
                  </p>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setLookupError('');
                    setCancelSuccessMsg('');
                    setConfirmCancelLookup(false);
                    setFoundBooking(null);

                    if (lookupCode.trim().length < 4) {
                      setLookupError('Тіркеу кодын енгізіңіз (мысалы: MBS-1024).');
                      return;
                    }
                    if (lookupPhone.replace(/\D/g, '').length < 10) {
                      setLookupError('Жазылған телефон нөмірін толық енгізіңіз.');
                      return;
                    }

                    setLookupLoading(true);
                    try {
                      const res = await fetch('/api/bookings/lookup', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          bookingCode: lookupCode.trim(),
                          clientPhone: lookupPhone.trim(),
                        }),
                      });
                      const data = (await res.json()) as {
                        booking?: typeof foundBooking;
                        error?: string;
                      };
                      if (!res.ok || !data.booking) {
                        setLookupError(
                          data.error || 'Жазылу табылмады. Деректерді тексеріңіз.',
                        );
                        return;
                      }
                      setFoundBooking(data.booking);
                    } catch {
                      setLookupError('Сервермен байланыс үзілді. Қайталап көріңіз.');
                    } finally {
                      setLookupLoading(false);
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                >
                  <div>
                    <label
                      htmlFor="cancel-code"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Тіркеу коды
                    </label>
                    <input
                      id="cancel-code"
                      type="text"
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                      placeholder="MBS-1024"
                      required
                      maxLength={20}
                      className="w-full px-4 py-3 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] font-mono uppercase placeholder:normal-case placeholder:font-sans placeholder:text-[#9D7887] focus:outline-none focus:border-[#B8336A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cancel-phone"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Телефон / WhatsApp
                    </label>
                    <input
                      id="cancel-phone"
                      type="tel"
                      value={lookupPhone}
                      onChange={(e) => setLookupPhone(e.target.value)}
                      placeholder="+7 705 387 4945"
                      required
                      maxLength={30}
                      className="w-full px-4 py-3 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] placeholder:text-[#9D7887] tabular-nums focus:outline-none focus:border-[#B8336A]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={lookupLoading}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                    >
                      <Search className="w-4 h-4" />
                      {lookupLoading ? 'Ізделуде...' : 'Жазылуды табу'}
                    </button>
                  </div>
                </form>

                {lookupError && (
                  <div
                    role="alert"
                    className="px-4 py-3 text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
                  >
                    {lookupError}
                  </div>
                )}

                {cancelSuccessMsg && (
                  <div className="px-4 py-3.5 text-sm text-[#1F6144] bg-[#EDF8F2] border border-[#BBE2CD] rounded-xl">
                    {cancelSuccessMsg}
                  </div>
                )}

                {foundBooking && (
                  <div className="space-y-4">
                    <ClientVisitCard booking={foundBooking} studio={studio} />

                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                      <span className="text-[#8A4E67]">Жазылу күйі:</span>
                      <span
                        className={`font-semibold px-2.5 py-1 rounded-lg ${
                          foundBooking.status === 'cancelled'
                            ? 'bg-[#FCEEEF] text-[#8F2438]'
                            : foundBooking.status === 'completed'
                              ? 'bg-[#EDF8F2] text-[#1F6144]'
                              : 'bg-[#FCE8EE] text-[#B8336A]'
                        }`}
                      >
                        {foundBooking.status === 'pending' && 'Күтуде'}
                        {foundBooking.status === 'confirmed' && 'Расталған'}
                        {foundBooking.status === 'completed' && 'Аяқталған'}
                        {foundBooking.status === 'cancelled' && 'Бас тартылған'}
                      </span>
                    </div>

                    {(foundBooking.status === 'pending' ||
                      foundBooking.status === 'confirmed') && (
                      <div className="pt-2 border-t border-[#F0D5DF]">
                        {!confirmCancelLookup ? (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelLookup(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#8F2438] bg-[#FCEEEF] hover:bg-[#F7DCE2] border border-[#F0C2CB] rounded-xl transition-colors cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            Жазылудан бас тарту
                          </button>
                        ) : (
                          <div className="bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <span className="text-xs sm:text-sm font-medium text-[#8F2438]">
                              Бұл жазылуды өшіріп, уақытты босатасыз ба?
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={cancellingLookup}
                                onClick={async () => {
                                  setCancellingLookup(true);
                                  setLookupError('');
                                  try {
                                    const res = await fetch('/api/bookings/cancel', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        bookingCode: foundBooking.bookingCode,
                                        clientPhone: lookupPhone.trim(),
                                      }),
                                    });
                                    const data = (await res.json()) as {
                                      booking?: typeof foundBooking;
                                      error?: string;
                                    };
                                    if (!res.ok || !data.booking) {
                                      setLookupError(
                                        data.error ||
                                          'Жазылуды алып тастау мүмкін болмады.',
                                      );
                                      return;
                                    }
                                    setFoundBooking(data.booking);
                                    setConfirmCancelLookup(false);
                                    setCancelSuccessMsg(
                                      'Жазылуыңыз сәтті алынып тасталды. Бұл уақыт студия кестесінде қайта ашылды.',
                                    );
                                    if (
                                      date === foundBooking.date &&
                                      activeMaster === foundBooking.masterName
                                    ) {
                                      setTakenSlots((prev) =>
                                        prev.filter((s) => s !== foundBooking.time),
                                      );
                                    }
                                    onBookingCreated?.();
                                  } catch {
                                    setLookupError(
                                      'Сервермен байланыс үзілді. Қайталап көріңіз.',
                                    );
                                  } finally {
                                    setCancellingLookup(false);
                                  }
                                }}
                                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#8F2438] hover:bg-[#731A2B] disabled:opacity-60 rounded-lg cursor-pointer"
                              >
                                {cancellingLookup ? 'Өшірілуде...' : 'Иә, алып тастау'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelLookup(false)}
                                className="px-3.5 py-2 text-xs font-semibold text-[#5A3646] bg-white border border-[#EAC5D3] rounded-lg cursor-pointer"
                              >
                                Бас тартпау
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Master Selection */}
                <div>
                  <span className="block text-sm font-semibold text-[#2B141D] mb-2">
                    Шеберді таңдаңыз
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {masters.map((master) => {
                      const isChosen = activeMaster === master;
                      return (
                        <button
                          key={master}
                          type="button"
                          onClick={() => {
                            onSelectMaster(master);
                            setSelectedAddonIds([]);
                            const firstOfMaster = services.find(
                              (s) => s.masterName === master && !s.isAddon,
                            );
                            if (firstOfMaster) {
                              onSelectServiceId(firstOfMaster.id);
                            }
                          }}
                          className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                            isChosen
                              ? 'bg-[#B8336A] border-[#B8336A] text-white'
                              : 'bg-[#FDF2F5] border-[#EAC5D3] text-[#2B141D] hover:border-[#B8336A]'
                          }`}
                        >
                          {master}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Service Selection */}
                <div>
                  <label
                    htmlFor="booking-service"
                    className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                  >
                    Қызмет түрі
                  </label>
                  <select
                    id="booking-service"
                    value={activeServiceId}
                    onChange={(e) => onSelectServiceId(e.target.value)}
                    className="w-full px-4 py-3 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                  >
                    {masterMainServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {formatServicePrice(s.price, s.isAddon)} ({s.durationMinutes} мин)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Optional Add-ons for Lash Extensions */}
                {selectedService?.category === 'Кірпік өсіру' &&
                  masterAddons.length > 0 && (
                    <div className="space-y-2">
                      <span className="block text-sm font-semibold text-[#2B141D]">
                        Қосымша опциялар (қалауыңыз бойынша)
                      </span>
                      <div className="flex flex-wrap gap-2.5">
                        {masterAddons.map((addon) => {
                          const checked = selectedAddonIds.includes(addon.id);
                          return (
                            <label
                              key={addon.id}
                              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm rounded-xl border cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-[#FCE8EE] border-[#B8336A] text-[#2B141D] font-semibold'
                                  : 'bg-[#FDF2F5] border-[#EAC5D3] text-[#5A3646]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAddon(addon)}
                                className="accent-[#B8336A]"
                              />
                              <span>{addon.name}</span>
                              <span className="text-[#B8336A] font-semibold tabular-nums">
                                {addon.price === 0
                                  ? 'Тегін'
                                  : formatServicePrice(addon.price, true)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-date"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Келу күні
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      min={todayStr}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      className="w-full px-4 py-3 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] tabular-nums focus:outline-none focus:border-[#B8336A]"
                    />
                  </div>

                  <div>
                    <div className="block text-sm font-semibold text-[#2B141D] mb-1.5">
                      Уақытты таңдаңыз
                    </div>
                    {loadingSlots ? (
                      <div className="px-4 py-3 text-xs text-[#6E4A59] bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl">
                        Бос уақыттар тексерілуде...
                      </div>
                    ) : dayOff ? (
                      <div className="px-4 py-3 text-xs sm:text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl leading-relaxed">
                        {activeMaster} шеберінде бұл күн жабық
                        {blockReason ? ` (${blockReason})` : ''}. Басқа күн таңдаңыз.
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {studio.timeSlots.map((slot) => {
                          const isTaken = takenSlots.includes(slot);
                          const isSelected = time === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={isTaken}
                              onClick={() => setTime(slot)}
                              title={isTaken ? 'Бұл уақыт бос емес' : `${slot} таңдау`}
                              className={`py-2 px-2 text-xs sm:text-sm font-semibold rounded-lg border tabular-nums transition-colors ${
                                isTaken
                                  ? 'bg-[#F5E6EB] border-[#EBD5DD] text-[#A98B97] line-through cursor-not-allowed'
                                  : isSelected
                                    ? 'bg-[#B8336A] border-[#B8336A] text-white cursor-pointer'
                                    : 'bg-[#FDF2F5] border-[#EAC5D3] text-[#2B141D] hover:border-[#B8336A] cursor-pointer'
                              }`}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-name"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Атыңыз
                    </label>
                    <input
                      id="booking-name"
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Мысалы: Аружан"
                      required
                      maxLength={80}
                      className="w-full px-4 py-3 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] placeholder:text-[#9D7887] focus:outline-none focus:border-[#B8336A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booking-phone"
                      className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                    >
                      Телефон / WhatsApp
                    </label>
                    <input
                      id="booking-phone"
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="+7 705 387 4945"
                      required
                      maxLength={30}
                      className="w-full px-4 py-3 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] placeholder:text-[#9D7887] tabular-nums focus:outline-none focus:border-[#B8336A]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-notes"
                    className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                  >
                    Қосымша тілек (міндетті емес)
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Кірпік иілімі (L, M, CC), ұзындығы немесе түсі туралы ескерту..."
                    maxLength={300}
                    className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] placeholder:text-[#9D7887] focus:outline-none focus:border-[#B8336A]"
                  />
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="px-4 py-3 text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4" />
                  {submitting ? 'Тіркелуде...' : 'Жазылуды растау'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
