
import { GoogleGenAI } from "@google/genai";
import { AspectRatio, Base64Image } from "../types";

// Helper to resize and compress image
// Drastically reduced maxDimension to 800 to ensure high availability and speed
// This resolution is sufficient for most AI generation tasks while significantly reducing payload size
const compressImage = (file: File, maxDimension: number = 800): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Resize logic to keep aspect ratio
        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress to JPEG with 0.7 quality to reduce payload size significantly
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        } else {
          reject(new Error("Canvas context failed"));
        }
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

// Convert File to Base64 with automatic compression
export const fileToBase64 = async (file: File): Promise<Base64Image> => {
  try {
    const dataUrl = await compressImage(file);
    const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
    if (match) {
      return {
        mimeType: match[1],
        data: match[2],
      };
    }
    throw new Error("Failed to parse base64 after compression");
  } catch (e) {
    console.warn("Compression failed, falling back to raw file", e);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const match = result.match(/^data:(.+);base64,(.+)$/);
        if (match) {
          resolve({ mimeType: match[1], data: match[2] });
        } else {
          reject(new Error("Failed to parse base64 string"));
        }
      };
      reader.onerror = (error) => reject(error);
    });
  }
};

interface GenerateParams {
  systemInstruction?: string;
  prompt: string;
  images: Base64Image[];
  aspectRatio: AspectRatio;
  quality?: 'high' | 'fast';
}

export const generateFashionImage = async (params: GenerateParams): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const isFast = params.quality === 'fast';

  const MODEL_PRO = 'gemini-3-pro-image-preview';
  const MODEL_FLASH = 'gemini-2.5-flash-image';

  // Prepare parts once
  const parts: any[] = [];
  params.images.forEach(img => {
    parts.push({
      inlineData: { mimeType: img.mimeType, data: img.data }
    });
  });
  
  // Append strict constraint to avoid "TEXT_RESPONSE"
  const strictPrompt = `${params.prompt}\n\nSTRICT REQUIREMENT: Generate an IMAGE based on the prompt. Do NOT return text, descriptions, or conversation. Output MUST be an image.`;
  parts.push({ text: strictPrompt });

  // Base Config
  const baseConfig: any = {
    systemInstruction: params.systemInstruction,
    imageConfig: { aspectRatio: params.aspectRatio },
    safetySettings: [
       { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
       { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
       { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
       { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }
    ]
  };

  // Execution Helper
  const executeGeneration = async (modelName: string) => {
    const currentConfig = JSON.parse(JSON.stringify(baseConfig));
    
    // Only Pro model supports imageSize. 
    // If we are using Flash (either by choice or fallback), remove it.
    if (modelName === MODEL_PRO) {
        currentConfig.imageConfig.imageSize = "1K"; // Force 1K for stability on Pro
    } else {
        delete currentConfig.imageConfig.imageSize;
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: parts },
      config: currentConfig
    });

    if (!response.candidates || response.candidates.length === 0) {
      throw new Error("NO_CANDIDATES");
    }

    const candidate = response.candidates[0];

    // Check Safety
    if (candidate.finishReason === 'SAFETY') throw new Error("SAFETY_BLOCK");
    if (candidate.finishReason === 'RECITATION') throw new Error("RECITATION_BLOCK");
    
    // Check Overload/Error
    if (candidate.finishReason === 'OTHER' || candidate.finishReason === 'IMAGE_OTHER') {
        throw new Error("IMAGE_OTHER_ERROR");
    }

    // Extract Image
    if (candidate.content && candidate.content.parts) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        }
      }
    }
    
    // Extract Text Error
    // If we are here, it means no image was found in inlineData.
    let textContent = "";
    if (candidate.content && candidate.content.parts) {
        candidate.content.parts.forEach(p => { if (p.text) textContent += p.text });
    }
    
    // If there is text but no image, it's a "TEXT_ONLY_RESPONSE" error.
    if (textContent) throw new Error(`TEXT_ONLY_RESPONSE: ${textContent}`);
    
    throw new Error(`UNKNOWN_REASON: ${candidate.finishReason}`);
  };

  // RETRY & FALLBACK LOGIC
  // If High Quality: Try Pro (1K) -> Fallback to Flash -> Retry Flash
  // We do NOT retry Pro because if it returns IMAGE_OTHER, it is likely overloaded for the session.
  // Immediate fallback to Flash ensures the user gets a result.
  const attemptSequence = isFast 
    ? [MODEL_FLASH, MODEL_FLASH, MODEL_FLASH] 
    : [MODEL_PRO, MODEL_FLASH, MODEL_FLASH];

  let lastError: any = null;

  for (let i = 0; i < attemptSequence.length; i++) {
    const modelToUse = attemptSequence[i];
    try {
      return await executeGeneration(modelToUse);
    } catch (error: any) {
      lastError = error;
      
      // Determine if we should retry/continue
      const isSafety = error.message === "SAFETY_BLOCK";
      const isOverload = error.message === "IMAGE_OTHER_ERROR" || error.status === 503 || error.status === 429;
      // TEXT_ONLY_RESPONSE is retryable because it's usually a random instruction-following failure
      const isTextOnly = error.message && error.message.startsWith("TEXT_ONLY_RESPONSE");
      
      // If Safety, stop immediately, no point changing models
      if (isSafety) {
        throw new Error("⚠️ Nội dung bị chặn bởi bộ lọc an toàn.\n👉 Gợi ý: Dùng ảnh tĩnh vật, tránh để lộ da thịt hoặc người thật trong ảnh.");
      }

      // If it's the last attempt, break loop to throw final error
      if (i === attemptSequence.length - 1) break;

      // If Overload or TextOnly, wait and retry (or fallback on next loop)
      if (isOverload || isTextOnly || error.message === "NO_CANDIDATES") {
        console.warn(`Attempt ${i + 1} (${modelToUse}) failed (Overload/TextOnly). Retrying...`);
        await new Promise(resolve => setTimeout(resolve, 4000)); // Increase wait to 4s
        continue;
      }

      // If other unknown error, throw immediately
      throw error;
    }
  }

  // Handle Final Error
  if (lastError.message === "IMAGE_OTHER_ERROR" || lastError.status === 503) {
      throw new Error("⚠️ Hệ thống AI đang rất bận (Lỗi IMAGE_OTHER).\n👉 Chúng tôi đã thử tự động chuyển sang chế độ Tốc độ nhưng vẫn thất bại.\n👉 Vui lòng thử lại sau vài phút.");
  }
  
  if (lastError.message && lastError.message.startsWith("TEXT_ONLY_RESPONSE")) {
      throw new Error("⚠️ AI không tạo được ảnh (Chỉ trả về mô tả văn bản).\n👉 Vui lòng thử lại, lỗi này thường tự hết sau 1 lần thử.");
  }

  throw lastError;
};
