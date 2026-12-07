
export type GoogleOauthBody = {
    googleId: string;
    email: string;
    name: string;
    profileImage: string | null;
    isEmailVerified: boolean;
};