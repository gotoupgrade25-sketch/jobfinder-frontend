const functions = require("firebase-functions");
const fetch = require("node-fetch");
const cors = require("cors")({ origin: true });
const { GoogleGenerativeAI } = require("@google/generative-ai");

// --- Cloud Function for Current Affairs ---
exports.currentAffairs = functions.https.onRequest((request, response) => {
  cors(request, response, async () => {
    try {
      // UPDATED: Reads from process.env instead of functions.config()
      const apiKey = process.env.GOOGLE_KEY;
      const searchEngineId = process.env.GOOGLE_CX;

      const query = `"latest government scheme updates" OR "indian economy news"`;
      const apiUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodeURIComponent(query)}&sort=date`;

      const fetchResponse = await fetch(apiUrl);
      const data = await fetchResponse.json();
      response.status(200).send(data);
    } catch (error) {
      functions.logger.error("Current Affairs Error:", error);
      response.status(500).send({ message: "Error fetching news." });
    }
  });
});

// --- Cloud Function for Streaming AI Responses ---
exports.geminiStream = functions.https.onRequest((request, response) => {
  cors(request, response, async () => {
    try {
      if (request.method !== "POST") return response.status(405).send({ message: "Only POST allowed." });

      // UPDATED: Reads from process.env instead of functions.config()
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-pro" });
      const { prompt } = request.body;

      if (!prompt) return response.status(400).send({ message: "No prompt provided." });

      const result = await model.generateContentStream(prompt);
      response.setHeader("Content-Type", "text/plain");
      response.setHeader("Transfer-Encoding", "chunked");

      for await (const chunk of result.stream) {
        response.write(chunk.text());
      }
      response.end();
    } catch (error) {
      functions.logger.error("Gemini AI Error:", error);
      response.status(500).send({ message: "Error with AI generation." });
    }
  });
});