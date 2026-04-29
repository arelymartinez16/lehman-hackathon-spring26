import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { syllabusText } = await req.json();
  if (!syllabusText?.trim()) {
    return NextResponse.json({ error: "Empty syllabus" }, { status: 400 });
  }

  // TEMP: Hardcoded deadlines for testing OAuth + calendar sync
  // TODO: Swap back to Claude when ready
  const hardcoded = {
    course: {
      name: "Introduction to Database Systems",
      code: "CS 4400",
      instructor: "Prof. Maya Chen",
    },
    deadlines: [
      {
        id: "d1",
        title: "Problem Set 1",
        type: "assignment",
        date: "2026-09-08",
        time: "23:59",
        confidence: 0.95,
        reasoning: "Explicitly stated: Week 2 (Sept 8)",
        estimatedHours: 3,
        isGroup: false,
        needsConfirmation: false,
      },
      {
        id: "d2",
        title: "Problem Set 2",
        type: "assignment",
        date: "2026-09-22",
        time: "23:59",
        confidence: 0.9,
        reasoning: "Week 4 Friday mentioned in syllabus",
        estimatedHours: 6,
        isGroup: false,
        needsConfirmation: false,
      },
      {
        id: "d3",
        title: "Midterm Exam",
        type: "exam",
        date: "2026-10-15",
        time: "14:00",
        confidence: 0.99,
        reasoning: "Exact date given: October 15, in class",
        estimatedHours: 2,
        isGroup: false,
        needsConfirmation: false,
      },
      {
        id: "d4",
        title: "Group Project Proposal",
        type: "project",
        date: "2026-10-22",
        time: "23:59",
        confidence: 0.95,
        reasoning: "Explicitly stated: Oct 22 (teams of 3-4)",
        estimatedHours: 4,
        isGroup: true,
        needsConfirmation: false,
      },
      {
        id: "d5",
        title: "Problem Set 3",
        type: "assignment",
        date: null,
        time: null,
        confidence: 0.3,
        reasoning: "TBD date — will be announced in class",
        estimatedHours: 5,
        isGroup: false,
        needsConfirmation: true,
      },
      {
        id: "d6",
        title: "Group Project Milestone 1",
        type: "project",
        date: "2026-11-12",
        time: "23:59",
        confidence: 0.98,
        reasoning: "Explicit date: Nov 12 — schema design + sample queries",
        estimatedHours: 8,
        isGroup: true,
        needsConfirmation: false,
      },
      {
        id: "d7",
        title: "Final Project Presentation",
        type: "presentation",
        date: "2026-12-03",
        time: "14:00",
        confidence: 0.95,
        reasoning: "Explicit date: December 3rd",
        estimatedHours: 2,
        isGroup: true,
        needsConfirmation: false,
      },
      {
        id: "d8",
        title: "Final Project Report",
        type: "project",
        date: "2026-12-10",
        time: "23:59",
        confidence: 0.99,
        reasoning: "Explicit deadline: Dec 10 by 11:59pm",
        estimatedHours: 10,
        isGroup: true,
        needsConfirmation: false,
      },
      {
        id: "d9",
        title: "Final Exam",
        type: "exam",
        date: "2026-12-17",
        time: "14:00",
        confidence: 0.6,
        reasoning: "Typically mid-December per registrar (estimated)",
        estimatedHours: 3,
        isGroup: false,
        needsConfirmation: true,
      },
    ],
  };

  try {
    const parsed = hardcoded;
    return NextResponse.json(parsed);
  } catch (err: any) {
    console.error("Parse error:", err);
    return NextResponse.json(
      { error: "Failed to parse syllabus" },
      { status: 500 },
    );
  }
}
