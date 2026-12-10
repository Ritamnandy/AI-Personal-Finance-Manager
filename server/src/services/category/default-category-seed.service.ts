import { prisma } from "../../config/prisma.config.js";
import { DEFAULT_CATEGORIES } from "../../utils/defaultCategories.js";

/**
 * Insert the shared default categories if they are not already present.
 * Existing rows, including soft-deleted defaults, are deliberately left alone
 * so a user deletion is not undone by the next server restart.
 */
export async function seedDefaultCategories (): Promise<void>
{
    await prisma.category.createMany( {
        data: DEFAULT_CATEGORIES.map( ( category ) => ( {
            userId: null,
            name: category.name,
            type: category.type,
            icon: category.icon,
            isActive: true,
        } ) ),
        skipDuplicates: true,
    } );
}
