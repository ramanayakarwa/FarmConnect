// Prevent a late polling response from moving a booking backwards.
// The database revision is the primary ordering signal. The explicit
// workflow order is a fallback for older deployments where revision may
// not yet be returned by the API.
const STATUS_ORDER = {
  pending: 0,
  accepted: 1,
  on_the_way: 2,
  arrived: 3,
  work_started: 4,
  completed: 5,
};

const PAYMENT_ORDER = {
  pending: 0,
  paid: 1,
};

function isNewerRevision(previous, incoming) {
  const previousRevision = Number(previous?.revision);
  const incomingRevision = Number(incoming?.revision);

  return (
    Number.isFinite(previousRevision) &&
    Number.isFinite(incomingRevision) &&
    previous.revision != null &&
    incoming.revision != null &&
    previousRevision > incomingRevision
  );
}

export function mergeBooking(previous, incoming) {
  if (!previous) return incoming;
  if (!incoming) return previous;

  const merged = { ...previous, ...incoming };
  const previousStatusOrder = STATUS_ORDER[previous.status];
  const incomingStatusOrder = STATUS_ORDER[incoming.status];

  const olderRevision = isNewerRevision(previous, incoming);
  const olderStatus =
    Number.isInteger(previousStatusOrder) &&
    Number.isInteger(incomingStatusOrder) &&
    previousStatusOrder > incomingStatusOrder;

  // Never let stale API/polling data revert a later service stage.
  if (olderRevision || olderStatus) {
    merged.status = previous.status;
    merged.service_status = previous.service_status || previous.status;
    merged.completed_at = previous.completed_at || merged.completed_at;
  }

  // Payment and feedback are one-way milestones too.
  const previousPaymentOrder = PAYMENT_ORDER[previous.payment_status];
  const incomingPaymentOrder = PAYMENT_ORDER[incoming.payment_status];
  if (
    previous.payment_status === 'paid' ||
    (Number.isInteger(previousPaymentOrder) &&
      Number.isInteger(incomingPaymentOrder) &&
      previousPaymentOrder > incomingPaymentOrder)
  ) {
    merged.payment_status = previous.payment_status;
    merged.paid_at = previous.paid_at || merged.paid_at;
  }

  if (previous.feedback_rating != null) {
    merged.feedback_rating = previous.feedback_rating;
    merged.feedback_text = previous.feedback_text;
    merged.feedback_at = previous.feedback_at || merged.feedback_at;
  }

  // Keep the greatest known revision for subsequent merges.
  if (previous.revision != null && incoming.revision != null) {
    merged.revision = Math.max(
      Number(previous.revision) || 0,
      Number(incoming.revision) || 0
    );
  } else if (previous.revision != null) {
    merged.revision = previous.revision;
  }

  return merged;
}

export function mergeBookings(current = [], incoming = []) {
  const previousById = new Map(
    current.map((booking) => [String(booking.id), booking])
  );

  return incoming.map((booking) =>
    mergeBooking(previousById.get(String(booking.id)), booking)
  );
}
