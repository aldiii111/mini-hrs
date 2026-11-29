import { NextRequest } from 'next/server';
import { handleLeaveReview } from '@/features/admin/action/leave-review';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleLeaveReview(request, id, 'APPROVED');
}
