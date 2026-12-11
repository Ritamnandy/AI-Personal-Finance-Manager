const TOOL_PROGRESS_MESSAGES: Record<string, string> = {
    get_accounts: "Checking your accounts...",
    get_account_balance: "Checking your account balance...",
    search_categories: "Finding matching categories...",
    search_transactions: "Searching your transactions...",
    get_transaction: "Looking up your transaction...",
    get_budgets: "Checking your budgets...",
    get_budget_progress: "Checking your budget progress...",
    get_monthly_summary: "Reviewing your monthly finances...",
    get_expenses_by_category: "Analyzing your spending by category...",
    get_income_by_category: "Reviewing your income by category...",
    compare_monthly_expenses: "Comparing your monthly spending...",
    generate_monthly_report: "Preparing your monthly report...",
    create_income: "Preparing an income transaction...",
    create_expense: "Preparing an expense transaction...",
    update_transaction: "Preparing a transaction update...",
    delete_transaction: "Preparing a transaction deletion...",
    create_budget: "Preparing a budget...",
};

export const toolProgressMessage = (toolName: string): string =>
    TOOL_PROGRESS_MESSAGES[toolName] ?? "Checking your financial data...";
