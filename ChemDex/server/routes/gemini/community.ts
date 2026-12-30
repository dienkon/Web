import { validJpeg } from "./image";
import { moderateText } from "../../../shared/communityModeration";
import {
  DEFAULT_GEMINI_MODEL,
  publicGeminiFailure,
  callWithGeminiFallback,
  generateContentWithModelFallback,
  safeParseJson,
} from "./client";

const MAIN_MODEL = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

type ChatMessage = {
  role: "user" | "model";
  content: string;
};

type SearchResult = {
  matchingIds: string[];
  analysis: string;
};

async function generateText(prompt: string, systemInstruction: string) {
  return await callWithGeminiFallback(async (ai) => {
    return await generateContentWithModelFallback(
      ai,
      MAIN_MODEL,
      () => ({
        contents: prompt,
        config: {
          systemInstruction,
        },
      })
    );
  });
}

async function generateJson(prompt: string, systemInstruction: string) {
  return await callWithGeminiFallback(async (ai) => {
    return await generateContentWithModelFallback(
      ai,
      MAIN_MODEL,
      () => ({
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
        },
      })
    );
  });
}

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method Not Allowed",
    });
  }

  try {
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }

    const { action } = body ?? {};

    // =====================================================
    // ASK
    // =====================================================
    if (action === "ask") {
      const prompt =
        typeof body?.prompt === "string" ? body.prompt.trim() : "";

      if (!prompt) {
        return res.status(400).json({
          error: "No prompt provided",
        });
      }

      const response = await generateText(
        prompt,
        "Bạn là Trợ lý AI Hóa Học thông minh thuộc ứng dụng ChemDex. Trả lời chính xác, dễ hiểu, trình bày công thức hóa học và toán học bằng LaTeX. Sử dụng Markdown gọn, rõ, dễ đọc."
      );

      return res.status(200).json({
        text: response?.text ?? "",
      });
    }

    // =====================================================
    // CHAT
    // =====================================================
    if (action === "chat") {
      const messages = body?.messages ?? (typeof body?.message === 'string' ? [{role:'user',content:body.message}] : null);

      if (!Array.isArray(messages)) {
        return res.status(400).json({
          error: "Invalid messages format",
        });
      }

      const formattedContents: {role:string;parts:({text:string}|{inlineData:{mimeType:string;data:string}})[]}[] = messages
        .filter(
          (m: any): m is ChatMessage =>
            m &&
            (m.role === "user" || m.role === "model") &&
            typeof m.content === "string"
        )
        .map((m: ChatMessage) => ({
          role: m.role,
          parts: [{ text: m.content }],
        }));

      if (formattedContents.length === 0) {
        return res.status(400).json({
          error: "Messages không hợp lệ hoặc đang trống.",
        });
      }

      if (body.image) {
        const last = formattedContents[formattedContents.length - 1];
        if (last?.role !== 'user' || !validJpeg(body.image)) return res.status(400).json({error:'Ảnh đề bài không hợp lệ.'});
        last.parts.push({inlineData:{mimeType:'image/jpeg',data:body.image}});
      }
      const response = await callWithGeminiFallback(async (ai) => {
        return await generateContentWithModelFallback(
          ai,
          MAIN_MODEL,
          () => ({
            contents: formattedContents as any,
            config: {
              systemInstruction:
                "Bạn là Trợ lý AI Hóa Học ChemDex (Gemini Chemistry Assistant). Giải đáp các bài tập hóa học từ phổ thông tới nâng cao, giải thích phản ứng, chuỗi hóa học, cân bằng phương trình, giải bài tập hóa học và tư vấn phương pháp học tập hiệu quả. Trình bày đẹp mắt bằng Markdown. Sử dụng LaTeX cho công thức hóa học, phương trình và ký hiệu toán học.",
            },
          })
        );
      });

      return res.status(200).json({
        text: response?.text ?? "",
      });
    }

    // =====================================================
    // MODERATE
    // =====================================================
    if (action === "moderate") {
      return res.status(200).json(moderateText(body.text));
    }

    // =====================================================
    // SEARCH POSTS
    // =====================================================
    if (action === "search-posts") {
      const searchQuery =
        typeof body?.query === "string" ? body.query.trim() : "";

      const posts = body?.posts;

      if (!searchQuery || !Array.isArray(posts)) {
        return res.status(200).json({
          matchingIds: [],
          analysis: "",
        });
      }

      try {
        const postSummaries = posts.map((p: any) => ({
          id: String(p?.id ?? ""),
          content: String(p?.content ?? ""),
          author: String(p?.authorName ?? ""),
        }));

        const prompt = `Người dùng đang tìm kiếm chủ đề: "${searchQuery}" trên diễn đàn Hóa Học ChemDex.

Danh sách các bài viết hiện có:
${JSON.stringify(postSummaries, null, 2)}

Nhiệm vụ:
1. Phân tích ngữ nghĩa từ khóa tìm kiếm.
2. Chọn các bài viết liên quan nhất.
3. Có thể xét cả từ đồng nghĩa hoặc chủ đề hóa học liên quan.
4. Trả về danh sách ID liên quan và 1 câu phân tích ngắn.

Trả về DUY NHẤT JSON:
{
  "matchingIds": ["id1", "id2"],
  "analysis": "AI Phân tích: ..."
}

Không thêm Markdown.
Không thêm giải thích ngoài JSON.`;

        const response = await generateJson(prompt, "");
        const parsed = (safeParseJson(response?.text) || {}) as Partial<SearchResult>;

        return res.status(200).json({
          matchingIds: Array.isArray(parsed.matchingIds)
            ? parsed.matchingIds.map(String)
            : [],
          analysis: typeof parsed.analysis === "string" ? parsed.analysis : "",
        });
      } catch (searchErr) {
        console.warn("Search posts fallback due to AI error:", searchErr);
        // Fallback: simple text match
        const matchingIds = posts
          .filter((p: any) =>
            String(p?.content || "").toLowerCase().includes(searchQuery.toLowerCase())
          )
          .map((p: any) => String(p?.id || ""));

        return res.status(200).json({
          matchingIds,
          analysis: "Tìm kiếm từ khóa cơ bản.",
        });
      }
    }

    return res.status(400).json({
      error:
        "action không hợp lệ. Sử dụng: ask, chat, moderate hoặc search-posts.",
    });
  } catch (error: any) {
    const failure = publicGeminiFailure(error);
    return res.status(failure.status).json({error:failure.error});
  }
}
