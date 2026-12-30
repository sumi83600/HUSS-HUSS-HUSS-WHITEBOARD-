package com.husshuss.whiteboard.data

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Base64
import com.husshuss.whiteboard.data.model.UploadedStudyDoc
import java.io.ByteArrayOutputStream
import java.util.UUID

sealed class FileReadOutcome {
    data class Success(val doc: UploadedStudyDoc) : FileReadOutcome()
    data class Error(val message: String) : FileReadOutcome()
}

private const val MAX_BINARY_BYTES = 7_500_000L
private const val MAX_TEXT_BYTES = 2_000_000L

fun readStudyUri(context: Context, uri: Uri): FileReadOutcome {
    val resolver = context.contentResolver
    var displayName = "study-notes"
    var sizeBytes = 0L

    resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) {
            val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
            if (nameIdx >= 0) displayName = cursor.getString(nameIdx) ?: displayName
            if (sizeIdx >= 0) sizeBytes = cursor.getLong(sizeIdx)
        }
    }

    val mime = (resolver.getType(uri) ?: "").lowercase()
    val lower = displayName.lowercase()

    return try {
        val bytes = resolver.openInputStream(uri)?.use { input ->
            val out = ByteArrayOutputStream()
            val buf = ByteArray(8192)
            var total = 0L
            while (true) {
                val read = input.read(buf)
                if (read <= 0) break
                total += read
                if (total > MAX_BINARY_BYTES) {
                    return FileReadOutcome.Error("This file is over 7.5 MB, which exceeds free-tier limits. Please pick a smaller chapter file.")
                }
                out.write(buf, 0, read)
            }
            sizeBytes = total
            out.toByteArray()
        } ?: return FileReadOutcome.Error("Could not open this file from your phone.")

        if (bytes.isEmpty()) {
            return FileReadOutcome.Error("This file appears to be empty.")
        }

        when {
            mime.startsWith("text/") || lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".csv") -> {
                if (sizeBytes > MAX_TEXT_BYTES) {
                    return FileReadOutcome.Error("This text file is over 2 MB. Try splitting it into smaller notes.")
                }
                val text = bytes.toString(Charsets.UTF_8).trim()
                if (text.length < 15) {
                    return FileReadOutcome.Error("Too little readable text found inside this file.")
                }
                val chapters = text.lines()
                    .map { it.trim() }
                    .filter { Regex("^(chapter|unit|section|module)\\s+\\d+", RegexOption.IGNORE_CASE).containsMatchIn(it) }
                    .take(10)
                FileReadOutcome.Success(
                    UploadedStudyDoc(
                        id = "doc-${UUID.randomUUID()}",
                        name = displayName,
                        mimeType = mime.ifEmpty { "text/plain" },
                        sizeBytes = sizeBytes,
                        kind = "text",
                        textContent = text,
                        extractedPreview = text.take(360),
                        chapters = chapters,
                    ),
                )
            }

            mime == "application/pdf" || lower.endsWith(".pdf") -> {
                FileReadOutcome.Success(
                    UploadedStudyDoc(
                        id = "doc-${UUID.randomUUID()}",
                        name = displayName,
                        mimeType = "application/pdf",
                        sizeBytes = sizeBytes,
                        kind = "pdf",
                        base64Data = Base64.encodeToString(bytes, Base64.NO_WRAP),
                        extractedPreview = "PDF ready for reading (typed notes and clear scanned pages).",
                    ),
                )
            }

            mime.startsWith("image/") || lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".webp") -> {
                val safeMime = if (mime.startsWith("image/")) mime else "image/jpeg"
                FileReadOutcome.Success(
                    UploadedStudyDoc(
                        id = "doc-${UUID.randomUUID()}",
                        name = displayName,
                        mimeType = safeMime,
                        sizeBytes = sizeBytes,
                        kind = "image",
                        base64Data = Base64.encodeToString(bytes, Base64.NO_WRAP),
                        extractedPreview = "Image ready! Your notes or diagram can be explained directly.",
                    ),
                )
            }

            else -> FileReadOutcome.Error(
                "Unsupported file type. Please choose a PDF, TXT, Markdown, or note photo (PNG/JPEG/WebP). For DOCX files, export as PDF first.",
            )
        }
    } catch (_: Exception) {
        FileReadOutcome.Error("Could not read this file. Please try another document.")
    }
}
