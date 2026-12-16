import prisma from "@/lib/prisma";
import ProductCreationSchema from "@/types/dto/ProductCreationRequest";
import { isPrivilaged } from "@/utils/authentication";
import { NextRequest, NextResponse } from "next/server";
import { parse } from "path";
import z from "zod";

export async function GET(request: NextRequest){
    
}

export async function POST(request: NextRequest){

    const hasPrivilaged = await isPrivilaged(request, "products:add")

    if(hasPrivilaged){

        try{
            
            const body = await request.json()
            const parsedBody =  ProductCreationSchema.parse(body)

            await prisma.product.create(
                {
                    data: {
                        sku : parsedBody.sku,
                        name : parsedBody.name,
                        altNames : parsedBody.altNames,
                        description : parsedBody.description,
                        stock : parsedBody.stock,
                        status : parsedBody.status,
                        price : parsedBody.price,
                        compareAt : parsedBody.compareAt,
                        brand : parsedBody.brand,
                        model : parsedBody.model,
                        media : {
                            create : parsedBody.media
                        }
                    }
                }
            )
            return NextResponse.json(
                {
                    message : "Product creation Successfully..."
                },{
                    status : 201
                }
            )

        }catch(error){
            if(error instanceof z.ZodError){
                return NextResponse.json(
                    {
                        message : "error.issue[0] message ?? 'Invalid input"
                    },{
                        status : 400
                    }
                )
            }else{
                return NextResponse.json(
                    {
                        message: "Internal Server Error!!"
                    },{
                        status : 500
                    }
                )
            }
        }

        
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