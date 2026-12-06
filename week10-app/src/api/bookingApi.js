export async function submitBooking(payload) {
  if (!payload || typeof payload !== "object") throw new TypeError("Invalid payload.");
  await new Promise((r) => setTimeout(r, Math.floor(500 + Math.random() * 1000)));
  if (Math.random() < 0.2) throw new Error("The booking service is currently busy. Please try again.");
  const ref = Math.random().toString(36).substring(2, 8).toUpperCase();
  return { reference: `RWX-${ref}`, timestamp: new Date().toISOString(), ...payload };
}
