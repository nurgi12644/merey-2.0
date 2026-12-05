import type { BookingStatus } from '../types';

export function formatPrice(amount: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(amount)} ₸`;
}

export function formatServicePrice(price: number, isAddon?: boolean): string {
  if (price === 0) return 'Тегін';
  if (isAddon) return `+${formatPrice(price)}`;
  return formatPrice(price);
}

export function formatDateKk(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-').map(Number);
  const months = [
    'қаңтар',
    'ақпан',
    'наурыз',
    'сәуір',
    'мамыр',
    'маусым',
    'шілде',
    'тамыз',
    'қыркүйек',
    'қазан',
    'қараша',
    'желтоқсан',
  ];
  return `${day} ${months[month - 1] ?? ''} ${year}`;
}

export function formatShortDateKk(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return formatDateKk(`${yyyy}-${mm}-${dd}`);
}

export function getStatusLabel(status: BookingStatus): string {
  switch (status) {
    case 'pending':
      return 'Күтілуде';
    case 'confirmed':
      return 'Расталды';
    case 'completed':
      return 'Аяқталды';
    case 'cancelled':
      return 'Бас тартылды';
  }
}

export function getStatusClasses(status: BookingStatus): string {
  switch (status) {
    case 'pending':
      return 'text-[#8F4D1E] bg-[#FDF3E8] border-[#ECCFA8]';
    case 'confirmed':
      return 'text-[#1F6144] bg-[#EDF8F2] border-[#BBE2CD]';
    case 'completed':
      return 'text-[#5A2D46] bg-[#F7E9EF] border-[#E7C6D4]';
    case 'cancelled':
      return 'text-[#8F2438] bg-[#FCEEEF] border-[#F0C2CB]';
  }
}

export function buildWhatsAppUrl(phone: string, message: string): string | null {
  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith('7')) {
    digits = `7${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
