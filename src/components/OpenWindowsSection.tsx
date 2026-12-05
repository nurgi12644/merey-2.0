import { CalendarClock, Clock } from 'lucide-react';
import { formatDateKk } from '../lib/format';
import type { OpenWindowSlot } from '../types';

interface OpenWindowsSectionProps {
  freedSlots: OpenWindowSlot[];
  nearSlots: OpenWindowSlot[];
  loading: boolean;
  onSelectWindow: (masterName: string, date: string, time: string) => void;
}

export function OpenWindowsSection({
  freedSlots,
  nearSlots,
  loading,
  onSelectWindow,
}: OpenWindowsSectionProps) {
  const hasFreed = freedSlots.length > 0;
  const displaySlots = hasFreed ? freedSlots : nearSlots;

  return (
    <section
      id="open-windows"
      className="py-10 sm:py-14 border-t border-[#F0D5DF] bg-[#FCE8EE]/35"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm font-medium text-[#8A4E67] mb-1.5">
              Жаңартылатын терезелер · Жедел жазылу
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#2B141D] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              {hasFreed ? 'Босап қалған уақыттар' : 'Жақын күндердегі бос уақыттар'}
            </h2>
          </div>
          <p className="text-sm text-[#6E4A59] max-w-md">
            {hasFreed
              ? 'Клиент жазылудан бас тартқан кезде босаған уақыттар осы жерде бірден көрсетіледі — 1 басу арқылы брондап үлгеріңіз.'
              : 'Кестеден біреу бас тартып, уақыт босай қалса дәл осы бөлімде бірден пайда болады. Қазір бүгін-ертеңге келесі ашық уақыттар бар:'}
          </p>
        </div>

        {loading ? (
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-8 text-center text-sm text-[#6E4A59]">
            Бос уақыттар тексерілуде...
          </div>
        ) : displaySlots.length === 0 ? (
          <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-8 text-center text-sm text-[#6E4A59]">
            Бүгін-ертеңге бос уақыттар толған. Төмендегі күнтізбеден келесі күндерді
            қараңыз.
          </div>
        ) : (
          <div className="space-y-5">
            {hasFreed && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {freedSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="bg-[#FFF9FB] border border-[#B8336A]/45 rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#B8336A] font-semibold">
                        <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                        <span>{slot.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{slot.masterName}</span>
                      </div>
                      <div className="font-display text-2xl font-semibold text-[#2B141D] tabular-nums">
                        {formatDateKk(slot.date)} · {slot.time}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectWindow(slot.masterName, slot.date, slot.time)
                      }
                      className="w-full py-2.5 px-4 text-xs sm:text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] rounded-xl transition-colors cursor-pointer"
                    >
                      Осы уақытты брондау
                    </button>
                  </div>
                ))}
              </div>
            )}

            {nearSlots.length > 0 && (
              <div className="space-y-3">
                {hasFreed && (
                  <div className="text-xs font-semibold text-[#8A4E67]">
                    Сондай-ақ бүгін-ертеңгі жақын бос терезелер:
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {nearSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-5 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs text-[#8A4E67] truncate">
                          {slot.label} · {slot.masterName}
                        </div>
                        <div className="font-display text-xl sm:text-2xl font-semibold text-[#2B141D] tabular-nums flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-[#B8336A] shrink-0" />
                          <span>
                            {formatDateKk(slot.date)}, {slot.time}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectWindow(slot.masterName, slot.date, slot.time)
                        }
                        className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#B8336A] bg-[#FCE8EE] hover:bg-[#B8336A] hover:text-white border border-[#EAC5D3] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Таңдау
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
