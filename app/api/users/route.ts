import prisma from "@/lib/prisma";
import { getUser, isPrivilaged } from "@/utils/authentication";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";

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
    //pagination
    const pageNumberInString = request.nextUrl.searchParams.get("pageNumber")||"1"
    const pageSizeInString = request.nextUrl.searchParams.get("pageSize")||"10"

    const pageNumber = parseInt(pageNumberInString)
    const pageSize = parseInt(pageSizeInString)
    
    const userCount = await prisma.user.count()

    const totalPages = Math.ceil(userCount/pageSize)
    
    if(pageNumber > totalPages){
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
            skip : (pageNumber - 1)*pageSize,
            take :pageSize,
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
                pageNumber : pageNumber,
                pageSize : pageSize,
                totalPages : totalPages,
                totalCount : userCount
            }
        }
    )
}

export async function POST(request: NextRequest){

    //email, firstName, Lastname, password, phone(optinal)
    const body = await request.json()
    if(body.email == null){
        return NextResponse.json(
            {
                message:"email is required"
            },{
                status : 400
            }
        )
    }
    if(body.firstName == null){
        return NextResponse.json(
            {
                message:"firstName is required"
            },{
                status : 400
            }
        )
    }
    if(body.lastName == null){
        return NextResponse.json(
            {
                message:"lastName is required"
            },{
                status : 400
            }
        )
    }
    if(body.password == null){
        return NextResponse.json(
            {
                message:"password is required"
            },{
                status : 400
            }
        )
    }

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
    
    if(requestedUser.id == id){
        //try to update own account,
    }else{
        //try to update other account,
    }
}