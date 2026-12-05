import { Camera, Check, Sparkles, Upload, Wand2 } from 'lucide-react';
import { ChangeEvent, useState } from 'react';
import { formatPrice } from '../lib/format';
import type { LashStylistResult, ServiceItem } from '../types';

interface LashStylistSectionProps {
  services: ServiceItem[];
  onSelectStyle: (serviceId: string, masterName: string, addonIds?: string[]) => void;
}

interface LashStylePreset {
  id: string;
  serviceMatch: string;
  isEffectAddon?: boolean;
  title: string;
  subtitle: string;
  curl: string;
  densityLevel: number; // 1..5
  bestFor: string;
  summary: string;
}

const STYLE_PRESETS: LashStylePreset[] = [
  {
    id: 'classic',
    serviceMatch: 'Классика',
    title: 'Классика (1D)',
    subtitle: 'Табиғи сұлулық · 1 талшық',
    curl: 'C немесе B иілімі',
    densityLevel: 2,
    bestFor: 'Күнделікті нәзік көрініс пен өз кірпігін айқындауды қалайтындарға',
    summary: 'Тушь жаққандай ұқыпты, көзге салмақ түсірмейтін жеңіл нәтиже.',
  },
  {
    id: '2d',
    serviceMatch: '2D',
    title: '2D көлем',
    subtitle: 'Жұмсақ қалыңдық · 2 талшық',
    curl: 'C / CC иілімі',
    densityLevel: 3,
    bestFor: 'Сиректеу кірпікті толықтырып, табиғи бірақ айқын көзқарас алуға',
    summary: 'Ең сұранысқа ие әмбебап стиль — күнделікті де, кешке де үйлесімді.',
  },
  {
    id: '3d',
    serviceMatch: '3D',
    title: '3D көлем',
    subtitle: 'Үлпілдек айқындық · 3 талшық',
    curl: 'CC / D иілімі',
    densityLevel: 4,
    bestFor: 'Боянбай-ақ мәнерлі көзқарас пен қанық сызық қалайтындарға',
    summary: 'Ультражұқа кашемир талшықпен көз жиегін айқындап көрсетеді.',
  },
  {
    id: '4d',
    serviceMatch: '4D',
    title: '4D мега көлем',
    subtitle: 'Қанық сән · 4 талшық',
    curl: 'D иілімі',
    densityLevel: 5,
    bestFor: 'Фотосессия, той-мереке және батыл, драмалық образға',
    summary: 'Терең, көлемді және ұзақ сақталатын барқыттай қанық көзқарас.',
  },
  {
    id: 'effects',
    serviceMatch: '2D',
    isEffectAddon: true,
    title: 'Лисий / Лучики · L, M, CC',
    subtitle: 'Көз пішінін модельдеу эффектісі',
    curl: 'L, M немесе CC иілімі',
    densityLevel: 4,
    bestFor: 'Дөңгелек көзді ұзартуға немесе түсіңкі қабақты көтеруге',
    summary: 'Түрлі иілімдер мен сәулелі екпін көз пішінін визуалды түзетеді.',
  },
  {
    id: 'lamination',
    serviceMatch: 'Ламинирование ресниц',
    title: 'Ламинирование ресниц',
    subtitle: 'Өз кірпігіңізге иілім мен күтім',
    curl: 'Табиғи көтерілген иілім',
    densityLevel: 1,
    bestFor: 'Тік өсетін табиғи кірпікті өсірусіз көтеріп, нәрлендіруге',
    summary: 'Кератин мен бояу арқылы өз кірпігіңіз 6 аптаға дейін иіліп тұрады.',
  },
];

const PREFERENCE_OPTIONS = [
  'Табиғи әрі жеңіл көрініс',
  'Күнделікті айқын көлем',
  'Көзді ұзарту (Лисий / L, M иілім)',
  'Мерекелік қанық көлем',
];

function LashCurvePreviewSvg({ densityLevel, isWinged }: { densityLevel: number; isWinged?: boolean }) {
  const lashCount = 12 + densityLevel * 3;
  const rays = Array.from({ length: lashCount }, (_, idx) => {
    const t = idx / (lashCount - 1);
    const x = 18 + t * 144;
    const baseY = 48 - Math.sin(t * Math.PI) * 14;
    const baseLen = 10 + densityLevel * 2.5;
    const extraWing = isWinged ? t * 10 : Math.sin(t * Math.PI) * 5;
    const len = baseLen + extraWing;
    const spread = (t - 0.5) * 14;
    const x2 = x + spread + (isWinged ? t * 6 : 0);
    const y2 = baseY - len;
    return { x, baseY, x2, y2, thick: densityLevel >= 4 ? 1.7 : 1.2 };
  });

  return (
    <svg
      viewBox="0 0 180 64"
      className="w-full h-14 text-[#2B141D]"
      aria-hidden="true"
    >
      {rays.map((r, i) => (
        <path
          key={i}
          d={`M ${r.x} ${r.baseY} Q ${(r.x + r.x2) / 2} ${r.baseY - 6} ${r.x2} ${r.y2}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={r.thick}
          strokeLinecap="round"
          opacity={0.85}
        />
      ))}
      <path
        d="M 16 48 Q 90 26 164 48"
        fill="none"
        stroke="#B8336A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

async function resizeImageToDataUrl(file: File): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Файлды оқу мүмкін болмады.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onerror = () => reject(new Error('Суретті жүктеу мүмкін болмады.'));
      img.onload = () => {
        const maxSide = 1024;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxSide || height > maxSide) {
          const scale = maxSide / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Суретті өңдеу сәтсіз аяқталды.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const targetMime =
          file.type === 'image/png' || file.type === 'image/webp'
            ? file.type
            : 'image/jpeg';
        const outUrl = canvas.toDataURL(targetMime, 0.88);
        const base64 = outUrl.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
        resolve({ base64, mimeType: targetMime, previewUrl: outUrl });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function LashStylistSection({
  services,
  onSelectStyle,
}: LashStylistSectionProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('2d');
  const [preference, setPreference] = useState<string>(PREFERENCE_OPTIONS[0]);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [photoMime, setPhotoMime] = useState<string>('image/jpeg');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState<LashStylistResult | null>(null);

  const activePreset =
    STYLE_PRESETS.find((p) => p.id === selectedPresetId) ?? STYLE_PRESETS[1];

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiError('');
    setAiResult(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAiError('Тек JPG, PNG немесе WEBP форматындағы фото жүктеңіз.');
      return;
    }

    try {
      const processed = await resizeImageToDataUrl(file);
      setPhotoPreview(processed.previewUrl);
      setPhotoBase64(processed.base64);
      setPhotoMime(processed.mimeType);
    } catch {
      setAiError('Фотоны өңдеу мүмкін болмады. Басқа суретті таңдап көріңіз.');
    }
  }

  async function handleAnalyzePhoto() {
    if (!photoBase64) {
      setAiError('Алдымен көзіңіз немесе бет-әлпетіңіз анық көрінетін фото жүктеңіз.');
      return;
    }
    setAiError('');
    setAnalyzing(true);

    try {
      const res = await fetch('/api/lash-stylist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: photoBase64,
          mimeType: photoMime,
          preference,
        }),
      });
      const data = (await res.json()) as {
        recommendation?: LashStylistResult;
        error?: string;
      };
      if (!res.ok || !data.recommendation) {
        setAiError(
          data.error || 'Фотоны талдау мүмкін болмады. Қайталап көріңіз.',
        );
        return;
      }

      setAiResult(data.recommendation);

      const recName = data.recommendation.recommendedServiceName.toLowerCase();
      const matchedPreset = STYLE_PRESETS.find((p) => {
        if (recName.includes('эффект') || recName.includes('изгиб')) return p.id === 'effects';
        if (recName.includes('ламин')) return p.id === 'lamination';
        return p.serviceMatch.toLowerCase() === recName;
      });
      if (matchedPreset) {
        setSelectedPresetId(matchedPreset.id);
      }
    } catch {
      setAiError('Сервермен байланыс үзілді. Қайталап көріңіз.');
    } finally {
      setAnalyzing(false);
    }
  }

  function handleBookPreset(preset: LashStylePreset) {
    const match =
      services.find((s) => s.name === preset.serviceMatch) ??
      services.find((s) => !s.isAddon) ??
      services[0];
    if (!match) return;

    if (preset.isEffectAddon) {
      const addon = services.find(
        (s) => s.masterName === match.masterName && s.isAddon,
      );
      onSelectStyle(match.id, match.masterName, addon ? [addon.id] : []);
      return;
    }
    onSelectStyle(match.id, match.masterName, []);
  }

  function getPriceRangeText(preset: LashStylePreset): string {
    const matching = services.filter((s) => s.name === preset.serviceMatch);
    if (matching.length === 0) return '4 000 ₸-дан';
    const addonCost = preset.isEffectAddon ? 1000 : 0;
    const min = Math.min(...matching.map((s) => s.price)) + addonCost;
    const max = Math.max(...matching.map((s) => s.price)) + addonCost;
    return min === max
      ? formatPrice(min)
      : `${formatPrice(min)} – ${formatPrice(max)}`;
  }

  return (
    <section id="stylist" className="py-12 sm:py-16 border-t border-[#F0D5DF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm font-medium text-[#8A4E67] mb-1.5">
              Жеке стиль көмекшісі · Фото талдау және салыстыру
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#2B141D] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Фото бойынша кірпік стилін таңдау
            </h2>
          </div>
          <p className="text-sm text-[#6E4A59] max-w-md">
            Өз фотоңызды жүктеп, көз пішініңізге сай кірпік стилі мен иілімін
            анықтаңыз немесе барлық стильдерді салыстырып көріңіз.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Photo Upload & Visual Preview */}
          <div className="lg:col-span-5 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#2B141D]">
                  1. Фотоңызды жүктеңіз
                </span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B8336A] bg-[#FCE8EE] hover:bg-[#F7D7E3] border border-[#EAC5D3] rounded-lg cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  {photoPreview ? 'Фотоны ауыстыру' : 'Фото таңдау'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#EAC5D3] bg-[#FDF2F5] relative flex items-center justify-center">
                {photoPreview ? (
                  <>
                    <img
                      src={photoPreview}
                      alt="Жүктелген фото"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-[#2B141D]/85 via-[#2B141D]/45 to-transparent text-white">
                      <div className="text-xs text-[#FCE8EE]">
                        Таңдалған стиль: {activePreset.curl}
                      </div>
                      <div className="font-display text-xl font-semibold">
                        {activePreset.title}
                      </div>
                    </div>
                  </>
                ) : (
                  <label className="w-full h-full flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:bg-[#FCE8EE]/45 transition-colors">
                    <Camera className="w-8 h-8 text-[#B8336A] mb-2.5" />
                    <span className="text-sm font-semibold text-[#2B141D]">
                      Көзіңіз анық көрінетін фото жүктеңіз
                    </span>
                    <span className="text-xs text-[#6E4A59] mt-1 max-w-xs">
                      JPG, PNG немесе WEBP · Фото тек талдау сәтінде қолданылады,
                      сайтта сақталмайды
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Preference Selector */}
            <div className="space-y-2">
              <label
                htmlFor="stylist-preference"
                className="block text-xs font-semibold text-[#2B141D]"
              >
                Қалаған нәтижеңіз
              </label>
              <select
                id="stylist-preference"
                value={preference}
                onChange={(e) => setPreference(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
              >
                {PREFERENCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {aiError && (
              <div
                role="alert"
                className="px-4 py-3 text-xs sm:text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
              >
                {aiError}
              </div>
            )}

            <button
              type="button"
              onClick={handleAnalyzePhoto}
              disabled={analyzing || !photoBase64}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] disabled:opacity-55 rounded-xl transition-colors cursor-pointer"
            >
              <Wand2 className="w-4 h-4" />
              {analyzing ? 'Көз пішіні талдануда...' : 'Фото бойынша стильді анықтау'}
            </button>

            {aiResult && (
              <div className="bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#B8336A]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Стилист талдауының нәтижесі</span>
                </div>

                <div className="space-y-1">
                  <div className="text-xs text-[#6E4A59]">
                    Көз пішіні: <strong className="text-[#2B141D]">{aiResult.eyeShape}</strong>
                  </div>
                  <div className="font-display text-2xl font-semibold text-[#2B141D]">
                    Ұсыныс: {aiResult.recommendedServiceName}
                  </div>
                  <div className="text-xs text-[#8A4E67] tabular-nums">
                    Иілім: {aiResult.recommendedCurl} · Ұзындық: {aiResult.recommendedLength}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#4B2C38] leading-relaxed">
                  {aiResult.reason}
                </p>

                {aiResult.alternatives.length > 0 && (
                  <div className="pt-2 border-t border-[#F0D5DF] space-y-1">
                    <div className="text-xs font-semibold text-[#2B141D]">
                      Балама нұсқалар:
                    </div>
                    {aiResult.alternatives.map((alt, i) => (
                      <div key={i} className="text-xs text-[#5A3646]">
                        <strong>{alt.styleName}:</strong> {alt.note}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Interactive Style Comparison Grid + Active Preview */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {STYLE_PRESETS.map((preset) => {
                const isSelected = preset.id === activePreset.id;
                const priceText = getPriceRangeText(preset);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`text-left rounded-2xl p-4 sm:p-5 border transition-colors cursor-pointer space-y-2.5 ${
                      isSelected
                        ? 'bg-[#FFF9FB] border-[#B8336A] shadow-xs'
                        : 'bg-[#FFF9FB] border-[#F0D5DF] hover:border-[#B8336A]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-[#8A4E67]">{preset.subtitle}</div>
                        <div className="font-display text-2xl font-semibold text-[#2B141D] mt-0.5">
                          {preset.title}
                        </div>
                      </div>
                      {isSelected && (
                        <span className="w-6 h-6 rounded-full bg-[#B8336A] text-white inline-flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <LashCurvePreviewSvg
                      densityLevel={preset.densityLevel}
                      isWinged={preset.id === 'effects'}
                    />

                    <p className="text-xs text-[#5A3646] leading-relaxed">
                      {preset.summary}
                    </p>

                    <div className="pt-2 border-t border-[#F3DCE4] flex items-center justify-between text-xs">
                      <span className="text-[#8A4E67]">{preset.curl}</span>
                      <span className="font-bold text-[#B8336A] tabular-nums">
                        {priceText}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Style Action Bar */}
            <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-[#8A4E67]">Таңдалған стиль сипаттамасы</div>
                <div className="font-display text-2xl font-semibold text-[#2B141D]">
                  {activePreset.title} — {getPriceRangeText(activePreset)}
                </div>
                <p className="text-xs sm:text-sm text-[#5A3646]">
                  Кімдерге жарасады: {activePreset.bestFor}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleBookPreset(activePreset)}
                className="px-5 py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Осы стильге жазылу
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
