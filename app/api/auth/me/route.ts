import { connection, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  await connection();

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Sesi tidak valid atau belum login.' },
        { status: 401 }
      );
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    console.error('GET /api/auth/me error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat profil pengguna aktif.' },
      { status: 500 }
    );
  }
}
