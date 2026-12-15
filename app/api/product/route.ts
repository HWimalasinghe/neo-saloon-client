import { isPrivilaged } from "@/utils/authentication";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest){
    
}

export async function POST(request: NextRequest){

    const hasPrivilaged = await isPrivilaged(request, "products:add")

    if(hasPrivilaged){
        const body = await request.json()

    }else{
        return NextResponse.json(
            {
                message: "You have not required privilage to add products"
            },
            {
                status :403
            }
        )
    }
}