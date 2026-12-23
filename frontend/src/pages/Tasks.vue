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
        variant="solid"
        :label="__('Create')"
        iconLeft="lucide-plus"
        @click="createTask"
      />
    </template>
  </LayoutHeader>
  <ViewControls
    v-if="briefReady"
    ref="viewControls"
    v-model="tasks"
    v-model:loadMore="loadMore"
    v-model:resizeColumn="triggerResize"
    v-model:updatedPageCount="updatedPageCount"
    doctype="CRM Task"
    :filters="briefFilters"
    :filtersLabel="briefFiltersLabel"
    :options="{
      allowedViews: ['list', 'kanban'],
    }"
    @clearFilters="clearBriefFilters"
  />
  <KanbanView
    v-if="$route.params.viewType == 'kanban' && rows.length"
    v-model="tasks"
    :options="{
      onClick: (row) => showTask(row.name),
      onNewClick: (column) => createTask(column),
    }"
    @update="(data) => viewControls.updateKanbanSettings(data)"
    @loadMore="(columnName) => viewControls.loadMoreKanban(columnName)"
  >
    <template #title="{ titleField, itemName }">
      <div class="flex items-center gap-2">
        <div v-if="titleField === 'status'">
          <TaskStatusIcon :status="getRow(itemName, titleField).label" />
        </div>
        <div v-else-if="titleField === 'priority'">
          <TaskPriorityIcon :priority="getRow(itemName, titleField).label" />
        </div>
        <div v-else-if="titleField === 'assigned_to'">
          <UserAvatar
            v-if="getRow(itemName, titleField).full_name"
            class="flex items-center"
            :user="getRow(itemName, titleField).name"
            size="sm"
          />
        </div>
        <div
          v-if="['modified', 'creation'].includes(titleField)"
          class="truncate text-base"
        >
          <Tooltip :text="getRow(itemName, titleField).label">
            <div>{{ getRow(itemName, titleField).timeAgo }}</div>
          </Tooltip>
        </div>
        <div
          v-else-if="getRow(itemName, titleField).label"
          class="truncate text-base"
        >
          {{ getRow(itemName, titleField).label }}
        </div>
        <div v-else class="text-ink-gray-4">{{ __('No Title') }}</div>
      </div>
    </template>
    <template #fields="{ fieldName, itemName }">
      <div
        v-if="getRow(itemName, fieldName).label"
        class="truncate flex items-center gap-2"
      >
        <div v-if="fieldName === 'status'">
          <TaskStatusIcon
            class="size-3"
            :status="getRow(itemName, fieldName).label"
          />
        </div>
        <div v-else-if="fieldName === 'priority'">
          <TaskPriorityIcon :priority="getRow(itemName, fieldName).label" />
        </div>
        <div v-else-if="fieldName === 'assigned_to'">
          <UserAvatar
            v-if="getRow(itemName, fieldName).full_name"
            class="flex items-center"
            :user="getRow(itemName, fieldName).name"
            size="sm"
          />
        </div>
        <div
          v-if="['modified', 'creation'].includes(fieldName)"
          class="truncate text-base"
        >
          <Tooltip :text="getRow(itemName, fieldName).label">
            <div>{{ getRow(itemName, fieldName).timeAgo }}</div>
          </Tooltip>
        </div>
        <div
          v-else-if="fieldName == 'description'"
          class="truncate text-base max-h-44"
        >
          <!-- content is passed through sanitizeHTML() (DOMPurify) before rendering, so v-html is safe here -->
          <!-- eslint-disable vue/no-v-html -->
          <div
            v-if="getRow(itemName, fieldName).label"
            class="prose-f prose-sm max-w-none flex-1 overflow-hidden"
            v-html="sanitizeHTML(getRow(itemName, fieldName).label)"
          />
          <!-- eslint-enable vue/no-v-html -->
        </div>
        <div v-else class="truncate text-base">
          {{ getRow(itemName, fieldName).label }}
        </div>
      </div>
    </template>
    <template #actions="{ itemName }">
      <div class="flex gap-2 items-center justify-between">
        <div>
          <Button
            v-if="getRow(itemName, 'reference_docname').label"
            class="-ml-2"
            variant="ghost"
            size="sm"
            :label="
              getRow(itemName, 'reference_doctype').label == 'CRM Deal'
                ? __('Deal')
                : __('Lead')
            "
            :iconRight="ArrowUpRightIcon"
            @click.stop="
              redirect(
                getRow(itemName, 'reference_doctype').label,
                getRow(itemName, 'reference_docname').label,
              )
            "
          />
        </div>
        <Dropdown
          class="flex items-center gap-2"
          :options="actions(itemName)"
          variant="ghost"
        >
          <Button
            icon="lucide-more-horizontal"
            variant="ghost"
            @click.stop.prevent
          />
        </Dropdown>
      </div>
    </template>
  </KanbanView>
  <TasksListView
    v-else-if="tasks.data && rows.length"
    ref="tasksListView"
    v-model="tasks.data.page_length_count"
    v-model:list="tasks"
    :rows="rows"
    :columns="columns"
    :options="{
      showTooltip: false,
      resizeColumn: true,
      rowCount: tasks.data.row_count,
      totalCount: tasks.data.total_count,
    }"
    @loadMore="() => loadMore++"
    @columnWidthUpdated="() => triggerResize++"
    @updatePageCount="(count) => (updatedPageCount = count)"
    @showTask="showTask"
    @applyFilter="(data) => viewControls.applyFilter(data)"
    @applyLikeFilter="(data) => viewControls.applyLikeFilter(data)"
    @likeDoc="(data) => viewControls.likeDoc(data)"
    @selectionsChanged="
      (selections) => viewControls.updateSelections(selections)
    "
  />
  <EmptyState
    v-else-if="tasks.data && !rows.length"
    name="Tasks"
    :icon="TaskIcon"
    :title="__('No tasks yet')"
    :description="
      __(
        'Tasks are to-dos for you and your team, like a follow-up call or sending a quote. Add them here or from a lead or deal.',
      )
    "
    :filtered="!!Object.keys(tasks.params?.filters || {}).length"
    docsLink="https://docs.frappe.io/crm/task"
    @create="createTask()"
  />
  <DeleteLinkedDocModal
    v-if="showDeleteTaskModal"
    v-model="showDeleteTaskModal"
    name="Tasks"
    doctype="CRM Task"
    :docname="taskToDelete"
    :reload="() => tasks.reload()"
  />
</template>

<script setup>
import UserAvatar from '@/components/UserAvatar.vue'
import ViewBreadcrumbs from '@/components/ViewBreadcrumbs.vue'
import CustomActions from '@/components/CustomActions.vue'
import ArrowUpRightIcon from '@/components/Icons/ArrowUpRightIcon.vue'
import TaskStatusIcon from '@/components/Icons/TaskStatusIcon.vue'
import TaskPriorityIcon from '@/components/Icons/TaskPriorityIcon.vue'
import TaskIcon from '@/components/Icons/TaskIcon.vue'
import LayoutHeader from '@/components/LayoutHeader.vue'
import ViewControls from '@/components/ViewControls.vue'
import { useBriefFilter } from '@/composables/briefFilter'
import TasksListView from '@/components/ListViews/TasksListView.vue'
import EmptyState from '@/components/ListViews/EmptyState.vue'
import KanbanView from '@/components/Kanban/KanbanView.vue'
import DeleteLinkedDocModal from '@/components/DeleteLinkedDocModal.vue'
import { useDoctypeModal } from '@/composables/doctypeModal'
import { getMeta } from '@/stores/meta'
import { usersStore } from '@/stores/users'
import { formatDate, sanitizeHTML } from '@/utils'
import { formatTaskDue } from '@/utils/task'
import { timestampCell } from '@/composables/useTimelinePreferences'
import { useTelemetry } from '@framework/ui/telemetry'
import { useCrmOnboarding } from '@/composables/onboarding'
import { Tooltip, Avatar, Dropdown, call, dayjs } from 'frappe-ui'
import { computed, ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const { getFormattedPercent, getFormattedFloat, getFormattedCurrency } =
  getMeta('CRM Task')
const { getUser } = usersStore()
const { completeStep } = useCrmOnboarding()
const { capture } = useTelemetry()

const router = useRouter()
const route = useRoute()

const {
  filters: briefFilters,
  label: briefFiltersLabel,
  ready: briefReady,
  clear: clearBriefFilters,
} = useBriefFilter()

const tasksListView = ref(null)
const now = dayjs()

// tasks data is loaded in the ViewControls component
const tasks = ref({})
const loadMore = ref(1)
const triggerResize = ref(1)
const updatedPageCount = ref(20)
const viewControls = ref(null)

const showDeleteTaskModal = ref(false)
const taskToDelete = ref(null)

function getRow(name, field) {
  function getValue(value) {
    if (value && typeof value === 'object') {
      return value
    }
    return { label: value }
  }
  return getValue(rows.value?.find((row) => row.name == name)[field])
}

const rows = computed(() => {
  if (!tasks.value?.data?.data) return []

  if (tasks.value.data.view_type === 'kanban') {
    return getKanbanRows(tasks.value.data.data, tasks.value.data.fields)
  }

  openTaskFromURL()
  let raw = Array.isArray(tasks.value.data.data)
    ? [...tasks.value.data.data]
    : []
  raw.sort((a, b) => {
    const aDate = new Date(a.modified || a.creation || 0).getTime() || 0
    const bDate = new Date(b.modified || b.creation || 0).getTime() || 0
    return bDate - aDate
  })
  return parseRows(raw, tasks.value?.data?.columns)
})

const columns = computed(() => {
  let _columns = tasks.value?.data?.columns || []

  // Set align right for last column
  if (_columns.length) {
    _columns = _columns.map((col, index) => {
      if (index === _columns.length - 1) {
        return { ...col, align: 'right' }
      }
      return col
    })
  }

  return _columns
})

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
  let view_type = tasks.value.data.view_type
  let key = view_type === 'kanban' ? 'fieldname' : 'key'
  let type = view_type === 'kanban' ? 'fieldtype' : 'type'

  return rows.map((task) => {
    let _rows = {}
    tasks.value?.data.rows.forEach((row) => {
      _rows[row] = task[row]

      let fieldType = columns?.find((col) => (col[key] || col.value) == row)?.[
        type
      ]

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

      if (row == 'due_date' && view_type === 'kanban') {
        _rows[row] = formatTaskDue(task)
      }

      if (['modified', 'creation'].includes(row)) {
        _rows[row] = timestampCell(task[row])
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

const { showModal } = useDoctypeModal()

const taskCallbacks = {
  afterInsert: () => {
    tasks.value.reload()
    completeStep('create_first_task')
    capture('task_created')
  },
  afterUpdate: () => {
    tasks.value.reload()
    capture('task_updated')
  },
}

function showTask(name) {
  showModal({
    name,
    doctype: 'CRM Task',
    title: 'Task',
    callbacks: taskCallbacks,
  })
}

function createTask(column) {
  const defaults = {
    status: 'Backlog',
    priority: 'Low',
    reference_doctype: 'CRM Lead',
    reference_docname: '',
    due_date: now.format('YYYY-MM-DD HH:mm:ss'),
  }

  if (column?.column?.name) {
    let column_field = tasks.value.params.column_field
    if (column_field) {
      defaults[column_field] = column.column.name
    }
  }

  showModal({
    doctype: 'CRM Task',
    title: 'Task',
    defaults: defaults,
    callbacks: taskCallbacks,
  })
}

function actions(name) {
  return [
    {
      label: __('Edit'),
      icon: 'lucide-edit-2',
      onClick: () => showTask(name),
    },
    {
      label: __('Delete'),
      icon: 'lucide-trash-2',
      onClick: () => {
        taskToDelete.value = name
        showDeleteTaskModal.value = true
      },
    },
  ]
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

const openTaskFromURL = () => {
  const searchParams = new URLSearchParams(window.location.search)
  const taskName = searchParams.get('open')

  if (taskName && rows.value?.length) {
    const tryOpen = () => {
      if (!rows.value?.length) return false
      const found = rows.value.find(
        (row) => String(row.name) === String(taskName),
      )
      if (found) {
        showTask(found.name)
        searchParams.delete('open')
        window.history.replaceState(null, '', window.location.pathname)
        return true
      }
      return false
    }

    if (tryOpen()) return

    const interval = setInterval(() => {
      if (tryOpen()) {
        clearInterval(interval)
      }
    }, 200)

    setTimeout(() => clearInterval(interval), 5000)
  }
}

const applyFiltersFromURL = () => {
  const filtersParam = route.query.filters

  if (!filtersParam) {
    return
  }

  try {
    let filters = []

    // Parse the filters from URL
    if (typeof filtersParam === 'string') {
      filters = JSON.parse(filtersParam)
    } else if (Array.isArray(filtersParam)) {
      filters = filtersParam
    }

    console.log('Tasks: Raw filters from URL:', filters) // Debug log

    if (Array.isArray(filters) && filters.length > 0) {
      const checkAndApply = () => {
        if (!viewControls.value) {
          setTimeout(checkAndApply, 100)
          return
        }

        if (!tasks.value || !tasks.value.params) {
          setTimeout(checkAndApply, 100)
          return
        }

        // Create new filters object
        const newFilters = {}

        // Process each filter from URL
        filters.forEach((filter) => {
          // Check if filter is in object format (fieldname, condition, value)
          if (filter.fieldname && filter.value !== undefined) {
            const fieldname = filter.fieldname
            const condition = filter.condition
            const value = filter.value

            // Handle different conditions
            if (condition === 'between') {
              if (Array.isArray(value)) {
                newFilters[fieldname] = ['between', value]
              } else {
                newFilters[fieldname] = value
              }
            } else if (condition === 'equals' || condition === '=') {
              newFilters[fieldname] = value
            } else if (condition === '!=') {
              newFilters[fieldname] = ['!=', value]
            } else if (condition === '>=') {
              newFilters[fieldname] = ['>=', value]
            } else if (condition === '<=') {
              newFilters[fieldname] = ['<=', value]
            } else if (condition === 'is') {
              if (value === 'not set') {
                newFilters[fieldname] = ['is', 'not set']
              } else {
                newFilters[fieldname] = ['is', value]
              }
            } else {
              newFilters[fieldname] = value
            }
          }
          // Handle array format [fieldname, condition, value]
          else if (Array.isArray(filter) && filter.length >= 3) {
            const fieldname = filter[0]
            const condition = filter[1]
            const value = filter[2]

            if (condition === '=') {
              newFilters[fieldname] = value
            } else if (condition === 'between') {
              newFilters[fieldname] = ['between', value]
            } else {
              newFilters[fieldname] = [condition, value]
            }
          }
        })

        console.log('Tasks: Processed filters:', newFilters) // Debug log

        // Apply the filters
        tasks.value.params.filters = newFilters

        // Reload the data
        if (tasks.value.reload) {
          tasks.value.reload()
        } else {
          loadMore.value++
        }
      }

      setTimeout(checkAndApply, 500)
    }
  } catch (error) {
    console.error('Tasks: Error in applyFiltersFromURL:', error)
  }
}
onMounted(() => {
  applyFiltersFromURL()
})
</script>
