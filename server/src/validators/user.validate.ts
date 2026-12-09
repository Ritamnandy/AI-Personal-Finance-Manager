import z from "zod";

const fullNameField = z
    .string( { message: "fullName is required" } )
    .trim()
    .min( 3, { message: "fullName must be at least 3 characters long" } )
    .max( 50, { message: "fullName must be at most 50 characters long" } )
    .regex( /^[\p{L}\p{M}\s'.-]+$/u, {
        message: "fullName can only contain letters, spaces, apostrophes, dots and hyphens",
    } );

const updateProfileSchema = z
    .object( {
        fullName: fullNameField.optional(),
    } )
    .strict()
    .refine(
        ( data ) => Object.keys( data ).length > 0,
        { message: "At least one field is required to update" }
);
    

type UpdateProfileInput = z.infer<typeof updateProfileSchema>


export const userValidationScheme = {
    updateProfile: updateProfileSchema,
}

export type {
    UpdateProfileInput,
}

