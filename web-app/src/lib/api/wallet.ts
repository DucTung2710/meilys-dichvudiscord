import { apiFetch } from "./client"

export type WalletEntry = {
  id: string
  kind: "topup" | "plan" | "debit"
  provider: string
  invoice: string
  amount: number
  status: "pending" | "paid" | "expired" | "failed" | "debit"
  message: string | null
  created_at: string
}

export type Wallet = {
  balance: number
  sepay: boolean
  card2k: boolean
  history: WalletEntry[]
}

export type DepositOrder = {
  id: string
  invoice: string
  amount: number
  status: "pending" | "paid" | "expired" | "failed"
  qr_image: string
  bank_bin: string
  account_number: string
  account_name: string
  expires_at: string
}

export type CardFee = { telco: string; value: number; fees: number; receive: number }

export type CardResult = { status: "pending" | "paid" | "failed"; invoice: string; amount: number; message: string | null }

export const CARD_TELCOS = ["VIETTEL", "VINAPHONE", "MOBIFONE", "VNMOBI", "GARENA", "ZING"] as const

export const walletApi = {
  get: () => apiFetch<Wallet>("/wallet"),
  deposit: (amount: number) => apiFetch<DepositOrder>("/wallet/deposit", { method: "POST", body: { amount } }),
  cardFees: () => apiFetch<CardFee[]>("/wallet/card/fees"),
  card: (body: { telco: string; amount: number; serial: string; code: string }) =>
    apiFetch<CardResult>("/wallet/card", { method: "POST", body }),
  /** Buy or extend a plan from the wallet balance. */
  buyPlan: (plan: string) => apiFetch<{ balance: number }>("/wallet/buy", { method: "POST", body: { plan } }),
}
