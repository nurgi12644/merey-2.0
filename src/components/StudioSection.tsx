import {
  Check,
  Clock,
  Copy,
  DoorOpen,
  ExternalLink,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useState } from 'react';
import { buildWhatsAppUrl } from '../lib/format';
import type { StudioInfo } from '../types';

interface StudioSectionProps {
  studio: StudioInfo;
}

const FALLBACK_2GIS_URL =
  'https://2gis.kz/aktobe/search/%D0%90%D0%B1%D0%B8%D0%BB%D0%BA%D0%B0%D0%B9%D1%8B%D1%80%20%D1%85%D0%B0%D0%BD%D0%B0%2088%20%D0%9D%D0%B5%D0%BA%D0%B5%20%D0%A1%D0%B0%D1%80%D0%B0%D0%B9%D1%8B';

function getSafeMapUrl(url?: string): string {
  if (!url) return FALLBACK_2GIS_URL;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : FALLBACK_2GIS_URL;
  } catch {
    return FALLBACK_2GIS_URL;
  }
}

export function StudioSection({ studio }: StudioSectionProps) {
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  const safe2GisUrl = getSafeMapUrl(studio.twoGisUrl);

  async function handleCopyAddress() {
    try {
      await navigator.clipboard.writeText(studio.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section id="studio" className="py-12 sm:py-16 border-t border-[#F0D5DF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#F0D5DF] bg-[#FCE8EE] aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto lg:min-h-[420px]">
            {!imgError ? (
              <img
                src="/assets/aistudio/d41a98fb-ab4f-4e3b-8ecc-5886b951a0b4_51fed14f.jpg"
                alt="Merey Beauty Studia интерьері"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover object-[center_58%]"
              />
            ) : (
              <div className="w-full h-full min-h-[260px] flex items-center justify-center bg-gradient-to-br from-[#FCE8EE] to-[#F7D7E3] p-8">
                <span className="font-display text-2xl font-semibold text-[#2B141D]">
                  {studio.name}
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#8A4E67] mb-1.5">
                Мекенжай және 2GIS бағыт · Жайлы студия
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#2B141D] mb-3">
                {studio.name} мекенжайы
              </h2>
              <p className="text-sm sm:text-base text-[#5A3646] leading-relaxed">
                Әр рәсім ортопедиялық кушеткада, тыныш әрі стерильді ортада
                өтеді. Бізді 2GIS картасы арқылы оңай таба аласыз.
              </p>
            </div>

            <div className="space-y-3.5 pt-4 border-t border-[#F3DCE4] text-sm text-[#2B141D]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#B8336A] mt-0.5 shrink-0" />
                <span className="font-medium leading-snug">{studio.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#B8336A] shrink-0" />
                <span>{studio.workingHours}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#B8336A] shrink-0" />
                <a
                  href={`tel:${studio.phone.replace(/[^\d+]/g, '')}`}
                  className="hover:text-[#B8336A] underline underline-offset-4 tabular-nums"
                >
                  {studio.phone}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Instagram className="w-4 h-4 text-[#B8336A] shrink-0" />
                <span>{studio.instagram}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={safe2GisUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                2GIS картада ашу
                <ExternalLink className="w-4 h-4" />
              </a>

              {(() => {
                const waUrl = buildWhatsAppUrl(
                  studio.whatsappPhone || studio.phone,
                  `Сәлеметсіз бе! ${studio.name} студиясына жазылу бойынша сұрағым бар еді.`,
                );
                if (!waUrl) return null;
                return (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#1F6144] bg-[#EDF8F2] hover:bg-[#DCF1E5] border border-[#BBE2CD] rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                );
              })()}

              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#5A3646] bg-[#FCE8EE] hover:bg-[#F7D7E3] border border-[#EAC5D3] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#1F6144]" />
                    <span>Көшірілді</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Мекенжайды көшіру</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Studio Entrance Schedule Card */}
        {studio.entranceGuide && studio.entranceGuide.length > 0 && (
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-4">
              <DoorOpen className="w-5 h-5 text-[#B8336A] shrink-0" />
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D]">
                Студияға кіру тәртібі
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studio.entranceGuide.map((rule, idx) => {
                const parts = rule.split('—');
                const timeHeading = parts[0]?.trim() ?? '';
                const detail = parts.slice(1).join('—').trim();
                return (
                  <div
                    key={idx}
                    className="bg-[#FDF2F5] border border-[#F0D5DF] rounded-xl p-4 space-y-1"
                  >
                    {detail ? (
                      <>
                        <div className="text-sm font-bold text-[#B8336A] tabular-nums">
                          {timeHeading}
                        </div>
                        <p className="text-sm text-[#4B2C38] leading-relaxed">
                          {detail}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-[#4B2C38] leading-relaxed">
                        {rule}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
