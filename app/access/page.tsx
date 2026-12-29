'use client';

import { useState, type FormEvent } from 'react';
import { DashbaordComponent } from '@/components/dashboard';
import { Header } from '@/components/Header';
import { Paragraph } from '@/components/Paragraph';

const EXAMS = [
  { id: 'common-entrance', name: 'Common Entrance' },
  { id: 'junior-waec', name: 'Junior WAEC' },
  { id: 'jamb', name: 'JAMB' },
  { id: 'waec', name: 'WAEC' },
  { id: 'neco', name: 'NECO' },
] as const;

type Grant = {
  email: string;
  fullName: string;
  examType: string;
  billingPeriod: 'monthly' | 'yearly';
  expiresAt: string;
};

export default function ExamAccessPage() {
  const [email, setEmail] = useState('');
  const [examType, setExamType] = useState<(typeof EXAMS)[number]['id']>('jamb');
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [grant, setGrant] = useState<Grant | null>(null);

  const submitGrant = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setGrant(null);

    try {
      const response = await fetch('/api/admin/grant-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, examType, billingPeriod }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not grant exam access.');
      setGrant(result.grant);
      setEmail('');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not grant exam access. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const durationLabel = billingPeriod === 'monthly' ? '1 month' : '1 year';

  return (
    <div className="flex min-h-screen">
      <div className="border-r border-[#E4E7EC] bg-white">
        <DashbaordComponent />
      </div>

      <main className="flex-1 bg-[rgba(228,231,236,0.2)] p-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6">
            <Header text="Exam access" />
            <Paragraph text="Grant an account access to an exam and its study tools." />
          </div>

          <section className="rounded-xl border border-[#E6E9EE] bg-white p-6 shadow-sm" aria-labelledby="grant-access-title">
            <div className="mb-6">
              <h2 id="grant-access-title" className="text-lg font-semibold text-gray-900">Grant exam access</h2>
              <p className="mt-1 text-sm text-gray-500">Access extends any active access the account already has for this exam.</p>
            </div>

            <form onSubmit={submitGrant} className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(180px,1fr)_minmax(150px,.8fr)_auto] md:items-end">
              <label className="block text-sm font-medium text-gray-700">
                Account email
                <input
                  required
                  type="email"
                  autoComplete="email"
                  maxLength={320}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm font-normal text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="learner@example.com"
                />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                Exam
                <select
                  value={examType}
                  onChange={(event) => setExamType(event.target.value as typeof examType)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {EXAMS.map((exam) => <option key={exam.id} value={exam.id}>{exam.name}</option>)}
                </select>
              </label>

              <label className="block text-sm font-medium text-gray-700">
                Duration
                <select
                  value={billingPeriod}
                  onChange={(event) => setBillingPeriod(event.target.value as 'monthly' | 'yearly')}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="monthly">1 month</option>
                  <option value="yearly">1 year</option>
                </select>
              </label>

              <button
                type="submit"
                disabled={submitting || !email.trim()}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Granting…' : 'Grant access'}
              </button>
            </form>

            {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {grant && (
              <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm leading-6 text-green-900">
                Access granted to <strong>{grant.fullName || grant.email}</strong> ({grant.email}) for {EXAMS.find((exam) => exam.id === grant.examType)?.name ?? grant.examType}, {durationLabel}, through {new Date(grant.expiresAt).toLocaleDateString('en-NG', { dateStyle: 'long' })}.
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
