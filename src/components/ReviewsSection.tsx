import { CheckCircle2, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { formatShortDateKk } from '../lib/format';
import type { ReviewItem, ServiceItem } from '../types';

interface ReviewsSectionProps {
  reviews: ReviewItem[];
  services: ServiceItem[];
  averageRating: string;
  onReviewAdded: (review: ReviewItem) => void;
}

export function ReviewsSection({
  reviews,
  services,
  averageRating,
  onReviewAdded,
}: ReviewsSectionProps) {
  const [authorName, setAuthorName] = useState('');
  const [serviceName, setServiceName] = useState(services[0]?.name ?? 'Классика (1D)');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (authorName.trim().length < 2) {
      setErrorMsg('Атыңызды енгізіңіз.');
      return;
    }
    if (comment.trim().length < 5) {
      setErrorMsg('Пікір мәтіні тым қысқа.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: authorName.trim(),
          serviceName,
          rating,
          comment: comment.trim(),
        }),
      });
      const data = (await res.json()) as { review?: ReviewItem; error?: string };
      if (!res.ok || !data.review) {
        setErrorMsg(data.error || 'Пікір жіберу мүмкін болмады.');
        return;
      }

      onReviewAdded(data.review);
      setAuthorName('');
      setComment('');
      setRating(5);
      setSuccessMsg('Пікіріңіз сәтті жарияланды! Рақмет!');
    } catch {
      setErrorMsg('Сервермен байланыс қатесі.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="reviews" className="py-12 sm:py-16 border-t border-[#F0D5DF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-medium text-[#8A4E67] mb-1.5">
              Клиенттер пікірлері · Орташа баға {averageRating} / 5
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#2B141D] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Пікірлер және әсерлер
            </h2>
          </div>
          <p className="text-sm text-[#6E4A59] tabular-nums">
            Барлығы {reviews.length} расталған пікір
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Reviews List */}
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-8 text-center text-sm text-[#6E4A59]">
                Әзірге пікірлер жоқ. Алғашқы болып пікір қалдырыңыз!
              </div>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-base text-[#2B141D]">
                        {rev.authorName}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-[#8A4E67]">
                        <span>{rev.serviceName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDateKk(rev.createdAt)}</span>
                      </div>
                    </div>

                    <div
                      aria-label={`Баға: ${rev.rating} / 5`}
                      className="flex items-center gap-0.5 text-[#B8336A]"
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= rev.rating
                              ? 'fill-[#B8336A] text-[#B8336A]'
                              : 'text-[#E3C1CE]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-[#4B2C38] leading-relaxed">
                    {rev.comment}
                  </p>
                </article>
              ))
            )}
          </div>

          {/* Write a Review Form */}
          <div className="lg:col-span-5 bg-[#FFF9FB] border border-[#F0D5DF] rounded-2xl p-6 sm:p-7">
            <h3 className="font-display text-2xl font-semibold text-[#2B141D] mb-1.5">
              Өз пікіріңізді қалдырыңыз
            </h3>
            <p className="text-xs sm:text-sm text-[#6E4A59] mb-5">
              Студия қызметі туралы ойыңызбен бөлісіңіз.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="review-author"
                  className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                >
                  Атыңыз
                </label>
                <input
                  id="review-author"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Мысалы: Динара"
                  required
                  maxLength={60}
                  className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] placeholder:text-[#9D7887] focus:outline-none focus:border-[#B8336A]"
                />
              </div>

              <div>
                <label
                  htmlFor="review-service"
                  className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                >
                  Қандай қызмет алдыңыз?
                </label>
                <select
                  id="review-service"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] focus:outline-none focus:border-[#B8336A]"
                >
                  {services
                    .filter((s) => !s.isAddon)
                    .map((s) => (
                      <option key={s.id} value={`${s.masterName} · ${s.name}`}>
                        {s.masterName} · {s.name}
                      </option>
                    ))}
                  <option value="Жалпы қызмет">Жалпы қызмет</option>
                </select>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#2B141D] mb-1.5">
                  Бағалау
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRating(num)}
                      aria-label={`${num} жұлдыз`}
                      className="p-1.5 rounded-lg hover:bg-[#FCE8EE] transition-colors cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          num <= rating
                            ? 'fill-[#B8336A] text-[#B8336A]'
                            : 'text-[#DFBAC8]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-medium text-[#6E4A59] tabular-nums">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="block text-sm font-semibold text-[#2B141D] mb-1.5"
                >
                  Пікіріңіз
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Жұмыс сапасы, кірпіктің ұсталуы және студия туралы әсеріңіз..."
                  required
                  maxLength={500}
                  className="w-full px-4 py-2.5 text-sm bg-[#FDF2F5] border border-[#EAC5D3] rounded-xl text-[#2B141D] placeholder:text-[#9D7887] focus:outline-none focus:border-[#B8336A]"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="px-4 py-2.5 text-sm text-[#8F2438] bg-[#FCEEEF] border border-[#F0C2CB] rounded-xl"
                >
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="flex items-center gap-2 px-4 py-2.5 text-sm text-[#1F6144] bg-[#EDF8F2] border border-[#BBE2CD] rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full px-5 py-3 text-sm font-semibold text-white bg-[#B8336A] hover:bg-[#9E2155] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                {submitting ? 'Жіберілуде...' : 'Пікірді жариялау'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
