import { prisma } from "../config/prisma.config.js";
import { ApiError } from "../utils/apiError.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { CreateAccountInput, UpdateAccountInput } from "../validators/account.validate.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";

const accountSelect = { id: true, userId: true, name: true, type: true, balance: true, currency: true, createdAt: true, updatedAt: true } as const;

async function databaseCall<T> ( context: string, operation: () => Promise<T> ): Promise<T>
{
    try { return await operation(); }
    catch ( error ) { handlePrismaError( error, context ); }
}

export class AccountRepository
{

    create ( userId: string, input: CreateAccountInput )
    {
        return databaseCall( "account.create", () => prisma.account.create( {
            data: {
                userId,
                name: input.name,
                type: input.type,
                currency: input.currency ?? "INR",
                balance: new Prisma.Decimal( input.openingBalance ?? "0" )
            },
            select: accountSelect,
        } ) );
    }

    list ( userId: string )
    {
        return databaseCall( "account.list", () => prisma.account.findMany( {
            where: { userId },
            orderBy: { createdAt: "desc" },
            select: accountSelect
        } ) );
    }

    findById ( userId: string, id: string )
    {
        return databaseCall( "account.findById", () => prisma.account.findFirst( {
            where: { userId, id },
            select: accountSelect
        } ) );
    }

    async update ( userId: string, id: string, input: UpdateAccountInput )
    {
        return databaseCall( "account.update", async () =>
        {
            const result = await prisma.account.updateMany( {
                where: { userId, id },
                data: {
                    ...( input.name !== undefined ? { name: input.name } : {} ),
                    ...( input.type !== undefined ? { type: input.type } : {} ),
                    ...( input.currency !== undefined ? { currency: input.currency } : {} ),
                },
            } );
            if ( result.count === 0 ) return null;
            return this.findById( userId, id );
        } );
    }

    async delete ( userId: string, id: string ): Promise<boolean>
    {
        return databaseCall( "account.delete", () => prisma.$transaction( async ( tx ) =>
        {
            const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "accounts" WHERE id = ${ id } AND "userId" = ${ userId } FOR UPDATE`;
            if ( rows.length === 0 ) return false;

            const linked = await tx.transaction.count( { where: { userId, accountId: id } } );

            if ( linked > 0 ) throw ApiError.conflict( "Account has linked transactions and cannot be deleted" );
            await tx.account.delete( { where: { id } } );
            return true;
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } ) );
    }
}

export const accountRepository = new AccountRepository();

