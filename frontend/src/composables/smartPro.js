import { call } from 'frappe-ui'
import { ref } from 'vue'

// Project Dashboard, Project Tasks, Projects, Employee Date Request, Employee Project
// Assignment and Timesheets come from the Smart Pro app. They stay hidden unless the app
// is installed and the switch on Merabt Settings is on.
export const smartProEnabled = ref(false)
export const smartProInstalled = ref(false)
export const smartProLoaded = ref(false)

let statusPromise = null

export function ensureSmartProStatus() {
  if (!statusPromise) {
    statusPromise = call('merabt_crm.portal_api.api.get_smart_pro_status')
      .then((data) => {
        const payload = data?.message ?? data ?? {}
        smartProInstalled.value = Boolean(payload.installed)
        smartProEnabled.value = Boolean(payload.enabled)
      })
      .catch(() => {
        // Fail closed: keep the Smart Pro pages hidden when the status cannot be checked.
        smartProEnabled.value = false
      })
      .finally(() => {
        smartProLoaded.value = true
      })
  }
  return statusPromise
}
