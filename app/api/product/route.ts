import { ProductStatus } from "@/app/generated/prisma/enums";
import prisma from "@/lib/prisma";
import ProductCreationSchema, { MediaArraySchema } from "@/types/dto/ProductCreationRequest";
import ProductUpdateRequestSchema from "@/types/dto/ProductUpdateRequest";
import { isPrivilaged } from "@/utils/authentication";
import getPaginationInfo from "@/utils/pageInfoRetrival";
import { stat } from "fs";
import { compactDecrypt } from "jose";
import { NextRequest, NextResponse } from "next/server";
import { parse } from "path";
import z from "zod";

export async function GET(request: NextRequest){

    const params = getPaginationInfo(request)

    const hasPrivilege = await isPrivilaged(request, "product: read")

    if(hasPrivilege){

        //all products except deleted
        const totalProducts = await prisma.product.count(
            {
                where: {
                    NOT: {
                        status : ProductStatus.DELETED
                    }
                }
            }
        )
        const totalPages = Math.ceil (totalProducts/ params.pageSize)

        const products = await prisma.product.findMany(
            {
                skip : (params.pageNumber - 1)* params.pageSize,
                take: params.pageSize,
                include:{
                    media: true
                },
                where : {
                    NOT : {
                        status : ProductStatus.DELETED
                    }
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
    }else{

        const totalProducts = await prisma.product.count(
            {
                where : {
                    status : ProductStatus.ACTIVE
                }
            }
        )
        const totalPages = Math.ceil(totalProducts / params.pageSize)

        const products = await prisma.product.findMany(
            {
                skip : (params.pageNumber - 1)* params.pageSize,
                take : params.pageSize,
                include : {
                    media : true
                },
                where : {
                    status : ProductStatus.ACTIVE
                }
            }
        )
        return NextResponse.json(
            {
                message : "Product Fetched successfully!",
                product : products,
                pagination : {
                    pageNumber : params.pageNumber,
                    pageSize : params.pageSize,
                    totalPages : totalPages,
                    totalCount : totalProducts
                }
            }
        )

    }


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

    const hasPrivilege = await isPrivilaged(request, "products:delete")

    if(!hasPrivilege){
        return NextResponse.json(
            {
                message: "You do not have the privilege to delete products!"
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

export async function PUT(request : NextRequest){

    const hasPrivilege = await isPrivilaged(request, "products:edit")

    if(!hasPrivilege){
        return NextResponse.json(
            {
                message : "you do not have privilege to update a produc!"
            },{
                status : 403
            }
        )
    }

    const id = request.nextUrl.searchParams.get("id")
    if(id == null){
        return NextResponse.json(
            {
                message : "Product is required!"
            },{
                status  : 400
            }
        )
    }
    try{

        const  body = await request.json()
        const parsedBody = ProductUpdateRequestSchema.parse(body)

        const existingProduct = await prisma.product.findUnique(
            {
                where : {
                    id : id
                }
            }
        )
        if(existingProduct == null){
            return NextResponse.json(
                {
                    message : "product not found!"
                },{
                    status : 404
                }
            )
        }

        if(existingProduct.status == ProductStatus.DELETED ){
            return NextResponse.json(
                {
                    message : "Product not found!"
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
                data : {
                    sku : parsedBody.sku || existingProduct.sku,
                    name : parsedBody.name || existingProduct.name,
                    altNames : parsedBody.altNames || existingProduct.altNames,
                    description : parsedBody.description || existingProduct. description,
                    stock : parsedBody.stock || existingProduct.stock,
                    price : parsedBody.price || existingProduct.price,
                    compareAt : parsedBody.compareAt || existingProduct.compareAt,
                    brand : parsedBody.brand || existingProduct.brand,
                    model : parsedBody.model || existingProduct.model
                }
            }
        )
        if(parsedBody.media != null && parsedBody.media.length > 0){

            const prasedMediaArray = MediaArraySchema.parse(parsedBody.media)
            await prisma.media.deleteMany(
                {
                    where : {
                        productId : id
                    }
                }
            )

            await prisma.product.update(
                {
                    where : {
                        id : id
                    },
                    data :{
                        media : {
                            create : prasedMediaArray
                        }
                    }
                }
            )
        }
        return NextResponse.json(
            {
                message : "Product Update Scuuessfully!"
            },{
                status: 200
            }
        )

    }catch(error){

        if(error instanceof z.ZodError){
            return NextResponse.json(
                {
                    message : error.issues[0]?.message ?? "invalid Input!"
                },{
                    status : 400
                }
            )
        }

        return NextResponse.json(
            {
                message : "Internal server error!"
            },{
                status : 500
            }
        )
    }

}