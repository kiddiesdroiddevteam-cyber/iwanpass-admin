import { auth } from '@/auth';
import { NextResponse, type NextRequest } from 'next/server';

const EXAM_TYPES = new Set(['common-entrance', 'junior-waec', 'jamb', 'waec', 'neco']);
const BILLING_PERIODS = new Set(['monthly', 'yearly']);
const PAGE_SIZE = 1000;

type SupabaseUser = { id: string; email?: string };

function getSupabaseSettings() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && serviceRoleKey ? { url: url.replace(/\/$/, ''), serviceRoleKey } : null;
}

async function findSupabaseUserByEmail(
  url: string,
  serviceRoleKey: string,
  email: string,
): Promise<SupabaseUser | null> {
  for (let page = 1; page <= 100; page += 1) {
    const response = await fetch(
      `${url}/auth/v1/admin/users?page=${page}&per_page=${PAGE_SIZE}`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        cache: 'no-store',
      },
    );

    if (!response.ok) throw new Error('Could not look up the administrator account.');
    const data = await response.json();
    const users: SupabaseUser[] = Array.isArray(data?.users) ? data.users : [];
    const match = users.find((user) => user.email?.toLowerCase() === email);
    if (match) return match;
    if (users.length < PAGE_SIZE) return null;
  }

  throw new Error('Account lookup reached its limit.');
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const sessionUser = session?.user as ({ email?: string; role?: string } | undefined);
  if (sessionUser?.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
  }

  const email = sessionUser.email?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: 'The administrator account has no email address.' }, { status: 403 });
  }

  let body: { email?: unknown; examType?: unknown; billingPeriod?: unknown };
  try {
    const payload = await request.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return NextResponse.json({ error: 'Invalid exam access request.' }, { status: 400 });
    }
    body = payload;
  } catch {
    return NextResponse.json({ error: 'Invalid exam access request.' }, { status: 400 });
  }

  const learnerEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (learnerEmail.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(learnerEmail)) {
    return NextResponse.json({ error: 'Enter the learner’s account email address.' }, { status: 400 });
  }
  if (typeof body.examType !== 'string' || !EXAM_TYPES.has(body.examType)
    || typeof body.billingPeriod !== 'string' || !BILLING_PERIODS.has(body.billingPeriod)) {
    return NextResponse.json({ error: 'Choose a supported exam and access duration.' }, { status: 400 });
  }

  const settings = getSupabaseSettings();
  if (!settings) {
    return NextResponse.json({ error: 'Exam access is not configured on the server.' }, { status: 503 });
  }

  try {
    const configuredAdminUserId = process.env.SUPABASE_ADMIN_USER_ID?.trim();
    const adminUser = configuredAdminUserId
      ? { id: configuredAdminUserId }
      : await findSupabaseUserByEmail(settings.url, settings.serviceRoleKey, email);
    if (!adminUser) {
      return NextResponse.json({
        error: 'No Supabase user matches the dashboard admin email. Set SUPABASE_ADMIN_USER_ID to the UUID of a Supabase admin user.',
      }, { status: 403 });
    }

    const response = await fetch(`${settings.url}/rest/v1/rpc/admin_grant_exam_access`, {
      method: 'POST',
      headers: {
        apikey: settings.serviceRoleKey,
        Authorization: `Bearer ${settings.serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_admin_user_id: adminUser.id,
        p_email: learnerEmail,
        p_exam_type: body.examType,
        p_billing_period: body.billingPeriod,
      }),
      cache: 'no-store',
    });

    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const message = typeof result?.message === 'string' ? result.message : '';
      const code = typeof result?.code === 'string' ? result.code : '';
      if (message.includes('Account not found')) {
        return NextResponse.json({ error: 'No account was found for that email.' }, { status: 404 });
      }
      if (message.includes('Administrator access required')) {
        return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
      }
      if (process.env.NODE_ENV === 'development' && (message || code)) {
        return NextResponse.json({
          error: `Supabase grant failed${code ? ` (${code})` : ''}: ${message || 'Unknown database error'}`,
        }, { status: 502 });
      }
      return NextResponse.json({ error: 'Could not grant exam access. Please try again later.' }, { status: 502 });
    }

    return NextResponse.json({ grant: result });
  } catch {
    return NextResponse.json({ error: 'The exam access service is temporarily unavailable.' }, { status: 503 });
  }
}
