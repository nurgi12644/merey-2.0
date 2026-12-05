import { Calculator, Clock, Eye } from 'lucide-react';
import { useState } from 'react';
import { formatPrice, formatServicePrice } from '../lib/format';
import type { ServiceItem } from '../types';

interface PriceListSectionProps {
  services: ServiceItem[];
  masters: string[];
  loading: boolean;
  onSelectService: (serviceId: string, masterName: string) => void;
  onBookPackage?: (serviceId: string, masterName: string, addonIds: string[]) => void;
}

const STYLE_CARDS = [
  {
    id: 'style-classic',
    categoryLabel: 'Табиғи көрініс',
    title: 'Классика (1D)',
    desc: 'Күнделікті нәзік әрі таза көрініс. Өз кірпігіңізден айырмасы білінбейтін жеңілдік.',
    img: '/src/assets/images/lash_classic_style_1796296830496.jpg',
    matchName: 'Классика',
  },
  {
    id: 'style-volume',
    categoryLabel: 'Үлпілдек көлем',
    title: '2D – 4D көлем',
    desc: 'Қанық, терең және жұмсақ кашемир талшықтармен орындалатын айқын көзқарас.',
    img: '/src/assets/images/lash_volume_style_1796296831405.jpg',
    matchName: '3D',
  },
  {
    id: 'style-effects',
    categoryLabel: 'Трендтік модельдеу',
    title: 'Эффектілер · L, M, CC',
    desc: 'Сәулелі (лучики), ылғалды, түрлі-түсті кірпіктер және көз пішінін айқындайтын иілімдер.',
    img: '/src/assets/images/lash_wispy_effect_1796296831660.jpg',
    matchName: '2D',
  },
];

export function PriceListSection({
  services,
  masters,
  loading,
  onSelectService,
  onBookPackage,
}: PriceListSectionProps) {
  const availableMasters =
    masters.length > 0
      ? masters
      : ['Топ Мастер Мерей', 'Мастер Нарқыз', 'Мастер Аңсаған'];

  const [activeMaster, setActiveMaster] = useState<string>(availableMasters[0]);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Interactive Price Calculator State
  const [calcMaster, setCalcMaster] = useState<string>(availableMasters[0]);
  const [calcMainServiceId, setCalcMainServiceId] = useState<string>('');
  const [calcAddonIds, setCalcAddonIds] = useState<string[]>([]);

  const currentMaster = availableMasters.includes(activeMaster)
    ? activeMaster
    : availableMasters[0];

  const masterServices = services.filter((s) => s.masterName === currentMaster);

  const lashServices = masterServices.filter((s) => s.category === 'Кірпік өсіру');
  const addonServices = masterServices.filter(
    (s) => s.category === 'Қосымша эффектілер',
  );
  const careServices = masterServices.filter(
    (s) =>
      s.category === 'Ламинация және күтім' || s.category === 'Шешу және түзету',
  );

  // Calculator derived lists
  const effectiveCalcMaster = availableMasters.includes(calcMaster)
    ? calcMaster
    : availableMasters[0];
  const calcMasterAll = services.filter((s) => s.masterName === effectiveCalcMaster);
  const calcMainOptions = calcMasterAll.filter((s) => !s.isAddon);
  const effectiveCalcMain =
    calcMainOptions.find((s) => s.id === calcMainServiceId) ?? calcMainOptions[0];
  const calcAddonOptions =
    effectiveCalcMain?.category === 'Кірпік өсіру'
      ? calcMasterAll.filter(
          (s) => s.isAddon || s.category === 'Шешу және түзету',
        )
      : [];
  const activeCalcAddons = calcAddonOptions.filter((a) =>
    calcAddonIds.includes(a.id),
  );
  const calcTotalPrice =
    (effectiveCalcMain?.price ?? 0) +
    activeCalcAddons.reduce((sum, a) => sum + a.price, 0);
  const calcTotalDuration =
    (effectiveCalcMain?.durationMinutes ?? 0) +
    activeCalcAddons.reduce((sum, a) => sum + a.durationMinutes, 0);

  function toggleCalcAddon(addon: ServiceItem) {
    setCalcAddonIds((prev) => {
      if (prev.includes(addon.id)) {
        return prev.filter((id) => id !== addon.id);
      }
      if (addon.category === 'Шешу және түзету') {
        const removalIds = new Set(
          calcAddonOptions
            .filter((m) => m.category === 'Шешу және түзету')
            .map((m) => m.id),
        );
        return [...prev.filter((id) => !removalIds.has(id)), addon.id];
      }
      return [...prev, addon.id];
    });
  }

  function getMasterStartPrice(masterName: string): number | null {
    const list = services.filter(
      (s) => s.masterName === masterName && s.category === 'Кірпік өсіру',
    );
    if (list.length === 0) return null;
    return Math.min(...list.map((s) => s.price));
  }

  return (
    <section id="prices" className="py-12 sm:py-16 border-t border-[#F0D5DF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-medium text-[#8A4E67] mb-1.5">
              Прайс-лист · Шеберлер бойынша бағалар
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#2B141D] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Шеберлер және бағалар тізімі
            </h2>
          </div>
          <p className="text-sm text-[#6E4A59] max-w-md">
            Студиямызда үш кәсіби шебер қызмет көрсетеді. Өзіңізге қолайлы
            шебер мен бағаны таңдап, тікелей жазыла аласыз.
          </p>
        </div>

        {/* Visual Showcase Cards for Signature Lash Styles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {STYLE_CARDS.map((card) => {
            const hasBrokenImg = brokenImages[card.id];
            const matchingService =
              masterServices.find((s) => s.name === card.matchName) ??
              masterServices[0];

            return (
              <article
                key={card.id}
                className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] bg-[#FCE8EE] overflow-hidden">
                  {!hasBrokenImg ? (
                    <img
                      src={card.img}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [card.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#FCE8EE] to-[#F7D7E3] text-center">
                      <Eye className="w-8 h-8 text-[#B8336A] mb-2" />
                      <span className="font-display text-xl text-[#2B141D]">
                        {card.title}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#8A4E67] mb-1.5">
                      {card.categoryLabel}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#2B141D] leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#5A3646] mt-2 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>

                  {matchingService && (
                    <div className="pt-3 border-t border-[#F3DCE4] flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-[#2B141D] tabular-nums">
                        {currentMaster}: {formatPrice(matchingService.price)}-дан
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onSelectService(matchingService.id, currentMaster)
                        }
                        className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Жазылу
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* 3 Master Selector Cards */}
        <div
          role="tablist"
          aria-label="Шеберлер тізімі"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"
        >
          {availableMasters.map((masterName) => {
            const isActive = currentMaster === masterName;
            const startPrice = getMasterStartPrice(masterName);
            const isTop = masterName.toLowerCase().includes('топ');
            return (
              <button
                key={masterName}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveMaster(masterName)}
                className={`text-left rounded-2xl p-5 border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#B8336A] border-[#B8336A] text-white'
                    : 'bg-[#FFF9FB] border-[#F0D5DF] text-[#2B141D] hover:border-[#B8336A]'
                }`}
              >
                <div
                  className={`text-xs mb-1 ${
                    isActive ? 'text-[#FCE8EE]' : 'text-[#8A4E67]'
                  }`}
                >
                  {isTop ? 'Негізгі шебер · Ламинация және өсіру' : 'Кірпік өсіру шебері'}
                </div>
                <div className="font-display text-2xl font-semibold">
                  {masterName}
                </div>
                {startPrice !== null && (
                  <div
                    className={`text-sm font-semibold mt-2 tabular-nums ${
                      isActive ? 'text-white' : 'text-[#B8336A]'
                    }`}
                  >
                    Классика: {formatPrice(startPrice)}-дан
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Detailed Price Ledger for Selected Master */}
        <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#F3DCE4] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#FCE8EE]/45">
            <div>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D]">
                {currentMaster} — Прайс-лист
              </h3>
              <p className="text-xs sm:text-sm text-[#6E4A59]">
                Қажетті қызметті таңдап, алдын ала жазылуға өтіңіз
              </p>
            </div>
            <span className="text-xs font-medium text-[#8A4E67] tabular-nums">
              {masterServices.length} қызмет түрі
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[#6E4A59]">
              Бағалар тізімі жүктелуде...
            </div>
          ) : masterServices.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6E4A59]">
              Бұл шеберде әзірге қызметтер жоқ.
            </div>
          ) : (
            <div className="divide-y divide-[#F3DCE4]">
              {/* Group 1: Наращивание ресниц */}
              {lashServices.length > 0 && (
                <div>
                  <div className="px-6 py-3 bg-[#FDF2F5]/70 text-xs font-semibold text-[#8A4E67]">
                    Кірпік өсіру (Наращивание ресниц)
                  </div>
                  <ul className="divide-y divide-[#F3DCE4]">
                    {lashServices.map((service) => (
                      <li
                        key={service.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FDF5F8] transition-colors"
                      >
                        <div className="space-y-0.5 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-xl sm:text-2xl font-semibold text-[#2B141D]">
                              {service.name}
                            </span>
                            {service.popular && (
                              <span className="text-xs font-semibold text-[#B8336A]">
                                · Танымал
                              </span>
                            )}
                            <span className="text-xs text-[#8A4E67] inline-flex items-center gap-1 tabular-nums">
                              · <Clock className="w-3 h-3" /> {service.durationMinutes} мин
                            </span>
                          </div>
                          {service.description && (
                            <p className="text-xs sm:text-sm text-[#5A3646]">
                              {service.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                          <span className="text-lg sm:text-xl font-bold text-[#2B141D] tabular-nums">
                            {formatServicePrice(service.price, service.isAddon)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onSelectService(service.id, service.masterName)
                            }
                            className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#B8336A] bg-[#FCE8EE] hover:bg-[#B8336A] hover:text-white border border-[#EAC5D3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Жазылу
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Group 2: Эффекты / Цветные ресницы */}
              {addonServices.length > 0 && (
                <div>
                  <div className="px-6 py-3 bg-[#FDF2F5]/70 text-xs font-semibold text-[#8A4E67]">
                    Қосымша эффектілер мен иілімдер
                  </div>
                  <ul className="divide-y divide-[#F3DCE4]">
                    {addonServices.map((service) => (
                      <li
                        key={service.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FDF5F8] transition-colors"
                      >
                        <div className="space-y-0.5 max-w-2xl">
                          <div className="font-display text-xl font-semibold text-[#2B141D]">
                            {service.name}
                          </div>
                          {service.description && (
                            <p className="text-xs sm:text-sm text-[#5A3646]">
                              {service.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                          <span className="text-lg font-bold text-[#B8336A] tabular-nums">
                            {formatServicePrice(service.price, service.isAddon)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onSelectService(
                                lashServices[0]?.id ?? service.id,
                                service.masterName,
                              )
                            }
                            className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#5A3646] bg-[#FDF2F5] hover:border-[#B8336A] border border-[#EAC5D3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Жазылуға қосу
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Group 3: Снятие и Ламинирование */}
              {careServices.length > 0 && (
                <div>
                  <div className="px-6 py-3 bg-[#FDF2F5]/70 text-xs font-semibold text-[#8A4E67]">
                    Кірпікті шешу және ламинация
                  </div>
                  <ul className="divide-y divide-[#F3DCE4]">
                    {careServices.map((service) => (
                      <li
                        key={service.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FDF5F8] transition-colors"
                      >
                        <div className="space-y-0.5 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-xl font-semibold text-[#2B141D]">
                              {service.name}
                            </span>
                            <span className="text-xs text-[#8A4E67] inline-flex items-center gap-1 tabular-nums">
                              · <Clock className="w-3 h-3" /> {service.durationMinutes} мин
                            </span>
                          </div>
                          {service.description && (
                            <p className="text-xs sm:text-sm text-[#5A3646]">
                              {service.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                          <span
                            className={`text-lg sm:text-xl font-bold tabular-nums ${
                              service.price === 0 ? 'text-[#1F6144]' : 'text-[#2B141D]'
                            }`}
                          >
                            {formatServicePrice(service.price, service.isAddon)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onSelectService(service.id, service.masterName)
                            }
                            className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#B8336A] bg-[#FCE8EE] hover:bg-[#B8336A] hover:text-white border border-[#EAC5D3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Жазылу
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interactive Price Calculator */}
        <div
          id="calculator"
          className="mt-10 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 sm:p-8"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#F3DCE4]">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#8A4E67] mb-1 inline-flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-[#B8336A]" />
                Баға калькуляторы
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D]">
                Қызметтер жиынтығы мен жалпы бағасын есептеңіз
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#6E4A59] max-w-md">
              Шеберді, негізгі рәсімді және қосымша эффектілерді белгілеп,
              нақты құны мен уақытын алдын ала көріңіз.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-start">
            {/* Left Calculator Controls */}
            <div className="lg:col-span-7 space-y-5">
              {/* Step 1: Master */}
              <div>
                <span className="block text-xs font-semibold text-[#2B141D] mb-2">
                  1. Шеберді таңдаңыз
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {availableMasters.map((m) => {
                    const selected = effectiveCalcMaster === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setCalcMaster(m);
                          setCalcMainServiceId('');
                          setCalcAddonIds([]);
                        }}
                        className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#B8336A] border-[#B8336A] text-white'
                            : 'bg-[#FDF2F5] border-[#EAC5D3] text-[#2B141D] hover:border-[#B8336A]'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Main Procedure */}
              <div>
                <span className="block text-xs font-semibold text-[#2B141D] mb-2">
                  2. Негізгі қызметті таңдаңыз
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {calcMainOptions.map((srv) => {
                    const isPicked = effectiveCalcMain?.id === srv.id;
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => {
                          setCalcMainServiceId(srv.id);
                          if (srv.category !== 'Кірпік өсіру') {
                            setCalcAddonIds([]);
                          }
                        }}
                        className={`text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isPicked
                            ? 'bg-[#FCE8EE] border-[#B8336A] text-[#2B141D]'
                            : 'bg-[#FDF2F5] border-[#EAC5D3] text-[#4B2C38] hover:border-[#B8336A]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {srv.name}
                          </div>
                          <div className="text-xs text-[#8A4E67] tabular-nums">
                            {srv.durationMinutes} мин
                          </div>
                        </div>
                        <span className="text-sm font-bold text-[#B8336A] tabular-nums shrink-0">
                          {formatServicePrice(srv.price, false)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Addons */}
              {calcAddonOptions.length > 0 && (
                <div>
                  <span className="block text-xs font-semibold text-[#2B141D] mb-2">
                    3. Қосымша опциялар (қалауыңыз бойынша)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {calcAddonOptions.map((addon) => {
                      const checked = calcAddonIds.includes(addon.id);
                      return (
                        <label
                          key={addon.id}
                          className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#FCE8EE] border-[#B8336A] text-[#2B141D]'
                              : 'bg-[#FDF2F5] border-[#EAC5D3] text-[#4B2C38] hover:border-[#B8336A]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCalcAddon(addon)}
                              className="accent-[#B8336A]"
                            />
                            <span className="text-xs sm:text-sm font-medium truncate">
                              {addon.name}
                            </span>
                          </div>
                          <span className="text-xs sm:text-sm font-bold text-[#B8336A] tabular-nums shrink-0">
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
            </div>

            {/* Right Total Summary Box */}
            <div className="lg:col-span-5 bg-[#FDF2F5] border border-[#EAC5D3] rounded-2xl p-6 space-y-5">
              <div className="space-y-1">
                <div className="text-xs text-[#8A4E67]">Есептелген жиынтық</div>
                <div className="font-display text-2xl font-semibold text-[#2B141D]">
                  {effectiveCalcMaster}
                </div>
              </div>

              {effectiveCalcMain ? (
                <div className="space-y-2.5 text-sm border-t border-b border-[#EAC5D3] py-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#2B141D] font-medium">
                      {effectiveCalcMain.name}
                    </span>
                    <span className="font-semibold text-[#2B141D] tabular-nums">
                      {formatServicePrice(effectiveCalcMain.price, false)}
                    </span>
                  </div>
                  {activeCalcAddons.map((addon) => (
                    <div
                      key={addon.id}
                      className="flex items-center justify-between gap-2 text-xs sm:text-sm text-[#5A3646]"
                    >
                      <span>+ {addon.name}</span>
                      <span className="font-semibold text-[#B8336A] tabular-nums">
                        {addon.price === 0
                          ? 'Тегін'
                          : formatServicePrice(addon.price, true)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#6E4A59]">Қызметтер жүктелуде...</p>
              )}

              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="text-xs text-[#8A4E67]">Жалпы бағасы</div>
                  <div className="font-display text-3xl sm:text-4xl font-semibold text-[#B8336A] tabular-nums">
                    {calcTotalPrice === 0 ? 'Тегін' : formatPrice(calcTotalPrice)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#8A4E67]">Болжамды уақыты</div>
                  <div className="text-sm font-semibold text-[#2B141D] inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#8A4E67]" />
                    {calcTotalDuration} мин
                  </div>
                </div>
              </div>

              {effectiveCalcMain && (
                <button
                  type="button"
                  onClick={() => {
                    const addonIdList = activeCalcAddons.map((a) => a.id);
                    if (onBookPackage) {
                      onBookPackage(
                        effectiveCalcMain.id,
                        effectiveCalcMaster,
                        addonIdList,
                      );
                    } else {
                      onSelectService(effectiveCalcMain.id, effectiveCalcMaster);
                    }
                  }}
                  className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors cursor-pointer"
                >
                  Осы бағамен жазылу
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
