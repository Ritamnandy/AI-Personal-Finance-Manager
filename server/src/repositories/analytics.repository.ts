import { prisma } from "../config/prisma.config.js";
import { Prisma } from "../../generated/prisma/client.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";
import type { DateRangeInput } from "../validators/analytics.validate.js";
const bounds = ( month: string ) =>
{
    const [ y, m ] = month.split( "-" ).map( Number );
    return {
        from: new Date( Date.UTC( y!, m! - 1, 1 ) ),
        to: new Date( Date.UTC( y!, m!, 0 ) )
    };
};
const rangeWhere = ( userId: string, from: Date, to: Date ) => ( {
    userId, deletedAt: null,
    transactionDate: { gte: from, lte: to }
} );
const zero = () => new Prisma.Decimal( 0 );
class AnalyticsRepository
{
    async overview ( userId: string, month: string )
    {
        const { from, to } = bounds( month );
        const where = rangeWhere( userId, from, to );
        try
        {
            const [ groups, user, accountBalances ] = await Promise.all( [
                prisma.transaction.groupBy( {
                    by: [ "accountId", "type" ],
                    where, _sum: { amount: true }, _count: { _all: true }
                } ),
                prisma.user.findUnique( {
                    where: { id: userId },
                    select: { currency: true }
                } ),
                prisma.account.findMany(
                    {
                        where: { userId },
                        orderBy: { name: "asc" },
                        select: { id: true, name: true, type: true, currency: true, balance: true }
                    }
                ),
            ] );
            const currencies = new Map( accountBalances.map( ( account ) => [ account.id, account.currency ] ) );
            const currencyTotals: Record<string, { income: Prisma.Decimal; expense: Prisma.Decimal; count: number }> = {};
            for ( const row of groups )
            {
                const currency = row.accountId ? currencies.get( row.accountId ) ?? user?.currency ?? "UNKNOWN" : user?.currency ?? "UNKNOWN";
                const bucket = currencyTotals[ currency ] ??= { income: zero(), expense: zero(), count: 0 };
                if ( row.type === "INCOME" ) bucket.income = bucket.income.plus( row._sum.amount ?? zero() );
                else bucket.expense = bucket.expense.plus( row._sum.amount ?? zero() );
                bucket.count += row._count._all;
            }
            const baseCurrency = user?.currency ?? "INR";

            const base = currencyTotals[ baseCurrency ] ?? { income: zero(), expense: zero(), count: 0 };

            const accountBalanceByCurrency: Record<string, Prisma.Decimal> = {};

            for ( const account of accountBalances ) accountBalanceByCurrency[ account.currency ] = ( accountBalanceByCurrency[ account.currency ] ?? zero() ).plus( account.balance );

            return {
                month, baseCurrency,
                totalIncome: base.income,
                totalExpense: base.expense,
                savings: base.income.minus( base.expense ),
                currencyTotals,
                transactionCount: Object.values( currencyTotals ).reduce( ( count, item ) => count + item.count, 0 ),
                accountBalanceByCurrency,
                accountCount: accountBalances.length,
                accountBalances
            };
        } catch ( e ) { handlePrismaError( e, "analytics.overview" ); }
    }
    async byCategory ( userId: string, type: "INCOME" | "EXPENSE", from: Date, to: Date )
    {
        try
        {
            const groups = await prisma.transaction.groupBy(
                {
                    by: [ "categoryId", "accountId" ],
                    where: { ...rangeWhere( userId, from, to ), type },
                    _sum: { amount: true },
                    _count: { _all: true }
                }
            );
            const [ categories, accounts, user ] = await Promise.all( [
                prisma.category.findMany(
                    {
                        where: { id: { in: groups.map( ( g ) => g.categoryId ) } },
                        select: { id: true, name: true, type: true }
                    }
                ),
                prisma.account.findMany(
                    {
                        where: { id: { in: groups.flatMap( ( g ) => g.accountId ? [ g.accountId ] : [] ) }, userId },
                        select: { id: true, currency: true }
                    }
                ),
                prisma.user.findUnique(
                    {
                        where: { id: userId },
                        select: { currency: true }
                    }
                ),
            ] );
            const names = new Map( categories.map( ( category ) => [ category.id, category.name ] ) );
            const currencies = new Map( accounts.map( ( account ) => [ account.id, account.currency ] ) );
            return groups.map( ( group ) => (
                {
                    categoryId: group.categoryId,
                    categoryName: names.get( group.categoryId ) ?? "Unknown",
                    currency: group.accountId ? currencies.get( group.accountId ) ?? user?.currency ?? "UNKNOWN" : user?.currency ?? "UNKNOWN",
                    total: group._sum.amount ?? zero(),
                    count: group._count._all
                }
            ) );
        } catch ( e ) { handlePrismaError( e, "analytics.byCategory" ); }
    }
    async dailyTrend ( userId: string, from: Date, to: Date )
    {
        try
        {
            const [ rows, accounts, user ] = await Promise.all( [
                prisma.transaction.groupBy( {
                    by: [ "transactionDate", "type", "accountId" ],
                    where: rangeWhere( userId, from, to ),
                    _sum: { amount: true },
                    orderBy: { transactionDate: "asc" }
                } ),
                prisma.account.findMany(
                    {
                        where: { userId },
                        select: { id: true, currency: true }
                    }
                ),
                prisma.user.findUnique(
                    {
                        where: { id: userId },
                        select: { currency: true }
                    }
                ),
            ] );
            const currencies = new Map( accounts.map( ( account ) => [ account.id, account.currency ] ) );
            return rows.map( ( row ) => ( { ...row, currency: row.accountId ? currencies.get( row.accountId ) ?? user?.currency ?? "UNKNOWN" : user?.currency ?? "UNKNOWN" } ) );
        } catch ( e ) { handlePrismaError( e, "analytics.dailyTrend" ); }
    }
    async rangeTotals ( userId: string, from: Date, to: Date )
    {
        try
        {
            const [ groups, accounts, user ] = await Promise.all( [
                prisma.transaction.groupBy(
                    {
                        by: [ "accountId", "type" ],
                        where: rangeWhere( userId, from, to ),
                        _sum: { amount: true }
                    }
                ),
                prisma.account.findMany(
                    {
                        where: { userId },
                        select: { id: true, currency: true }
                    }
                ),
                prisma.user.findUnique(
                    {
                        where: { id: userId },
                        select: { currency: true }
                    }
                ),
            ] );
            const currencies = new Map( accounts.map( ( account ) => [ account.id, account.currency ] ) );
            const byCurrency: Record<string,
                {
                    income: Prisma.Decimal;
                    expense: Prisma.Decimal
                }> = {};
            for ( const row of groups )
            {
                const currency = row.accountId ? currencies.get( row.accountId ) ?? user?.currency ?? "UNKNOWN" : user?.currency ?? "UNKNOWN";
                const bucket = byCurrency[ currency ] ??= { income: zero(), expense: zero() };
                if ( row.type === "INCOME" ) bucket.income = bucket.income.plus( row._sum.amount ?? zero() );
                else bucket.expense = bucket.expense.plus( row._sum.amount ?? zero() );
            }
            return byCurrency;
        } catch ( e ) { handlePrismaError( e, "analytics.rangeTotals" ); }
    }
    monthBounds ( month: string )
    {
        return bounds( month );
    }
    rangeWhere ( userId: string, from: Date, to: Date )
    {
        return rangeWhere( userId, from, to );
    }
}
export const analyticsRepository = new AnalyticsRepository();
export { AnalyticsRepository };
