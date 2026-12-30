export const PACKAGES = {
  single: { label: 'Single Bottle', qty: 1, free: 0, was: 50000, price: 26500 },
  starter: { label: 'Buy 2 Get 1 Free', qty: 3, free: 1, was: 150000, price: 53000 },
  popular: { label: 'Buy 4 Get 2 Free', qty: 6, free: 2, was: 300000, price: 106000 },
} as const;
export type PackageKey = keyof typeof PACKAGES;
export const STATUS: Record<string, string> = { new: 'New', missed_call: 'Missed call', follow_up: 'Follow up', confirmed: 'Confirmed', with_agent: 'With delivery agent', delivered_paid: 'Delivered & paid', failed: 'Delivery failed', cancelled: 'Cancelled' };
export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
export const today = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
export const STATES = 'Abia,Adamawa,Akwa Ibom,Anambra,Bauchi,Bayelsa,Benue,Borno,Cross River,Delta,Ebonyi,Edo,Ekiti,Enugu,FCT Abuja,Gombe,Imo,Jigawa,Kaduna,Kano,Katsina,Kebbi,Kogi,Kwara,Lagos,Nasarawa,Niger,Ogun,Ondo,Osun,Oyo,Plateau,Rivers,Sokoto,Taraba,Yobe,Zamfara'.split(',');
