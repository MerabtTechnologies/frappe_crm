import { watch } from 'vue'
import { merabtSettings } from '@/composables/settings'

/** Same default as server: feature on until Merabt Settings is saved with the check off. */
export function requirePaymentForWonDeal() {
  const value = merabtSettings.value?.require_payment_for_won_deal
  return value === undefined || value === null ? true : Boolean(Number(value))
}

/** Paid Amount on the deal (or unsaved payment rows that will update it on save). */
export function dealHasPaidAmount(doc) {
  if (!doc) return false
  const paid = Number(doc.custom_paid_amount)
  if (!Number.isNaN(paid) && paid > 0) return true
  return (doc.custom_payments || []).some((row) => Number(row?.paid_amount) > 0)
}

function syncCustomPaymentsReadOnly(document) {
  if (!document) return
  if (!document.fieldPropertyOverrides) {
    document.fieldPropertyOverrides = {}
  }
  const key = 'custom_payments'
  if (!document.fieldPropertyOverrides[key]) {
    document.fieldPropertyOverrides[key] = {}
  }
  document.fieldPropertyOverrides[key].read_only = requirePaymentForWonDeal()
    ? 1
    : 0
}

/** Keep Payments child table editable only when payment is not required for Won. */
export function useDealPaymentsFieldRules(document) {
  watch(
    merabtSettings,
    () => syncCustomPaymentsReadOnly(document),
    { immediate: true, deep: true },
  )
}

/**
 * @param {{ doc: object, originalDoc?: object }} document
 * @param {{ status?: string }} [pendingChanges]
 * @param {(status: string) => { type?: string }} getDealStatus
 */
export function canSaveWonStatus(document, pendingChanges, getDealStatus) {
  const pendingStatus = pendingChanges?.status
  const effectiveStatus = pendingStatus ?? document.doc?.status
  const movingToWon =
    effectiveStatus && getDealStatus(effectiveStatus).type === 'Won'

  if (!movingToWon) {
    return { allow: true, movingToWon: false }
  }

  if (!dealHasPaidAmount(document.doc)) {
    const previousStatus = document.originalDoc?.status
    if (previousStatus && document.doc?.status !== previousStatus) {
      document.doc.status = previousStatus
    }
    return { allow: false, movingToWon: true }
  }

  return { allow: true, movingToWon: true }
}