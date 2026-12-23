<template>
  <LayoutHeader>
    <template #left-header>
      <ViewBreadcrumbs
        v-model="viewControls"
        routeName="Issues"
        label="Task Issues"
      />
    </template>
    <template #right-header>
      <CustomActions
        v-if="tasksListView?.customListActions"
        :actions="tasksListView.customListActions"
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
    doctype="Issue"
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
            <IssueItem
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
            <IssueItem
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
              {{ __('Completed/Closed') }}
            </div>
            <div class="font-semibold mb-2 text-center">
              {{ `[${completedItems.length}]` }}
            </div>
          </div>
          <div class="flex flex-col gap-2">
            <IssueItem
              v-for="item in completedItems"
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
  <IssueViewModal
    v-if="showTaskModal"
    v-model="showTaskModal"
    v-model:reloadIssues="tasks"
    :task="task"
  />
  <IssueModal
    v-if="showTaskCreateModal"
    v-model="showTaskCreateModal"
    v-model:reloadIssues="tasks"
    :defaults="task"
    :create="data_edit"
  />
  <IssueModalEdit
    v-if="data_edit"
    v-model="data_edit"
    v-model:reloadIssues="tasks"
    :defaults="task"
    :create="data_edit"
  />
</template>

<script setup>
import ViewBreadcrumbs from '@/components/ViewBreadcrumbs.vue'
import CustomActions from '@/components/CustomActions.vue'
import LayoutHeader from '@/components/LayoutHeader.vue'
import ViewControls from '@/components/ViewControls.vue'
import IssueViewModal from '@/components/Modals/IssueViewModal.vue'
import IssueModalEdit from '@/components/Modals/IssueModalEdit.vue'
import IssueModal from '@/components/Modals/IssueModal.vue'
import IssueItem from '@/components/IssueItem.vue'
import { getMeta } from '@/stores/meta'
import { usersStore } from '@/stores/users'
import { formatDate, timeAgo } from '@/utils'
import { call, toast } from 'frappe-ui'
import { ListFooter } from 'frappe-ui/experimental'
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { globalStore } from '@/stores/global'

const { getFormattedPercent, getFormattedFloat, getFormattedCurrency } =
  getMeta('Issue')
const { getUser } = usersStore()

const router = useRouter()

const { $socket } = globalStore()

const tasksListView = ref(null)

// tasks data is loaded in the ViewControls component
const tasks = ref({})
const loadMore = ref(1)
const triggerResize = ref(1)
const updatedPageCount = ref(20)
const viewControls = ref(null)

watch(
  () => tasks.value?.data?.page_length_count,
  (val, old_value) => {
    if (!val || val === old_value) return
    updatedPageCount.value = val
  },
)

const rows = computed(() => {
  if (!tasks.value?.data?.data) return []

  if (tasks.value.data.view_type === 'kanban') {
    return getKanbanRows(tasks.value.data.data, tasks.value.data.fields)
  }

  return parseRows(tasks.value?.data.data, tasks.value?.data.columns)
})

function parseDateSafe(value) {
  if (!value) return null
  if (typeof value === 'object' && value.label) {
    value = value.label
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  const d = new Date(value)
  if (isNaN(d.getTime())) return null
  return d
}

function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

// Partition loaded issues into Today / Overdue / Completed in a single pass.
const groupedIssues = computed(() => {
  const today = []
  const overdue = []
  const completed = []
  const s = startOfDay(new Date())
  const t = new Date(s)
  t.setDate(t.getDate() + 1)

  for (const item of rows.value || []) {
    const d = parseDateSafe(item.creation ?? item.opening_date_raw)
    if (!d) continue
    if (['Resolved', 'Closed'].includes(item.status)) {
      completed.push(item)
    } else if (d < s) {
      overdue.push(item)
    } else if (d < t) {
      today.push(item)
    }
  }
  return { today, overdue, completed }
})

const todayItems = computed(() => groupedIssues.value.today)
const overdueItems = computed(() => groupedIssues.value.overdue)
const completedItems = computed(() => groupedIssues.value.completed)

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
        _rows[`${row}_raw`] = task[row]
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

const showTaskModal = ref(false)
const showTaskCreateModal = ref(false)
const data_edit = ref(false)

// change this to pass data to issue modal instead of task modal for new data creation
const task = ref({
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

// change this to pass data to issue modal instead of task modal
function showTask(name, edit = false) {
  const searchName = String(name)
  const t = rows.value?.find((row) => String(row.name) === searchName)
  if (!t) {
    // The issue may not be on the loaded page (e.g. opened from a link); the modal
    // fetches the document itself, so the name is enough.
    if (edit) return
    task.value = { ...task.value, name: searchName }
    showTaskModal.value = true
    return
  }
  task.value = {
    name: t.name || '',
    title: t.title || '',
    subject: t.subject || '',
    description: t.description || '',
    custom_task: t.custom_task || '',
    custom_assigned_to: t.custom_assigned_to || '',
    status: t.status || '',
    priority: t.priority || '',
    issue_type: t.issue_type || '',
    resolution_details: t.resolution_details || '',
    reference_doctype: t.reference_doctype || '',
    reference_docname: t.reference_docname || '',
  }
  if (edit) {
    showTaskCreateModal.value = true
  } else {
    task.value = {
      ...task.value,
      owner: t.owner || '',
      creation: t.creation || '',
      opening_date: t.opening_date || '',
      opening_time: t.opening_time || '',
    }
    showTaskModal.value = true
  }
}

function editTask(name) {
  task.value = {
    name: name,
  }

  data_edit.value = true
}

function createTask(column) {
  task.value = {
    name: '',
    title: '',
    subject: '',
    description: '',
    custom_task: '',
    custom_assigned_to: '',
    opening_date: '',
    opening_time: '',
    issue_type: '',
    status: 'Open',
    priority: 'Low',
    resolution_details: '',
    reference_doctype: 'CRM Lead',
    reference_docname: '',
  }

  if (column.column?.name) {
    let column_field = tasks.value.params.column_field
    if (column_field) {
      task.value[column_field] = column.column.name
    }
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
      label: __('Edit'),
      icon: 'lucide-edit-2',
      onClick: () => {
        // showTask(name, true)
        editTask(name)
      },
    },
  ]
}

async function deletetask(name) {
  await call('frappe.client.delete', {
    doctype: 'Issue',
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
  $socket.on('new_issue_notification', () => {
    toast.success(__('New Task Ticket Created'))
    // console.log("socket capture : new_issue_notification");
  })

  const url = new URL(window.location.href)
  const issueName = url.searchParams.get('open')
  if (!issueName) return
  showTask(issueName)
  url.searchParams.delete('open')
  window.history.replaceState(null, '', url.pathname + url.search + url.hash)
})

onBeforeUnmount(() => {
  $socket.off('new_issue_notification')
})
</script>
