/* Shape of the game data. Shared by every script file. */
type Cat = 'Commercial' | 'Office' | 'Logistics' | 'Industry';
type Zone = 'C' | 'I' | 'P' | 'H' | 'F' | 'O' | 'W';
type Mode = 'truck' | 'train' | 'ship';
type SatKey = string;
type MatKey = 'solid' | 'glass' | 'light' | 'metal' | 'skin';

interface Kind { n: string; cat: Cat; zone: Zone; size: number; price: number; inc: number; work: number; hq?: number; d: string; out?: string; in?: Record<string, number>; rate?: number; maps?: number[]; dig?: number }
interface Biz { k: string; l: number; v: number; done?: number; dur?: number; p?: number; prest?: number; wear?: number; dep?: { left: number; total: number; g: number }; sv?: number; sg?: number; fresh?: number; mgr?: number; promo?: number; cool?: number }
interface RivalShop { r: string; k: string; l: number; war?: number; weak?: number; reactType?: 'upgrade' | 'discount' | 'delivery'; reactUntil?: number; reactCool?: number }
interface Plot { id: string; map: number; d: string; x: number; z: number; size: number; zone: Zone; r: number; c: number; no: number }
interface Haul { n: string; cost: number; load: number; t: number }
interface Unit { key: string; mode: Mode; k: string; i: number; def: Haul; t: number }
interface Offer { id: string; who: string; c: string; q: number; time: number; hard: number; pay: number; till: number; taken?: number }
interface Contract { back?: Record<string, string>; who: string; c: string; q: number; pay: number; time: number; end: number; got: number }
/** Pirates alongside: a trade shipment, or one of the company's own ships */
interface Raid { kind: 'order' | 'fleet'; key?: string; end: number; ransom: number; loss: number }
interface Standing { n: string; w: number; me?: number }

/* Everything that goes into the save file */
/** Where a satellite comes down: a point on the globe, the nearest open island, and the building it hits, if any */
interface Spot { m: number; u: number[]; id: string }
interface State {
  stew: { until: number; renew: number; on: Record<string, number>; log: { d: string; c: number }[]; spent: number };
  dock: number; tower: { lv: number; end: number }; mars: { st: number; end: number; got: Record<string, number> };
  exp: { known: number[]; trip: { m: number; from: number; at: number; end: number } | null };
  dis: { next: number; now: any; ins: number; lost: any[]; count: number; last: any };
  sea: { scan: number; safe: number; raid: Raid | null; lost: number; beat: number; next: number; aim?: Record<string, number> };
  up: { day: number; owed: number }; deep: { st: number; sb: number; moon: number; boost: number; trips: number; ast: { end: number; cost: number; i: number } | null };
  auc: { w: number; price: number; max: number; done: number }; trophies: string[];
  seen: number;
  cal: { d: number; done: number; until: number; boost: number; base: { trips: number; don: number }; w: number; wdone: number; wbase: { cars: number; exp: number; built: number; goal: number } };
  tax: { next: number; due: number; issued: number; good: number; paid: number; gave: number; srv?: number };
  rd: Record<string, number>; mkt: Record<string, number[]>; mktT: number; divT: number; port: Record<string, { q: number; cost: number }>; ad: { end: number; cool: number } | null; resort: Record<string, number>; fran: Record<string, number>; lux: Record<string, number>; hqs: { color?: string; logo?: string; flags?: number; lights?: number; garden?: number; statue?: number }; show: { k: string; end: number } | null; tender: { n: string; cap: number; till: number; end?: number; back?: number } | null; nextTender: number; trophy: string[]; rdSpent: number; mega: Record<string, number>;
  donated: number;
  v: number; t: number; cash: number; name: string; started: boolean; hq: number; map: number; maps: number[]; dist: string[];
  b: Record<string, Biz>;
  veh: Record<string, number>; trains: number; ships: Record<string, number>; cargo: Record<Mode, string>;
  stock: Record<string, number>; press: Record<string, number>; autoSell: Record<string, boolean>; autoBuy: Record<string, boolean>;
  orders: { g: string; m: number; q: number; pay: number; left: number; total?: number; from?: number; at?: number; held?: number }[];
  stats: { up: number; sold: number; trips: number; cars: number; exp: number; built: number }; daily: { day: string; streak: number }; dm: { day: string; list: { id: string; target: number; from: number }[]; prize: number; done: string[] } | null; week: { k: string; earned: number; sold: number; up: number; target: number; prize: number; done: string[] } | null; ach: string[]; hist: number[][]; tutDone: boolean;
  offers: (Offer | null)[]; con: Contract | null; won: number;
  ev: { k: string; end: number; cost: number } | null; lastEv?: string; nextEv: number;
  auto: { on: boolean; keep: number };
  space: { lab?: number; orb?: Record<string, number>; built: number; sats: Record<SatKey, number>; re?: number; big: Record<string, number>; fuel: Record<string, number[]>; fall: { k: string; i: number; left: number; to?: Spot } | null; drop: { k: string; left: number; to: Spot } | null; junk: { k: string; u: number[]; m: number; val: number; left: number; trip?: number }[]; rock: { k: string; i: number; left: number; total: number } | null; next: number; m: { k: SatKey; ready: number; cost: number; land?: boolean[] } | null; spent: number };
  rv: Record<string, RivalShop>; rvV: number; rvT: number; acq: Record<string, { v: number }>;
  goal: number; earned: number; logi: number; inv: number; saved: number;
  set: { sound: boolean; sky: 'cycle' | 'day' | 'sunset' | 'night'; hi: boolean | null; music?: boolean; weather?: boolean; share?: boolean; saver?: boolean; phys?: boolean; autoq?: boolean; shareCity?: boolean };
}

type V3 = import('three').Vector3;
type Obj3D = import('three').Object3D;
type Group3 = import('three').Group;
type Mat4 = import('three').Matrix4;
type Geom3 = import('three').BufferGeometry;
type Color3 = import('three').Color;
type Mesh3 = import('three').Mesh;
type Box3D = import('three').Box3;
type P3 = number[];

interface PlotView { p: Plot; o: Group3 | null; top?: number; pop?: any; vents?: number[][]; load?: any; arrow?: Obj3D | null; box?: Box3D }
interface Mover {
  o: Group3; sp: number; plan: (m: Mover) => number[]; at: number[]; path: number[][]; s: number; wait: number; x: number; z: number; ry: number;
  key?: string; u?: Unit; len?: number; stop?: number; v?: number; seg?: string; fresh?: number; leg?: number; box?: Group3; arrive?: (m: Mover) => void;
}
type Anim = ((t: number) => void) & { keep?: number };
interface World { dock?: any; yard?: any[];
  mega?: any; resorts?: any; showG?: any;
  deco?: any;
  id: number; g: Group3; hw: number; hd: number; A: number; B: number; RN: number; CN: number; view: any;
  plots: Record<string, PlotView>; unit: Mover[]; cars: any[]; anim: Anim[];
  quay?: { x0: number; x1: number; z: number; cx: number }; spurX?: number; ferry?: { x: number; z: number };
  isles?: { m: number; box: Box3D }[]; curtain?: Record<string, any>; pool?: any; tr?: any; sh?: any[]; cr?: any[]; trS?: number; trainVisualLevel?: number; people?: any;
}
