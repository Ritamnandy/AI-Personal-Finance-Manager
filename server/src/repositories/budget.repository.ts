import { prisma } from "../config/prisma.config.js";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../utils/apiError.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";
import type { BudgetCreate, BudgetUpdate } from "../validators/budget.validate.js";


const select = {
    id: true,
    userId: true,
    categoryId: true,
    amount: true,
    period: true,
    alertThreshold: true,
    startDate: true,
    endDate: true,
    createdAt: true,
    updatedAt: true,
    category: { select: { name: true, type: true } }
} as const;
const dbDate = ( value: string ) => new Date( `${ value }T00:00:00.000Z` );
const monthBounds = ( month: string ) =>
{
    const [ year, monthNumber ] = month.split( "-" ).map( Number );
    return {
        start: new Date( Date.UTC( year!, monthNumber! - 1, 1 ) ),
        end: new Date( Date.UTC( year!, monthNumber!, 0 ) )
    };
};
class BudgetRepository
{
    async validateCategory ( userId: string, categoryId: string | null | undefined )
    {
        if ( categoryId === undefined || categoryId === null ) return;
        const category = await prisma.category.findFirst( {
            where: {
                id: categoryId,
                isActive: true,
                OR: [ { userId }, { userId: null } ],
                type: { in: [ "EXPENSE", "BOTH" ] }
            },
            select: { id: true }
        } );
        if ( !category ) throw ApiError.badRequest( "Budget category must be an active expense category" );
    }
    async create ( userId: string, input: BudgetCreate )
    {
        try
        {
            await this.validateCategory( userId, input.categoryId );
            return await prisma.budget.create(
                {
                    data: {
                        userId,
                        categoryId: input.categoryId ?? null,
                        amount: new Prisma.Decimal( input.amount ),
                        period: input.period,
                        startDate: dbDate( input.startDate ),
                        endDate: dbDate( input.endDate ),
                        alertThreshold: input.alertThreshold
                    },
                    select
                } );
        } catch ( e )
        {
            handlePrismaError( e, "budget.create" );
        }
    }

    async list ( userId: string, month?: string )
    {
        const bounds = month ? monthBounds( month ) : undefined;
        const where = {
            userId, ...( bounds ? {
                startDate: { lte: bounds.end },
                endDate: { gte: bounds.start }
            } : {} )
        };
        return prisma.budget.findMany(
            {
                where, orderBy: [
                    { startDate: "desc" },
                    { createdAt: "desc" }
                ], select
            }
        ).catch( ( e: unknown ) => handlePrismaError( e, "budget.list" ) );
    }
    async find ( userId: string, id: string )
    {
        try
        {
            return await prisma.budget.findFirst(
                {
                    where: { id, userId }, select
                }
            )
        } catch ( error )
        {
            handlePrismaError( error, "budget.find" );
        }
    }
    async update ( userId: string, id: string, input: BudgetUpdate )
    {
        try
        {
            await this.validateCategory( userId, input.categoryId );

            const data = {
                ...( input.categoryId !== undefined ?
                    { categoryId: input.categoryId } : {} ),
                ...( input.amount ? { amount: new Prisma.Decimal( input.amount ) } : {} ),
                ...( input.period ? { period: input.period } : {} ),
                ...( input.startDate ? { startDate: dbDate( input.startDate ) } : {} ),
                ...( input.endDate ? { endDate: dbDate( input.endDate ) } : {} ),
                ...( input.alertThreshold !== undefined ? { alertThreshold: input.alertThreshold } : {} )
            };
            const result = await prisma.budget.updateMany( { where: { id, userId }, data } );
            return result.count ? this.find( userId, id ) : null;
        } catch ( e )
        {
            handlePrismaError( e, "budget.update" );
        }
    }
    async delete ( userId: string, id: string )
    {
        try
        {
            const result = await prisma.budget.deleteMany(
                { where: { id, userId } }
            );
            return result.count > 0;
        }
        catch ( e )
        {
            handlePrismaError( e, "budget.delete" );
        }
    }
    async progress ( userId: string, id: string )
    {
        try
        {
            const budget = await this.find( userId, id );
            if ( !budget ) return null;
            const user = await prisma.user.findUnique(
                { where: { id: userId }, select: { currency: true } }
            );
            const aggregate = await prisma.transaction.aggregate( {
                where: {
                    userId,
                    type: "EXPENSE",
                    deletedAt: null,
                    transactionDate: { gte: budget.startDate, lte: budget.endDate },
                    OR: [ { accountId: null }, { account: { is: { currency: user?.currency ?? "INR" } } } ],
                    ...( budget.categoryId ? { categoryId: budget.categoryId } : {} )
                },
                _sum: { amount: true },
            } );
            const spent = aggregate._sum.amount ?? new Prisma.Decimal( 0 );
            const remaining = new Prisma.Decimal( budget.amount ).minus( spent );
            const percentUsed = new Prisma.Decimal( spent ).dividedBy( budget.amount ).times( 100 ).toDecimalPlaces( 2 );

            return {
                budget,
                currency: user?.currency ?? "INR",
                spent,
                remaining,
                percentUsed,
                exceeded: spent.greaterThan( budget.amount ),
                alertTriggered: percentUsed.greaterThanOrEqualTo( budget.alertThreshold )
            };
        } catch ( e )
        {
            handlePrismaError( e, "budget.progress" );
        }
    }
    async summary ( userId: string, month?: string )
    {
        try
        {
            const budgets = await this.list( userId, month );
            const user = await prisma.user.findUnique( { where: { id: userId }, select: { currency: true } } );
            return await Promise.all( budgets.map( async ( budget ) =>
            {
                const aggregate = await prisma.transaction.aggregate(
                    {
                        where: {
                            userId,
                            type: "EXPENSE",
                            deletedAt: null,
                            transactionDate: { gte: budget.startDate, lte: budget.endDate },
                            OR: [ { accountId: null }, { account: { is: { currency: user?.currency ?? "INR" } } } ],
                            ...( budget.categoryId ? { categoryId: budget.categoryId } : {} )
                        },
                        _sum: { amount: true }
                    }
                );
                const spent = aggregate._sum.amount ?? new Prisma.Decimal( 0 );
                const percentUsed = spent.dividedBy( budget.amount ).times( 100 ).toDecimalPlaces( 2 );
                return {
                    ...budget,
                    currency: user?.currency ?? "INR",
                    spent,
                    remaining: new Prisma.Decimal( budget.amount ).minus( spent ),
                    percentUsed,
                    exceeded: spent.greaterThan( budget.amount ),
                    alertTriggered: percentUsed.greaterThanOrEqualTo( budget.alertThreshold )
                };
            } ) );
        } catch ( e )
        {
            handlePrismaError( e, "budget.summary" );
        }
    }
}
export const budgetRepository = new BudgetRepository();
export { BudgetRepository };
