package com.husshuss.whiteboard.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val SketchbookColorScheme = lightColorScheme(
    primary = AccentViolet,
    onPrimary = PaperSheet,
    primaryContainer = AccentVioletSoft,
    onPrimaryContainer = AccentVioletDark,
    secondary = AccentBlue,
    onSecondary = PaperSheet,
    secondaryContainer = AccentBlueSoft,
    onSecondaryContainer = InkPrimary,
    tertiary = AccentPeach,
    onTertiary = PaperSheet,
    background = PaperCanvas,
    onBackground = InkPrimary,
    surface = PaperSheet,
    onSurface = InkPrimary,
    surfaceVariant = PaperCream,
    onSurfaceVariant = InkSecondary,
    outline = PaperLine,
    outlineVariant = PaperLineStrong,
    error = AccentRose,
    errorContainer = AccentRoseSoft,
    onErrorContainer = AccentRose,
)

@Composable
fun HussWhiteboardTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = SketchbookColorScheme,
        typography = WhiteboardTypography,
        content = content,
    )
}
