import { Lock } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { BookingSection } from './components/BookingSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { LashAssistantWidget } from './components/LashAssistantWidget';
import { LashStylistSection } from './components/LashStylistSection';
import { OpenWindowsSection } from './components/OpenWindowsSection';
import { PriceListSection } from './components/PriceListSection';
import { ReviewsSection } from './components/ReviewsSection';
import { StudioSection } from './components/StudioSection';
import type { OpenWindowSlot, ReviewItem, ServiceItem, StudioInfo } from './types';

const DEFAULT_STUDIO: StudioInfo = {
  name: 'Merey Beauty Studia',
  tagline: 'Кірпік өсіру және көзқарас эстетикасы студиясы',
  address: 'Ақтөбе қ., Әбілқайыр хан даңғылы, 88 (Неке Сарайы), 2-қабат, 15-кабинет',
  twoGisUrl:
    'https://2gis.kz/aktobe/search/%D0%90%D0%B1%D0%B8%D0%BB%D0%BA%D0%B0%D0%B9%D1%8B%D1%80%20%D1%85%D0%B0%D0%BD%D0%B0%2088%20%D0%9D%D0%B5%D0%BA%D0%B5%20%D0%A1%D0%B0%D1%80%D0%B0%D0%B9%D1%8B',
  entranceGuide: [
    '08:30 – 12:30 — Басты есік арқылы кіресіз.',
    '12:30 – 13:30 (түскі үзіліс) — Басты есік жабық. Тұрақ (парковка) жағынан кіріңіз. Егер есік жабық болса, қоңырау түймесін басыңыз — күзет іштен ашады.',
    '13:30 – 17:30 — Қайтадан басты есік арқылы кіруге болады.',
    '17:30-дан кейін — Тұрақ (парковка) жағынан кіріп, қоңырау түймесін басыңыз — күзет есікті іштен ашады.',
  ],
  phone: '+7 705 387 4945',
  whatsappPhone: '+7 705 387 4945',
  instagram: '@merey_beauty_studio',
  workingHours: 'Күн сайын: 08:30 – 20:00',
  timeSlots: ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00'],
  notice:
    'Алдын ала жазылу кезінде 10 минутқа дейін кешігуге болады. Келе алмайтын жағдайда 4 сағат бұрын ескертуіңізді сұраймыз.',
  masters: ['Топ Мастер Мерей', 'Мастер Нарқыз', 'Мастер Аңсаған'],
};

function isSecretAdminUrl(): boolean {
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  return hash === '#/merey-admin' || path === '/merey-admin';
}

export default function App() {
  const [view, setView] = useState<'storefront' | 'admin'>(() =>
    isSecretAdminUrl() ? 'admin' : 'storefront',
  );
  const [studio, setStudio] = useState<StudioInfo>(DEFAULT_STUDIO);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [openWindows, setOpenWindows] = useState<{
    freedSlots: OpenWindowSlot[];
    nearSlots: OpenWindowSlot[];
  }>({ freedSlots: [], nearSlots: [] });
  const [loading, setLoading] = useState(true);
  const [loadingWindows, setLoadingWindows] = useState(true);
  const [selectedMaster, setSelectedMaster] = useState('Топ Мастер Мерей');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);
  const [prefillTime, setPrefillTime] = useState<string | undefined>(undefined);
  const [prefillAddonIds, setPrefillAddonIds] = useState<string[]>([]);
  const [prefillNonce, setPrefillNonce] = useState(0);

  const secretTapRef = useRef<{ count: number; lastTap: number }>({
    count: 0,
    lastTap: 0,
  });

  const fetchPublicData = useCallback(async () => {
    try {
      const [studioRes, servicesRes, reviewsRes, windowsRes] = await Promise.all([
        fetch('/api/studio'),
        fetch('/api/services'),
        fetch('/api/reviews'),
        fetch('/api/open-windows'),
      ]);

      if (studioRes.ok) {
        const sData = (await studioRes.json()) as { studio: StudioInfo };
        setStudio(sData.studio);
      }
      if (servicesRes.ok) {
        const srvData = (await servicesRes.json()) as { services: ServiceItem[] };
        setServices(srvData.services);
        setSelectedServiceId((prev) =>
          prev && srvData.services.some((s) => s.id === prev)
            ? prev
            : srvData.services[0]?.id ?? '',
        );
      }
      if (reviewsRes.ok) {
        const revData = (await reviewsRes.json()) as { reviews: ReviewItem[] };
        setReviews(revData.reviews);
      }
      if (windowsRes.ok) {
        const winData = (await windowsRes.json()) as {
          freedSlots?: OpenWindowSlot[];
          nearSlots?: OpenWindowSlot[];
        };
        setOpenWindows({
          freedSlots: Array.isArray(winData.freedSlots) ? winData.freedSlots : [],
          nearSlots: Array.isArray(winData.nearSlots) ? winData.nearSlots : [],
        });
      }
    } catch {
      // Keep graceful defaults if request fails momentarily
    } finally {
      setLoading(false);
      setLoadingWindows(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicData();
  }, [fetchPublicData]);

  useEffect(() => {
    const syncFromUrl = () => {
      if (isSecretAdminUrl()) {
        setView('admin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setView((prev) => {
          const next = prev === 'admin' ? 'storefront' : 'admin';
          if (next === 'admin') {
            window.history.replaceState(null, '', '#/merey-admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            window.history.replaceState(null, '', '/');
          }
          return next;
        });
      }
    };

    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  function scrollToSection(sectionId: string) {
    setTimeout(() => {
      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 40);
  }

  function handleNavigateView(targetView: 'storefront' | 'admin', sectionId?: string) {
    setView(targetView);
    if (targetView === 'admin') {
      window.history.replaceState(null, '', '#/merey-admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      if (isSecretAdminUrl()) {
        window.history.replaceState(null, '', '/');
      }
      if (sectionId) {
        scrollToSection(sectionId);
      }
    }
  }

  function handleSecretFooterTap() {
    const now = Date.now();
    if (now - secretTapRef.current.lastTap > 2500) {
      secretTapRef.current = { count: 1, lastTap: now };
      return;
    }
    const nextCount = secretTapRef.current.count + 1;
    secretTapRef.current = { count: nextCount, lastTap: now };
    if (nextCount >= 5) {
      secretTapRef.current = { count: 0, lastTap: 0 };
      handleNavigateView('admin');
    }
  }

  function handleSelectServiceForBooking(serviceId: string, masterName: string) {
    setSelectedMaster(masterName);
    setSelectedServiceId(serviceId);
    setPrefillAddonIds([]);
    setPrefillDate(undefined);
    setPrefillTime(undefined);
    setPrefillNonce((n) => n + 1);
    scrollToSection('booking');
  }

  function handleSelectPackageForBooking(
    serviceId: string,
    masterName: string,
    addonIds: string[] = [],
  ) {
    setSelectedMaster(masterName);
    setSelectedServiceId(serviceId);
    setPrefillAddonIds(addonIds);
    setPrefillDate(undefined);
    setPrefillTime(undefined);
    setPrefillNonce((n) => n + 1);
    scrollToSection('booking');
  }

  function handleSelectOpenWindow(masterName: string, date: string, time: string) {
    setSelectedMaster(masterName);
    const firstMain = services.find((s) => s.masterName === masterName && !s.isAddon);
    if (firstMain) {
      setSelectedServiceId(firstMain.id);
    }
    setPrefillAddonIds([]);
    setPrefillDate(date);
    setPrefillTime(time);
    setPrefillNonce((n) => n + 1);
    scrollToSection('booking');
  }

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  return (
    <div className="min-h-screen flex flex-col bg-[#FDF2F5] text-[#2B141D]">
      <Header
        studioName={studio.name}
        view={view}
        onNavigateView={handleNavigateView}
      />

      <main className="flex-1">
        {view === 'admin' ? (
          <AdminPanel onDataMutated={fetchPublicData} />
        ) : (
          <>
            <HeroSection
              studio={studio}
              reviewCount={reviews.length}
              averageRating={averageRating}
              onBookNow={() => scrollToSection('booking')}
              onViewPrices={() => scrollToSection('prices')}
            />

            <OpenWindowsSection
              freedSlots={openWindows.freedSlots}
              nearSlots={openWindows.nearSlots}
              loading={loadingWindows}
              onSelectWindow={handleSelectOpenWindow}
            />

            <PriceListSection
              services={services}
              masters={studio.masters}
              loading={loading}
              onSelectService={handleSelectServiceForBooking}
              onBookPackage={handleSelectPackageForBooking}
            />

            <LashStylistSection
              services={services}
              onSelectStyle={handleSelectPackageForBooking}
            />

            <StudioSection studio={studio} />

            <BookingSection
              services={services}
              studio={studio}
              selectedMaster={selectedMaster}
              selectedServiceId={selectedServiceId}
              prefillDate={prefillDate}
              prefillTime={prefillTime}
              prefillAddonIds={prefillAddonIds}
              prefillNonce={prefillNonce}
              onSelectMaster={setSelectedMaster}
              onSelectServiceId={setSelectedServiceId}
              onBookingCreated={fetchPublicData}
            />

            <ReviewsSection
              reviews={reviews}
              services={services}
              averageRating={averageRating}
              onReviewAdded={(review) => setReviews((prev) => [review, ...prev])}
            />
          </>
        )}
      </main>

      <footer className="border-t border-[#F0D5DF] bg-[#FCE8EE]/70 pt-8 pb-20 sm:pb-16 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#5A3646]">
          <div>
            <span
              onClick={handleSecretFooterTap}
              className="font-display text-xl font-semibold text-[#2B141D] select-none"
            >
              {studio.name}
            </span>
            <p className="text-xs text-[#6E4A59] mt-1">
              {studio.address} · {studio.phone}
              {studio.twoGisUrl && (
                <>
                  {' '}
                  ·{' '}
                  <a
                    href={studio.twoGisUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#B8336A] hover:underline underline-offset-4"
                  >
                    2GIS
                  </a>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm font-medium">
            <button
              type="button"
              onClick={() => handleNavigateView('storefront', 'prices')}
              className="hover:text-[#B8336A] cursor-pointer"
            >
              Бағалар
            </button>
            <button
              type="button"
              onClick={() => handleNavigateView('storefront', 'studio')}
              className="hover:text-[#B8336A] cursor-pointer"
            >
              Студия
            </button>
            <button
              type="button"
              onClick={() => handleNavigateView('storefront', 'booking')}
              className="hover:text-[#B8336A] cursor-pointer"
            >
              Жазылу
            </button>
            <button
              type="button"
              onClick={() => handleNavigateView('storefront', 'reviews')}
              className="hover:text-[#B8336A] cursor-pointer"
            >
              Пікірлер
            </button>
            {view === 'storefront' && (
              <button
                type="button"
                onClick={() => handleNavigateView('admin')}
                aria-label="Қызметтік кіру"
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#C99FB0] opacity-45 hover:opacity-100 hover:text-[#B8336A] transition-opacity cursor-pointer focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[#B8336A]"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </footer>

      {view === 'storefront' && (
        <LashAssistantWidget onBookClick={() => scrollToSection('booking')} />
      )}
    </div>
  );
}
