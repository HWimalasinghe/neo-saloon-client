import z, { email, optional } from "zod";
import { id } from "zod/locales";

const UserSelfUpdateRequestSchema = z.object(
    {
        id : z.never(). optional(),
        email : z.email(). optional(),
        firstName : z.string().max(20). optional(),
        lastName : z.string().max(20). optional(),
        phone : z.string().max(10). optional(),
        password : z.never(). optional(),
        profileImage : z.string().optional(),
        role : z.never().optional(),
        status : z.never().optional(),
        privilages : z.never().optional(),
    }
)
export type UserSelfUpdateRequest = z.infer<typeof UserSelfUpdateRequestSchema>
export{UserSelfUpdateRequestSchema}