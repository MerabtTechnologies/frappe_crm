<template>
  <LayoutHeader>
    <template #left-header>
      <ViewBreadcrumbs v-model="viewControls" routeName="Tasks" />
    </template>
    <template #right-header>
      <CustomActions
        v-if="tasksListView?.customListActions"
        :actions="tasksListView.customListActions"
      />
      <Button
        variant="ghost"
        :label="filterByIssues ? __('Show All') : __('Only with Issues')"
        iconLeft="lucide-tag"
        @click="filterByIssues = !filterByIssues"
      />
      <Button
        variant="solid"
        :label="__('Create')"
        iconLeft="lucide-plus"
        @click="createTask"
      />
    </template>
  </LayoutHeader>
  <ViewControls
    ref="viewControls"
    v-model="tasks"
    v-model:loadMore="loadMore"
    v-model:resizeColumn="triggerResize"
    v-model:updatedPageCount="updatedPageCount"
    doctype="CRM Task"
    :filters="openTaskFilters"
  />
  <div class="mt-4 p-2 bg-surface-base">
    <!-- Filters and Create are provided by ViewControls -->

    <!-- 3-column layout: Today / Overdue / Upcoming -->
    <div class="overflow-x-auto">
      <div class="flex gap-4 md:grid md:grid-cols-3">
        <div
          class="bg-surface-elevation-1 border border-outline-gray-2 rounded shadow-sm p-3"
          style="min-width: 260px; flex: 0 0 260px"
        >
          <div
            class="mb-2 px-2 border-solid border-b border-outline-gray-3 justify-between flex"
          >
            <div class="font-semibold mb-2 text-center">{{ __('Today') }}</div>
            <div class="font-semibold mb-2 text-center">
              {{ `[${todayItems.length}]` }}
            </div>
          </div>
          <div class="flex flex-col gap-2">
            <TaskItem
              v-for="item in todayItems"
              :key="item.name"
              :item="item"
              :actions="actions"
              @open="showTask"
              @redirect="redirect"
            />
          </div>
        </div>

        <div
          class="bg-surface-elevation-1 border border-outline-gray-2 rounded shadow-sm p-3"
          style="min-width: 260px; flex: 0 0 260px"
        >
          <div
            class="mb-2 px-2 border-solid border-b border-outline-gray-3 justify-between flex"
          >
            <div class="font-semibold mb-2 text-center">
              {{ __('Overdue') }}
            </div>
            <div class="font-semibold mb-2 text-center">
              {{ `[${overdueItems.length}]` }}
            </div>
          </div>
          <div class="flex flex-col gap-2">
            <TaskItem
              v-for="item in overdueItems"
              :key="item.name"
              :item="item"
              :actions="actions"
              @open="showTask"
              @redirect="redirect"
            />
          </div>
        </div>

        <div
          class="bg-surface-elevation-1 border border-outline-gray-2 rounded shadow-sm p-3"
          style="min-width: 260px; flex: 0 0 260px"
        >
          <div
            class="mb-2 px-2 border-solid border-b border-outline-gray-3 justify-between flex"
          >
            <div class="font-semibold mb-2 text-center">
              {{ __('Upcoming') }}
            </div>
            <div class="font-semibold mb-2 text-center">
              {{ `[${upcomingItems.length}]` }}
            </div>
          </div>
          <div class="flex flex-col gap-2">
            <TaskItem
              v-for="item in upcomingItems"
              :key="item.name"
              :item="item"
              :actions="actions"
              @open="showTask"
              @redirect="redirect"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
  <ListFooter
    v-if="tasks.data?.data?.length"
    v-model="tasks.data.page_length_count"
    class="border-t px-3 py-2 sm:px-5"
    :options="{
      rowCount: tasks.data.row_count,
      totalCount: tasks.data.total_count,
    }"
    @loadMore="() => loadMore++"
  />
  <IssueModal
    v-if="showTaskCreateModal"
    v-model="showTaskCreateModal"
    v-model:reloadIssues="tasks"
    :defaults="ticket"
  />
</template>

<script setup>
import ViewBreadcrumbs from '@/components/ViewBreadcrumbs.vue'
import CustomActions from '@/components/CustomActions.vue'
import LayoutHeader from '@/components/LayoutHeader.vue'
import ViewControls from '@/components/ViewControls.vue'
import TaskItem from '@/components/TaskItem.vue'
import IssueModal from '@/components/Modals/IssueModal.vue'
import { useDoctypeModal } from '@/composables/doctypeModal'
import { getMeta } from '@/stores/meta'
import { usersStore } from '@/stores/users'
import { formatDate, timeAgo } from '@/utils'
import { call } from 'frappe-ui'
import { ListFooter } from 'frappe-ui/experimental'
import { computed, ref, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const { getFormattedPercent, getFormattedFloat, getFormattedCurrency } =
  getMeta('CRM Task')
const { getUser } = usersStore()
const { showModal } = useDoctypeModal()

const router = useRouter()

const tasksListView = ref(null)

// tasks data is loaded in the ViewControls component
const tasks = ref({})
const loadMore = ref(1)
const triggerResize = ref(1)
const updatedPageCount = ref(20)
const viewControls = ref(null)

// Done / Canceled tasks are never shown in the board columns, so filter them on the server.
const openTaskFilters = { status: ['not in', ['Done', 'Canceled']] }

watch(
  () => tasks.value?.data?.page_length_count,
  (val, old_value) => {
    if (!val || val === old_value) return
    updatedPageCount.value = val
  },
)

// show issue model
const showTaskCreateModal = ref(false)

const ticket = ref({
  name: '',
  subject: '',
  title: '',
  description: '',
  custom_task: '',
  custom_assigned_to: '',
  opening_date: '',
  opening_time: '',
  status: 'Backlog',
  priority: 'Low',
  issue_type: '',
  resolution_details: '',
  reference_doctype: 'CRM Lead',
  reference_docname: '',
})

// Map of taskId -> issue count, kept up to date for the loaded page of tasks
const issueCounts = ref({})
let issueCountsRequestId = 0

watch(
  () => tasks.value?.data?.data,
  async (data) => {
    const names = (Array.isArray(data) ? data : [])
      .map((task) => task.name)
      .filter(Boolean)
    const requestId = ++issueCountsRequestId
    if (!names.length) {
      issueCounts.value = {}
      return
    }
    try {
      const counts = await call(
        'merabt_crm.portal_api.api.get_task_issue_counts',
        { tasks: JSON.stringify(names) },
      )
      if (requestId === issueCountsRequestId) issueCounts.value = counts || {}
    } catch (e) {
      if (requestId === issueCountsRequestId) issueCounts.value = {}
    }
  },
  { immediate: true },
)

const issueTaskIds = computed(
  () => new Set(Object.keys(issueCounts.value).filter((key) => issueCounts.value[key])),
)

const filterByIssues = ref(false)

const rows = computed(() => {
  if (!tasks.value?.data?.data) return []

  const viewType = tasks.value.data.view_type

  // Kanban uses the full dataset
  if (viewType === 'kanban') {
    return getKanbanRows(tasks.value.data.data, tasks.value.data.fields)
  }

  // Work with raw rows
  let raw = Array.isArray(tasks.value.data.data)
    ? [...tasks.value.data.data]
    : []

  // If enabled, filter tasks to only those referenced by issues
  if (filterByIssues.value) {
    raw = raw.filter((r) => issueTaskIds.value.has(String(r.name)))
  }

  // Sort by modified or creation (descending)
  raw.sort((a, b) => {
    const aDate = new Date(a.modified || a.creation || 0).getTime() || 0
    const bDate = new Date(b.modified || b.creation || 0).getTime() || 0
    return bDate - aDate
  })

  const parsed = parseRows(raw, tasks.value?.data?.columns)

  // attach ticket counts to parsed rows
  parsed.forEach((t) => {
    t.tickets = issueCounts.value[String(t.name)] || 0
  })

  return parsed
})

function parseDateSafe(value) {
  if (!value) return null
  const d = new Date(value)
  if (isNaN(d.getTime())) return null
  return d
}

function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

// Partition loaded tasks into Today / Overdue / Upcoming in a single pass.
const groupedTasks = computed(() => {
  const today = []
  const overdue = []
  const upcoming = []
  const s = startOfDay(new Date())
  const t = new Date(s)
  t.setDate(t.getDate() + 1)

  for (const item of rows.value || []) {
    if (['Done', 'Canceled'].includes(item.status)) continue
    const d = parseDateSafe(item.due_date)
    if (!d || d >= t) {
      upcoming.push(item)
    } else if (d < s) {
      overdue.push(item)
    } else {
      today.push(item)
    }
  }
  return { today, overdue, upcoming }
})

const todayItems = computed(() => groupedTasks.value.today)
const overdueItems = computed(() => groupedTasks.value.overdue)
const upcomingItems = computed(() => groupedTasks.value.upcoming)

function getKanbanRows(data, columns) {
  let _rows = []
  data.forEach((column) => {
    column.data?.forEach((row) => {
      _rows.push(row)
    })
  })
  return parseRows(_rows, columns)
}

function parseRows(rows, columns = []) {
  const view_type = tasks.value.data.view_type
  const key = view_type === 'kanban' ? 'fieldname' : 'key'
  const type = view_type === 'kanban' ? 'fieldtype' : 'type'
  const fieldTypes = {}
  ;(columns || []).forEach((col) => {
    const colKey = col[key] || col.value
    if (colKey) fieldTypes[colKey] = col[type]
  })
  const fieldNames = tasks.value?.data?.rows || []

  return rows.map((task) => {
    let _rows = {}
    fieldNames.forEach((row) => {
      _rows[row] = task[row]

      let fieldType = fieldTypes[row]

      if (
        fieldType &&
        ['Date', 'Datetime'].includes(fieldType) &&
        !['modified', 'creation', 'due_date'].includes(row)
      ) {
        _rows[row] = formatDate(task[row], '', true, fieldType == 'Datetime')
      }

      if (fieldType && fieldType == 'Currency') {
        _rows[row] = getFormattedCurrency(row, task)
      }

      if (fieldType && fieldType == 'Float') {
        _rows[row] = getFormattedFloat(row, task)
      }

      if (fieldType && fieldType == 'Percent') {
        _rows[row] = getFormattedPercent(row, task)
      }

      if (['modified', 'creation'].includes(row)) {
        _rows[row] = {
          label: formatDate(task[row]),
          timeAgo: __(timeAgo(task[row])),
        }
      } else if (row == 'assigned_to') {
        _rows[row] = {
          label: task.assigned_to && getUser(task.assigned_to).full_name,
          ...(task.assigned_to && getUser(task.assigned_to)),
        }
      }
    })
    return _rows
  })
}

function afterTask() {
  tasks.value.reload?.()
}

function showTask(name) {
  showModal({
    name,
    doctype: 'CRM Task',
    title: 'Task',
    callbacks: {
      afterInsert: afterTask,
      afterUpdate: afterTask,
    },
  })
}

function createTask(column) {
  const defaults = {
    reference_doctype: 'CRM Lead',
    reference_docname: '',
  }

  if (column.column?.name) {
    let column_field = tasks.value.params.column_field
    if (column_field) {
      defaults[column_field] = column.column.name
    }
  }

  showModal({
    doctype: 'CRM Task',
    title: 'Task',
    defaults,
    callbacks: {
      afterInsert: afterTask,
      afterUpdate: afterTask,
    },
  })
}

function createTicket(name) {
  ticket.value = {
    status: 'Open',
    priority: 'Low',
    custom_task: name,
  }
  showTaskCreateModal.value = true
}

function actions(name) {
  return [
    {
      label: __('Delete'),
      icon: 'lucide-trash-2',
      onClick: () => {
        deletetask(name)
        tasks.value.reload()
      },
    },
    {
      label: __('Create Ticket'),
      icon: 'lucide-plus',
      onClick: () => {
        createTicket(name)
      },
    },
  ]
}

async function deletetask(name) {
  await call('frappe.client.delete', {
    doctype: 'CRM Task',
    name,
  })
}

function redirect(doctype, docname) {
  if (!docname) return
  let name = doctype == 'CRM Deal' ? 'Deal' : 'Lead'
  let params = { leadId: docname }
  if (name == 'Deal') {
    params = { dealId: docname }
  }
  router.push({ name: name, params: params })
}

onMounted(() => {
  const url = new URL(window.location.href)
  const taskName = url.searchParams.get('open')
  if (!taskName) return
  showTask(taskName)
  url.searchParams.delete('open')
  window.history.replaceState(null, '', url.pathname + url.search + url.hash)
})
</script>
