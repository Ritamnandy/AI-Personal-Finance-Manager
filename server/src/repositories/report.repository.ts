import { prisma } from "../config/prisma.config.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";
import type { Prisma } from "../../generated/prisma/client.js";
class ReportRepository {
    saveMonthly(userId: string, month: Date, report: { totalIncome: string; totalExpense: string; totalSavings: string; summary: Prisma.InputJsonValue }) {
        return prisma.monthlyReport.upsert({ where: { userId_month: { userId, month } }, create: { userId, month, totalIncome: report.totalIncome, totalExpense: report.totalExpense, totalSavings: report.totalSavings, summary: report.summary }, update: { totalIncome: report.totalIncome, totalExpense: report.totalExpense, totalSavings: report.totalSavings, summary: report.summary, generatedAt: new Date() } }).catch((e: unknown) => handlePrismaError(e, "report.saveMonthly"));
    }
}
export const reportRepository = new ReportRepository();
export { ReportRepository };
