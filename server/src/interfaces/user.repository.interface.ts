import type { UserModel } from "../../generated/prisma/models/User.js";
import type { UpdateProfileInput } from "../validators/auth.validate.js";


export type PublicUser = Pick<UserModel, "id" | "fullName" | "email" | "profileImage" | "isVerified" | "createdAt" | "updatedAt">;

export interface IUserProfileRepository
{
    getProfile: ( userId: string ) => Promise<PublicUser | null>;
    updateProfile: ( userId: string, input: UpdateProfileInput ) => Promise<PublicUser | null>;
    updateProfileImage: ( userId: string, profileImage: string ) => Promise<PublicUser | null>;
}