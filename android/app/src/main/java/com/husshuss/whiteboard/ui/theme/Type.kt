package com.husshuss.whiteboard.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/**
 * Artistic pairing: warm cursive/serif handwritten headings paired with crisp
 * sans-serif reading body text and monospace math equations.
 * (To bundle exact Caveat / DM Sans TTF files offline, place them in res/font/
 * and swap FontFamily.Cursive -> FontFamily(Font(R.font.caveat_bold)).)
 */
val HandwrittenFontFamily = FontFamily.Cursive
val BodyFontFamily = FontFamily.SansSerif
val MathMonoFontFamily = FontFamily.Monospace

val WhiteboardTypography = Typography(
    displayLarge = TextStyle(
        fontFamily = HandwrittenFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 40.sp,
        lineHeight = 44.sp,
        color = InkPrimary,
    ),
    headlineLarge = TextStyle(
        fontFamily = HandwrittenFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 32.sp,
        lineHeight = 36.sp,
        color = InkPrimary,
    ),
    headlineMedium = TextStyle(
        fontFamily = HandwrittenFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 26.sp,
        lineHeight = 30.sp,
        color = InkPrimary,
    ),
    titleLarge = TextStyle(
        fontFamily = BodyFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
        color = InkPrimary,
    ),
    titleMedium = TextStyle(
        fontFamily = BodyFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 21.sp,
        color = InkPrimary,
    ),
    bodyLarge = TextStyle(
        fontFamily = BodyFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 15.5.sp,
        lineHeight = 25.sp,
        color = InkPrimary,
    ),
    bodyMedium = TextStyle(
        fontFamily = BodyFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 21.sp,
        color = InkSecondary,
    ),
    bodySmall = TextStyle(
        fontFamily = BodyFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        color = InkMuted,
    ),
    labelLarge = TextStyle(
        fontFamily = BodyFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 14.sp,
        lineHeight = 18.sp,
    ),
    labelSmall = TextStyle(
        fontFamily = BodyFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp,
        fontStyle = FontStyle.Normal,
    ),
)
