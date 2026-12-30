package com.husshuss.whiteboard.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.husshuss.whiteboard.data.FileReadOutcome
import com.husshuss.whiteboard.data.WhiteboardApiClient
import com.husshuss.whiteboard.data.model.DocStudyResult
import com.husshuss.whiteboard.data.model.UploadedStudyDoc
import com.husshuss.whiteboard.data.readStudyUri
import com.husshuss.whiteboard.ui.theme.AccentPeach
import com.husshuss.whiteboard.ui.theme.AccentSage
import com.husshuss.whiteboard.ui.theme.AccentViolet
import com.husshuss.whiteboard.ui.theme.PaperCream
import com.husshuss.whiteboard.ui.theme.PaperLine
import com.husshuss.whiteboard.ui.theme.PaperNote
import com.husshuss.whiteboard.ui.theme.PaperSheet
import kotlinx.coroutines.launch

@Composable
fun UploadNotesScreen(
    apiClient: WhiteboardApiClient,
    isBusyLesson: Boolean,
    onSaveDoc: (UploadedStudyDoc) -> Unit,
    onTeachDoc: (UploadedStudyDoc) -> Unit,
    onFlashcardsFromDoc: (UploadedStudyDoc) -> Unit,
    onQuizFromDoc: (UploadedStudyDoc) -> Unit,
    onSaveStudyNote: (String, String) -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var activeDoc by remember { mutableStateOf<UploadedStudyDoc?>(null) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var loadingAction by remember { mutableStateOf(false) }
    var result by remember { mutableStateOf<DocStudyResult?>(null) }

    val picker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument(),
    ) { uri ->
        if (uri != null) {
            errorMsg = null
            result = null
            when (val outcome = readStudyUri(context, uri)) {
                is FileReadOutcome.Success -> {
                    activeDoc = outcome.doc
                    onSaveDoc(outcome.doc)
                }
                is FileReadOutcome.Error -> {
                    errorMsg = outcome.message
                }
            }
        }
    }

    val runAction: (String) -> Unit = { action ->
        val doc = activeDoc
        if (doc != null) {
            errorMsg = null
            loadingAction = true
            scope.launch {
                try {
                    result = apiClient.runDocAction(action, doc = doc)
                } catch (e: Exception) {
                    errorMsg = e.message ?: "Could not analyze this file right now."
                } finally {
                    loadingAction = false
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Text("Learn from Your Notes", style = MaterialTheme.typography.displayLarge)
        Text(
            "Upload PDFs, text notes, or photos of handwritten pages.",
            style = MaterialTheme.typography.bodyMedium,
            modifier = Modifier.padding(top = 4.dp),
        )

        Spacer(Modifier.height(16.dp))

        Surface(
            shape = RoundedCornerShape(20.dp),
            color = PaperSheet,
            modifier = Modifier
                .fillMaxWidth()
                .border(1.5.dp, PaperLine, RoundedCornerShape(20.dp)),
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(Icons.Default.UploadFile, contentDescription = null, tint = AccentPeach, modifier = Modifier.size(48.dp))
                Spacer(Modifier.height(12.dp))
                Text(
                    "Drop your notes here, and let's learn together!",
                    style = MaterialTheme.typography.headlineMedium,
                    textAlign = TextAlign.Center,
                )
                Text(
                    "Supports PDF, TXT, Markdown, PNG, JPEG, and WebP up to 7.5 MB.",
                    style = MaterialTheme.typography.bodySmall,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(top = 6.dp),
                )
                Spacer(Modifier.height(16.dp))
                Button(
                    onClick = { picker.launch(arrayOf("application/pdf", "text/*", "image/*")) },
                    colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                ) {
                    Text("Choose file from phone")
                }
            }
        }

        errorMsg?.let {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.errorContainer,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 12.dp),
            ) {
                Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onErrorContainer, modifier = Modifier.padding(12.dp))
            }
        }

        activeDoc?.let { doc ->
            Spacer(Modifier.height(18.dp))
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = PaperSheet,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.3.dp, PaperLine, RoundedCornerShape(18.dp)),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Your file is ready. What would you like to learn?", style = MaterialTheme.typography.bodySmall, color = AccentSage)
                    Text(doc.name, style = MaterialTheme.typography.headlineMedium, modifier = Modifier.padding(top = 2.dp))
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = PaperCream,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 10.dp),
                    ) {
                        Text(doc.extractedPreview, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(10.dp))
                    }

                    Button(
                        onClick = { onTeachDoc(doc) },
                        enabled = !isBusyLesson && !loadingAction,
                        colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        if (isBusyLesson) {
                            CircularProgressIndicator(color = PaperSheet, strokeWidth = 2.dp, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(8.dp))
                        }
                        Text("Teach through drawing animation")
                    }
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { runAction("explain") }, modifier = Modifier.weight(1f)) { Text("Explain all") }
                        OutlinedButton(onClick = { runAction("summarize") }, modifier = Modifier.weight(1f)) { Text("Summarize") }
                    }
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { onFlashcardsFromDoc(doc) }, modifier = Modifier.weight(1f)) { Text("Flashcards") }
                        OutlinedButton(onClick = { onQuizFromDoc(doc) }, modifier = Modifier.weight(1f)) { Text("Create quiz") }
                    }
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { runAction("words") }, modifier = Modifier.weight(1f)) { Text("Hard words") }
                        OutlinedButton(onClick = { runAction("revision") }, modifier = Modifier.weight(1f)) { Text("Revision notes") }
                    }

                    if (loadingAction) {
                        Row(modifier = Modifier.padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                            CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Reading your notes carefully...", style = MaterialTheme.typography.bodySmall)
                        }
                    }

                    result?.let { res ->
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = PaperNote,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 14.dp)
                                .border(1.dp, PaperLine, RoundedCornerShape(14.dp)),
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Text(res.heading, style = MaterialTheme.typography.headlineMedium)
                                Text(res.summary, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 6.dp))
                                res.sections.forEach { sec ->
                                    HorizontalDivider(color = PaperLine, modifier = Modifier.padding(vertical = 10.dp))
                                    Text(sec.title, style = MaterialTheme.typography.titleMedium)
                                    Text(sec.content, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 4.dp))
                                    sec.keyPoints.forEach { kp ->
                                        Text("• $kp", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 2.dp))
                                    }
                                }
                                Spacer(Modifier.height(10.dp))
                                OutlinedButton(onClick = {
                                    val body = res.summary + "\n\n" + res.sections.joinToString("\n\n") { "${it.title}\n${it.content}" }
                                    onSaveStudyNote(res.heading, body)
                                }) {
                                    Text("Save to Notebook")
                                }
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(24.dp))
    }
}
