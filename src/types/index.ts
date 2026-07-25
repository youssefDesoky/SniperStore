/** Shared domain model for the whole application. */

export interface Employee {
  uid: string;
  name: string;
  address: string;
  phone: string;
  photoURL: string;
  role: 'admin' | 'employee';
  createdAt: number;
}

export interface MenuItemSize {
  name: string;
  sellingPrice: number;
  purchasePrice: number;
  additionalCosts: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  purchasePrice: number;
  additionalCosts: number;
  sellingPrice: number;
  stock: number;
  hasSizes: boolean;
  sizes: MenuItemSize[];
  createdAt: number;
}

export interface MenuCategory {
  id: string;
  name: string;
  createdAt: number;
}

export interface Device {
  id: string;
  name: string;
  singlePricePerHour: number;
  isMulti: boolean;
  multiPricePerHour: number | null;
  status: 'available' | 'active';
  createdAt: number;
}

export type SessionType = 'single' | 'multi';
export type TimerMode = 'open' | 'countdown';

export interface SessionItem {
  itemId: string;
  name: string;
  sizeName: string | null;
  qty: number;
  sellingPrice: number;
  purchasePrice: number;
  additionalCosts: number;
}

export interface Session {
  id: string;
  deviceId: string;
  deviceName: string;
  customerName: string;
  type: SessionType;
  pricePerHour: number;
  timerMode: TimerMode;
  /** epoch ms when the session started */
  startTime: number;
  /** countdown length in minutes (only when timerMode === 'countdown') */
  durationMinutes: number | null;
  items: SessionItem[];
  status: 'active' | 'paid';
  /** attendance doc id (the shift) this session belongs to */
  shiftId: string;
  timeTotal: number;
  itemsTotal: number;
  total: number;
  /** billed minutes, written at checkout */
  billedMinutes: number;
  paidAt: number | null;
}

export interface DirectSale {
  id: string;
  itemId: string;
  name: string;
  sizeName: string | null;
  qty: number;
  sellingPrice: number;
  purchasePrice: number;
  additionalCosts: number;
  shiftId: string;
  soldAt: number;
}

export type TournamentFormat = 'points' | 'knockout' | 'mixed';

export interface Participant {
  name: string;
  points: number;
  wins: number;
  losses: number;
  draws: number;
  eliminated: boolean;
}

export interface Match {
  id: string;
  p1: string;
  p2: string;
  score1: number | null;
  score2: number | null;
  winner: string | null;
  round: number;
  played: boolean;
}

export interface Tournament {
  id: string;
  name: string;
  format: TournamentFormat;
  participants: Participant[];
  matches: Match[];
  status: 'active' | 'completed';
  winner: string | null;
  shiftId: string;
  createdAt: number;
  completedAt: number | null;
}

export interface Attendance {
  /** doc id === date string 'YYYY-MM-DD' (local) */
  id: string;
  employeeId: string;
  employeeName: string;
  checkIn: number;
  checkOut: number | null;
  checkInLocation: { latitude: number; longitude: number };
}

/** Location of the venue — check-in is only allowed inside this radius. */
export const TARGET_LOCATION = { latitude: 30.3047651, longitude: 31.7183537 };
export const ALLOWED_RADIUS_METERS = 200;
