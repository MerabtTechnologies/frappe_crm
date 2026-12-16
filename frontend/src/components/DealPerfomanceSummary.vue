<template>
  <div class="performance-review-container p-4">
    <!-- Header with Chart Logo -->
    <div class="mb-6">
      <div class="flex items-center gap-3 mb-2">
        <!-- Chart Icon -->
        <div class="h-10 w-10 rounded-lg bg-surface-blue-2 border border-outline-blue-2 flex items-center justify-center">
          <svg class="w-6 h-6 text-ink-blue-6" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"></path>
          </svg>
        </div>
        <div>
          <h1 class="text-2xl font-bold text-ink-gray-8">Sales Performance</h1>
          <p class="text-ink-gray-6">Actual deal and lead data from CRM</p>
        </div>
      </div>

        <!-- Targets vs Achieved Chart -->
        <div class="bg-surface-elevation-1 rounded-lg border p-4 mb-6 shadow-sm">
                  <div class="flex items-center justify-between mb-3">
                    <div>
                      <h3 class="text-lg font-semibold text-ink-gray-8">Targets vs Achieved</h3>
                      <p class="text-sm text-ink-gray-6">Monthly target vs achieved for the sales person</p>
                    </div>
                    <div class="flex items-center gap-3">
                                    <div v-if="isManager()" class="">
                                      <select
                                        v-model="selectedUser"
                                        class="w-56 px-3 py-1.5 border border-outline-gray-2 rounded-md shadow-sm text-sm bg-surface-elevation-1 dark:[color-scheme:dark]"
                                      >
                                        <option v-for="u in crmUsers" :key="u.name" :value="u.email || u.name">
                                          {{ u.full_name || u.name }}
                                        </option>
                                      </select>
                                    </div>
                                    
                                    <div class="text-sm text-ink-gray-6">
                                      <button @click="applyFilters" class="px-3 py-1.5 bg-surface-blue-6 text-ink-base rounded-md shadow-sm hover:bg-surface-blue-7 transition">Refresh</button>
                                    </div>
                                  </div>
                  </div>
              <!-- Cumulative numbers (current user) -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div class="p-4 bg-surface-elevation-1 rounded-xl shadow-md border border-outline-gray-1 flex flex-col">
                  <div class="text-sm text-ink-gray-5">Cumulative Target</div>
                  <div class="text-2xl font-bold text-ink-gray-8 mt-2">{{ formatCurrency(currentCumulative.target) }}</div>
                </div>
                <div class="p-4 bg-surface-elevation-1 rounded-xl shadow-md border border-outline-gray-1 flex flex-col">
                  <div class="text-sm text-ink-gray-5">Cumulative Achieved</div>
                  <div class="text-2xl font-bold text-ink-gray-8 mt-2">{{ formatCurrency(currentCumulative.achieved) }}</div>
                  <div class="text-xs text-ink-gray-5 mt-1">Completion: <span class="font-semibold text-ink-gray-8">{{ (currentCumulative.completion || 0).toFixed(2) }}%</span></div>
                </div>
                <div class="p-4 bg-surface-elevation-1 rounded-xl shadow-md border border-outline-gray-1 flex flex-col">
                  <div class="text-sm text-ink-gray-5">Cumulative Variance</div>
                  <div class="text-2xl mt-2" :class="currentCumulative.variance >= 0 ? 'text-ink-green-6 font-bold' : 'text-ink-red-6 font-bold'">{{ formatCurrency(currentCumulative.variance) }}</div>
                </div>
              </div>

              <div class="relative w-full h-96 md:h-[420px]">
                <div ref="chartRef" class="w-full h-full"></div>
                <div v-if="!chartHasData" class="absolute inset-0 flex items-center justify-center bg-surface-base/70 text-ink-gray-5 font-medium chart-overlay">No data found</div>
              </div>
        </div>
          <!-- Sales Persons Comparison Chart -->
          <div v-if="isManager()" class="bg-surface-elevation-1 rounded-lg border p-4 mb-6 shadow-sm">
            <div class="flex items-center justify-between mb-3">
              <div>
                <h3 class="text-lg font-semibold text-ink-gray-8">Salesperson Comparison</h3>
                <p class="text-sm text-ink-gray-6">Targets vs Achieved across sales persons</p>
              </div>
              <div class="flex items-center gap-3">
                <select v-model="selectedYear" class="px-3 py-1.5 border border-outline-gray-2 rounded-md text-sm select-fit bg-surface-elevation-1 shadow-sm dark:[color-scheme:dark]">
                  <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
                </select>
                <select v-model="selectedMonth" class="px-3 py-1.5 border border-outline-gray-2 rounded-md text-sm select-fit bg-surface-elevation-1 shadow-sm dark:[color-scheme:dark]">
                  <option v-for="m in monthOptions" :key="m.value" :value="m.value">{{ m.label }}</option>
                </select>
                <button @click="applyFilters" class="px-3 py-1.5 bg-surface-blue-6 text-ink-base rounded-md shadow-sm hover:bg-surface-blue-7 transition">Refresh</button>
              </div>
            </div>
            <div class="relative w-full h-96 md:h-[420px]">
              <div ref="allSalesChartRef" class="w-full h-full"></div>
              <div v-if="!allSalesHasData" class="absolute inset-0 flex items-center justify-center bg-surface-base/70 text-ink-gray-5 font-medium chart-overlay">No data found</div>
            </div>
          </div>
    </div>
  <!-- Daily Payments Chart -->
  <div class="bg-surface-elevation-1 rounded-lg border p-4 mb-6 shadow-sm">
    <div class="flex items-center justify-between mb-3">
      <div>
        <h3 class="text-lg font-semibold text-ink-gray-8">Daily Payments</h3>
        <p class="text-sm text-ink-gray-6">Daily payments for selected month and sales person</p>
      </div>
      <div class="flex items-center gap-3">
        <select v-model="selectedYear" class="px-3 py-1.5 border border-outline-gray-2 rounded-md text-sm select-fit bg-surface-elevation-1 shadow-sm dark:[color-scheme:dark]">
          <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
        </select>
        <select v-model="selectedMonth" class="px-3 py-1.5 border border-outline-gray-2 rounded-md text-sm select-fit bg-surface-elevation-1 shadow-sm dark:[color-scheme:dark]">
          <option v-for="m in monthOptions" :key="m.value" :value="m.value">{{ m.label }}</option>
        </select>
        <div v-if="isManager()" class="">
          <select
            v-model="selectedUser"
            class="w-56 px-3 py-1.5 border border-outline-gray-2 rounded-md shadow-sm text-sm bg-surface-elevation-1 dark:[color-scheme:dark]"
          >
            <option v-for="u in crmUsers" :key="u.name" :value="u.email || u.name">
              {{ u.full_name || u.name }}
            </option>
          </select>
        </div>
        <button @click="applyFilters" class="px-3 py-1.5 bg-surface-blue-6 text-ink-base rounded-md shadow-sm hover:bg-surface-blue-7 transition">Refresh</button>
      </div>
    </div>
      <!-- summary cards for monthly totals -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div class="p-3 bg-surface-elevation-1 rounded-xl shadow-md border border-outline-gray-1 flex flex-col">
          <div class="text-sm text-ink-gray-5">Monthly Target</div>
          <div class="text-xl font-bold text-ink-gray-8 mt-2">{{ formatChartValue(dailyPaymentsTotals.monthly_target || 0) }}</div>
        </div>
        <div class="p-3 bg-surface-elevation-1 rounded-xl shadow-md border border-outline-gray-1 flex flex-col">
          <div class="text-sm text-ink-gray-5">Monthly Achieved</div>
          <div class="text-xl font-bold text-ink-gray-8 mt-2">{{ formatChartValue(dailyPaymentsTotals.total_amount || 0) }}</div>
          <div class="text-xs text-ink-gray-5 mt-1">Qty: <span class="font-semibold text-ink-gray-8">{{ Number(dailyPaymentsTotals.total_qty || 0) }}</span></div>
        </div>
        <div class="p-3 bg-surface-elevation-1 rounded-xl shadow-md border border-outline-gray-1 flex flex-col">
          <div class="text-sm text-ink-gray-5">Variance</div>
          <div class="text-xl font-bold mt-2" :class="( (dailyPaymentsTotals.total_amount || 0) - (dailyPaymentsTotals.monthly_target || 0) ) >= 0 ? 'text-ink-green-6' : 'text-ink-red-6'">{{ formatChartValue((dailyPaymentsTotals.total_amount || 0) - (dailyPaymentsTotals.monthly_target || 0)) }}</div>
          <div class="text-xs text-ink-gray-5 mt-1">Completion: <span class="font-semibold text-ink-gray-8">{{ ((dailyPaymentsTotals.total_amount || 0) && (dailyPaymentsTotals.monthly_target || 0)) ? ((dailyPaymentsTotals.total_amount/dailyPaymentsTotals.monthly_target)*100).toFixed(2) : '0.00' }}%</span></div>
        </div>
      </div>

      <div class="relative w-full h-72 md:h-96">
        <div ref="dailyPaymentsChartRef" class="w-full h-full"></div>
        <div v-if="!dailyPaymentsHasData" class="absolute inset-0 flex items-center justify-center bg-surface-base/70 text-ink-gray-5 font-medium chart-overlay">No data found</div>
      </div>
  </div>

  <div v-if="false" class="bg-surface-gray-2 p-4 rounded mb-4">
    <h3 class="font-bold mb-2">Debug Info</h3>
    <div class="text-sm">
      <p>Owners: {{ uniqueOwners.length }}</p>
      <p>Deal Statuses: {{ dealStatusesWithData.length }}</p>
      <p>Lead Statuses: {{ leadStatusesWithData.length }}</p>
      <p>Total Deals: {{ dealSummary.total_deals }}</p>
      <p>Total Leads: {{ leadSummary.total_leads }}</p>
    </div>
  </div>
  
    <!-- Date Filters -->
    <div class="bg-surface-elevation-1 rounded-lg border p-4 mb-6">
      <!-- Quick Date Range Buttons -->
      <div class="flex flex-wrap gap-2 mb-4">
        <button
          @click="setDateRange('7days')"
          class="px-3 py-1.5 text-sm rounded-md border transition-colors"
          :class="dateRange === '7days' ? 'bg-surface-blue-2 text-ink-blue-7 border-outline-blue-3' : 'bg-surface-gray-1 text-ink-gray-7 border-outline-gray-3 hover:bg-surface-gray-2'"
        >
          Last 7 Days
        </button>
        <button
          @click="setDateRange('30days')"
          class="px-3 py-1.5 text-sm rounded-md border transition-colors"
          :class="dateRange === '30days' ? 'bg-surface-blue-2 text-ink-blue-7 border-outline-blue-3' : 'bg-surface-gray-1 text-ink-gray-7 border-outline-gray-3 hover:bg-surface-gray-2'"
        >
          Last 30 Days
        </button>
        <button
          @click="setDateRange('60days')"
          class="px-3 py-1.5 text-sm rounded-md border transition-colors"
          :class="dateRange === '60days' ? 'bg-surface-blue-2 text-ink-blue-7 border-outline-blue-3' : 'bg-surface-gray-1 text-ink-gray-7 border-outline-gray-3 hover:bg-surface-gray-2'"
        >
          Last 60 Days
        </button>
        <button
          @click="setDateRange('90days')"
          class="px-3 py-1.5 text-sm rounded-md border transition-colors"
          :class="dateRange === '90days' ? 'bg-surface-blue-2 text-ink-blue-7 border-outline-blue-3' : 'bg-surface-gray-1 text-ink-gray-7 border-outline-gray-3 hover:bg-surface-gray-2'"
        >
          Last 90 Days
        </button>
        <button
          @click="setDateRange('custom')"
          class="px-3 py-1.5 text-sm rounded-md border transition-colors"
          :class="dateRange === 'custom' ? 'bg-surface-blue-2 text-ink-blue-7 border-outline-blue-3' : 'bg-surface-gray-1 text-ink-gray-7 border-outline-gray-3 hover:bg-surface-gray-2'"
        >
          Custom Range
        </button>
        <!-- Performance-only selector (managers only): includes an All Users option -->
        <div v-if="isManager()" class="">
          <select
            v-model="selectedPerformanceUser"
            class="w-40 px-3 py-1.5 border border-outline-gray-2 rounded-md shadow-sm text-sm bg-surface-elevation-1 dark:[color-scheme:dark]"
          >
            <option :value="null">All Users</option>
            <option v-for="u in crmUsers" :key="u.name + '_perf'" :value="u.email || u.name">
              {{ u.full_name || u.name }}
            </option>
          </select>

          <!-- Added a drop down button for last updated and created on  -->
 <!-- 🔴 This dropdown is already in your template, make sure it has the v-model -->
<select
  v-model="selectedPerformanceType"
  class="w-40 px-3 py-1.5 border border-outline-gray-2 rounded-md shadow-sm text-sm bg-surface-elevation-1 ml-2 dark:[color-scheme:dark]"
>
  <!-- default filter is last updated -->
  <option value="last_updated">Last Updated</option>
  <option value="created_on">Created On</option>
</select>

        </div>
      </div>

      

      <!-- Date Inputs (only visible when custom range is selected) -->
      <div v-if="dateRange === 'custom'" class="flex flex-col md:flex-row md:items-end gap-4">
        <div class="flex-1">
          <label class="block text-sm font-medium text-ink-gray-7 mb-1">From Date</label>
          <input
            type="date"
            v-model="fromDate"
            class="w-full px-3 py-2 border border-outline-gray-3 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-outline-blue-5 focus:border-outline-blue-5 transition-colors dark:[color-scheme:dark]"
          />
        </div>
        
        <div class="flex-1">
          <label class="block text-sm font-medium text-ink-gray-7 mb-1">To Date</label>
          <input
            type="date"
            v-model="toDate"
            class="w-full px-3 py-2 border border-outline-gray-3 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-outline-blue-5 focus:border-outline-blue-5 transition-colors dark:[color-scheme:dark]"
          />
        </div>
        
        <div class="flex gap-2">
          <button
            @click="resetFilters"
            class="px-4 py-2 bg-surface-gray-2 text-ink-gray-7 rounded-md hover:bg-surface-gray-3 focus:outline-none focus:ring-2 focus:ring-outline-gray-5 transition-colors"
          >
            Reset
          </button>
        </div>
      </div>
      
<!-- Active filters display -->
<div v-if="hasActiveFilters" class="mt-4 pt-4 border-t border-outline-gray-2">
  <div class="flex flex-wrap items-center gap-2 text-sm">
    <!-- Date range -->
    <span class="text-ink-gray-6">Showing data from</span>
    <span class="font-semibold text-ink-gray-8">{{ formatDateDisplay(fromDate) }}</span>
    <span class="text-ink-gray-4">→</span>
    <span class="font-semibold text-ink-gray-8">{{ formatDateDisplay(toDate) }}</span>
    
    <!-- Date range label badge -->
    <span v-if="dateRange !== 'custom'" class="px-2.5 py-0.5 bg-surface-blue-1 text-ink-blue-7 text-xs font-medium rounded-full border border-outline-blue-2">
      {{ getDateRangeLabel() }}
    </span>
    
    <!-- Separator dot -->
    <span class="text-ink-gray-3">•</span>
    
    <!-- Filter type badge -->
    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium"
      :class="selectedPerformanceType === 'last_updated' 
        ? 'bg-surface-amber-1 text-ink-amber-7 border border-outline-amber-2' 
        : 'bg-surface-green-1 text-ink-green-7 border border-outline-green-2'"
    >
      <!-- Icon based on filter type -->
      <svg v-if="selectedPerformanceType === 'last_updated'" class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" />
      </svg>
      <svg v-else class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clip-rule="evenodd" />
      </svg>
      {{ selectedPerformanceType === 'last_updated' ? 'Last Updated' : 'Created On' }}
    </span>
  </div>
</div>
      </div>
    

    <!-- Loading -->
    <div v-if="loading" class="text-center py-10">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-outline-blue-6 mx-auto"></div>
      <p class="mt-3 text-ink-gray-6">Loading CRM data...</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="bg-surface-red-1 border border-outline-red-2 rounded-lg p-6 text-center max-w-2xl mx-auto">
      <div class="text-ink-red-6 font-medium mb-2 flex items-center justify-center gap-2">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
        </svg>
        Error Loading Data
      </div>
      <p class="text-ink-red-5 mb-4">{{ error }}</p>
      <button @click="applyFilters" class="px-4 py-2 bg-surface-red-7 text-ink-base rounded hover:bg-surface-red-8 focus:outline-none focus:ring-2 focus:ring-outline-red-5 transition-colors">
        Try Again
      </button>
    </div>

    <!-- Main Content -->
    <div v-else>
      <!-- Summary Cards -->
      <div class="mb-6">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <!-- Deal Summary -->
          <div class="bg-surface-elevation-1 p-4 rounded-xl border shadow-md hover:shadow-lg transition">
            <div class="text-sm text-ink-gray-5 flex items-center gap-2">
              <svg class="w-4 h-4 text-ink-blue-5" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4z" clip-rule="evenodd" />
              </svg>
              Total Deals
            </div>
            <div class="text-2xl font-bold text-ink-gray-8 mt-1">
              {{ dealSummary.total_deals || 0 }}
            </div>
            <div class="text-xs text-ink-gray-5 mt-1">Sum of all deal counts</div>
          </div>
          
          <div class="bg-surface-elevation-1 p-4 rounded-xl border shadow-md hover:shadow-lg transition">
            <div class="text-sm text-ink-gray-5 flex items-center gap-2">
              <svg class="w-4 h-4 text-ink-green-5" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clip-rule="evenodd" />
              </svg>
              Deal Value
            </div>
            <div class="text-2xl font-bold text-ink-gray-8 mt-1">
              {{ formatCurrency(dealSummary.total_value || 0) }}
            </div>
            <div class="text-xs text-ink-gray-5 mt-1">Sum of all deal values</div>
          </div>
          
          <!-- Lead Summary -->
          <div class="bg-surface-elevation-1 p-4 rounded-xl border shadow-md hover:shadow-lg transition">
            <div class="text-sm text-ink-gray-5 flex items-center gap-2">
              <svg class="w-4 h-4 text-ink-purple-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
              </svg>
              Total Leads
            </div>
            <div class="text-2xl font-bold text-ink-gray-8 mt-1">
              {{ leadSummary.total_leads || 0 }}
            </div>
            <div class="text-xs text-ink-gray-5 mt-1">Sum of all lead counts</div>
          </div>
        </div>
      </div>

      <!-- Deal Data Table -->
      <div class="bg-surface-elevation-1 rounded-lg border overflow-hidden mb-6 shadow-sm">
        <div class="p-4 border-b bg-surface-gray-1">
          <div class="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <div>
              <h3 class="text-lg font-semibold text-ink-gray-8">Deal Performance</h3>
              <p class="text-sm text-ink-gray-6 mt-1">Deal counts and values by owner and status</p>
            </div>
            <div class="flex items-center gap-4">
              <div class="text-sm text-ink-gray-6 bg-surface-elevation-1 px-3 py-1.5 rounded border">
                <span class="font-medium">{{ dealSummary.total_deals || 0 }}</span> deals • 
                <span class="font-medium">{{ formatCurrency(dealSummary.total_value || 0) }}</span> value
              </div>
              <button 
                @click="applyFilters" 
                class="px-3 py-1.5 bg-surface-blue-6 text-ink-base rounded-md shadow-sm flex items-center gap-2 hover:bg-surface-blue-7 transition"
                :disabled="loading"
              >
                <svg v-if="loading" class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <svg v-else class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
                </svg>
                {{ loading ? 'Refreshing...' : 'Refresh' }}
              </button>
            </div>
          </div>
        </div>
        
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-outline-gray-2">
            <thead class="bg-surface-gray-1">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-ink-gray-5 uppercase tracking-wider">OWNER</th>
                <th 
                  v-for="status in dealStatusesWithData" 
                  :key="status"
                  class="px-6 py-3 text-left text-xs font-medium text-ink-gray-5 uppercase tracking-wider"
                >
                  {{ status }}
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-ink-gray-5 uppercase tracking-wider">
                  Deal Value
                </th>
              </tr>
            </thead>
        <tbody class="bg-surface-elevation-1 divide-y divide-outline-gray-2">
            <tr v-for="owner in uniqueOwners" :key="owner">
              <!-- Owner Name - NOT Clickable (hyperlink removed) -->
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="h-9 w-9 rounded-full bg-surface-blue-2 flex items-center justify-center mr-3 border border-outline-blue-2">
                    <span class="text-ink-blue-8 text-sm font-medium">
                      {{ getInitials(owner) }}
                    </span>
                  </div>
                  <div>
                    <!-- Changed from <a> tag to <span> tag -->
                    <span
                      class="text-sm font-medium text-ink-gray-9"
                      :title="`Deal owner: ${formatOwnerName(owner)}`"
                    >
                      {{ formatOwnerName(owner) }}
                    </span>
                    <div class="text-xs text-ink-gray-5">
                      {{ owner }}
                    </div>
                  </div>
                </div>
              </td>
              <!-- Status Counts - Clickable (keeping these clickable) -->
              <td 
                v-for="status in dealStatusesWithData" 
                :key="`deal-${owner}-${status}`"
                class="px-6 py-4 whitespace-nowrap text-center"
              >
                <a
                  v-if="getDealCount(owner, status) > 0"
                  @click.prevent="redirectToDealsWithFilter(status, owner)"
                  class="inline-flex items-center justify-center h-7 w-7 rounded-full text-sm font-bold cursor-pointer hover:shadow transition-all hover:scale-105"
                  :class="getDealCount(owner, status) > 0 ? 'bg-surface-blue-1 text-ink-blue-7 hover:bg-surface-blue-2 hover:text-ink-blue-8' : 'bg-surface-gray-1 text-ink-gray-4'"
                  :title="`View ${status} deals for ${formatOwnerName(owner)}`"
                >
                  {{ getDealCount(owner, status) }}
                </a>
                <span
                  v-else
                  class="inline-flex items-center justify-center h-7 w-7 rounded-full text-sm font-bold bg-surface-gray-1 text-ink-gray-4"
                >
                  {{ getDealCount(owner, status) }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span class="text-base font-bold" :class="getDealValue(owner) > 0 ? 'text-ink-green-6' : 'text-ink-gray-4'">
                  {{ formatCurrency(getDealValue(owner)) }}
                </span>
              </td>
            </tr>
          </tbody>
            <tfoot class="bg-surface-gray-1">
              <tr>
                <td class="px-6 py-4 font-bold text-ink-gray-9 text-sm uppercase">TOTALS</td>
                <!-- Total Status Counts - Clickable -->
                <td 
                  v-for="status in dealStatusesWithData" 
                  :key="`deal-total-${status}`"
                  class="px-6 py-4 font-bold text-ink-gray-9 text-center"
                >
                  <a
                    v-if="getTotalDealsForStatus(status) > 0"
                    @click.prevent="redirectToDealsWithFilter(status)"
                    class="inline-flex items-center justify-center h-7 w-7 rounded-full text-sm cursor-pointer hover:shadow transition-all hover:scale-105 bg-surface-blue-2 text-ink-blue-8 hover:bg-surface-blue-3"
                    :title="`View all ${status} deals`"
                  >
                    {{ getTotalDealsForStatus(status) }}
                  </a>
                  <span
                    v-else
                    class="inline-flex items-center justify-center h-7 w-7 rounded-full text-sm bg-surface-blue-2 text-ink-blue-8"
                  >
                    {{ getTotalDealsForStatus(status) }}
                  </span>
                </td>
                <td class="px-6 py-4 font-bold text-ink-green-6">
                  {{ formatCurrency(dealSummary.total_value || 0) }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <!-- Lead Data Table -->
      <div class="bg-surface-elevation-1 rounded-lg border overflow-hidden shadow-sm">
        <div class="p-4 border-b bg-surface-gray-1">
          <div class="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <div>
              <h3 class="text-lg font-semibold text-ink-gray-8">Lead Performance</h3>
              <p class="text-sm text-ink-gray-6 mt-1">Lead counts by owner and status</p>
            </div>
            <div class="flex items-center gap-4">
              <div class="text-sm text-ink-gray-6 bg-surface-elevation-1 px-3 py-1.5 rounded border">
                <span class="font-medium">{{ leadSummary.total_leads || 0 }}</span> leads
              </div>
              <button 
                @click="applyFilters" 
                class="px-3 py-1.5 bg-surface-green-7 text-ink-base rounded-md shadow-sm flex items-center gap-2 hover:bg-surface-green-8 transition"
                :disabled="loading"
              >
                <svg v-if="loading" class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <svg v-else class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
                </svg>
                {{ loading ? 'Refreshing...' : 'Refresh' }}
              </button>
            </div>
          </div>
        </div>
        
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-outline-gray-2">
            <thead class="bg-surface-gray-1">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-ink-gray-5 uppercase tracking-wider">LEAD OWNER</th>
                <th 
                  v-for="status in leadStatusesWithData" 
                  :key="status"
                  class="px-6 py-3 text-left text-xs font-medium text-ink-gray-5 uppercase tracking-wider"
                >
                  {{ status }}
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-ink-gray-5 uppercase tracking-wider">
                  Total Leads
                </th>
              </tr>
            </thead>
              <tbody class="bg-surface-elevation-1 divide-y divide-outline-gray-2">
                <tr v-for="owner in uniqueOwners" :key="`lead-${owner}`">
                  <!-- Owner Name - NOT Clickable -->
                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                      <div class="h-9 w-9 rounded-full bg-surface-green-2 flex items-center justify-center mr-3 border border-outline-green-2">
                        <span class="text-ink-green-8 text-sm font-medium">
                          {{ getInitials(owner) }}
                        </span>
                      </div>
                      <div>
                        <!-- Changed from <a> to <span> -->
                        <span
                          class="text-sm font-medium text-ink-gray-9"
                          :title="`Lead owner: ${formatOwnerName(owner)}`"
                        >
                          {{ formatOwnerName(owner) }}
                        </span>
                        <div class="text-xs text-ink-gray-5">
                          {{ owner }}
                        </div>
                      </div>
                    </div>
                  </td>
                  <!-- Status Counts - Clickable -->
                  <td 
                    v-for="status in leadStatusesWithData" 
                    :key="`lead-${owner}-${status}`"
                    class="px-6 py-4 whitespace-nowrap text-center"
                  >
                    <a
                      v-if="getLeadCount(owner, status) > 0"
                      @click.prevent="redirectToLeadsWithFilter(status, owner)"
                      class="inline-flex items-center justify-center h-7 w-7 rounded-full text-sm font-bold cursor-pointer hover:shadow transition-all hover:scale-105"
                      :class="getLeadCount(owner, status) > 0 ? 'bg-surface-green-1 text-ink-green-7 hover:bg-surface-green-2 hover:text-ink-green-8' : 'bg-surface-gray-1 text-ink-gray-4'"
                      :title="`View ${status} leads for ${formatOwnerName(owner)}`"
                    >
                      {{ getLeadCount(owner, status) }}
                    </a>
                    <span
                      v-else
                      class="inline-flex items-center justify-center h-7 w-7 rounded-full text-sm font-bold bg-surface-gray-1 text-ink-gray-4"
                    >
                      {{ getLeadCount(owner, status) }}
                    </span>
                  </td>
                  <!-- Total Leads for Owner - Clickable -->
                  <td class="px-6 py-4 whitespace-nowrap">
                    <a
                      v-if="getTotalLeadsForOwner(owner) > 0"
                      @click.prevent="redirectToLeadsWithOwnerFilter(owner)"
                      class="inline-flex items-center justify-center h-8 w-8 rounded-full text-sm font-bold cursor-pointer hover:shadow transition-all hover:scale-105 bg-surface-green-2 text-ink-green-8 hover:bg-surface-green-3"
                      :title="`View all leads for ${formatOwnerName(owner)}`"
                    >
                      {{ getTotalLeadsForOwner(owner) }}
                    </a>
                    <span
                      v-else
                      class="inline-flex items-center justify-center h-8 w-8 rounded-full text-sm font-bold bg-surface-green-2 text-ink-green-8"
                    >
                      {{ getTotalLeadsForOwner(owner) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            <tfoot class="bg-surface-gray-1">
              <tr>
                <td class="px-6 py-4 font-bold text-ink-gray-9 text-sm uppercase">TOTALS</td>
                <!-- Total Status Counts - Clickable -->
                <td 
                  v-for="status in leadStatusesWithData" 
                  :key="`lead-total-${status}`"
                  class="px-6 py-4 font-bold text-ink-gray-9 text-center"
                >
                  <a
                    v-if="getTotalLeadsForStatus(status) > 0"
                    @click.prevent="redirectToLeadsWithFilter(status)"
                    class="inline-flex items-center justify-center h-7 w-7 rounded-full text-sm cursor-pointer hover:shadow transition-all hover:scale-105 bg-surface-green-2 text-ink-green-8 hover:bg-surface-green-3"
                    :title="`View all ${status} leads`"
                  >
                    {{ getTotalLeadsForStatus(status) }}
                  </a>
                  <span
                    v-else
                    class="inline-flex items-center justify-center h-7 w-7 rounded-full text-sm bg-surface-green-2 text-ink-green-8"
                  >
                    {{ getTotalLeadsForStatus(status) }}
                  </span>
                </td>
                <!-- Total Leads Count - Clickable -->
                <td class="px-6 py-4 font-bold text-ink-green-6">
                  <a
                    v-if="leadSummary.total_leads > 0"
                    @click.prevent="redirectToLeadsAll()"
                    class="inline-flex items-center justify-center h-8 w-8 rounded-full cursor-pointer hover:shadow transition-all hover:scale-105 bg-surface-green-2 text-ink-green-8 hover:bg-surface-green-3"
                    title="View all leads"
                  >
                    {{ leadSummary.total_leads || 0 }}
                  </a>
                  <span
                    v-else
                    class="inline-flex items-center justify-center h-8 w-8 rounded-full bg-surface-green-2 text-ink-green-8"
                  >
                    {{ leadSummary.total_leads || 0 }}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      
      <!-- Footer -->
      <div class="mt-8 pt-6 border-t border-outline-gray-2">
        <div class="text-center">
          <div class="inline-flex flex-wrap items-center justify-center text-xs text-ink-gray-4 gap-2">
            <span>Sales Performance Dashboard</span>
            <span class="text-ink-gray-3">•</span>
            <span>{{ new Date().getFullYear() }}</span>
            <span class="text-ink-gray-3">•</span>
            <span>CRM Analytics</span>
            <span class="text-ink-gray-3">•</span>
            <span>Data updated: {{ dataUpdatedTime }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, onUnmounted, nextTick } from 'vue'
import { createResource, useColorScheme } from 'frappe-ui'
import { usersStore } from '../stores/users'
import { useRouter } from 'vue-router'

// Charts follow the active light/dark theme by reading frappe-ui's CSS tokens,
// so they match the rest of the CRM instead of staying on ECharts' light palette.
const cssVar = (name, fallback) => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name)
  return (value || '').trim() || fallback
}

const chartTheme = () => ({
  legend: cssVar('--ink-gray-7', '#475569'),
  axisLabel: cssVar('--ink-gray-8', '#334155'),
  axisLine: cssVar('--outline-gray-2', '#E6E9EE'),
  splitLine: cssVar('--outline-elevation-1', '#F1F5F9'),
  tooltipBg: cssVar('--surface-gray-9', 'rgba(0,0,0,0.75)'),
  tooltipText: cssVar('--ink-base', '#fff'),
  cardBg: cssVar('--surface-elevation-1', '#ffffff'),
  targetLine: cssVar('--ink-red-7', '#d5181b'),
  targetAreaFrom: cssVar('--outline-red-2', 'rgba(213,24,27,0.12)'),
})

const { resolvedColorScheme } = useColorScheme()

const fullChartData = ref(null)
const API_ENDPOINT = 'merabt_crm.merabt_crm.override.custom_chart.get_deal_performance_cards'

const { users, getUser, isManager, crmUsers } = usersStore()
const router = useRouter()

// Reactive variables
const loading = ref(false)
const error = ref(null)
const dataUpdatedTime = ref('')

// Chart refs and resource
const chartRef = ref(null)
let chartInstance = null
let echartsLib = null

async function getEcharts() {
  if (echartsLib) return echartsLib
  const module = await import('echarts')
  echartsLib = module.default ?? module
  return echartsLib
}

const chartResource = createResource({
  url: `merabt_crm.portal_api.sales_target.get_month_wise_sales_chart`,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  transform: (data) => {
    // 🔴 FIX: Return the FULL message, not just data.data
    if (data.message) {
      
      // Return the entire message object
      return data.message
    }
    if (data.data) {
      // If data.data has months, return it, otherwise check if data has months
      if (data.data.months) {
        return data.data
      }
      // If data has months at the top level, return data
      if (data.months) {
        return data
      }
      // Otherwise return data.data as fallback
      return data.data
    }
    return data
  },
  auto: false,
  onError: (err) => {
    console.error('Chart data error:', err)
  },
  onSuccess: () => {
    try {
      // Store the full data
      const data = chartResource.data
      fullChartData.value = data
      dataUpdatedTime.value = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })

      nextTick(() => {
        try {
          renderChart(data)
        } catch (e) {
          console.error('Error rendering chart after nextTick:', e)
        }
      })
    } catch (e) {
      console.error('Error rendering chart:', e)
    }
  }
})
// Full monthly report resource (used to get cumulative values for current user)
const reportResource = createResource({
  url: `/api/method/merabt_crm.portal_api.sales_target.get_month_wise_sales_report`,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  transform: (data) => {
    if (data.message) return data.message
    if (data.data) return data.data
    return data
  },
  auto: false,
  onError: (err) => {
    console.error('Report data error:', err)
  },
  onSuccess: () => {
    try {
      dataUpdatedTime.value = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    } catch (e) {
      console.error('Error handling report success:', e)
    }
  }
})

// All Sales Persons chart
const allSalesChartRef = ref(null)
let allSalesChartInstance = null

const selectedYear = ref(new Date().getFullYear().toString())
const selectedMonth = ref(String(new Date().getMonth() + 1).padStart(2, '0'))
const currentYear = new Date().getFullYear()
const yearOptions = Array.from({ length: 6 }).map((_, i) => String(currentYear - i))
const monthOptions = [
  { value: '01', label: 'Jan' },
  { value: '02', label: 'Feb' },
  { value: '03', label: 'Mar' },
  { value: '04', label: 'Apr' },
  { value: '05', label: 'May' },
  { value: '06', label: 'Jun' },
  { value: '07', label: 'Jul' },
  { value: '08', label: 'Aug' },
  { value: '09', label: 'Sep' },
  { value: '10', label: 'Oct' },
  { value: '11', label: 'Nov' },
  { value: '12', label: 'Dec' },
]
// 🔴 NEW: Store salesperson data for click handler
const allSalesChartData = ref([])
const allSalesChartResource = createResource({
  url: `/api/method/merabt_crm.portal_api.sales_target.get_all_sales_persons_month_wise_chart`,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  transform: (data) => {
    if (data.message) return data.message
    if (data.data) return data.data
    return data
  },
  auto: false,
  onError: (err) => {
    console.error('All sales chart error:', err)
  },
  onSuccess: () => {
    try {
      const data = allSalesChartResource.data
      
      // 🔴 NEW: Store the sales persons data for click handler
      allSalesChartData.value = data.sales_persons || []
      dataUpdatedTime.value = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
      nextTick(() => {
        try {
          renderAllSalesChart(allSalesChartResource.data)
        } catch (e) {
          console.error('Error rendering all sales chart after nextTick:', e)
        }
      })
    } catch (e) {
      console.error('Error rendering all sales chart:', e)
    }
  }
})

// Date filter variables
const fromDate = ref('')
const toDate = ref('')
const dateRange = ref('30days')
const selectedUser = ref(getUser().email || getUser().name)
// Performance selector defaults to All (null) so managers see aggregated performance by default
const selectedPerformanceUser = ref(null)

// Ensure managers default to the current user once crmUsers are loaded;
// if current user is not in the list, fall back to the first CRM user.
watch(crmUsers, (list) => {
  if (!isManager()) return
  const usersList = list || []
  if (!Array.isArray(usersList) || usersList.length === 0) return

  const me = getUser().email || getUser().name
  const found = usersList.find(u => (u.email === me || u.name === me))
  if (found) {
    selectedUser.value = found.email || found.name
    // Do not override performance selection when it's explicitly All (null).
    if (selectedPerformanceUser.value !== null && !usersList.find(u => (u.email === selectedPerformanceUser.value || u.name === selectedPerformanceUser.value))) {
      selectedPerformanceUser.value = found.email || found.name
    }
  } else if (!selectedUser.value || !usersList.find(u => (u.email === selectedUser.value || u.name === selectedUser.value))) {
    selectedUser.value = usersList[0].email || usersList[0].name
    if (selectedPerformanceUser.value !== null && (!selectedPerformanceUser.value || !usersList.find(u => (u.email === selectedPerformanceUser.value || u.name === selectedPerformanceUser.value)))) {
      selectedPerformanceUser.value = usersList[0].email || usersList[0].name
    }
  }
}, { immediate: true })

// Create resource for data fetching (similar to Lead.vue pattern)
const performanceData = createResource({
  url: `/api/method/${API_ENDPOINT}`,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  // Transform the response to handle Frappe's response format
  transform: (data) => {
    if (data.message) {
      return data.message
    } else if (data.data) {
      return data.data
    } else {
      return data
    }
  },
  onError: (err) => {
    console.error('Performance data error:', err)
    error.value = err.messages?.[0] || err.message || 'Error loading data'
    loading.value = false
  },
  onSuccess: () => {
    loading.value = false
    dataUpdatedTime.value = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }
})
const selectedPerformanceType = ref('last_updated') // Default to last_updated for managers, can be changed to 'created' for new leads

// Function to set date range
// 🔴 MODIFIED - Updated setDateRange function
const setDateRange = (range) => {
  dateRange.value = range
  const today = new Date()
  
  let daysToSubtract = 30
  
  switch(range) {
    case '7days':
      daysToSubtract = 7
      break
    case '60days':
      daysToSubtract = 60
      break
    case '90days':
      daysToSubtract = 90
      break
    case 'custom':
      // Don't auto-set dates for custom range
      return
  }
  
  const from = new Date(today)
  from.setDate(today.getDate() - daysToSubtract)
  
  fromDate.value = formatDateForAPI(from)
  toDate.value = formatDateForAPI(today)
  
  // Auto-apply filters when selecting a quick range
  applyFilters()
}

// Format date for API (YYYY-MM-DD)
const formatDateForAPI = (date) => {
  return date.toISOString().split('T')[0]
}

// Get date range label
const getDateRangeLabel = () => {
  switch(dateRange.value) {
    case '7days': return 'Last 7 Days'
    case '30days': return 'Last 30 Days'
    case '60days': return 'Last 60 Days'
    case '90days': return 'Last 90 Days'
    case 'custom': return 'Custom Range'
    default: return ''
  }
}


// Replace the existing renderChart function with this updated version
const renderChart = async (payload) => {
  if (!chartRef.value) return

  // Payload now has the full structure with data, months, monthly_deals, etc.
  const chartPayload = payload?.data || payload || {}
  const labels = chartPayload.labels || (payload?.data?.labels) || []
  const datasets = chartPayload.datasets || (payload?.data?.datasets) || []

  const theme = chartTheme()
  const colors = ['#6366F1', '#06B6D4', '#10B981', '#F59E0B', '#EF4444']

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      padding: 10,
      backgroundColor: theme.tooltipBg,
      textStyle: { color: theme.tooltipText },
      formatter: function(params) {
        const title = params && params[0] && params[0].axisValue ? params[0].axisValue : ''
        const lines = (params || []).map(p => `${p.marker} ${p.seriesName}: ${formatChartValue(p.data)}`)
        return `<div style="font-weight:600;margin-bottom:6px">${title}</div>${lines.join('<br/>')}`
      }
    },
    legend: { data: datasets.map(d => d.name), top: 8, textStyle: { color: theme.legend } },
    grid: { left: '3%', right: '4%', bottom: '12%', containLabel: true },
    xAxis: {
      type: 'category',
      data: labels,
      axisTick: { alignWithLabel: true },
      axisLine: { lineStyle: { color: theme.axisLine } },
      axisLabel: { inside: false, interval: 0, rotate: 0, margin: 14, color: theme.axisLabel }
    },
    yAxis: { type: 'value', axisLine: { lineStyle: { color: theme.axisLine } }, splitLine: { lineStyle: { color: theme.splitLine } }, axisLabel: { color: theme.legend } },
    series: datasets.map((d, idx) => ({
      name: d.name,
      type: d.type || 'bar',
      data: d.values || [],
      barWidth: '36%',
      itemStyle: {
        borderRadius: 8,
        color: colors[idx % colors.length],
        shadowBlur: 8,
        shadowColor: 'rgba(16,24,40,0.06)'
      },
      emphasis: { focus: 'series' }
    }))
  }

  const hasMeaningfulData = Array.isArray(labels) && labels.length > 0 && Array.isArray(datasets) && datasets.length > 0 && datasets.some(ds => Array.isArray(ds.values) && ds.values.some(v => Number(v) !== 0))
  if (!hasMeaningfulData) {
    try {
      if (chartInstance) {
        chartInstance.clear()
        chartInstance.dispose()
        chartInstance = null
      }
    } catch (e) {
      // ignore
    }
    return
  }

  if (!chartInstance) {
    try {
      const echarts = await getEcharts()
      chartInstance = echarts.init(chartRef.value, null, { renderer: 'canvas' })
      
      // 🔴 CHART CLICK HANDLER - SINGLE HANDLER (only one!)
      chartInstance.on('click', function(params) {
        const monthLabel = params.name || params.axisValue || ''
        
        if (!monthLabel) {
          return
        }
        
        // 🔴 Use fullChartData which now has the months data
        const chartData = fullChartData.value || {}
        const months = chartData.months || []
        
        // Find the month data
        const monthData = months.find(m => m.label === monthLabel)
        
        if (!monthData) {
          return
        }
        
        const dealCount = monthData.deal_count || 0
        const dealIds = monthData.deal_ids || []
        
        // Only redirect if there are deals
        if (dealCount <= 0 || dealIds.length === 0) {
          
          return
        }
                
        // 🔴 FILTER: ONLY ID IN (deal_ids) - No date, no owner filter
        const filters = [{
          fieldname: 'name',
          condition: 'in',
          value: dealIds
        }]
        
        const filtersString = JSON.stringify(filters)        
        // Redirect to Deals page
        router.push({
          name: 'Deals',
          query: {
            filters: filtersString
          }
        })
      })
      
    } catch (e) {
      console.error('ECharts init error', e)
      return
    }
  }

  chartInstance.setOption(option)
  // 🔴 REMOVE THIS DUPLICATE CLICK HANDLER - IT'S CAUSING THE ISSUE!
  // The duplicate handler at the end of this function is overriding the one above
}

// Render chart for all sales persons (Target vs Achieved) - with click handler
const renderAllSalesChart = async (payload) => {
  if (!allSalesChartRef.value) return

  const theme = chartTheme()
  const data = payload?.data || payload || {}
  const sales = Array.isArray(data.sales_persons) ? data.sales_persons : []
  const labels = sales.map(s => s.sales_person_name || s.sales_person)

  // 🔴 Store the sales data for click handler
  allSalesChartData.value = sales

  const hasItemGroups = sales.some(s => Array.isArray(s.item_groups) && s.item_groups.length > 0)
  let series = []

  if (hasItemGroups) {
    const groupSet = new Set()
    const shouldExcludeGroup = (name) => {
      if (!name && name !== null) return false
      const n = String(name || '').toLowerCase().trim()
      return (
        n === 'all' ||
        n === 'all item groups' ||
        n === 'all item group' ||
        n === 'all items' ||
        n === 'all-items' ||
        n === 'all_items'
      )
    }

    sales.forEach(s => {
      (s.item_groups || []).forEach(g => {
        const name = g.item_group || 'Unassigned'
        if (!shouldExcludeGroup(name)) groupSet.add(name)
      })
    })
    const groups = Array.from(groupSet)

    const palette = ['#60A5FA', '#34D399', '#F59E0B', '#EF4444', '#A78BFA', '#F472B6']
    groups.forEach((group, idx) => {
      const color = palette[idx % palette.length]
      const values = sales.map(s => {
        const ig = (s.item_groups || []).find(x => (x.item_group || 'Unassigned') === group)
        if (!ig) return 0
        const arr = Array.isArray(ig.achieved_values) ? ig.achieved_values : []
        if (arr.length === 1) return Number(arr[0] || 0)
        return arr.reduce((a, b) => a + (Number(b) || 0), 0)
      })
      series.push({ name: group === 'Unassigned' ? 'Unassigned' : group, type: 'bar', stack: 'Achieved', data: values, itemStyle: { borderRadius: 6, color } })
    })

    // Create a safe gradient for the target area
    let targetAreaGradient = theme.targetAreaFrom
    try {
      const echarts = await getEcharts()
      if (echarts && echarts.graphic && typeof echarts.graphic.LinearGradient === 'function') {
        targetAreaGradient = echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: theme.targetAreaFrom },
          { offset: 1, color: 'transparent' }
        ])
      }
    } catch (e) {
      console.warn('ECharts gradient creation failed, falling back to solid color', e)
      targetAreaGradient = theme.targetAreaFrom
    }

    const totalTargets = sales.map(s => (s.totals && Number(s.totals.target_amount)) || 0)
    series.push({
      name: 'Target',
      type: 'line',
      data: totalTargets,
      smooth: true,
      showSymbol: true,
      symbol: 'diamond',
      symbolSize: 10,
      itemStyle: {
        color: theme.axisLabel,
        borderColor: theme.cardBg,
        borderWidth: 2,
        shadowBlur: 12,
        shadowColor: 'rgba(15,23,42,0.12)'
      },
      lineStyle: { width: 3, type: 'line', color: theme.targetLine },
      areaStyle: {
        color: targetAreaGradient
      },
      emphasis: { focus: 'series' },
      tooltip: {
        formatter: function(params) {
          const val = params && params.value ? params.value : 0
          return `Target: ${formatChartValue(val)}`
        }
      }
    })
    
    // Deal Count series
    const dealCounts = sales.map(s => {
      if (s.totals && s.totals.deal_count !== undefined) {
        return Number(s.totals.deal_count) || 0
      }
      if (Array.isArray(s.deal_counts) && s.deal_counts.length > 0) {
        return s.deal_counts.reduce((a, b) => a + (Number(b) || 0), 0)
      }
      return 0
    })
    
    series.push({
      name: 'Deal Count',
      type: 'bar',
      data: dealCounts,
      itemStyle: {
        borderRadius: 6,
        color: '#F59E0B'
      },
      emphasis: { focus: 'series' }
    })
    
  } else {
    const targetValues = sales.map(s => (s.totals && s.totals.target_amount) || (Array.isArray(s.target_values) ? s.target_values.reduce((a,b)=>a + (Number(b)||0),0) : 0))
    const achievedValues = sales.map(s => (s.totals && s.totals.achieved_amount) || (Array.isArray(s.achieved_values) ? s.achieved_values.reduce((a,b)=>a + (Number(b)||0),0) : 0))
    
    const dealCounts = sales.map(s => {
      if (s.totals && s.totals.deal_count !== undefined) {
        return Number(s.totals.deal_count) || 0
      }
      if (Array.isArray(s.deal_counts) && s.deal_counts.length > 0) {
        return s.deal_counts.reduce((a, b) => a + (Number(b) || 0), 0)
      }
      return 0
    })
    
    series = [
      { name: 'Target', type: 'bar', data: targetValues, itemStyle: { borderRadius: 6, color: '#6366F1' } },
      { name: 'Achieved', type: 'bar', data: achievedValues, itemStyle: { borderRadius: 6, color: '#10B981' } },
      { name: 'Deal Count', type: 'bar', data: dealCounts, itemStyle: { borderRadius: 6, color: '#F59E0B' } }
    ]
  }

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      padding: 10,
      backgroundColor: theme.tooltipBg,
      textStyle: { color: theme.tooltipText },
      formatter: function(params) {
        const title = params && params[0] && params[0].axisValue ? params[0].axisValue : ''
        const lines = (params || []).map(p => `${p.marker} ${p.seriesName}: ${formatChartValue(p.data)}`)
        return `<div style="font-weight:600;margin-bottom:6px">${title}</div>${lines.join('<br/>')}`
      }
    },
    legend: { data: series.map(s => s.name), top: 10, textStyle: { color: theme.legend } },
    grid: { left: '3%', right: '4%', bottom: '20%', containLabel: true },
    xAxis: { type: 'category', data: labels, axisTick: { alignWithLabel: true }, axisLabel: { interval: 0, rotate: 30, color: theme.axisLabel }, axisLine: { lineStyle: { color: theme.axisLine } } },
    yAxis: { type: 'value', axisLine: { lineStyle: { color: theme.axisLine } }, splitLine: { lineStyle: { color: theme.splitLine } }, axisLabel: { color: theme.legend } },
    series: series
  }

  const hasMeaningfulData = Array.isArray(labels) && labels.length > 0 && series.some(s => Array.isArray(s.data) && s.data.some(v => Number(v) !== 0))
  if (!hasMeaningfulData) {
    try {
      if (allSalesChartInstance) {
        allSalesChartInstance.clear()
        allSalesChartInstance.dispose()
        allSalesChartInstance = null
      }
    } catch (e) {
      // ignore
    }
    return
  }

  if (!allSalesChartInstance) {
    try {
      const echarts = await getEcharts()
      allSalesChartInstance = echarts.init(allSalesChartRef.value, null, { renderer: 'canvas' })
      
      // 🔴 CLICK HANDLER FOR SALESPERSON COMPARISON CHART
      allSalesChartInstance.on('click', function(params) {
        const salesPersonLabel = params.name || params.axisValue || ''
        
        if (!salesPersonLabel) {
          return
        }
        
        // Get the sales data from stored data
        const salesData = allSalesChartData.value || []        
        // Find the sales person data by label
        const salesPersonData = salesData.find(s => 
          (s.sales_person_name || s.sales_person) === salesPersonLabel
        )
        
        if (!salesPersonData) {
          return
        }
        
        // Get deal IDs from the sales person data
        let dealIds = []
        
        // Try to get from totals first
        if (salesPersonData.totals && salesPersonData.totals.deal_ids) {
          dealIds = salesPersonData.totals.deal_ids
        }
        // If not in totals, try to get from deal_ids array
        else if (Array.isArray(salesPersonData.deal_ids) && salesPersonData.deal_ids.length > 0) {
          // If multiple months, combine all deal IDs
          const allDeals = new Set()
          salesPersonData.deal_ids.forEach(monthDeals => {
            if (Array.isArray(monthDeals)) {
              monthDeals.forEach(id => allDeals.add(id))
            }
          })
          dealIds = Array.from(allDeals)
        }
        // If still no deal IDs, try to get from item_groups
        else if (Array.isArray(salesPersonData.item_groups)) {
          const allDeals = new Set()
          salesPersonData.item_groups.forEach(group => {
            if (group.totals && group.totals.deal_ids) {
              if (Array.isArray(group.totals.deal_ids)) {
                group.totals.deal_ids.forEach(id => allDeals.add(id))
              }
            }
          })
          dealIds = Array.from(allDeals)
        }
                
        if (dealIds.length === 0) {
          return
        }
        
        // Create filter with deal IDs
        const filters = [{
          fieldname: 'name',
          condition: 'in',
          value: dealIds
        }]
        
        // Add user filter if a specific user is selected
        // if (selectedUser.value) {
        //   if (!isManager() || selectedUser.value) {
        //     filters.push({
        //       fieldname: 'deal_owner',
        //       condition: 'equals',
        //       value: selectedUser.value
        //     })
        //   }
        // }
        
        const filtersString = JSON.stringify(filters)        
        // Redirect to Deals page
        router.push({
          name: 'Deals',
          query: {
            filters: filtersString
          }
        })
      })
      
    } catch (e) {
      console.error('ECharts init error for all sales chart', e)
      return
    }
  }

  allSalesChartInstance.setOption(option)
}

// Daily Payments chart (per-day, per-sales-person)
const dailyPaymentsChartRef = ref(null)
let dailyPaymentsChartInstance = null

const dailyPaymentsResource = createResource({
  url: `/api/method/merabt_crm.portal_api.sales_target.get_daily_payments`,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  transform: (data) => {
    if (data.message) return data.message
    if (data.data) return data.data
    return data
  },
  auto: false,
  onError: (err) => {
    console.error('Daily payments chart error:', err)
  },
  onSuccess: () => {
    try {
      dataUpdatedTime.value = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
      nextTick(() => {
        try {
          renderDailyPaymentsChart(dailyPaymentsResource.data)
        } catch (e) {
          console.error('Error rendering daily payments chart after nextTick:', e)
        }
      })
    } catch (e) {
      console.error('Error rendering daily payments chart:', e)
    }
  }
})



const renderDailyPaymentsChart = async (payload) => {
  if (!dailyPaymentsChartRef.value) return
  const theme = chartTheme()
  const data = payload?.data || payload || {}
  const labels = data.labels || []
  const datasets = data.datasets || []

  // 🔴 NEW: Store the daily payments data for click handler
  const palette = ['#60A5FA', '#34D399', '#F59E0B', '#EF4444', '#A78BFA', '#F472B6']
  const series = []
  datasets.forEach((d, idx) => {
    const color = palette[idx % palette.length]
    // Achieved as bar
    series.push({
      name: d.name,
      type: 'bar',
      data: d.values || [],
      barGap: 0,
      itemStyle: { borderRadius: 6, color }
    })
  })

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      padding: 10,
      backgroundColor: theme.tooltipBg,
      textStyle: { color: theme.tooltipText },
      formatter: function(params) {
        const head = params[0] ? params[0].axisValue : ''
        let out = head + '<br/>'
        params.forEach(p => {
          out += `<div style="display:flex;align-items:center;gap:8px"><span style="display:inline-block;width:10px;height:10px;background:${p.color};border-radius:2px;margin-right:6px"></span>${p.seriesName}: ${formatChartValue(p.value)}</div>`
        })
        return out
      }
    },
    legend: { data: series.map(s => s.name), top: 8, textStyle: { color: theme.legend } },
    grid: { left: '3%', right: '4%', bottom: '12%', containLabel: true },
    xAxis: { type: 'category', data: labels, axisLine: { lineStyle: { color: theme.axisLine } }, axisLabel: { color: theme.axisLabel, rotate: 0 } },
    yAxis: { type: 'value', axisLine: { lineStyle: { color: theme.axisLine } }, splitLine: { lineStyle: { color: theme.splitLine } }, axisLabel: { color: theme.legend } },
    series: series
  }

  const hasMeaningfulData = Array.isArray(labels) && labels.length > 0 && series.some(s => Array.isArray(s.data) && s.data.some(v => Number(v) !== 0))
  if (!hasMeaningfulData) {
    try {
      if (dailyPaymentsChartInstance) {
        dailyPaymentsChartInstance.dispose()
        dailyPaymentsChartInstance = null
      }
    } catch (e) {
      // ignore
    }
    return
  }

  if (!dailyPaymentsChartInstance) {
    try {
      const echarts = await getEcharts()
      dailyPaymentsChartInstance = echarts.init(dailyPaymentsChartRef.value, null, { renderer: 'canvas' })
      
      // 🔴 NEW: CLICK HANDLER FOR DAILY PAYMENTS CHART
      dailyPaymentsChartInstance.on('click', function(params) {
        const dayLabel = params.name || params.axisValue || ''
        
        if (!dayLabel) {
          
          return
        }
             
        // Get the daily payments data
        const chartData = dailyPaymentsResource.data || {}
        const datasets = chartData.datasets || []
        
        // Find the index of the clicked day
        const labels = chartData.labels || []
        const dayIndex = labels.indexOf(dayLabel)
        
        if (dayIndex === -1) {
          return
        }
        
        // Get deal IDs for this day
        let dealIds = []
        
        // Try to get from datasets (deal_ids should be in the dataset)
        datasets.forEach(dataset => {
          if (dataset.deal_ids && Array.isArray(dataset.deal_ids)) {
            const dayDealIds = dataset.deal_ids[dayIndex]
            if (Array.isArray(dayDealIds) && dayDealIds.length > 0) {
              dayDealIds.forEach(id => {
                if (!dealIds.includes(id)) {
                  dealIds.push(id)
                }
              })
            }
          }
        })
        
        if (dealIds.length === 0) {
          return
        }
        
        // 🔴 FILTER: ONLY ID IN (deal_ids) - No date, no owner filter
        const filters = [{
          fieldname: 'name',
          condition: 'in',
          value: dealIds
        }]
        
        const filtersString = JSON.stringify(filters)
        // Redirect to Deals page
        router.push({
          name: 'Deals',
          query: {
            filters: filtersString
          }
        })
      })
      
    } catch (e) {
      console.error('ECharts init error for daily payments chart', e)
      return
    }
  }
  
  dailyPaymentsChartInstance.setOption(option)
}


// Apply filters
const applyFilters = () => {
  loading.value = true
  error.value = null
  // Build performance request (separate user selection)
  const perfReq = {}
  if (fromDate.value && fromDate.value !== '') {
    perfReq.from_date = fromDate.value
  }
  if (toDate.value && toDate.value !== '') {
    perfReq.to_date = toDate.value
  }
  perfReq.date_filter_type = selectedPerformanceType.value // 'last_updated' or 'created_on'
  if (selectedPerformanceUser.value) {
    if (!isManager() && selectedPerformanceUser.value !== (getUser().email || getUser().name)) {
      perfReq.user = getUser().email || getUser().name
    } else {
      perfReq.user = selectedPerformanceUser.value
    }
  } else {
    if (isManager()) {
      perfReq.user = null
    } else {
      perfReq.user = getUser().email || getUser().name
    }
  }

  // Submit performance data and report (cumulative numbers) using perfReq
  try {
    performanceData.submit(perfReq)
  } catch (e) {
    // ignore
  }
  try {
    reportResource.submit(perfReq)
  } catch (e) {
    // ignore
  }

  // Build chart request (keeps the existing chart/user behavior)
  const chartReq = {}
  if (fromDate.value && fromDate.value !== '') {
    chartReq.from_date = fromDate.value
  }
  if (toDate.value && toDate.value !== '') {
    chartReq.to_date = toDate.value
  }
  chartReq.date_filter_type = selectedPerformanceType.value

  if (selectedUser.value) {
    if (!isManager() && selectedUser.value !== (getUser().email || getUser().name)) {
      chartReq.user = getUser().email || getUser().name
    } else {
      chartReq.user = selectedUser.value
    }
  } else {
    if (isManager()) {
      chartReq.user = null
    } else {
      chartReq.user = getUser().email || getUser().name
    }
  }

  // Submit chart data for Targets vs Achieved
  try {
    chartResource.submit(chartReq)
  } catch (e) {
    // ignore
  }
  // Submit all-sales-persons chart with month/year selection
  try {
    const allReq = {}
    if (selectedMonth.value) {
      allReq.months = JSON.stringify([`${selectedYear.value}-${selectedMonth.value}`])
    }
    allSalesChartResource.submit(allReq)
  } catch (e) {
    // ignore
  }
  // Submit daily payments chart (month/year and optional user filter)
  try {
    const dailyReq = {}
    if (selectedMonth.value) {
      dailyReq.month = selectedMonth.value
    }
    dailyReq.year = selectedYear.value
    if (isManager()) {
      dailyReq.user = selectedUser.value || null
    } else {
      dailyReq.user = getUser().email || getUser().name
    }
    dailyPaymentsResource.submit(dailyReq)
  } catch (e) {
    // ignore
  }
}

// Reset filters
const resetFilters = () => {
  selectedPerformanceType.value = 'last_updated'

  setDateRange('30days')
}

// Computed properties
const hasActiveFilters = computed(() => {
  return fromDate.value !== '' || toDate.value !== '' || selectedPerformanceType.value === 'created_on'
})

const formatDateDisplay = (dateString) => {
  if (!dateString) return 'All Time'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

// Data computed properties from the resource
const apiData = computed(() => {
  return performanceData.data || {}
})

// Chart payload normalization and presence check
const chartPayload = computed(() => {
  const payload = chartResource.data || {}
  const cp = payload?.data || payload
  return cp || {}
})

// Report data (full months) used for cumulative summary
const reportData = computed(() => {
  return reportResource.data || {}
})

const currentMonth = computed(() => {
  const months = reportData.value?.months || []
  return months.find(m => m.is_current_month) || null
})

const currentCumulative = computed(() => {
  const m = currentMonth.value
  if (!m) return { target: 0, achieved: 0, variance: 0 }
  const target = Number(m.cumulative_target_amount || 0)
  const achieved = Number(m.cumulative_achieved_amount || 0)
  const variance = m.cumulative_variance_amount !== undefined ? Number(m.cumulative_variance_amount) : (achieved - target)
  const completion = Number(m.cumulative_completion_percentage || 0)
  return { target, achieved, variance, completion }
})

const chartHasData = computed(() => {
  const cp = chartPayload.value || {}
  const labels = cp.labels || []
  const datasets = cp.datasets || []
  if (!Array.isArray(labels) || labels.length === 0) return false
  if (!Array.isArray(datasets) || datasets.length === 0) return false
  // require at least one non-zero value in datasets
  const hasNonZero = datasets.some(d => Array.isArray(d.values) && d.values.some(v => Number(v) !== 0))
  return hasNonZero
})

// Presence check for the all-sales chart
const allSalesHasData = computed(() => {
  const payload = allSalesChartResource.data || {}
  const data = payload?.data || payload || {}
  const sales = Array.isArray(data.sales_persons) ? data.sales_persons : []
  if (!Array.isArray(sales) || sales.length === 0) return false

  return sales.some(s => {
    const totals = s.totals || {}
    if (Number(totals.target_amount || 0) !== 0) return true
    if (Number(totals.achieved_amount || 0) !== 0) return true
    if (Array.isArray(s.achieved_values) && s.achieved_values.some(v => Number(v) !== 0)) return true
    if (Array.isArray(s.target_values) && s.target_values.some(v => Number(v) !== 0)) return true
    if (Array.isArray(s.item_groups)) {
      return s.item_groups.some(g => (Array.isArray(g.achieved_values) && g.achieved_values.some(v => Number(v) !== 0)) || (Array.isArray(g.target_values) && g.target_values.some(v => Number(v) !== 0)))
    }
    return false
  })
})

const dailyPaymentsPayload = computed(() => {
  return dailyPaymentsResource.data || {}
})

const dailyPaymentsHasData = computed(() => {
  const payload = dailyPaymentsResource.data || {}
  const data = payload?.data || payload || {}
  const labels = Array.isArray(data.labels) ? data.labels : []
  const datasets = Array.isArray(data.datasets) ? data.datasets : []
  if (!Array.isArray(labels) || labels.length === 0) return false
  if (!Array.isArray(datasets) || datasets.length === 0) return false
  return datasets.some(d => Array.isArray(d.values) && d.values.some(v => Number(v) !== 0))
})
 
const dailyPaymentsTotals = computed(() => {
  const payload = dailyPaymentsResource.data || {}
  const data = payload?.data || payload || {}
  return data.totals || {}
})

const dealSummary = computed(() => {
  return apiData.value?.deal_summary || {
    total_deals: 0,
    total_value: 0,
    all_statuses: [],
    deal_statuses: []
  }
})

const leadSummary = computed(() => {
  return apiData.value?.lead_summary || {
    total_leads: 0,
    lead_statuses: []
  }
})

const uniqueOwners = computed(() => {
  return apiData.value?.owners || []
})

const dealData = computed(() => {
  return apiData.value?.deal_data || []
})

const leadData = computed(() => {
  return apiData.value?.lead_data || []
})

// Filter deal data to only include items with count > 0
const filteredDealData = computed(() => {
  if (!dealData.value || !Array.isArray(dealData.value)) return []
  return dealData.value.filter(item => parseInt(item.count) > 0)
})

// Filter lead data to only include items with count > 0
const filteredLeadData = computed(() => {
  if (!leadData.value || !Array.isArray(leadData.value)) return []
  return leadData.value.filter(item => parseInt(item.count) > 0)
})

// Use deal_summary.deal_statuses or all_statuses
const dealStatuses = computed(() => {
  return dealSummary.value.deal_statuses || 
         dealSummary.value.all_statuses || 
         []
})

// Use lead_summary.lead_statuses
const leadStatuses = computed(() => {
  return leadSummary.value.lead_statuses || 
         leadSummary.value.all_statuses || 
         []
})

// Get only deal statuses that have data (count > 0)
const dealStatusesWithData = computed(() => {
  // Use deal_statuses from API which should be in position order
  return dealSummary.value.deal_statuses || []
})

// Get only lead statuses that have data (count > 0)
const leadStatusesWithData = computed(() => {
  // Use lead_statuses from API which should be in position order
  return leadSummary.value.lead_statuses || []
})

// Helper methods for deal data - using filtered data
const getDealCount = (owner, status) => {
  if (!filteredDealData.value || !Array.isArray(filteredDealData.value)) return 0
  
  // Find exact match (case-sensitive)
  const found = filteredDealData.value.find((item) => 
    String(item.owner) === String(owner) && 
    String(item.status) === String(status)
  )
  
  return found ? parseInt(found.count) || 0 : 0
}

const getDealValue = (owner) => {
  if (!filteredDealData.value || !Array.isArray(filteredDealData.value)) return 0
  
  // Sum values only for this specific owner
  const total = filteredDealData.value
    .filter((item) => String(item.owner) === String(owner))
    .reduce((sum, item) => sum + (parseFloat(item.value) || 0), 0)
  
  return total
}

const getTotalDealsForStatus = (status) => {
  if (!filteredDealData.value || !Array.isArray(filteredDealData.value)) return 0
  return filteredDealData.value
    .filter((item) => item.status === status)
    .reduce((sum, item) => sum + (parseInt(item.count) || 0), 0)
}

// Helper methods for lead data - using filtered data
const getLeadCount = (owner, status) => {
  if (!filteredLeadData.value || !Array.isArray(filteredLeadData.value)) return 0
  
  // Find exact match (case-sensitive)
  const found = filteredLeadData.value.find((item) => 
    String(item.owner) === String(owner) && 
    String(item.status) === String(status)
  )
  
  return found ? parseInt(found.count) || 0 : 0
}

const getTotalLeadsForOwner = (owner) => {
  if (!filteredLeadData.value || !Array.isArray(filteredLeadData.value)) return 0
  
  // Sum counts only for this specific owner
  const total = filteredLeadData.value
    .filter((item) => String(item.owner) === String(owner))
    .reduce((sum, item) => sum + (parseInt(item.count) || 0), 0)
  
  return total
}

const getTotalLeadsForStatus = (status) => {
  if (!filteredLeadData.value || !Array.isArray(filteredLeadData.value)) return 0
  return filteredLeadData.value
    .filter((item) => item.status === status)
    .reduce((sum, item) => sum + (parseInt(item.count) || 0), 0)
}

// ============ REDIRECT METHODS ============

const redirectToDealsWithFilter = (status, owner = null) => {
  // Create filters array
  const filters = []
  
  // Add status filter
  filters.push({
    fieldname: 'status',
    condition: 'equals',
    value: status
  })
  const dateField = selectedPerformanceType.value === 'last_updated' ? 'modified' : 'creation'

    // Add date filter - use "between" with both dates
  if (fromDate.value && toDate.value) {
    // Use "between" condition with array of two dates
    filters.push({
      fieldname: dateField,
      condition: 'between',
      value: [fromDate.value, toDate.value]
    })
  } else if (fromDate.value) {
    // Only from date (>=)
    filters.push({
      fieldname: dateField,
      condition: '>=',
      value: fromDate.value
    })
  } else if (toDate.value) {
    // Only to date (<=)
    filters.push({
      fieldname: dateField,
      condition: '<=',
      value: toDate.value
    })
  }

  // Add owner filter if provided (and not "Total")
  if (owner && owner !== 'Total' &&  owner !== 'Unassigned') {
    filters.push({
      fieldname: 'deal_owner',
      condition: 'equals',
      value: owner
    })
  }
  
  if (owner === "" && owner !== 'Total' ||  owner === 'Unassigned') {
    
    filters.push({
      fieldname: 'deal_owner',
      condition: 'equals',
      value: null
    })
  }
  
  // REMOVE encodeURIComponent - Vue Router handles encoding
  const filtersString = JSON.stringify(filters)
  
  // Redirect to Deals page
  router.push({
    name: 'Deals',
    query: {
      filters: filtersString  // Let Vue Router handle encoding
    }
  })
}


// Redirect to Leads with Status filter
const redirectToLeadsWithFilter = (status, owner = null) => {
  
  // Create filters array
  const filters = []
  
  // Add status filter
  filters.push({
    fieldname: 'status',
    condition: 'equals',
    value: status
  })

const dateField = selectedPerformanceType.value === 'last_updated' ? 'modified' : 'creation'

  if (fromDate.value && toDate.value) {
    // Use "between" condition with array of two dates
    filters.push({
      fieldname: dateField,
      condition: 'between',
      value: [fromDate.value, toDate.value]
    })
  } else if (fromDate.value) {
    // Only from date (>=)
    filters.push({
      fieldname: dateField,
      condition: '>=',
      value: fromDate.value
    })
  } else if (toDate.value) {
    // Only to date (<=)
    filters.push({
      fieldname: dateField,
      condition: '<=',
      value: toDate.value
    })
  }
  
  // Add owner filter if provided (and not "Total")
  if (owner && owner !== 'Total' &&  owner !== 'Unassigned') {
    filters.push({
      fieldname: 'lead_owner',
      condition: 'equals',
      value: owner
    })
  }
  if (owner === "" && owner !== 'Total' || owner === 'Unassigned') {
    filters.push({
      fieldname: 'lead_owner',
      condition: 'equals',
      value: null
    })
  }
  
  // DON'T encode with encodeURIComponent - Vue Router will handle encoding
  const filtersJSON = JSON.stringify(filters)
  
  // Redirect to Leads page
  router.push({
    name: 'Leads',
    query: {
      filters: filtersJSON  // Vue Router will encode this properly
    }
  })
}

// Redirect to all leads (no filter)
const redirectToLeadsAll = () => {
  router.push({
    name: 'Leads' // Just go to leads page without filters
  })
}

// Helper functions
const formatCurrency = (value) => {
  if (value === undefined || value === null) return '₹0'
  return '₹' + Math.round(value).toString()
}

// Modern chart tooltip / number formatting
const formatChartValue = (v) => {
  if (v === null || v === undefined) return '0'
  const n = Number(v) || 0
  try {
    return '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n))
  } catch (e) {
    return '₹' + Math.round(n)
  }
}

const formatOwnerName = (owner) => {
  const crmUsers = users.data?.crmUsers || []

  if (!owner) return 'Unassigned'
  if (owner === 'Administrator') return 'Admin'
  if (owner === 'Unassigned') return 'Unassigned'

  if (Array.isArray(crmUsers)) {
    const match = crmUsers.find((u) =>
      u.name === owner || u.email === owner || u.user === owner || u.full_name === owner
    )
    if (match) return match.full_name || match.name || owner
  }

  if (owner.includes('@')) {
    const local = owner.split('@')[0].replace(/[._-]+/g, ' ')
    return local.split(' ').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')
  }

  return owner
}

const getInitials = (owner) => {
  const name = formatOwnerName(owner)
  if (name === 'Unassigned') return 'UN'
  if (name === 'Admin') return 'AD'
  if (name.length >= 2) return name.substring(0, 2).toUpperCase()
  return name.charAt(0).toUpperCase()
}




// Debug watch
watch(() => apiData.value, (newData) => {
  if (newData) {
   
  }
}, { deep: true })
// 🔴 NEW - Add this watch after your other watch statements
watch(selectedPerformanceType, (newVal, oldVal) => {
  clearTimeout(window.filterTimeout)
  window.filterTimeout = setTimeout(() => {
    applyFilters()
  }, 300)
})
// Initialize on mount
onMounted(() => {
  // Set default date range
  setDateRange('30days')
})

// Watch for date changes in custom range mode
watch([fromDate, toDate], () => {
  if (dateRange.value === 'custom') {
    // Debounce the applyFilters call
    clearTimeout(window.filterTimeout)
    window.filterTimeout = setTimeout(() => {
      if (fromDate.value && toDate.value) {
        applyFilters()
      }
    }, 500)
  }
})

// Auto-apply filters when manager changes selected user (debounced)
watch(selectedUser, (newVal, oldVal) => {
  if (!isManager()) return
  clearTimeout(window.filterTimeout)
  window.filterTimeout = setTimeout(() => {
    applyFilters()
  }, 300)
})

// Auto-apply performance filters when manager changes performance user (debounced)
watch(selectedPerformanceUser, (newVal, oldVal) => {
  if (!isManager()) return
  clearTimeout(window.perfFilterTimeout)
  window.perfFilterTimeout = setTimeout(() => {
    try {
      // Build perf-only request and submit
      const perfReq = {}
      if (fromDate.value && fromDate.value !== '') {
        perfReq.from_date = fromDate.value
      }
      if (toDate.value && toDate.value !== '') {
        perfReq.to_date = toDate.value
      }
      if (selectedPerformanceUser.value) {
        if (!isManager() && selectedPerformanceUser.value !== (getUser().email || getUser().name)) {
          perfReq.user = getUser().email || getUser().name
        } else {
          perfReq.user = selectedPerformanceUser.value
        }
      } else {
        if (isManager()) {
          perfReq.user = null
        } else {
          perfReq.user = getUser().email || getUser().name
        }
      }
      performanceData.submit(perfReq)
      reportResource.submit(perfReq)
    } catch (e) {
      // ignore
    }
  }, 300)
})

// Auto-apply filters when month/year selection changes (debounced)
watch([selectedYear, selectedMonth], () => {
  clearTimeout(window.filterTimeout)
  window.filterTimeout = setTimeout(() => {
    applyFilters()
  }, 300)
})

// Watch loading state from resource
watch(() => performanceData.loading, (newVal) => {
  loading.value = newVal
})

// Watch error state from resource
watch(() => performanceData.error, (newVal) => {
  if (newVal) {
    error.value = newVal.messages?.[0] || newVal.message || 'Error loading data'
  }
})

// Re-render charts with the new palette when the user switches light/dark mode
watch(resolvedColorScheme, () => {
  try {
    chartInstance?.dispose()
    allSalesChartInstance?.dispose()
    dailyPaymentsChartInstance?.dispose()
  } catch (e) {
    // ignore
  }
  chartInstance = null
  allSalesChartInstance = null
  dailyPaymentsChartInstance = null
  nextTick(() => {
    if (chartResource.data) renderChart(chartResource.data)
    if (allSalesChartResource.data) renderAllSalesChart(allSalesChartResource.data)
    if (dailyPaymentsResource.data) renderDailyPaymentsChart(dailyPaymentsResource.data)
  })
})

// Cleanup chart instance on unmount
onUnmounted(() => {
  try {
    if (chartInstance) {
      chartInstance.dispose()
      chartInstance = null
    }
    if (allSalesChartInstance) {
      allSalesChartInstance.dispose()
      allSalesChartInstance = null
    }
    if (dailyPaymentsChartInstance) {
      dailyPaymentsChartInstance.dispose()
      dailyPaymentsChartInstance = null
    }
  } catch (e) {
    // ignore
  }
})
</script>

<style scoped>
.performance-review-container {
  min-height: calc(100vh - 100px);
}

/* Smooth transitions */
* {
  transition-property: background-color, border-color, color, fill, stroke, opacity, box-shadow, transform;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: var(--surface-gray-2);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: var(--outline-gray-4);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--ink-gray-5);
}

/* Clickable count styling */
a {
  transition: all 0.2s ease;
}

a:hover {
  transform: scale(1.05);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
}

/* Ensure select boxes have enough internal padding and a sensible min-width
   so the native dropdown arrow does not overlap the option text. */
.select-fit {
  min-width: 6.5rem;
  padding-right: 1.75rem;
}

.chart-overlay {
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  background: color-mix(in srgb, var(--surface-base) 60%, transparent);
  color: var(--ink-gray-6);
  font-weight: 600;
}
</style>