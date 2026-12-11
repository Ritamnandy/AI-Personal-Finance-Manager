import type { UserModel } from "../../generated/prisma/models/User.js";
import type { UpdateProfileInput } from "../validators/user.validate.js";


export type PublicUser = Pick<UserModel, "id" | "fullName" | "email" | "avatar" | "isVerified" | "createdAt" | "updatedAt">;

export interface IUserProfileRepository
{
    getProfile: ( userId: string ) => Promise<PublicUser | null>;
    deleteUser: ( userId: string ) => Promise<{ avatarPublicId: string | null } | null>;
    updateProfile: ( userId: string, input: UpdateProfileInput ) => Promise<PublicUser | null>;
    updateProfileImage (
        userId: string,
        imageUrl: string,
        publicId: string,
    ): Promise<{ user: PublicUser; previousPublicId: string | null } | null>;
}
