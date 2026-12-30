package com.husshuss.whiteboard.data

import com.husshuss.whiteboard.BuildConfig
import com.husshuss.whiteboard.data.model.DocStudyResult
import com.husshuss.whiteboard.data.model.FlashcardDeck
import com.husshuss.whiteboard.data.model.Lesson
import com.husshuss.whiteboard.data.model.SavedQuiz
import com.husshuss.whiteboard.data.model.UploadedStudyDoc
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL

class WhiteboardApiException(message: String, val statusCode: Int = 0) : Exception(message)

@Serializable
private data class LessonResponse(val lesson: Lesson)

@Serializable
private data class AskResponse(val answer: String)

@Serializable
private data class DeckResponse(val deck: FlashcardDeck)

@Serializable
private data class QuizResponse(val quiz: SavedQuiz)

@Serializable
private data class DocActionResponse(val result: DocStudyResult)

@Serializable
private data class ErrorResponse(val error: String? = null)

/**
 * Communicates securely over HTTPS with the existing server-side backend proxy.
 * Zero secret API keys are stored inside the Android APK.
 */
class WhiteboardApiClient(
    private val baseUrl: String = BuildConfig.WHITEBOARD_API_BASE_URL.trimEnd('/'),
) {
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    private fun docJson(doc: UploadedStudyDoc?): JsonObject? {
        if (doc == null) return null
        return buildJsonObject {
            put("name", doc.name)
            put("mimeType", doc.mimeType)
            put("kind", doc.kind)
            doc.textContent?.let { put("textContent", it) }
            doc.base64Data?.let { put("base64Data", it) }
        }
    }

    private suspend fun postJson(path: String, body: String): String = withContext(Dispatchers.IO) {
        val url = URL("$baseUrl$path")
        if (url.protocol != "https" && url.host != "10.0.2.2" && url.host != "localhost") {
            throw WhiteboardApiException("Insecure connection blocked. Use HTTPS for backend URLs.")
        }

        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 20_000
            readTimeout = 65_000
            doOutput = true
            setRequestProperty("Content-Type", "application/json; charset=UTF-8")
            setRequestProperty("Accept", "application/json")
        }

        try {
            conn.outputStream.bufferedWriter(Charsets.UTF_8).use { writer ->
                writer.write(body)
                writer.flush()
            }

            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.let { BufferedReader(InputStreamReader(it, Charsets.UTF_8)).readText() } ?: ""

            if (code !in 200..299) {
                val parsed = try {
                    json.decodeFromString<ErrorResponse>(text).error
                } catch (_: Exception) {
                    null
                }
                throw WhiteboardApiException(
                    parsed ?: "Could not reach the AI teacher right now (HTTP $code). Built-in lessons remain available offline.",
                    code,
                )
            }
            text
        } catch (e: WhiteboardApiException) {
            throw e
        } catch (_: Exception) {
            throw WhiteboardApiException(
                "You appear to be offline or the server is restarting. Built-in sketchbook lessons and saved notes remain available.",
            )
        } finally {
            conn.disconnect()
        }
    }

    suspend fun generateLesson(
        topic: String,
        language: String = "English",
        chapterFocus: String? = null,
        doc: UploadedStudyDoc? = null,
    ): Lesson {
        val payload = buildJsonObject {
            put("topic", topic)
            put("language", language)
            chapterFocus?.let { put("chapterFocus", it) }
            docJson(doc)?.let { put("doc", it) }
        }
        val raw = postJson("/api/lesson/generate", json.encodeToString(payload))
        return json.decodeFromString<LessonResponse>(raw).lesson
    }

    suspend fun askQuestion(
        question: String,
        lessonTitle: String,
        sceneTitle: String,
        sceneNotes: String,
        sceneLabels: List<String>,
    ): String {
        val cleanPayload = buildJsonObject {
            put("question", question)
            put("lessonTitle", lessonTitle)
            put("sceneTitle", sceneTitle)
            put("sceneNotes", sceneNotes)
        }
        val fullBody = cleanPayload.toString().dropLast(1) +
            ",\"sceneLabels\":${json.encodeToString(sceneLabels)}}"
        val raw = postJson("/api/lesson/ask", fullBody)
        return json.decodeFromString<AskResponse>(raw).answer
    }

    suspend fun generateFlashcards(
        topic: String,
        contextNotes: String? = null,
        count: Int = 8,
        doc: UploadedStudyDoc? = null,
    ): FlashcardDeck {
        val payload = buildJsonObject {
            put("topic", topic)
            contextNotes?.let { put("contextNotes", it) }
            put("count", count)
            docJson(doc)?.let { put("doc", it) }
        }
        val raw = postJson("/api/flashcards/generate", json.encodeToString(payload))
        return json.decodeFromString<DeckResponse>(raw).deck
    }

    suspend fun generateQuiz(
        topic: String,
        difficulty: String = "easy",
        contextNotes: String? = null,
        count: Int = 6,
        doc: UploadedStudyDoc? = null,
    ): SavedQuiz {
        val payload = buildJsonObject {
            put("topic", topic)
            put("difficulty", difficulty)
            contextNotes?.let { put("contextNotes", it) }
            put("count", count)
            docJson(doc)?.let { put("doc", it) }
        }
        val raw = postJson("/api/quiz/generate", json.encodeToString(payload))
        return json.decodeFromString<QuizResponse>(raw).quiz
    }

    suspend fun runDocAction(
        action: String,
        focusTopic: String? = null,
        doc: UploadedStudyDoc,
    ): DocStudyResult {
        val payload = buildJsonObject {
            put("action", action)
            focusTopic?.let { put("focusTopic", it) }
            docJson(doc)?.let { put("doc", it) }
        }
        val raw = postJson("/api/doc/action", json.encodeToString(payload))
        return json.decodeFromString<DocActionResponse>(raw).result
    }
}
