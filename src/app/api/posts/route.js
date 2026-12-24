
import { NextResponse } from "next/server";
import connect from "@/utils/db";
import Post from "@/models/Post";

export const POST = async (req) => {
  try {
    const data = await req.json();

    const {
      title,
      desc,
      time,
      matchDate,
      content,
      streamLink,
      file,
      startTime,
    } = data;

    if (
      !title ||
      !desc ||
      !time ||
      !matchDate ||
      !content ||
      !streamLink ||
      !file ||
      !startTime
    ) {
      return NextResponse.json(
        { error: "Validation Error: Missing fields" },
        { status: 400 }
      );
    }

    
    const utcStartTime = new Date(startTime);

    if (isNaN(utcStartTime.getTime())) {
      return NextResponse.json(
        { error: "Invalid match start time" },
        { status: 400 }
      );
    }

    await connect();

    const newPost = new Post({
      title,
      desc,
      time,
      matchDate,
      content,
      streamLink,
      file,
      startTime: utcStartTime,
    });

    await newPost.save();

    return NextResponse.json(
      { message: "Post has been created" },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error saving post:", err);

    return NextResponse.json(
      { error: "Database Error" },
      { status: 500 }
    );
  }
};

export const GET = async (request) => {
  const url = new URL(request.url);
  const username = url.searchParams.get("username");

  try {
    await connect();

    const posts = username
      ? await Post.find({ username })
      : await Post.find();

    return NextResponse.json(posts, { status: 200 });
  } catch (err) {
    console.error(err);

    return NextResponse.json(
      { error: "Database Error" },
      { status: 500 }
    );
  }
};
