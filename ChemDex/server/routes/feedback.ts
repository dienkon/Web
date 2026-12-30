export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { rawOCR, finalEquation, rating, comment, title, description } = req.body || {};

    if (!rating && !title && !description) {
      return res
        .status(400)
        .json({ error: "Rating or feedback details are required." });
    }

    console.info('[Feedback received]', {
      rating: rating || 'bug-report',
      hasTitle: Boolean(title),
      timestamp: new Date().toISOString(),
    });

    return res.json({ success: true, message: "Feedback received!" });
  } catch (err: any) {
    return res.status(500).json({
      error: "Failed to process feedback.",
      details: err?.message || String(err),
    });
  }
}
