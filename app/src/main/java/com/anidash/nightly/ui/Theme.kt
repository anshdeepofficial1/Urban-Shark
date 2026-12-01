package com.anidash.nightly.ui

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.anidash.nightly.ThemeMode

private val Light = lightColorScheme(
    primary = Color(0xFF5242C9), onPrimary = Color.White,
    primaryContainer = Color(0xFFE4DFFF), onPrimaryContainer = Color(0xFF150067),
    secondary = Color(0xFF5E5A72), secondaryContainer = Color(0xFFE4DFF9), onSecondaryContainer = Color(0xFF1B182C),
    tertiary = Color(0xFF9C4146), tertiaryContainer = Color(0xFFFFDAD9), onTertiaryContainer = Color(0xFF40000A),
)
private val Dark = darkColorScheme(
    primary = Color(0xFFC6BFFF), onPrimary = Color(0xFF240A94),
    primaryContainer = Color(0xFF3B28B0), onPrimaryContainer = Color(0xFFE4DFFF),
    secondary = Color(0xFFC8C3DC), secondaryContainer = Color(0xFF474359), onSecondaryContainer = Color(0xFFE4DFF9),
    tertiary = Color(0xFFFFB3B2), tertiaryContainer = Color(0xFF7E2A30), onTertiaryContainer = Color(0xFFFFDAD9),
)

private val base = Typography()
private val ExpressiveType = base.copy(
    displaySmall = base.displaySmall.copy(fontWeight = FontWeight.Black, letterSpacing = (-0.5).sp),
    headlineMedium = base.headlineMedium.copy(fontWeight = FontWeight.ExtraBold),
    headlineSmall = base.headlineSmall.copy(fontWeight = FontWeight.Bold),
    titleLarge = base.titleLarge.copy(fontWeight = FontWeight.Bold),
    titleMedium = base.titleMedium.copy(fontWeight = FontWeight.SemiBold),
)
private val ExpressiveShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp), small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp), large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(36.dp),
)

@Composable
fun AniDashTheme(mode: ThemeMode, dynamic: Boolean, amoled: Boolean, content: @Composable () -> Unit) {
    val dark = when (mode) {
        ThemeMode.System -> isSystemInDarkTheme()
        ThemeMode.Light -> false
        ThemeMode.Dark -> true
    }
    var scheme = if (dynamic && Build.VERSION.SDK_INT >= 31) {
        val context = LocalContext.current
        if (dark) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
    } else if (dark) Dark else Light
    if (dark && amoled) scheme = scheme.copy(background = Color.Black, surface = Color.Black)
    MaterialTheme(colorScheme = scheme, typography = ExpressiveType, shapes = ExpressiveShapes, content = content)
}
