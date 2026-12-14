import z, { email, optional } from "zod";
import { id } from "zod/locales";

const UserUpdatedByAdminRequestSchema = z.object(
    {
        id : z.never(). optional(),
        password : z.never(). optional(),
    }
)
export type UserUpdatedByAdminRequest = z.infer<typeof UserUpdatedByAdminRequestSchema>
export{UserUpdatedByAdminRequestSchema}