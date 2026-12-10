import type { CategoryType } from "../../generated/prisma/enums.js";


interface DefaultCategory
{
    type: CategoryType,
    name: string,
    icon: string,
    isDefault: boolean
}


const DEFAULT_EXPENSE_CATEGORIES: DefaultCategory[] = [
    { name: "Food & Dining", icon: "🍔", type: "EXPENSE", isDefault: true },
    { name: "Groceries", icon: "🛒", type: "EXPENSE", isDefault: true },
    { name: "Transportation", icon: "🚗", type: "EXPENSE", isDefault: true },
    { name: "Fuel", icon: "⛽", type: "EXPENSE", isDefault: true },
    { name: "Shopping", icon: "🛍️", type: "EXPENSE", isDefault: true },
    { name: "Entertainment", icon: "🎬", type: "EXPENSE", isDefault: true },
    { name: "Bills & Utilities", icon: "💡", type: 'EXPENSE', isDefault: true },
    { name: "Rent", icon: "🏠", type: 'EXPENSE', isDefault: true },
    { name: "Healthcare", icon: "🏥", type: 'EXPENSE', isDefault: true },
    { name: "Education", icon: "📚", type: 'EXPENSE', isDefault: true },
    { name: "Travel", icon: "✈️", type: 'EXPENSE', isDefault: true },
    { name: "Insurance", icon: "🛡️", type: 'EXPENSE', isDefault: true },
    { name: "EMI / Loan", icon: "💳", type: 'EXPENSE', isDefault: true },
    { name: "Gifts & Donations", icon: "🎁", type: 'EXPENSE', isDefault: true },
    { name: "Personal Care", icon: "💇", type: 'EXPENSE', isDefault: true },
    { name: "Pets", icon: "🐶", type: 'EXPENSE', isDefault: true },
    { name: "Taxes", icon: "📄", type: 'EXPENSE', isDefault: true },
    { name: "Investments", icon: "📈", type: 'EXPENSE', isDefault: true },
    { name: "Miscellaneous", icon: "📦", type: 'EXPENSE', isDefault: true },
];

const DEFAULT_INCOME_CATEGORIES: DefaultCategory[] = [
    { name: "Salary", icon: "💼", type: 'INCOME', isDefault: true },
    { name: "Freelancing", icon: "💻", type: 'INCOME', isDefault: true },
    { name: "Business", icon: "🏢", type: 'INCOME', isDefault: true },
    { name: "Investment", icon: "📈", type: 'INCOME', isDefault: true },
    { name: "Interest", icon: "🏦", type: 'INCOME', isDefault: true },
    { name: "Bonus", icon: "🎉", type: 'INCOME', isDefault: true },
    { name: "Gift Received", icon: "🎁", type: 'INCOME', isDefault: true },
    { name: "Rental Income", icon: "🏠", type: 'INCOME', isDefault: true },
    { name: "Refund", icon: "💰", type: 'INCOME', isDefault: true },
    { name: "Other Income", icon: "💵", type: 'INCOME', isDefault: true },
];

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
    ...DEFAULT_EXPENSE_CATEGORIES,
    ...DEFAULT_INCOME_CATEGORIES,
];