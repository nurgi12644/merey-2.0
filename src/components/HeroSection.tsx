import { ArrowRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { StudioInfo } from '../types';

interface HeroSectionProps {
  studio: StudioInfo;
  reviewCount: number;
  averageRating: string;
  onBookNow: () => void;
  onViewPrices: () => void;
}

export function HeroSection({
  studio,
  reviewCount,
  averageRating,
  onBookNow,
  onViewPrices,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="pt-8 pb-12 sm:pt-12 sm:pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 sm:p-10">
            <div>
              <p className="text-xs sm:text-sm font-medium tracking-wide text-[#8A4E67] mb-4">
                {studio.tagline} · {studio.workingHours}
              </p>

              <h1
                className="font-display font-semibold text-[#2B141D] leading-[1.08] tracking-tight mb-5"
                style={{
                  fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)',
                  textWrap: 'balance',
                }}
              >
                Табиғи сұлулық пен мінсіз көзқарас
              </h1>

              <p className="text-base sm:text-[17px] leading-relaxed text-[#5A3646] max-w-[54ch] mb-8">
                {studio.name} — әр клиенттің көз пішініне сай жеке модельдеу,
                жеңіл кореялық талшықтар және жайлы демалыс атмосферасы.
                Таңертең боянуға уақыт жұмсамай, әр күн сайын мінсіз көрініңіз.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onBookNow}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8336A]"
              >
                Алдын ала жазылу
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onViewPrices}
                className="inline-flex items-center px-5 py-3.5 text-sm font-semibold text-[#6E2947] bg-[#FCE8EE] hover:bg-[#F8D6E1] border border-[#ECC3D2] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Бағалар тізімін көру
              </button>
            </div>
          </div>

          {/* Right Media Column */}
          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#F0D5DF] bg-[#FCE8EE] min-h-[320px] sm:min-h-[400px]">
            {!imgError ? (
              <img
                src="/src/assets/images/hero_lash_studio_1796296831216.jpg"
                alt="Merey Beauty Studia — кірпік өсіру шеберінің жұмысы"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full lg:h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#FCE8EE] to-[#F7D1DF]">
                <Sparkles className="w-10 h-10 text-[#B8336A] mb-3" />
                <p className="font-display text-2xl font-semibold text-[#2B141D]">
                  {studio.name}
                </p>
                <p className="text-sm text-[#6E4A59] mt-1">
                  Мінсіз көзқарас эстетикасы
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-xl px-5 py-4">
            <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] tabular-nums">
              4–6 апта
            </div>
            <div className="text-xs sm:text-sm text-[#6E4A59] mt-1">
              Кірпік ұсталу мерзімі
            </div>
          </div>

          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-xl px-5 py-4">
            <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] tabular-nums">
              90–120 мин
            </div>
            <div className="text-xs sm:text-sm text-[#6E4A59] mt-1">
              Ұқыпты рәсім уақыты
            </div>
          </div>

          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-xl px-5 py-4">
            <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] tabular-nums">
              100%
            </div>
            <div className="text-xs sm:text-sm text-[#6E4A59] mt-1">
              Кореялық премиум талшықтар
            </div>
          </div>

          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-xl px-5 py-4">
            <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] tabular-nums">
              {averageRating} / 5 ({reviewCount})
            </div>
            <div className="text-xs sm:text-sm text-[#6E4A59] mt-1">
              Клиенттердің орташа бағасы
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
