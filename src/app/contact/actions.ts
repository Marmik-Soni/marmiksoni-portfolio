'use server';

import { headers } from 'next/headers';
import type { ContactState } from '@/lib/contact';
import { deliverContact } from '@/lib/deliverContact';

/** The form without JavaScript. With it, the form posts to /api/contact (its route.ts says why). */
export async function submitContact(
  _previous: ContactState,
  formData: FormData
): Promise<ContactState> {
  return deliverContact(formData, await headers());
}
