import { ProductStatus } from "@/app/generated/prisma/enums";
import prisma from "@/lib/prisma";
import ProductCreationSchema from "@/types/dto/ProductCreationRequest";
import { isPrivilaged } from "@/utils/authentication";
import getPaginationInfo from "@/utils/pageInfoRetrival";
import { NextRequest, NextResponse } from "next/server";
import { parse } from "path";
import z from "zod";

export async function GET(request: NextRequest){

    const params = getPaginationInfo(request)

    const totalProducts = await prisma.product.count()
    const totalPages = Math.ceil (totalProducts/ params.pageSize)

    const products = await prisma.product.findMany(
        {
            skip : (params.pageNumber - 1)* params.pageSize,
            take: params.pageSize,
            include:{
                media: true
            }
        }
    )
    return NextResponse.json(
        {
            message : "Product Fetched Successsfully",
            products : products,
            pagination :{
                pageNumber : params.pageNumber,
                pageSize : params.pageSize,
                totalPages : totalPages,
                totalCount : totalProducts
            }
        }
    )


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
export async function DELETE(request: NextRequest){

    const hasPrivilege = await isPrivilaged(request, "product:delete")

    if(!hasPrivilege){
        return NextResponse.json(
            {
                message: "You do not have the pricilege to delete products!"
            },{
                status : 403
            }
        )
    }

    const id = request.nextUrl.searchParams.get("id")
    if(id == null){
        return NextResponse.json(
            {
                message: "product id is required!"
            },{
                status : 400
            }
        )
    }

    try{
        const exsistingProduct = await prisma.product.findUnique(
            {
                where : {
                    id : id
                }
            }
        )
        
        if(exsistingProduct == null ){
            return NextResponse.json(
                {
                    message : "Product Not found!"
                },{
                    status : 404
                }
            )
        }
        await prisma.product.update(
            {
                where : {
                    id : id
                },
                data: {
                    status : ProductStatus.DELETED
                }
            }

        )
        return NextResponse.json(
            {
                message : "Product deleted successfully"
            },{
                status : 200
            }
        )
    }catch(error){
        return NextResponse.json(
            {
                message : "Internal Server Errror"
            },{
                status : 500
            }
        )
    }

}