import { prisma } from "../config/prisma.config.js";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../utils/apiError.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";
import type { CategoryCreate, CategoryUpdate } from "../validators/category.validate.js";

const select = {
    id: true, userId: true,
    name: true, type: true,
    icon: true, color: true,
    isActive: true,
    createdAt: true,
    updatedAt: true
} as const;
class CategoryRepository
{
    async create ( userId: string, input: CategoryCreate )
    {
        try
        {
            return await prisma.category.create(
                {
                    data: {
                        userId, name: input.name,
                        type: input.type, ...( input.icon !== undefined ? { icon: input.icon } : {} ), ...( input.color !== undefined ? { color: input.color } : {} )
                    },
                    select
                } )
        } catch ( error )
        {
            handlePrismaError( error, "category.create" );
        }
    }
    async list ( userId: string, query: { q?: string; type?: "INCOME" | "EXPENSE" | "BOTH" } )
    {
        try
        {
            return await prisma.category.findMany( {
                where:
                {
                    isActive: true, OR: [ { userId }, { userId: null } ], ...( query.q ? { name: { contains: query.q, mode: "insensitive" } } : {} ), ...( query.type ? { type: query.type } : {} )
                }, orderBy: [ { userId: "asc" }, { name: "asc" } ], select
            } )
        } catch ( error )
        {
            handlePrismaError( error, "category.list" );
        }
    }
    async find ( userId: string, id: string )
    {
        try
        {
            return await prisma.category.findFirst(
                {
                    where: {
                        id, isActive: true,
                        OR: [ { userId }, { userId: null } ]
                    },
                    select
                } )
        } catch ( error )
        {
            handlePrismaError( error, "category.find" );
        }
    }
    async update ( userId: string, id: string, input: CategoryUpdate )
    {
        try
        {
            const data = { ...( input.name !== undefined ? { name: input.name } : {} ), ...( input.type !== undefined ? { type: input.type } : {} ), ...( input.icon !== undefined ? { icon: input.icon } : {} ), ...( input.color !== undefined ? { color: input.color } : {} ) };
            const result = await prisma.category.updateMany(
                {
                    where: {
                        userId,
                        id,
                        isActive: true
                    },
                    data
                } );
            return result.count ? this.find( userId, id ) : null;
        } catch ( e ) { handlePrismaError( e, "category.update" ); }
    }
    async delete ( userId: string, id: string )
    {
        try
        {
            return await prisma.$transaction( async ( tx ) =>
            {
                const category = await tx.category.findFirst(
                    {
                        // Defaults are shared rows (userId null); custom categories
                        // remain scoped to their owner.
                        where: {
                            id,
                            isActive: true,
                            OR: [ { userId }, { userId: null } ],
                        },
                        select: { id: true }
                    } );
                if ( !category ) return false;
                const [ transactions, budgets ] = await Promise.all( [
                    tx.transaction.count( {
                        where: { categoryId: id }
                    } ),
                    tx.budget.count( {
                        where: { categoryId: id }
                    } ),
                ] );
                if ( transactions || budgets ) throw ApiError.conflict( "Category is referenced by transactions or budgets" );
                await tx.category.update( {
                    where: { id },
                    data: { isActive: false }
                } );
                return true;
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } );
        } catch ( e )
        {
            handlePrismaError( e, "category.delete" );
        }
    }
}
export const categoryRepository = new CategoryRepository();
export { CategoryRepository };
