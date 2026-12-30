package com.husshuss.whiteboard.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.BookmarkAdd
import androidx.compose.material.icons.filled.CheckBox
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.husshuss.whiteboard.data.WhiteboardApiClient
import com.husshuss.whiteboard.data.model.Lesson
import com.husshuss.whiteboard.data.model.TutorMessage
import com.husshuss.whiteboard.data.model.VoiceSettings
import com.husshuss.whiteboard.ui.components.WhiteboardCanvas
import com.husshuss.whiteboard.ui.theme.AccentAmberSoft
import com.husshuss.whiteboard.ui.theme.AccentBlueSoft
import com.husshuss.whiteboard.ui.theme.AccentPeach
import com.husshuss.whiteboard.ui.theme.AccentSage
import com.husshuss.whiteboard.ui.theme.AccentViolet
import com.husshuss.whiteboard.ui.theme.AccentVioletSoft
import com.husshuss.whiteboard.ui.theme.InkMuted
import com.husshuss.whiteboard.ui.theme.InkPrimary
import com.husshuss.whiteboard.ui.theme.InkSecondary
import com.husshuss.whiteboard.ui.theme.PaperLine
import com.husshuss.whiteboard.ui.theme.PaperNote
import com.husshuss.whiteboard.ui.theme.PaperSheet
import com.husshuss.whiteboard.voice.VoiceNarrator
import kotlinx.coroutines.launch

@Composable
fun LessonPlayerScreen(
    lesson: Lesson,
    voiceSettings: VoiceSettings,
    narrator: VoiceNarrator,
    apiClient: WhiteboardApiClient,
    onVoiceSettingsOpen: () -> Unit,
    onToggleVoiceQuick: () -> Unit,
    onBack: () -> Unit,
    onSaveProgress: (String, Int) -> Unit,
    onCreateFlashcards: (String, String) -> Unit,
    onCreateQuiz: (String, String) -> Unit,
    onSaveNote: (String, String, String) -> Unit,
) {
    val scope = rememberCoroutineScope()
    var sceneIndex by remember(lesson.id) {
        mutableIntStateOf(lesson.lastSceneIndex.coerceIn(0, (lesson.scenes.size - 1).coerceAtLeast(0)))
    }
    var progress by remember(lesson.id, sceneIndex) { mutableFloatStateOf(0f) }
    var isPlaying by remember(lesson.id, sceneIndex) { mutableStateOf(true) }
    var speed by remember { mutableFloatStateOf(1f) }
    var showNotes by remember { mutableStateOf(true) }
    var noteSaved by remember { mutableStateOf(false) }

    var question by remember { mutableStateOf("") }
    var asking by remember { mutableStateOf(false) }
    var qaError by remember { mutableStateOf<String?>(null) }
    val qaMessages = remember(lesson.id) { mutableStateListOf<TutorMessage>() }

    val scene = lesson.scenes.getOrNull(sceneIndex) ?: return
    val fullNotes = remember(lesson) {
        lesson.scenes.mapIndexed { i, s -> "Scene ${i + 1}: ${s.title}. ${s.explanationNotes}" }.joinToString("\n")
    }

    DisposableEffect(Unit) {
        onDispose { narrator.stop() }
    }

    LaunchedEffect(lesson.id, sceneIndex) {
        onSaveProgress(lesson.id, sceneIndex)
        narrator.stop()
        if (isPlaying && voiceSettings.enabled && !voiceSettings.textOnly) {
            narrator.speak(scene.narration, voiceSettings, speed)
        }
    }

    // Frame-accurate progressive drawing animation loop
    LaunchedEffect(isPlaying, speed, lesson.id, sceneIndex) {
        if (!isPlaying) return@LaunchedEffect
        val durationNs = (scene.durationSec.coerceAtLeast(8) * 1_000_000_000L).toFloat()
        var lastNs = 0L
        while (isPlaying && progress < 1f) {
            withFrameNanos { now ->
                if (lastNs != 0L) {
                    val delta = (now - lastNs) * speed
                    progress = (progress + delta / durationNs).coerceAtMost(1f)
                    if (progress >= 1f) isPlaying = false
                }
                lastNs = now
            }
        }
    }

    val sendQuestion: (String) -> Unit = { rawQ ->
        val q = rawQ.trim()
        if (q.isNotEmpty() && !asking) {
            isPlaying = false
            narrator.stop()
            qaError = null
            question = ""
            qaMessages.add(TutorMessage("u-${System.currentTimeMillis()}", "student", q, scene.title))
            asking = true
            scope.launch {
                try {
                    val ans = apiClient.askQuestion(
                        question = q,
                        lessonTitle = lesson.title,
                        sceneTitle = scene.title,
                        sceneNotes = "${scene.explanationNotes} ${scene.narration}",
                        sceneLabels = scene.elements.mapNotNull { it.label },
                    )
                    qaMessages.add(TutorMessage("t-${System.currentTimeMillis()}", "teacher", ans, scene.title))
                    if (voiceSettings.enabled && !voiceSettings.textOnly) {
                        narrator.speak(ans, voiceSettings, speed)
                    }
                } catch (e: Exception) {
                    qaError = e.message ?: "Could not reach teacher right now."
                } finally {
                    asking = false
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        // Header row
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = {
                narrator.stop()
                onBack()
            }) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = InkPrimary)
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(lesson.title, style = MaterialTheme.typography.headlineMedium, maxLines = 1)
                Text(
                    "Scene ${sceneIndex + 1} of ${lesson.scenes.size} · ${if (lesson.source == "offline-guide") "Built-in guide" else "Custom lesson"}",
                    style = MaterialTheme.typography.bodySmall,
                )
            }
            IconButton(onClick = {
                onSaveNote(lesson.id, "${lesson.title} — ${scene.title}", scene.explanationNotes)
                noteSaved = true
            }) {
                Icon(
                    Icons.Default.BookmarkAdd,
                    contentDescription = "Save note",
                    tint = if (noteSaved) AccentSage else AccentPeach,
                )
            }
        }

        lesson.notice?.let { notice ->
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = AccentAmberSoft,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 6.dp),
            ) {
                Text(notice, style = MaterialTheme.typography.bodySmall, color = Color(0xFF6B4F1B), modifier = Modifier.padding(12.dp))
            }
        }

        // Scene selector chips
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState())
                .padding(vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            lesson.scenes.forEachIndexed { idx, s ->
                FilterChip(
                    selected = idx == sceneIndex,
                    onClick = {
                        narrator.stop()
                        sceneIndex = idx
                        progress = 0f
                        isPlaying = true
                    },
                    label = { Text("${idx + 1}. ${s.title}", fontSize = 12.sp) },
                )
            }
        }

        // Interactive touch-enabled Animated Whiteboard Canvas
        WhiteboardCanvas(
            scene = scene,
            progress = progress,
            isDrawingActive = isPlaying,
        )

        // Progress scrubber
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Slider(
                value = progress,
                onValueChange = { progress = it },
                colors = SliderDefaults.colors(thumbColor = AccentViolet, activeTrackColor = AccentViolet),
                modifier = Modifier.weight(1f),
            )
            Text(
                text = "${(progress * 100).toInt()}%",
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.width(38.dp),
            )
        }

        // Playback Controls Card
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = PaperNote,
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, PaperLine, RoundedCornerShape(16.dp)),
        ) {
            Column(modifier = Modifier.padding(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        IconButton(
                            enabled = sceneIndex > 0,
                            onClick = {
                                narrator.stop()
                                sceneIndex -= 1
                                progress = 0f
                                isPlaying = true
                            },
                        ) {
                            Icon(Icons.Default.ChevronLeft, contentDescription = "Previous scene")
                        }

                        Button(
                            onClick = {
                                if (isPlaying) {
                                    isPlaying = false
                                    narrator.stop()
                                } else {
                                    if (progress >= 0.99f) progress = 0f
                                    isPlaying = true
                                    if (voiceSettings.enabled && !voiceSettings.textOnly) {
                                        narrator.speak(scene.narration, voiceSettings, speed)
                                    }
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                        ) {
                            Icon(if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow, contentDescription = null)
                            Spacer(Modifier.width(4.dp))
                            Text(if (isPlaying) "Pause" else "Play")
                        }

                        IconButton(
                            onClick = {
                                narrator.stop()
                                progress = 0f
                                isPlaying = true
                                if (voiceSettings.enabled && !voiceSettings.textOnly) {
                                    narrator.speak(scene.narration, voiceSettings, speed)
                                }
                            },
                        ) {
                            Icon(Icons.Default.Replay, contentDescription = "Replay scene")
                        }

                        IconButton(
                            enabled = sceneIndex < lesson.scenes.size - 1,
                            onClick = {
                                narrator.stop()
                                sceneIndex += 1
                                progress = 0f
                                isPlaying = true
                            },
                        ) {
                            Icon(Icons.Default.ChevronRight, contentDescription = "Next scene")
                        }
                    }

                    Row {
                        IconButton(onClick = onToggleVoiceQuick) {
                            Icon(
                                if (voiceSettings.enabled && !voiceSettings.textOnly) Icons.Default.VolumeUp else Icons.Default.VolumeOff,
                                contentDescription = "Toggle voice",
                                tint = AccentViolet,
                            )
                        }
                        IconButton(onClick = onVoiceSettingsOpen) {
                            Icon(Icons.Default.Tune, contentDescription = "Voice settings", tint = InkSecondary)
                        }
                    }
                }

                // Speed chips + text toggle
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf(0.5f, 1f, 1.5f, 2f).forEach { s ->
                            FilterChip(
                                selected = speed == s,
                                onClick = { speed = s },
                                label = { Text("${if (s == 1f || s == 2f) s.toInt().toString() else s}x", fontSize = 11.sp) },
                            )
                        }
                    }
                    TextButton(onClick = { showNotes = !showNotes }) {
                        Text(if (showNotes) "Hide notes" else "Show notes", color = AccentViolet)
                    }
                }
            }
        }

        // Quick jump buttons for flashcards / quiz
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            OutlinedButton(
                onClick = { onCreateFlashcards(lesson.title, fullNotes) },
                modifier = Modifier.weight(1f),
            ) {
                Icon(Icons.Default.Layers, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Flashcards")
            }
            OutlinedButton(
                onClick = { onCreateQuiz(lesson.title, fullNotes) },
                modifier = Modifier.weight(1f),
            ) {
                Icon(Icons.Default.CheckBox, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Quiz me")
            }
        }

        // Teacher Paper Notes
        if (showNotes) {
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = PaperSheet,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.3.dp, PaperLine, RoundedCornerShape(18.dp)),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(scene.title, style = MaterialTheme.typography.headlineMedium)
                    Spacer(Modifier.height(8.dp))
                    Text(scene.narration, style = MaterialTheme.typography.bodyLarge)
                    HorizontalDivider(color = PaperLine, modifier = Modifier.padding(vertical = 12.dp))
                    Text("Key idea", style = MaterialTheme.typography.titleMedium)
                    Text(scene.explanationNotes, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 4.dp))
                    scene.example?.let {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = AccentBlueSoft,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 10.dp),
                        ) {
                            Text("Example: $it", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(12.dp))
                        }
                    }
                    scene.highlightTip?.let {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = AccentAmberSoft,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 8.dp),
                        ) {
                            Text("Remember: $it", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(12.dp))
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(14.dp))

        // Pause & Ask Teacher Q&A card
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = PaperSheet,
            modifier = Modifier
                .fillMaxWidth()
                .border(1.3.dp, PaperLine, RoundedCornerShape(18.dp)),
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Pause & ask your teacher", style = MaterialTheme.typography.headlineMedium)
                Row(
                    modifier = Modifier
                        .horizontalScroll(rememberScrollState())
                        .padding(vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    listOf(
                        "Explain more simply",
                        "Give another example",
                        "Explain in Hinglish",
                        "Explain this diagram",
                    ).forEach { prompt ->
                        FilterChip(
                            selected = false,
                            onClick = { sendQuestion(prompt) },
                            label = { Text(prompt, fontSize = 12.sp) },
                        )
                    }
                }

                qaMessages.forEach { m ->
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = if (m.role == "student") AccentVioletSoft else PaperNote,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp),
                    ) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            Text(
                                if (m.role == "student") "You" else "Teacher",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.SemiBold,
                                color = InkMuted,
                            )
                            Text(m.text, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 2.dp))
                        }
                    }
                }

                if (asking) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 6.dp)) {
                        CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Thinking of a clear explanation...", style = MaterialTheme.typography.bodySmall)
                    }
                }

                qaError?.let {
                    Text(it, style = MaterialTheme.typography.bodySmall, color = AccentPeach, modifier = Modifier.padding(vertical = 4.dp))
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OutlinedTextField(
                        value = question,
                        onValueChange = { question = it },
                        placeholder = { Text("Ask a question about this step...") },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(14.dp),
                    )
                    Button(
                        onClick = { sendQuestion(question) },
                        enabled = question.isNotBlank() && !asking,
                        colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                        modifier = Modifier.height(52.dp),
                    ) {
                        Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send")
                    }
                }
            }
        }

        Spacer(Modifier.height(24.dp))
    }
}
