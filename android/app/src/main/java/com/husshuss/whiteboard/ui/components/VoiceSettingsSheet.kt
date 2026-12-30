package com.husshuss.whiteboard.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.husshuss.whiteboard.data.model.VoiceSettings
import com.husshuss.whiteboard.ui.theme.AccentViolet
import com.husshuss.whiteboard.ui.theme.InkMuted
import com.husshuss.whiteboard.ui.theme.PaperLine
import com.husshuss.whiteboard.ui.theme.PaperSheet
import com.husshuss.whiteboard.voice.VoiceNarrator

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VoiceSettingsSheet(
    settings: VoiceSettings,
    narrator: VoiceNarrator,
    onChange: (VoiceSettings) -> Unit,
    onDismiss: () -> Unit,
) {
    var previewing by remember { mutableStateOf(false) }
    val voices = remember(settings.preferredLang) {
        narrator.getInstalledVoices(settings.preferredLang).take(8)
    }

    ModalBottomSheet(
        onDismissRequest = {
            narrator.stop()
            onDismiss()
        },
        containerColor = PaperSheet,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 32.dp),
        ) {
            Text("Teacher Voice Settings", style = MaterialTheme.typography.headlineMedium)
            Text(
                "Uses your phone's free built-in Text-to-Speech voices.",
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.padding(top = 4.dp),
            )

            Spacer(Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Voice narration", style = MaterialTheme.typography.titleMedium)
                Switch(
                    checked = settings.enabled && !settings.textOnly,
                    onCheckedChange = { on ->
                        if (!on) narrator.stop()
                        onChange(settings.copy(enabled = on, textOnly = !on))
                    },
                )
            }

            Spacer(Modifier.height(12.dp))
            Text("Preferred language", style = MaterialTheme.typography.titleMedium)
            Row(
                modifier = Modifier.padding(top = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                listOf("en" to "English", "hi" to "Hindi / Hinglish", "auto" to "All").forEach { (code, label) ->
                    FilterChip(
                        selected = settings.preferredLang == code,
                        onClick = { onChange(settings.copy(preferredLang = code, voiceName = "")) },
                        label = { Text(label) },
                    )
                }
            }

            Spacer(Modifier.height(14.dp))
            Text(
                "Speaking pace: ${"%.2f".format(settings.rate)}×",
                style = MaterialTheme.typography.bodyMedium,
            )
            Slider(
                value = settings.rate,
                onValueChange = { onChange(settings.copy(rate = it)) },
                valueRange = 0.72f..1.25f,
                colors = SliderDefaults.colors(thumbColor = AccentViolet, activeTrackColor = AccentViolet),
            )

            Text(
                "Voice warmth: ${"%.2f".format(settings.pitch)}",
                style = MaterialTheme.typography.bodyMedium,
            )
            Slider(
                value = settings.pitch,
                onValueChange = { onChange(settings.copy(pitch = it)) },
                valueRange = 0.88f..1.12f,
                colors = SliderDefaults.colors(thumbColor = AccentViolet, activeTrackColor = AccentViolet),
            )

            if (voices.isNotEmpty()) {
                HorizontalDivider(color = PaperLine, modifier = Modifier.padding(vertical = 10.dp))
                Text("Installed device voices", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(4.dp))
                voices.forEach { v ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        RadioButton(
                            selected = settings.voiceName == v.name,
                            onClick = { onChange(settings.copy(voiceName = v.name)) },
                        )
                        Column {
                            Text(v.name, style = MaterialTheme.typography.bodyMedium)
                            Text(v.label, style = MaterialTheme.typography.bodySmall, color = InkMuted)
                        }
                    }
                }
            } else {
                Text(
                    "Voice list is loading from your device, or no voices are installed yet.",
                    style = MaterialTheme.typography.bodySmall,
                    modifier = Modifier.padding(top = 8.dp),
                )
            }

            Spacer(Modifier.height(16.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                OutlinedButton(
                    onClick = {
                        if (previewing) {
                            narrator.stop()
                            previewing = false
                        } else {
                            previewing = true
                            val sample = if (settings.preferredLang == "hi") {
                                "Namaste! Aaj hum milkar is topic ko drawing ke saath samjhenge."
                            } else {
                                "Hello! Let us explore this concept together, one calm sketch at a time."
                            }
                            narrator.speak(
                                sample,
                                settings.copy(enabled = true, textOnly = false),
                                onDone = { previewing = false },
                                onError = { previewing = false },
                            )
                        }
                    },
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(if (previewing) Icons.Default.Stop else Icons.Default.PlayArrow, contentDescription = null)
                    Spacer(Modifier.width(6.dp))
                    Text(if (previewing) "Stop" else "Preview")
                }
                Button(
                    onClick = {
                        narrator.stop()
                        onDismiss()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AccentViolet),
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Done")
                }
            }
        }
    }
}
