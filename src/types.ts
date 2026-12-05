export type ServiceCategory =
  | 'Кірпік өсіру'
  | 'Қосымша эффектілер'
  | 'Ламинация және күтім'
  | 'Шешу және түзету';

export type MasterName = 'Топ Мастер Мерей' | 'Мастер Нарқыз' | 'Мастер Аңсаған';

export interface ServiceItem {
  id: string;
  masterName: string;
  name: string;
  category: ServiceCategory;
  price: number;
  isAddon?: boolean;
  durationMinutes: number;
  description: string;
  imageUrl?: string;
  popular: boolean;
  active: boolean;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface BookingItem {
  id: string;
  bookingCode: string;
  masterName: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  durationMinutes?: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  clientName: string;
  clientPhone: string;
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  authorName: string;
  serviceName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface StudioInfo {
  name: string;
  tagline: string;
  address: string;
  twoGisUrl: string;
  entranceGuide: string[];
  phone: string;
  whatsappPhone?: string;
  instagram: string;
  workingHours: string;
  timeSlots: string[];
  notice: string;
  masters: string[];
}

export interface BlockedSlotItem {
  id: string;
  masterName: string; // 'all' or specific master
  date: string; // YYYY-MM-DD
  time: string; // 'all' or HH:mm
  reason: string;
  createdAt: string;
}

export interface AuthStatusResponse {
  configured: boolean;
  envManaged: boolean;
  hasRecovery?: boolean;
  hasEnvUsername?: boolean;
  username?: string;
}

export interface OpenWindowSlot {
  id: string;
  masterName: string;
  date: string;
  time: string;
  kind: 'freed' | 'open';
  label: string;
}

export interface LashStylistResult {
  eyeShape: string;
  recommendedServiceName: string;
  recommendedCurl: string;
  recommendedLength: string;
  reason: string;
  alternatives: Array<{
    styleName: string;
    note: string;
  }>;
}
