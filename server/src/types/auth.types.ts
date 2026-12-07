
import type { Request } from "express";
import type { JwtPayload } from "./payload.types";

export interface AuthenticatedRequest extends Request
{
    user: JwtPayload;
}