type ProviderResult = {
  data: { id?: string | null } | null
  error: unknown
}

export type BookingNotification = 'accepted' | 'unconfirmed' | 'not_requested'

/** Resend can resolve with an error. Acceptance is not inbox delivery. */
export async function attemptBookingNotification(
  kind: 'pending-admin' | 'confirmation' | 'decline' | 'manual-confirmation',
  send: () => Promise<ProviderResult>,
): Promise<Exclude<BookingNotification, 'not_requested'>> {
  try {
    const { data, error } = await send()
    if (!error && typeof data?.id === 'string' && data.id.trim()) {
      return 'accepted'
    }
    console.error('Booking notification not accepted', { kind })
  } catch {
    // Network failures do not tell us whether the provider accepted the mail.
    console.error('Booking notification outcome unknown', { kind })
  }
  return 'unconfirmed'
}
