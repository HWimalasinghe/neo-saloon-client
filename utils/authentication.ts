import { NextRequest } from "next/server";
import * as jose from "jose";
import { RequestUserType } from "@/types/requestUser";

export async function getUser(request: NextRequest): Promise<RequestUserType | null> {
    const loginToken = request.cookies.get("login-token")?.value;
    const secretText = process.env.JOSE_SECRET;
    const secret = new TextEncoder().encode(secretText);
    
    try {
        const tokenData = await jose.jwtVerify(
            loginToken||"",
            secret
        )

        const user = tokenData.payload as unknown as RequestUserType
        return user
    }catch{
        return null
    }
}

export async function isPrivilaged(request: NextRequest, privilage: string) : Promise<boolean> {
    const user: RequestUserType | null = await getUser(request);
    if(!user){
        return false
    }
    if(user.privilages.includes(privilage)){
        return true
    }else{
        return false
    }   
}