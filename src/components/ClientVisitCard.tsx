import { Check, Clock, Copy, Download, MapPin, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { formatDateKk, formatPrice } from '../lib/format';
import type { StudioInfo } from '../types';

export interface VisitCardBooking {
  bookingCode: string;
  clientName: string;
  masterName: string;
  serviceName: string;
  servicePrice: number;
  durationMinutes?: number;
  date: string;
  time: string;
  status?: string;
}

interface ClientVisitCardProps {
  booking: VisitCardBooking;
  studio: StudioInfo;
}

export function extractCabinetPlace(address: string): string {
  const match = address.match(
    /(\d+\s*-?\s*қабат[^,]*,\s*\d+\s*-?\s*кабинет|\d+\s*-?\s*кабинет)/i,
  );
  if (match && match[0]) {
    return match[0].trim();
  }
  return '2-қабат, 15-кабинет';
}

export function formatProcedureTimeRange(
  startTime: string,
  durationMinutes?: number,
): { range: string; durationLabel: string } {
  const mins =
    typeof durationMinutes === 'number' && durationMinutes > 0
      ? durationMinutes
      : 120;
  const parts = startTime.split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return { range: startTime, durationLabel: `${mins} мин` };
  }
  const totalMins = parts[0] * 60 + parts[1] + mins;
  const endH = Math.floor(totalMins / 60) % 24;
  const endM = totalMins % 60;
  const endTime = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  return {
    range: `${startTime} – ${endTime}`,
    durationLabel: `${mins} мин`,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function downloadVisitCardPng(
  booking: VisitCardBooking,
  studio: StudioInfo,
): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1050;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const placeText = extractCabinetPlace(studio.address);
  const { range, durationLabel } = formatProcedureTimeRange(
    booking.time,
    booking.durationMinutes,
  );

  // Outer blush studio canvas
  const bg = ctx.createLinearGradient(0, 0, 1050, 600);
  bg.addColorStop(0, '#FCE8EE');
  bg.addColorStop(1, '#F7D7E3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1050, 600);

  // Business / Visit Card body
  ctx.fillStyle = '#FFF9FB';
  drawRoundedRect(ctx, 36, 36, 978, 528, 26);
  ctx.fill();
  ctx.strokeStyle = '#DFB3C5';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner hairline border like a printed luxury визитка
  drawRoundedRect(ctx, 50, 50, 950, 500, 20);
  ctx.strokeStyle = '#F0D5DF';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left accent bar inside top header
  ctx.fillStyle = '#B8336A';
  ctx.fillRect(82, 82, 56, 3.5);

  ctx.fillStyle = '#8A4E67';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('ЖЕКЕ КЛИЕНТ ВИЗИТКАСЫ', 82, 110);

  ctx.fillStyle = '#2B141D';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(studio.name, 82, 150);

  // Booking code on top right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8A4E67';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('ТІРКЕУ КОДЫ', 966, 106);
  ctx.fillStyle = '#B8336A';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(booking.bookingCode, 966, 144);
  ctx.textAlign = 'left';

  // Client Name Showcase Band
  ctx.fillStyle = '#FDF2F5';
  drawRoundedRect(ctx, 82, 174, 886, 92, 16);
  ctx.fill();
  ctx.strokeStyle = '#EAC5D3';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#8A4E67';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('ҚҰРМЕТТІ КЛИЕНТ', 108, 204);

  ctx.fillStyle = '#2B141D';
  ctx.font = 'bold 36px Georgia, serif';
  const clippedClient =
    booking.clientName.length > 34
      ? `${booking.clientName.slice(0, 32)}…`
      : booking.clientName;
  ctx.fillText(clippedClient, 108, 246);

  // Two Highlight Cards: Procedure Time & Place / Cabinet Number
  // Box 1: Time
  ctx.fillStyle = '#FCE8EE';
  drawRoundedRect(ctx, 82, 286, 432, 114, 16);
  ctx.fill();
  ctx.fillStyle = '#8A4E67';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('ПРОЦЕДУРА УАҚЫТЫ', 108, 318);
  ctx.fillStyle = '#2B141D';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${formatDateKk(booking.date)}`, 108, 354);
  ctx.fillStyle = '#B8336A';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`${range}  (${durationLabel})`, 108, 384);

  // Box 2: Place / Cabinet Number
  ctx.fillStyle = '#FCE8EE';
  drawRoundedRect(ctx, 536, 286, 432, 114, 16);
  ctx.fill();
  ctx.fillStyle = '#8A4E67';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('ОРЫН / КАБИНЕТ НӨМІРІ', 562, 318);
  ctx.fillStyle = '#2B141D';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(placeText, 562, 356);
  ctx.fillStyle = '#5A3646';
  ctx.font = '500 17px sans-serif';
  ctx.fillText(`Шебер: ${booking.masterName}`, 562, 384);

  // Service & Price line
  const priceText =
    booking.servicePrice === 0 ? 'Тегін' : formatPrice(booking.servicePrice);
  ctx.fillStyle = '#8A4E67';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('ҚЫЗМЕТ ЖӘНЕ ҚҰНЫ', 82, 436);
  ctx.fillStyle = '#2B141D';
  ctx.font = 'bold 24px sans-serif';
  const srvLine = `${booking.serviceName}  —  ${priceText}`;
  ctx.fillText(srvLine.length > 52 ? `${srvLine.slice(0, 50)}…` : srvLine, 82, 468);

  // Bottom studio footer
  ctx.strokeStyle = '#F0D5DF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(82, 492);
  ctx.lineTo(968, 492);
  ctx.stroke();

  ctx.fillStyle = '#5A3646';
  ctx.font = '500 16px sans-serif';
  const footerLine = `${studio.address}  ·  ${studio.phone}  ·  ${studio.instagram}`;
  ctx.fillText(
    footerLine.length > 82 ? `${footerLine.slice(0, 80)}…` : footerLine,
    82,
    524,
  );

  const link = document.createElement('a');
  link.download = `merey-vizitka-${booking.bookingCode}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function ClientVisitCard({ booking, studio }: ClientVisitCardProps) {
  const [copied, setCopied] = useState(false);

  const placeNumber = extractCabinetPlace(studio.address);
  const { range, durationLabel } = formatProcedureTimeRange(
    booking.time,
    booking.durationMinutes,
  );
  const priceText =
    booking.servicePrice === 0 ? 'Тегін' : formatPrice(booking.servicePrice);

  async function handleCopy() {
    const text =
      `${studio.name} — Клиент визиткасы\n` +
      `Клиент: ${booking.clientName}\n` +
      `Код: ${booking.bookingCode}\n` +
      `Процедура уақыты: ${formatDateKk(booking.date)}, ${range} (${durationLabel})\n` +
      `Орын / Кабинет: ${placeNumber}\n` +
      `Шебер: ${booking.masterName}\n` +
      `Қызмет: ${booking.serviceName} (${priceText})\n` +
      `Мекенжай: ${studio.address}\n` +
      `Телефон: ${studio.phone}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard ignored if browser blocks
    }
  }

  return (
    <div className="space-y-4">
      {/* Luxury Business / Appointment Card (Визитка) */}
      <div className="relative overflow-hidden rounded-2xl border border-[#DFB3C5] bg-gradient-to-br from-[#FFF9FB] via-[#FDF2F5] to-[#FCE8EE] p-4 sm:p-5 shadow-xs">
        <div className="rounded-xl border border-[#F0D5DF] bg-[#FFF9FB]/80 p-5 sm:p-6 space-y-5">
          {/* Card Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#F0D5DF]">
            <div>
              <div className="w-10 h-0.5 bg-[#B8336A] mb-2" />
              <div className="text-[11px] font-semibold tracking-wider uppercase text-[#8A4E67] inline-flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-[#B8336A]" />
                Жеке клиент визиткасы
              </div>
              <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] mt-0.5">
                {studio.name}
              </div>
            </div>

            <div className="text-left sm:text-right">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A4E67]">
                Тіркеу коды
              </div>
              <div className="text-xl font-bold text-[#B8336A] font-mono tabular-nums mt-0.5">
                {booking.bookingCode}
              </div>
            </div>
          </div>

          {/* Client Name Centerpiece */}
          <div className="bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A4E67]">
              Клиент есімі
            </div>
            <div className="font-display text-2xl sm:text-3xl font-semibold text-[#2B141D] mt-0.5">
              {booking.clientName}
            </div>
          </div>

          {/* Procedure Time & Place / Cabinet Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="bg-[#FCE8EE]/70 border border-[#EAC5D3] rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A4E67] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#B8336A]" />
                Процедура уақыты
              </div>
              <div className="text-base sm:text-lg font-bold text-[#2B141D] tabular-nums">
                {formatDateKk(booking.date)}
              </div>
              <div className="text-sm sm:text-base font-bold text-[#B8336A] tabular-nums">
                {range}{' '}
                <span className="text-xs font-medium text-[#6E4A59]">
                  ({durationLabel})
                </span>
              </div>
            </div>

            <div className="bg-[#FCE8EE]/70 border border-[#EAC5D3] rounded-xl p-4 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A4E67] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#B8336A]" />
                Орын / Кабинет нөмірі
              </div>
              <div className="text-base sm:text-lg font-bold text-[#2B141D]">
                {placeNumber}
              </div>
              <div className="text-xs sm:text-sm font-medium text-[#5A3646]">
                Шебер: {booking.masterName}
              </div>
            </div>
          </div>

          {/* Procedure & Price */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
            <div>
              <span className="text-xs text-[#8A4E67] block">Таңдалған қызмет</span>
              <span className="font-semibold text-[#2B141D]">
                {booking.serviceName}
              </span>
            </div>
            <div className="sm:text-right">
              <span className="text-xs text-[#8A4E67] block">Жалпы құны</span>
              <span className="text-base font-bold text-[#B8336A] tabular-nums">
                {priceText}
              </span>
            </div>
          </div>

          {/* Card Footer */}
          <div className="pt-3.5 border-t border-[#F0D5DF] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5A3646]">
            <span>
              {studio.address} · {studio.phone}
            </span>
            {studio.twoGisUrl && (
              <a
                href={studio.twoGisUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#B8336A] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                2GIS картадан қарау →
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Card Export / Copy Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => downloadVisitCardPng(booking, studio)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#2B141D] bg-[#FCE8EE] hover:bg-[#F5D3DF] border border-[#E6B8CA] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#B8336A]" />
          Визитканы сақтау (PNG)
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#5A3646] bg-[#FDF2F5] hover:border-[#B8336A] border border-[#EAC5D3] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-[#1F6144]" />
              Көшірілді
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              Мәтінді көшіру
            </>
          )}
        </button>
      </div>
    </div>
  );
}
