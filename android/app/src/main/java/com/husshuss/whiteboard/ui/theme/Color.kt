package com.husshuss.whiteboard.ui.theme

import androidx.compose.ui.graphics.Color

val PaperCanvas = Color(0xFFFAF6EE)
val PaperSheet = Color(0xFFFFFDF9)
val PaperCream = Color(0xFFF2EBDC)
val PaperLine = Color(0xFFDFD6C5)
val PaperLineStrong = Color(0xFFC8BBA6)
val PaperNote = Color(0xFFFFFBF2)

val InkPrimary = Color(0xFF2E2A25)
val InkSecondary = Color(0xFF5C554C)
val InkMuted = Color(0xFF787066)

val AccentViolet = Color(0xFF625085)
val AccentVioletDark = Color(0xFF493B68)
val AccentVioletSoft = Color(0xFFEBE5F5)

val AccentBlue = Color(0xFF3F6F8F)
val AccentBlueSoft = Color(0xFFE3EFF7)

val AccentPeach = Color(0xFFA95D40)
val AccentPeachSoft = Color(0xFFF9E8DF)

val AccentSage = Color(0xFF4A7051)
val AccentSageSoft = Color(0xFFE4F0E5)

val AccentAmber = Color(0xFF9C7122)
val AccentAmberSoft = Color(0xFFF8EED8)

val AccentRose = Color(0xFF9E4C5E)
val AccentRoseSoft = Color(0xFFF8E1E6)

data class MarkerPalette(
    val stroke: Color,
    val fill: Color,
    val text: Color,
)

fun inkPaletteFor(colorName: String?): MarkerPalette = when (colorName) {
    "violet" -> MarkerPalette(Color(0xFF625085), Color(0xFFE8E0F5), Color(0xFF4A3A6B))
    "blue" -> MarkerPalette(Color(0xFF3F6F8F), Color(0xFFDFEEF8), Color(0xFF2E5570))
    "peach" -> MarkerPalette(Color(0xFFB36143), Color(0xFFFAE5D8), Color(0xFF8D472E))
    "sage" -> MarkerPalette(Color(0xFF4A7051), Color(0xFFE0EFE2), Color(0xFF35543B))
    "amber" -> MarkerPalette(Color(0xFF9C7122), Color(0xFFF9EED3), Color(0xFF755315))
    "rose" -> MarkerPalette(Color(0xFF9E4C5E), Color(0xFFF8E1E6), Color(0xFF7D3848))
    else -> MarkerPalette(Color(0xFF3C3630), Color(0xFFEFE8DA), Color(0xFF2E2A25))
}
