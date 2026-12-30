package com.husshuss.whiteboard.ui.screens

import android.app.Activity
import android.content.Intent
import android.speech.RecognizerIntent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.CheckBox
import androidx.compose.material.icons.filled.Draw
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.husshuss.whiteboard.data.model.Lesson
import com.husshuss.whiteboard.ui.theme.AccentAmberSoft
import com.husshuss.whiteboard.ui.theme.AccentBlue
import com.husshuss.whiteboard.ui.theme.AccentBlueSoft
import com.husshuss.whiteboard.ui.theme.AccentPeach
import com.husshuss.whiteboard.ui.theme.AccentPeachSoft
import com.husshuss.whiteboard.ui.theme.AccentSage
import com.husshuss.whiteboard.ui.theme.AccentSageSoft
import com.husshuss.whiteboard.ui.theme.AccentViolet
import com.husshuss.whiteboard.ui.theme.AccentVioletDark
import com.husshuss.whiteboard.ui.theme.AccentVioletSoft
import com.husshuss.whiteboard.ui.theme.InkMuted
import com.husshuss.whiteboard.ui.theme.InkPrimary
import com.husshuss.whiteboard.ui.theme.InkSecondary
import com.husshuss.whiteboard.ui.theme.PaperLine
import com.husshuss.whiteboard.ui.theme.PaperLineStrong
import com.husshuss.whiteboard.ui.theme.PaperSheet

@Composable
fun HomeScreen(
    recentLessons: List<Lesson>,
    starterLessons: List<Lesson>,
    lessonLanguage: String,
    isGenerating: Boolean,
    errorMessage: String?,
    onLanguageChange: (String) -> Unit,
    onStartLesson: (String) -> Unit,
    onOpenLesson: (Lesson) -> Unit,
    onNavigate: (String) -> Unit,
    onDismissError: () -> Unit,
) {
    var topic by remember { mutableStateOf("") }
    var micNotice by remember { mutableStateOf<String?>(null) }

    val speechLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val spoken = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
            if (!spoken.isNullOrBlank()) {
                topic = if (topic.isBlank()) spoken else "$topic $spoken"
            }
        }
    }

    val launchVoiceInput = {
        micNotice = null
        try {
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, if (lessonLanguage == "Hinglish") "en-IN" else "en-US")
                putExtra(RecognizerIntent.EXTRA_PROMPT, "What topic would you like to learn?")
            }
            speechLauncher.launch(intent)
        } catch (_: Exception) {
            micNotice = "Voice input isn't available on this device. You can type your topic below."
        }
    }

    val displayLessons = if (recentLessons.isNotEmpty()) recentLessons.take(5) else starterLessons

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 18.dp),
    ) {
        // Artistic paper hero sheet
        Surface(
            shape = RoundedCornerShape(22.dp),
            color = PaperSheet,
            shadowElevation = 2.dp,
            modifier = Modifier
                .fillMaxWidth()
                .border(1.5.dp, PaperLine, RoundedCornerShape(22.dp)),
        ) {
            Column(
                modifier = Modifier.padding(horizontal = 18.dp, vertical = 26.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = "What would you like to learn today?",
                    style = MaterialTheme.typography.displayLarge,
                    textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "Let's explore something new together.",
                    style = MaterialTheme.typography.bodyLarge,
                    color = InkSecondary,
                    textAlign = TextAlign.Center,
                )

                Spacer(Modifier.height(20.dp))

                OutlinedTextField(
                    value = topic,
                    onValueChange = { topic = it },
                    placeholder = {
                        Text(
                            "Write a topic or ask a question...",
                            color = InkMuted,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    },
                    singleLine = true,
                    enabled = !isGenerating,
                    shape = RoundedCornerShape(16.dp),
                    leadingIcon = {
                        IconButton(onClick = { onNavigate("upload") }) {
                            Icon(Icons.Default.AttachFile, contentDescription = "Upload notes", tint = InkSecondary)
                        }
                    },
                    trailingIcon = {
                        IconButton(onClick = launchVoiceInput) {
                            Icon(Icons.Default.Mic, contentDescription = "Speak topic", tint = AccentViolet)
                        }
                    },
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AccentViolet,
                        unfocusedBorderColor = PaperLineStrong,
                        focusedContainerColor = PaperSheet,
                        unfocusedContainerColor = PaperSheet,
                    ),
                    modifier = Modifier.fillMaxWidth(),
                )

                Spacer(Modifier.height(12.dp))

                Button(
                    onClick = {
                        if (topic.isNotBlank()) onStartLesson(topic.trim())
                    },
                    enabled = !isGenerating && topic.isNotBlank(),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(50.dp),
                ) {
                    if (isGenerating) {
                        CircularProgressIndicator(
                            color = PaperSheet,
                            strokeWidth = 2.dp,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(Modifier.width(10.dp))
                        Text("Sketching lesson...")
                    } else {
                        Icon(Icons.Default.Draw, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Start Learning", fontWeight = FontWeight.SemiBold)
                    }
                }

                Spacer(Modifier.height(12.dp))

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("English", "Hinglish").forEach { lang ->
                        FilterChip(
                            selected = lessonLanguage == lang,
                            onClick = { onLanguageChange(lang) },
                            label = { Text(lang) },
                        )
                    }
                }

                micNotice?.let {
                    Text(it, style = MaterialTheme.typography.bodySmall, color = AccentPeach, modifier = Modifier.padding(top = 6.dp))
                }

                errorMessage?.let { msg ->
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = AccentAmberSoft,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 12.dp),
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text(msg, style = MaterialTheme.typography.bodyMedium, color = Color(0xFF6B4F1B))
                            Row(
                                modifier = Modifier.padding(top = 6.dp),
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                TextButton(onClick = { onOpenLesson(starterLessons.first()) }) {
                                    Text("Open built-in BST guide", color = AccentVioletDark)
                                }
                                TextButton(onClick = onDismissError) {
                                    Text("Dismiss", color = InkMuted)
                                }
                            }
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(22.dp))

        // Four illustrated learning actions (2x2 mobile grid)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            ActionTile(
                title = "Start Lesson",
                subtitle = "Animated drawings",
                icon = Icons.Default.Draw,
                bg = AccentVioletSoft,
                tint = AccentViolet,
                modifier = Modifier.weight(1f),
                onClick = { onOpenLesson(starterLessons.first()) },
            )
            ActionTile(
                title = "Upload Notes",
                subtitle = "PDF, TXT, photos",
                icon = Icons.Default.UploadFile,
                bg = AccentPeachSoft,
                tint = AccentPeach,
                modifier = Modifier.weight(1f),
                onClick = { onNavigate("upload") },
            )
        }
        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            ActionTile(
                title = "Flash Cards",
                subtitle = "Flip & revise",
                icon = Icons.Default.Layers,
                bg = AccentBlueSoft,
                tint = AccentBlue,
                modifier = Modifier.weight(1f),
                onClick = { onNavigate("flashcards") },
            )
            ActionTile(
                title = "Quiz Time",
                subtitle = "Paper worksheet",
                icon = Icons.Default.CheckBox,
                bg = AccentSageSoft,
                tint = AccentSage,
                modifier = Modifier.weight(1f),
                onClick = { onNavigate("quiz") },
            )
        }

        Spacer(Modifier.height(26.dp))

        // Recent Lessons styled as quiet notebook rows
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = if (recentLessons.isNotEmpty()) "Recent Lessons" else "Starter Notebook Guides",
                style = MaterialTheme.typography.headlineMedium,
            )
            TextButton(onClick = { onNavigate("notebook") }) {
                Text("Notebook", color = AccentViolet)
            }
        }
        HorizontalDivider(color = PaperLine)

        displayLessons.forEachIndexed { idx, lesson ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpenLesson(lesson) }
                    .padding(vertical = 14.dp, horizontal = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "%02d".format(idx + 1),
                    style = MaterialTheme.typography.headlineMedium,
                    color = InkMuted,
                    modifier = Modifier.width(38.dp),
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(lesson.title, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(
                        text = "${lesson.scenes.size} scenes · ${if (lesson.source == "offline-guide") "Built-in guide" else "Saved lesson"}",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
                Icon(Icons.Default.Book, contentDescription = null, tint = AccentViolet, modifier = Modifier.size(18.dp))
            }
            HorizontalDivider(color = Color(0xFFE6DDD0))
        }

        Spacer(Modifier.height(18.dp))
    }
}

@Composable
private fun ActionTile(
    title: String,
    subtitle: String,
    icon: ImageVector,
    bg: Color,
    tint: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = PaperSheet,
        modifier = modifier
            .border(1.3.dp, PaperLine, RoundedCornerShape(18.dp))
            .clickable(onClick = onClick),
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(bg),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(22.dp))
            }
            Spacer(Modifier.height(12.dp))
            Text(title, style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = InkSecondary)
        }
    }
}
