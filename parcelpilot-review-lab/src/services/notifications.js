// Demo stand-in for a non-idempotent external dispatch notification provider.
// A real provider may send an SMS, push notification, or driver assignment event.
export function sendDispatchNotification(shipment) {
  console.log(`[dispatch-notification] ${shipment.reference} assigned to ${shipment.driver}`);
  return { accepted: true };
}
