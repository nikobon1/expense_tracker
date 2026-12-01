"use client";

import Link from "next/link";
import CategoryBreakdownPanel from "@/features/expenses/components/dashboard/CategoryBreakdownPanel";
import CategoryComparisonPanel from "@/features/expenses/components/dashboard/CategoryComparisonPanel";
import DailyActivityPanel from "@/features/expenses/components/dashboard/DailyActivityPanel";
import DashboardAssistantCard from "@/features/expenses/components/dashboard/DashboardAssistantCard";
import DashboardFilters from "@/features/expenses/components/dashboard/DashboardFilters";
import DashboardHeader from "@/features/expenses/components/dashboard/DashboardHeader";
import DashboardSummary from "@/features/expenses/components/dashboard/DashboardSummary";
import ExpenseLedgerSection from "@/features/expenses/components/dashboard/ExpenseLedgerSection";
import PriceChangeAlertsCard from "@/features/expenses/components/dashboard/PriceChangeAlertsCard";
import ReceiptEditorModal from "@/features/expenses/components/dashboard/ReceiptEditorModal";
import styles from "@/features/expenses/components/dashboard/Dashboard.module.css";
import { downloadExpensesExcel } from "@/features/expenses/components/dashboard/dashboard-helpers";
import type { DashboardTabProps } from "@/features/expenses/components/dashboard/types";
import { useDashboardAnalytics } from "@/features/expenses/hooks/useDashboardAnalytics";
import { useDashboardAssistant } from "@/features/expenses/hooks/useDashboardAssistant";
import { useReceiptEditor } from "@/features/expenses/hooks/useReceiptEditor";

export type { DashboardTabProps };

export default function DashboardTab({
  startDate,
  endDate,
  selectedStore,
  selectedCurrency,
  stores,
  currencies,
  expenses,
  priceChangeAlerts,
  categoryOptions,
  customCategories,
  prevMonthTotal,
  prevPeriodCategoryTotals,
  isLoading = false,
  onAddCategory,
  onDeleteCategory,
  onStartDateChange,
  onEndDateChange,
  onStoreChange,
  onCurrencyChange,
  onRefresh,
  onOpenScan,
  currencyCode = "EUR",
  analyzeUsage = null,
  isAnalyzeUsageLoading = false,
  isReadOnly = false,
  readOnlyNotice = "Это демо-режим. В этой версии редактирование и сохранение отключены.",
}: DashboardTabProps) {
  const analytics = useDashboardAnalytics({
    startDate,
    endDate,
    selectedStore,
    selectedCurrency,
    stores,
    currencies,
    expenses,
    prevMonthTotal,
    prevPeriodCategoryTotals,
    currencyCode,
    onStartDateChange,
    onEndDateChange,
  });

  const editor = useReceiptEditor({
    currencyCode,
    isReadOnly,
    readOnlyNotice,
    onRefresh,
  });

  const assistant = useDashboardAssistant({
    snapshot: analytics.dashboardAssistantSnapshot,
    isReadOnly,
  });

  const handleExportExcel = () => {
    if (isReadOnly) {
      window.alert(readOnlyNotice);
      return;
    }

    downloadExpensesExcel({
      startDate,
      endDate,
      selectedStore: analytics.activeStore,
      expenses,
      currencyCode,
    });
  };

  return (
    <div className={`${styles.dashboardSurface} ${styles.dashboardMobileShell}`}>
      <div className={styles.dashboardMobileFrame}>
        <DashboardHeader
          dashboardMonthLabel={analytics.dashboardMonthLabel}
          onOpenScan={onOpenScan}
          analyzeUsage={analyzeUsage}
          isAnalyzeUsageLoading={isAnalyzeUsageLoading}
        />

        <DashboardFilters
          startDate={startDate}
          endDate={endDate}
          activeRangePreset={analytics.activeRangePreset}
          activeStore={analytics.activeStore}
          storeOptions={analytics.storeOptions}
          selectedCurrency={selectedCurrency}
          currencyOptions={analytics.currencyOptions}
          onStartDateChange={analytics.handleDashboardStartDateChange}
          onEndDateChange={analytics.handleDashboardEndDateChange}
          onPresetChange={analytics.handleDashboardPresetChange}
          onStoreChange={onStoreChange}
          onCurrencyChange={onCurrencyChange}
        />

        <DashboardSummary
          expensesTotal={analytics.expensesTotal}
          prevMonthTotal={prevMonthTotal}
          currentPeriodLabel={analytics.currentPeriodLabel}
          activeStoreLabel={analytics.activeStoreLabel}
          activeCurrencyLabel={analytics.activeCurrencyLabel}
          transactionCount={analytics.transactionCount}
          averageTransactionValue={analytics.averageTransactionValue}
          activeDays={analytics.activeDays}
          hasCategoryChartData={analytics.categoryChartData.length > 0}
          hasExcludedCategories={analytics.excludedCategories.length > 0}
          isAllCategoriesFilter={analytics.categoryFilter === "all"}
          currentPeriodLineWidth={analytics.currentPeriodLineWidth}
          previousPeriodLineWidth={analytics.previousPeriodLineWidth}
          deltaLabel={analytics.deltaLabel}
          hasStrongestDay={Boolean(analytics.strongestDay)}
          strongestDayDateLabel={analytics.strongestDayDateLabel}
          strongestDayAmountLabel={analytics.strongestDayAmountLabel}
          isLoading={isLoading}
          isReadOnly={isReadOnly}
          hasExpenses={expenses.length > 0}
          onRefresh={onRefresh}
          onExportExcel={handleExportExcel}
          formatCurrency={analytics.formatCurrency}
        />

        <PriceChangeAlertsCard
          priceChangeAlerts={priceChangeAlerts}
          formatCurrency={analytics.formatCurrency}
        />

        <DashboardAssistantCard
          currentPeriodLabel={analytics.currentPeriodLabel}
          assistantQuestion={assistant.assistantQuestion}
          assistantMessages={assistant.assistantMessages}
          assistantError={assistant.assistantError}
          isAssistantLoading={assistant.isAssistantLoading}
          isReadOnly={isReadOnly}
          hasExpenses={expenses.length > 0}
          onQuestionChange={assistant.setAssistantQuestion}
          onSelectSuggestion={(suggestion) => void assistant.submitQuestion(suggestion)}
          onSubmit={assistant.handleSubmit}
        />

        {expenses.length > 0 ? (
          <>
            <section className={styles.dashboardMobilePanels}>
              <CategoryBreakdownPanel
                showFoodBackButton={analytics.showFoodBackButton}
                foodBackButtonLabel={analytics.foodBackButtonLabel}
                onFoodBackClick={analytics.handleFoodBackButtonClick}
                categoryListItems={analytics.categoryListItems}
                visibleCategoryItems={analytics.visibleCategoryItems}
                showAllCategories={analytics.showAllCategories}
                onToggleShowAllCategories={() => analytics.setShowAllCategories((prev) => !prev)}
                breadcrumbItems={analytics.categoryBreadcrumbItems}
                categoryFilter={analytics.categoryFilter}
                categoryFilterOptions={analytics.categoryFilterOptions}
                excludedCategories={analytics.excludedCategories}
                isCategoryExcludeOpen={analytics.isCategoryExcludeOpen}
                onToggleCategoryExcludeOpen={() => analytics.setIsCategoryExcludeOpen((prev) => !prev)}
                onToggleExcludedCategory={analytics.toggleExcludedCategory}
                onClearExcludedCategories={() => analytics.setExcludedCategories([])}
                categoryChartData={analytics.categoryChartData}
                activeCategoryLabel={analytics.activeCategoryLabel}
                activeCategoryChartValue={analytics.activeCategoryChartValue}
                filteredCategoryTotal={analytics.filteredCategoryTotal}
                onToggleCategoryFilter={analytics.toggleCategoryFilter}
                formatCurrency={analytics.formatCurrency}
              />

              <DailyActivityPanel
                activityChartData={analytics.activityChartData}
                activityChartYAxisDomain={analytics.activityChartYAxisDomain}
                activityChartYAxisTicks={analytics.activityChartYAxisTicks}
                strongestDayDateLabel={analytics.strongestDayDateLabel}
                topCategory={analytics.topCategory}
                formatCurrency={analytics.formatCurrency}
              />
            </section>

            <CategoryComparisonPanel
              comparisonTitle={analytics.comparisonTitle}
              comparisonSubtitle={analytics.comparisonSubtitle}
              comparisonEmptyMessage={analytics.comparisonEmptyMessage}
              comparisonLeftLabel={analytics.comparisonLeftLabel}
              comparisonRightLabel={analytics.comparisonRightLabel}
              activeComparisonRows={analytics.activeComparisonRows}
              activeComparisonTableRows={analytics.activeComparisonTableRows}
              activeComparisonChartData={analytics.activeComparisonChartData}
              formatCurrency={analytics.formatCurrency}
            />

            <ExpenseLedgerSection
              visibleLedgerReceipts={analytics.visibleLedgerReceipts}
              ledgerStoreFilter={analytics.ledgerStoreFilter}
              ledgerStoreOptions={analytics.ledgerStoreOptions}
              onLedgerStoreFilterChange={analytics.setLedgerStoreFilter}
              ledgerSortField={analytics.ledgerSortField}
              onLedgerSortFieldChange={analytics.setLedgerSortField}
              ledgerSortDirection={analytics.ledgerSortDirection}
              onToggleLedgerSortDirection={analytics.toggleLedgerSortDirection}
              currencyCode={currencyCode}
              expandedLedgerReceipts={analytics.expandedLedgerReceipts}
              onToggleLedgerReceipt={analytics.toggleLedgerReceipt}
              isReadOnly={isReadOnly}
              onOpenEditor={(receiptId) => void editor.openEditor(receiptId)}
              formatCurrency={analytics.formatCurrency}
            />
          </>
        ) : (
          <section className={styles.dashboardMobileEmpty}>
            <div className={styles.dashboardMobileEmptyIcon}>0</div>
            <h3>Пока нет расходов</h3>
            <p>Добавьте первый чек через сканирование, и этот экран начнет заполняться автоматически.</p>
          </section>
        )}
      </div>

      {onOpenScan ? (
        <button type="button" className={styles.dashboardMobileScanFab} onClick={onOpenScan}>
          Добавить чек
        </button>
      ) : null}

      <nav className={styles.dashboardMobileNav} aria-label="Навигация dashboard">
        <button type="button" className={styles.dashboardMobileNavActive}>
          Дашборд
        </button>
        {onOpenScan ? (
          <button type="button" onClick={onOpenScan}>
            Добавить
          </button>
        ) : null}
        <Link href="/account">Account</Link>
        <button type="button" onClick={onRefresh} disabled={isLoading}>
          Обновить
        </button>
      </nav>

      <ReceiptEditorModal
        isOpen={editor.isEditorOpen}
        isLoading={editor.isEditorLoading}
        isSaving={editor.isEditorSaving}
        isDeleting={editor.isEditorDeleting}
        isComparing={editor.isComparing}
        error={editor.editorError}
        receipt={editor.editorReceipt}
        comparisonImage={editor.comparisonImage}
        comparisonSummary={editor.comparisonSummary}
        currentTotal={editor.currentEditorTotal}
        currencyCode={currencyCode}
        categoryOptions={categoryOptions}
        customCategories={customCategories}
        onAddCategory={onAddCategory}
        onDeleteCategory={onDeleteCategory}
        onClose={editor.closeEditor}
        onStoreNameChange={editor.setStoreName}
        onPurchaseDateChange={editor.setPurchaseDate}
        onPurchaseDateToday={editor.setPurchaseDateToday}
        onCommentChange={editor.setComment}
        onCompareFile={(file) => void editor.handleCompareFile(file)}
        onApplyComparison={editor.handleApplyComparison}
        onAddItem={editor.addEditorItem}
        onUpdateItem={editor.updateEditorItem}
        onDeleteItem={editor.deleteEditorItem}
        onDeleteReceipt={(receiptId) => void editor.handleDeleteReceipt(receiptId, { fromEditor: true })}
        onSave={() => void editor.handleSaveEditor()}
        formatCurrency={analytics.formatCurrency}
      />
    </div>
  );
}
