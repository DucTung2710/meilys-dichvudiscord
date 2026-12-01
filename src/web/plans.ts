import type { DatabaseSync } from 'node:sqlite'
import { FREE_EXPIRES_AT, FREE_TRIAL_MS } from './free-plan.js'

export const PLAN_MONTH_MS = 30 * 86400000
export const PLANS = {
  pluna: { id:'pluna', name:'Luna', price:35000, slots:2, configs:1, statuses:5, poolTokens:10, mediaMb:10 },
  pterra: { id:'pterra', name:'Terra', price:55000, slots:4, configs:3, statuses:15, poolTokens:20, mediaMb:20 },
  psol: { id:'psol', name:'Sol', price:80000, slots:6, configs:5, statuses:25, poolTokens:30, mediaMb:30 },
  pgalaxy: { id:'pgalaxy', name:'Galaxy', price:0, slots:100, configs:10, statuses:100, poolTokens:100, mediaMb:500 }
} as const
// Galaxy is never sold: index.ts assigns it to ADMIN_IDS accounts and hides it from everyone else.
export const ADMIN_PLAN_ID = 'pgalaxy'
const PLAN_ID_LIST = Object.keys(PLANS).map(id=>`'${id}'`).join(',')
export type PlanId = keyof typeof PLANS
export type Subscription = { id:PlanId; startsAt:number; expiresAt:number; version:number }
export type SlotAccess = { ownerId:string; free:boolean; legacy:boolean; parked:boolean; configLimit:number; expiresAt:number; trialActive:boolean; trialExpiresAt:number|null }
export function isPlanId(value:unknown): value is PlanId { return typeof value==='string'&&Object.hasOwn(PLANS,value) }

export function createPlanSchema(db:DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS billing_plans(owner_id TEXT PRIMARY KEY,plan_id TEXT NOT NULL CHECK(plan_id IN (${PLAN_ID_LIST})),starts_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,version INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS billing_plan_slots(slot_id TEXT PRIMARY KEY,owner_id TEXT NOT NULL,ordinal INTEGER NOT NULL,UNIQUE(owner_id,ordinal));
    CREATE TABLE IF NOT EXISTS billing_plan_orders(request_id TEXT PRIMARY KEY,owner_id TEXT NOT NULL,plan_id TEXT NOT NULL,expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS billing_plan_notices(owner_id TEXT NOT NULL,expires_at INTEGER NOT NULL,days INTEGER NOT NULL,sent_at INTEGER NOT NULL DEFAULT 0,retry_at INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(owner_id,expires_at,days));
    DROP TRIGGER IF EXISTS remember_legacy_plan;
    CREATE TRIGGER remember_legacy_plan AFTER INSERT ON billing_slots
      WHEN NOT EXISTS (SELECT 1 FROM free_claims WHERE slot_id=NEW.id)
       AND NOT EXISTS (SELECT 1 FROM billing_plan_slots WHERE slot_id=NEW.id)
      BEGIN INSERT OR IGNORE INTO legacy_plan_accounts(owner_id) VALUES(NEW.owner_id); END;
  `)
  const schema=String(db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='billing_plans'").get()?.sql||'')
  // Rebuild when the CHECK list predates a plan id (old p40/p60/p90 ids, or no Galaxy yet); SQLite cannot alter a CHECK.
  if(!schema.includes(`'${ADMIN_PLAN_ID}'`)){
    db.exec(`BEGIN; ALTER TABLE billing_plans RENAME TO billing_plans_legacy; CREATE TABLE billing_plans(owner_id TEXT PRIMARY KEY,plan_id TEXT NOT NULL CHECK(plan_id IN (${PLAN_ID_LIST})),starts_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,version INTEGER NOT NULL); INSERT INTO billing_plans SELECT owner_id,CASE plan_id WHEN 'p40' THEN 'pluna' WHEN 'p60' THEN 'pterra' WHEN 'p90' THEN 'psol' ELSE plan_id END,starts_at,expires_at,version FROM billing_plans_legacy; DROP TABLE billing_plans_legacy; COMMIT`)
  }
}

export function slotAccess(db:DatabaseSync,now=Date.now()) {
  const rows=db.prepare(`SELECT s.id,s.owner_id,s.expires_at,f.slot_id free_id,f.claimed_at free_claimed_at,m.ordinal,p.plan_id,p.expires_at paid_until
    FROM billing_slots s LEFT JOIN free_claims f ON f.slot_id=s.id
    LEFT JOIN billing_plan_slots m ON m.slot_id=s.id LEFT JOIN billing_plans p ON p.owner_id=m.owner_id`).all() as {id:string;owner_id:string;expires_at:number;free_id:string|null;free_claimed_at:number|null;ordinal:number|null;plan_id:PlanId|null;paid_until:number|null}[]
  return new Map<string,SlotAccess>(rows.map(row=>{
    const managed=row.ordinal!==null,active=managed&&Number(row.paid_until)>now&&isPlanId(row.plan_id)
    const free=managed?!active&&row.ordinal===0:Boolean(row.free_id)
    const parked=managed&&(active?row.ordinal!>=PLANS[row.plan_id!].slots:row.ordinal!==0)
    const trialExpiresAt=row.free_id&&Number(row.free_claimed_at)?Number(row.free_claimed_at)+FREE_TRIAL_MS:null
    const trialActive=Boolean(trialExpiresAt&&trialExpiresAt>now)
    return [row.id,{ownerId:row.owner_id,free,parked,legacy:!managed&&!row.free_id,trialActive,trialExpiresAt,configLimit:trialActive?1:free||parked?0:active?PLANS[row.plan_id!].configs:1,expiresAt:trialActive?trialExpiresAt!:parked?0:free?FREE_EXPIRES_AT:managed?Number(row.paid_until):row.expires_at}]
  }))
}

// Shared by web and workers: expiry works even when the dashboard is offline.
export function syncPlanExpiry(db:DatabaseSync,now=Date.now()) {
  const entitled=`m.ordinal < CASE p.plan_id ${Object.values(PLANS).map(plan=>`WHEN '${plan.id}' THEN ${plan.slots}`).join(' ')} ELSE 0 END`
  const next=`CASE WHEN p.expires_at>? AND ${entitled} THEN p.expires_at WHEN p.expires_at<=? AND m.ordinal=0 THEN ? ELSE 0 END`
  db.prepare(`UPDATE billing_slots SET expires_at=(SELECT ${next} FROM billing_plan_slots m JOIN billing_plans p ON p.owner_id=m.owner_id WHERE m.slot_id=billing_slots.id)
    WHERE id IN (SELECT slot_id FROM billing_plan_slots)`).run(now,now,FREE_EXPIRES_AT)
  return Number(db.prepare('DELETE FROM billing_slots WHERE expires_at<=? AND id NOT IN (SELECT slot_id FROM billing_plan_slots) AND id NOT IN (SELECT slot_id FROM free_claims)').run(now).changes)
}

export function reminderDays(expiresAt:number,now=Date.now()) {
  const left=expiresAt-now
  return left<=0?0:left<=86400000?1:left<=3*86400000?3:left<=7*86400000?7:null
}
