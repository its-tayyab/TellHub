import { NextResponse } from "next/server";
import { Check } from "@/app/Auth/actions/CheckUser";

function formatMessagesForOpenRouter(messages) {
    return messages.map((msg) => {
        const attachments = Array.isArray(msg.attachments) ? msg.attachments : [];
        const images = attachments.filter((a) => a.type === "image" && a.dataUrl);
        const files = attachments.filter((a) => a.type === "file");

        let textContent = msg.content || "";
        if (files.length > 0) {
            const fileBlocks = files
                .map((f) => `\n\n[Attached File: ${f.name}]\n${f.textContent || ""}`)
                .join("");
            textContent = `${textContent}${fileBlocks}`.trim();
        }

        if (msg.role === "user" && images.length > 0) {
            const parts = [];
            if (textContent) {
                parts.push({ type: "text", text: textContent });
            }
            for (const img of images) {
                parts.push({
                    type: "image_url",
                    image_url: { url: img.dataUrl },
                });
            }
            return { role: "user", content: parts };
        }

        return {
            role: msg.role,
            content: textContent,
        };
    });
}

export async function POST(req) {
    try {
        const { messages, email, name, key } = await req.json();

        if (
            !messages ||
            !Array.isArray(messages) ||
            messages.length === 0 ||
            !name ||
            !email ||
            !key
        ) {
            return NextResponse.json(
                { success: false, error: "Verify Your Identity First" },
                { status: 400 }
            );
        }

        const verified = await Check({ email, key });
        if (!verified.success) {
            return NextResponse.json(
                { success: false, error: "Unauthorized session. Please login again." },
                { status: 401 }
            );
        }

        const apiKey = process.env.OPENROUTER_API_KEY;
        const model = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";

        if (!apiKey) {
            return NextResponse.json(
                { success: false, error: "OpenRouter API key is missing in .env" },
                { status: 500 }
            );
        }

        const formattedMessages = formatMessagesForOpenRouter(messages);

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL,
                "X-Title": "TellHub AI",
            },
            body: JSON.stringify({
                model,
                messages: [
                    {
                        role: "system",
                        content: `You are TellHub AI, a helpful, friendly, and accurate assistant. The user's name is ${name} and email is ${email}. Always use the full conversation history provided so earlier turns stay in context. Never ask for or repeat private account keys.`,
                    },
                    ...formattedMessages,
                ],
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(
                {
                    success: false,
                    error: data?.error?.message || "Failed to get response from AI",
                },
                { status: response.status }
            );
        }

        const reply = data.choices?.[0]?.message?.content || "No response received.";

        return NextResponse.json({
            success: true,
            reply,
        });
    } catch (error) {
        console.error("OpenRouter Route Error:", error);
        return NextResponse.json(
            { success: false, error: "Network Error" },
            { status: 500 }
        );
    }
}
