import { prisma } from "../config/prisma.config.js";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../utils/apiError.js";
import type { CreateTransactionInput, TransactionQuery, UpdateTransactionInput } from "../validators/transaction.validate.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";

const transactionSelect = {
    id: true,
    userId: true,
    accountId: true,
    categoryId: true,
    type: true,
    amount: true,
    description: true,
    transactionDate: true,
    createdAt: true,
    updatedAt: true,
    account: { select: { name: true, currency: true } },
} as const;

type TxClient = Parameters<Parameters<typeof prisma.$transaction>[ 0 ]>[ 0 ];

async function databaseCall<T> ( context: string, operation: () => Promise<T> ): Promise<T>
{
    try
    {
        return await operation();
    }
    catch ( error )
    {
        handlePrismaError( error, context );
    }
}

async function lockAccount ( tx: TxClient, userId: string, accountId: string )
{
    const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "accounts" WHERE id = ${ accountId } AND "userId" = ${ userId } FOR UPDATE`;
    if ( rows.length === 0 ) throw ApiError.notFound( "Account not found" );
}

async function ensureCategory ( tx: TxClient, userId: string, categoryId: string, type: "INCOME" | "EXPENSE" )
{
    const category = await tx.category.findFirst( {
        where: {
            id: categoryId,
            OR: [ { userId }, { userId: null } ],
            isActive: true,
            type: { in: [ type, "BOTH" ] }
        },
        select: { id: true },
    } );
    if ( !category ) throw ApiError.badRequest( "Category is unavailable for this transaction type" );
}

async function applyBalance ( tx: TxClient, userId: string, accountId: string, type: "INCOME" | "EXPENSE", amount: Prisma.Decimal, reverse = false )
{
    const credit = ( type === "INCOME" ) !== reverse;
    const result = await tx.account.updateMany( {
        where: {
            id: accountId,
            userId,
            ...( credit ? {} : { balance: { gte: amount } } )
        },
        data: {
            balance: credit ? { increment: amount } : { decrement: amount }
        },
    } );
    if ( result.count === 0 ) throw ApiError.conflict( credit ? "Account not found" : "Insufficient account balance" );
}

class TransactionRepository
{
    create ( userId: string, input: CreateTransactionInput )
    {
        const amount = new Prisma.Decimal( input.amount );
        const date = new Date( `${ input.date }T00:00:00.000Z` );
        return databaseCall( "transaction.create", () => prisma.$transaction( async ( tx ) =>
        {
            await lockAccount( tx, userId, input.accountId );
            await ensureCategory( tx, userId, input.categoryId, input.type );
            await applyBalance( tx, userId, input.accountId, input.type, amount );
            return tx.transaction.create( {
                data: {
                    userId,
                    accountId: input.accountId,
                    categoryId: input.categoryId,
                    type: input.type,
                    amount,
                    ...( input.description !== undefined ? { description: input.description } : {} ),
                    transactionDate: date
                },
                select: transactionSelect,
            } );
        }, {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable
        } ) );
    }

    async list ( userId: string, query: TransactionQuery )
    {
        return databaseCall( "transaction.list", async () =>
        {
            const where = {
                userId, deletedAt: null,
                ...( query.type ? { type: query.type } : {} ),
                ...( query.categoryId ? { categoryId: query.categoryId } : {} ),
                ...( query.accountId ? { accountId: query.accountId } : {} ),
                ...( query.from || query.to ? { transactionDate: { ...( query.from ? { gte: new Date( `${ query.from }T00:00:00.000Z` ) } : {} ), ...( query.to ? { lte: new Date( `${ query.to }T00:00:00.000Z` ) } : {} ) } } : {} ),
            };
            const [ data, total ] = await prisma.$transaction( [
                prisma.transaction.findMany(
                    {
                        where,
                        skip: ( query.page - 1 ) * query.limit,
                        take: query.limit,
                        orderBy: [ { [ query.sortBy === "date" ? "transactionDate" : query.sortBy ]: query.sortOrder }, { id: "asc" } ],
                        select: transactionSelect
                    }
                ),
                prisma.transaction.count( { where } ),
            ] );
            return { data, total };
        } );
    }

    findById ( userId: string, id: string )
    {
        return databaseCall( "transaction.findById", () => prisma.transaction.findFirst( {
            where: {
                id, userId,
                deletedAt: null
            },
            select: transactionSelect
        } ) );
    }

    update ( userId: string, id: string, input: UpdateTransactionInput )
    {
        return databaseCall( "transaction.update", () => prisma.$transaction( async ( tx ) =>
        {
            const old = await tx.transaction.findFirst(
                {
                    where: {
                        id, userId,
                        deletedAt: null
                    }
                } );
            if ( !old ) return null;
            const nextAccountId = input.accountId ?? old.accountId;
            if ( !nextAccountId ) throw ApiError.badRequest( "Transaction must have an account" );
            for ( const accountId of [ ...new Set( [ old.accountId, nextAccountId ].filter( ( value ): value is string => Boolean( value ) ) ) ].sort() )
            {
                await lockAccount( tx, userId, accountId );
            }
            const oldAmount = new Prisma.Decimal( old.amount );
            if ( old.accountId ) await applyBalance( tx, userId, old.accountId, old.type, oldAmount, true );
            const nextType = input.type ?? old.type;
            const nextAmount = input.amount ? new Prisma.Decimal( input.amount ) : oldAmount;
            await ensureCategory( tx, userId, input.categoryId ?? old.categoryId, nextType );
            await applyBalance( tx, userId, nextAccountId, nextType, nextAmount );
            return tx.transaction.update( {
                where: { id },
                data: {
                    accountId: nextAccountId, categoryId: input.categoryId ?? old.categoryId, type: nextType, amount: nextAmount,
                    ...( input.description !== undefined ? { description: input.description } : {} ),
                    ...( input.date ? { transactionDate: new Date( `${ input.date }T00:00:00.000Z` ) } : {} ),
                },
                select: transactionSelect,
            } );
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } ) );
    }

    delete ( userId: string, id: string )
    {
        return databaseCall( "transaction.delete", () => prisma.$transaction( async ( tx ) =>
        {
            const old = await tx.transaction.findFirst( { where: { id, userId, deletedAt: null } } );
            if ( !old ) return false;
            if ( old.accountId )
            {
                await lockAccount( tx, userId, old.accountId );
                await applyBalance( tx, userId, old.accountId, old.type, new Prisma.Decimal( old.amount ), true );
            }
            await tx.transaction.update( { where: { id }, data: { deletedAt: new Date() } } );
            return true;
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } ) );
    }
}

export const transactionRepository = new TransactionRepository();
export { TransactionRepository };
