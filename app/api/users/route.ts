import prisma from "@/lib/prisma";
import { getUser, isPrivilaged } from "@/utils/authentication";
import {UserRegistrationRequestSchema} from "@/types/dto/UserRegistrationRequest";
import type {UserRegistrationRequest} from "@/types/dto/UserRegistrationRequest";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { error } from "console";
import z from "zod";
import { UserSelfUpdateRequestSchema } from "@/types/dto/UserSelfUpdateRequest";
import { UserUpdatedByAdminRequestSchema } from "@/types/dto/UserUserUpdatedByAdminRequest";
import getPaginationInfo from "@/utils/pageInfoRetrival";

export async function GET(request: NextRequest) {
    
    const havePrivilage = await isPrivilaged(request, "users:read")
    if(!havePrivilage){
        return NextResponse.json(
            {
                message:"you don't have the privilages to read users"
            },{
                status : 403
            }
        )
    }
    //pagination : before centralized
    // const pageNumberInString = request.nextUrl.searchParams.get("pageNumber")||"1"
    // const pageSizeInString = request.nextUrl.searchParams.get("pageSize")||"10"

    // const pageNumber = parseInt(pageNumberInString)
    // const pageSize = parseInt(pageSizeInString)

    //after pagination centralized
    const params = getPaginationInfo(request)
    
    const userCount = await prisma.user.count()

    const totalPages = Math.ceil(userCount/params.pageSize)
    
    if(params.pageNumber > totalPages){
        return NextResponse.json(
            {
                message:"page number is greater than total pages",
                totalPages: totalPages,
            },{
                status : 400
            }
        )
    }

    const users = await prisma.user.findMany(
        {
            skip : (params.pageNumber - 1)*params.pageSize,
            take :params.pageSize,
            select : {
                id : true,
                email : true,
                phone : true,
                firstName : true,
                lastName : true,
                role : true,
                password : false,
                status : true,
                createdAt : true,
                lastLogin : true,
                privilages : true
            }
        }
    )
    //without pagination
    // const users = await prisma.user.findMany(
    //     {select : {
    //         id : true,
    //         email : true,
    //         phone : true,
    //         firstName : true,
    //         lastName : true,
    //         role : true,
    //         password : false,
    //         status : true,
    //         createdAt : true,
    //         lastLogin : true,
    //         privilages : true
    //     }}
    // )
    return NextResponse.json(
        {
            message:"Users fetched successfully",
            data: users,
            pagination : {
                pageNumber : params.pageNumber,
                pageSize : params.pageSize,
                totalPages : totalPages,
                totalCount : userCount
            }
        }
    )
}

export async function POST(request: NextRequest){

    //email, firstName, Lastname, password, phone(optinal)
    const body = await request.json()
    
    //validate body useing zod
    try{
        const parsedBody = UserRegistrationRequestSchema.parse(body)
        console.log(parsedBody)

        const exsistingUser = await prisma.user.findUnique(
            {
                where: {
                    email: body.email
                }
            }
        )
        if(exsistingUser != null){
            return NextResponse.json(
                {
                    message:"user with this email already exists"
                },{
                    status : 409
                }
            )
        }

        const passwordHash = await bcrypt.hash(body.password, 12)
        
        await prisma.user.create(
            {
                data:{
                    email : body.email,
                    firstName : body.firstName,
                    lastName : body.lastName,
                    password : passwordHash,
                    phone : body.phone,
                }
            }
        )
        return NextResponse.json(
            {
                message:"User created successfully"
            },
            {
                status : 201
            }
        )
    }catch(error){

        if(error instanceof z.ZodError) {
            //console.log(error.issues[0]?.message ?? "Invalid input")
            return NextResponse.json(
                {
                    message : error.issues[0]?.message ?? "Invalid input",
                },{
                    status : 400
                }
            )
        }

        console.log(error)
        return NextResponse.json(
            {
                message:"Invalid request body",
                error: error
            },{
                status : 400
            }
        )
    }
}
export async function PUT(request: NextRequest){

    const id = request.nextUrl.searchParams.get("id")
    
    const requestedUser = await getUser(request)
    if(requestedUser == null){
        return NextResponse.json(
            {
                message:"you are not logged in"
            },{
                status : 401
            }
        )
    }


    try{

        const body = await request.json()
        if(requestedUser.id == id){
            //try to update own account, nver allow update their own role, status and privileges

            UserSelfUpdateRequestSchema.parse(body)

            const user = await prisma.user.findUnique(
                {
                    where:{
                        id : id
                    }
                }
            )
            if(user == null){
                return NextResponse.json(
                    {
                        message:"user not found"
                    },{
                        status : 404
                    }
                )
            }

            await prisma.user.update(
                {
                    where:{
                        id : id
                    },
                    data: {
                        email : body.email || user.email,
                        firstName : body.firstName || user.firstName,
                        lastName : body.lastName || user.lastName,
                        phone : body.phone || user.phone,
                        profileImage : body.profileImage || user.profileImage // should be included to token
                    }
                }
            )
            return NextResponse.json(
                {
                    message:"User updated successfully"
                }
            )
        }else{
            //try to update other account,
            const havePrivilage = await isPrivilaged(request, "users:edit")

            if(!havePrivilage){
                return NextResponse.json(
                    {
                        message:"you don't have the privilages to edit other users"
                    },{
                        status : 403
                    }
                )
            }

            UserUpdatedByAdminRequestSchema.parse(body)

            const user = await prisma.user.findUnique(
                {
                    where:{
                        id : id || "0000"
                    }
                }
            )


            if(user == null){
                return NextResponse.json(
                    {
                        message:"user not found"
                    },{
                        status : 404
                    }
                )
            }

            await prisma.user.update(
                {
                    where:{
                        id : id||"000"
                    },
                    data:{
                        email: body.email || user.email,
                        firstName : body.firstName || user.firstName,
                        lastName : body.lastName || user.lastName,
                        phone : body.phone || user.phone,
                        profileImage : body.profileImage || user.profileImage,
                        role: body.role || user.role,
                        status: body.status || user.status,
                        privilages: body.privilages || user.privilages
                    }
                }
            )

            return NextResponse.json(
                {
                    message: "User Update Successfully..."
                }
            )
        }
    }catch(error){
        if(error instanceof z.ZodError){
            return NextResponse.json(
                {
                    message : "error.issue[0] message ?? 'Invalid input'",
                },
                {
                    status : 400
                }
            )
        }
        return NextResponse.json(
            {
                message:"server error",
            },{
                status : 500
            }
        )
    }
    
    
}